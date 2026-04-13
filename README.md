# AI いらすと伝言ゲーム Ultimate (AI Draw & Guess) 🎨🤖

Node.js、Socket.io、そして OpenAI API を活用した、リアルタイム多人制オンラインインタラクティブゲームです。

## 🌟 主な機能 (Features)

- **AI によるお題生成**  
  OpenAI API を統合。プレイヤーが設定した「大きなカテゴリー」から具体的にお題を生成します。「秘密モード」により、お題は描画者にのみ通知されます。

- **ルーム（部屋）システム**  
  ルームキー（Room Key）による入室制限。同じキーを入力したプレイヤー同士で遊べる論理的な隔離機能を実装。

- **ユーザー識別**  
  入室時にニックネームを設定可能。未入力の場合は自動的に ID が付与されます。

- **完全自動進行**  
  「お題決定 → 描画 → 判定 → 次のプレイヤーへ交代」のサイクルを 5 秒間隔で自動ループします。

- **高機能キャンバス**
  - RGB による自由な色選択：プレイヤーは好みの色を定義できます。  
  - カラー履歴：最近使用した色を自動記録し、ワンクリックで切り替え。  
  - 消しゴム機能：スムーズな描画・消去体験。  
  - 座標ズレ補正：`getBoundingClientRect` を使用し、ブラウザの拡大率やレイアウトに依存しない正確な描画を実現。

- **カスタム単語帳（お題箱）**  
  プレイヤーが `.txt` ファイルをアップロードして独自のお題で遊ぶことが可能。アップロードされた単語帳はその部屋の中だけで共有されます。

- **セッションのクリーンアップ**  
  部屋の全員が退出すると、その部屋の単語帳や履歴データはサーバーメモリから自動的に削除されます。

## 🛠️ 使用技術 (Tech Stack)

- **Backend:** Node.js, Express  
- **Real-time:** Socket.io (WebSocket)  
- **AI Engine:** OpenAI API (GPT-3.5/4)  
- **Frontend:** HTML5 Canvas, CSS3, JavaScript (Vanilla JS)  
- **Infrastructure:** Linux (Aliyun ECS), Nginx  

## 🚀 クイックスタート (Getting Started)

### 1. リポジトリのクローン

```bash
git clone https://github.com/zenshiken1/ai-draw-game.git
cd ai-draw-game
```

### 2. 依存関係のインストール

```bash
npm install
```
### 3. 環境設定
ルートディレクトリに .env ファイルを作成し、OpenAI の API キーを入力してください：

```bash
OPENAI_API_KEY=your_openai_api_key_here
```
### 4. サーバーの起動

```bash
# 通常起動
node server.js

# PM2 でバックグラウンド実行する場合
pm2 start server.js --name "draw-game"
```

### 5. アクセス
ブラウザで以下にアクセスしてください：
```bash
http://あなたのサーバーIP:3000
```

### 📁プロジェクト構成 (Folder Structure)
```bash
.
├── server.js           # バックエンド：ルーム管理、AI 出題、Socket 通信
├── .env                # 環境設定ファイル (API キー等)
├── package.json        # 依存ライブラリ管理
└── public/             # フロントエンド資産
    ├── index.html      # メイン画面・UI ロジック
    └── style.css       # デザイン・スタイリング
```

