const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { OpenAI } = require('openai');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const openai = new OpenAI({ 
    apiKey: process.env.OPENAI_API_KEY,
    // baseURL: "https://api.aigc360.com/v1" // 上海服务器建议开启
});

// 存储所有房间的状态
const rooms = {};

app.use(express.static('public'));

// 获取或初始化房间状态
function getRoom(roomKey) {
    if (!rooms[roomKey]) {
        rooms[roomKey] = {
            drawerIndex: -1,
            currentDrawer: null,
            currentWord: '',
            category: '',
            players: [], // 存储对象 {id, username}
            customBank: []
        };
    }
    return rooms[roomKey];
}

async function startNewRound(roomKey) {
    const room = getRoom(roomKey);
    if (room.players.length < 2) {
        io.to(roomKey).emit('system-msg', "⚠️ 系统：房间人数不足 2 人，等待中...");
        return;
    }

    room.drawerIndex = (room.drawerIndex + 1) % room.players.length;
    room.currentDrawer = room.players[room.drawerIndex].id;

    let word = "";
    try {
        if (room.customBank.length > 0) {
            word = room.customBank[Math.floor(Math.random() * room.customBank.length)];
        } else {
            const completion = await openai.chat.completions.create({
                model: "gpt-3.5-turbo",
                messages: [
                    { role: "system", content: "你是一个出题官。只输出该分类下的一个具体名词，不要符号。" },
                    { role: "user", content: `大分类是：${room.category}` }
                ]
            });
            word = completion.choices[0].message.content.trim().replace(/[。，]/g, '');
        }
        room.currentWord = word;
        
        const drawerName = room.players[room.drawerIndex].username;
        io.to(roomKey).emit('game-start', { category: room.category, drawerId: room.currentDrawer });
        io.to(room.currentDrawer).emit('your-word', word);
        io.to(roomKey).emit('system-msg', `📢 系统：新回合开始！画师是 [${drawerName}]。`);
    } catch (e) {
        io.to(roomKey).emit('system-msg', "❌ 错误：AI 出题超时，5秒后重试...");
        setTimeout(() => startNewRound(roomKey), 5000);
    }
}

io.on('connection', (socket) => {
    let currentRoomKey = null;

    socket.on('join-room', ({ roomKey, username }) => {
        currentRoomKey = roomKey || "default";
        const displayName = username || `玩家_${socket.id.substring(0, 4)}`;
        
        socket.join(currentRoomKey);
        socket.username = displayName;

        const room = getRoom(currentRoomKey);
        room.players.push({ id: socket.id, username: displayName });

        io.to(currentRoomKey).emit('system-msg', `👤 [${displayName}] 进入了房间。当前人数: ${room.players.length}`);
        
        if (room.customBank.length > 0) {
            socket.emit('sync-bank', room.customBank);
        }
    });

    socket.on('set-category', (cat) => {
        const room = getRoom(currentRoomKey);
        room.category = cat;
        room.drawerIndex = -1;
        startNewRound(currentRoomKey);
    });

    socket.on('drawing', (data) => {
        const room = getRoom(currentRoomKey);
        if (socket.id !== room.currentDrawer) return;
        socket.to(currentRoomKey).emit('drawing', data);
    });

    socket.on('submit-guess', (guess) => {
        const room = getRoom(currentRoomKey);
        if (socket.id === room.currentDrawer || !room.currentWord) return;
        
        if (guess.trim() === room.currentWord) {
            io.to(currentRoomKey).emit('correct-answer', { winner: socket.username, word: room.currentWord });
            room.currentWord = ""; 
            setTimeout(() => startNewRound(currentRoomKey), 5000);
        }
    });

    socket.on('upload-bank', (list) => {
        const room = getRoom(currentRoomKey);
        room.customBank = list;
        io.to(currentRoomKey).emit('sync-bank', list);
        io.to(currentRoomKey).emit('system-msg', `📦 [${socket.username}] 更新了房间题库。`);
    });

    socket.on('clear-canvas', () => {
        const room = getRoom(currentRoomKey);
        if (socket.id === room.currentDrawer) io.to(currentRoomKey).emit('clear-canvas');
    });

    socket.on('disconnect', () => {
        if (!currentRoomKey) return;
        const room = getRoom(currentRoomKey);
        io.to(currentRoomKey).emit('system-msg', `🚪 [${socket.username}] 离开了房间。`);
        
        const wasDrawer = (socket.id === room.currentDrawer);
        room.players = room.players.filter(p => p.id !== socket.id);

        if (wasDrawer && room.players.length >= 1) {
            room.drawerIndex--;
            startNewRound(currentRoomKey);
        }
        
        // 如果房间空了，可选：清理房间内存
        if (room.players.length === 0) delete rooms[currentRoomKey];
    });
});

server.listen(3000, () => console.log('Game running on 3000'));