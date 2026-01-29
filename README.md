<div align="center">

# 📦 json-package

### **npm依存関係を3Dで可視化する次世代パッケージアナライザー**

<br />

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![React Router](https://img.shields.io/badge/React_Router-7-CA4245?style=for-the-badge&logo=react-router&logoColor=white)](https://reactrouter.com/)
[![Three.js](https://img.shields.io/badge/Three.js-r150-000000?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.0-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

<br />

<img src="public/logo.png" alt="json-package" width="400" />

</div>

---

## ✨ Features

<table>
<tr>
<td width="50%">

### 🌐 3D依存関係グラフ

Three.jsによるインタラクティブな3D可視化。
推移的依存関係を色分けで直感的に把握。

</td>
<td width="50%">

### 🔍 パッケージ分析

現在バージョンと最新バージョンを比較。
Major/Minor/Patchの更新を一目で確認。

</td>
</tr>
<tr>
<td width="50%">

### 🛡️ セキュリティチェック

脆弱性のあるパッケージを自動検出。
CRITICAL〜LOWまで重要度別に表示。

</td>
<td width="50%">

### 🤖 AI説明機能

パッケージの用途をAIが日本語で解説。
Replicate APIによるインテリジェントな分析。

</td>
</tr>
</table>

---

## 🎬 Demo

<div align="center">

| ダッシュボード | 3Dグラフ |
|:---:|:---:|
| ![Dashboard](docs/demo-dashboard.gif) | ![3D Graph](docs/demo-3d-graph.gif) |

</div>

---

## 🛠️ Tech Stack

```
Frontend        React 19 + React Router 7 + TypeScript
Styling         Tailwind CSS 4.0
3D Graphics     Three.js + react-force-graph-3d
API             GitHub API + npm Registry API
AI              Replicate API
```

---

## 🚀 Quick Start

### 1. インストール

```bash
git clone https://github.com/your-username/json-package.git
cd json-package
npm install
```

### 2. 環境変数の設定（オプション）

```bash
cp .env.example .env
```

`.env` ファイルを編集:

```env
# Replicate API Token (AI説明機能用・オプション)
REPLICATE_API_TOKEN=r8_xxxxxxxxxxxx
```

> **Note**: GitHub Personal Access Token はアプリ内で入力できます。環境変数の設定は不要です。

### 3. 開発サーバーを起動

```bash
npm run dev
```

🎉 `http://localhost:5173` でアプリにアクセス！

---

## 📖 使い方

<details>
<summary><b>🔑 GitHub トークンの取得方法</b></summary>

1. [GitHub Settings > Developer settings > Personal access tokens](https://github.com/settings/tokens) にアクセス
2. 「Generate new token (classic)」をクリック
3. 以下のスコープを選択:
   - `repo` (プライベートリポジトリにアクセスする場合)
   - `public_repo` (パブリックリポジトリのみの場合)
4. トークンをコピーして **アプリ内の入力欄に貼り付け**

> トークンはブラウザのローカルストレージに保存され、サーバーには送信されません。

</details>

<details>
<summary><b>📊 パッケージ分析の見方</b></summary>

| 色 | 意味 |
|:---:|:---|
| 🔴 赤 | Majorアップデートあり（破壊的変更の可能性）|
| 🟡 黄 | Minorアップデートあり（新機能追加）|
| 🔵 青 | Patchアップデートあり（バグ修正）|
| 🟢 緑 | 最新バージョン |

</details>

<details>
<summary><b>🌐 3Dグラフの操作方法</b></summary>

- **回転**: マウスドラッグ
- **ズーム**: マウスホイール
- **ノード選択**: クリック
- **パン**: 右クリック + ドラッグ

</details>

---

## 🔌 API Routes

| エンドポイント | 説明 |
|:---|:---|
| `GET /api/github/repos` | ユーザーのリポジトリ一覧を取得 |
| `GET /api/github/package-json` | リポジトリのpackage.jsonを取得 |
| `GET /api/npm/versions` | パッケージのバージョン情報を取得 |
| `GET /api/npm/dependencies` | 依存関係ツリーを解決 |
| `GET /api/npm/dependencies-stream` | 依存関係をストリーミング取得 |
| `GET /api/security/vulnerabilities` | 脆弱性情報を取得 |
| `POST /api/ai/explain` | パッケージのAI説明を生成 |

---

## 📦 Production Build

```bash
# ビルド
npm run build

# プレビュー
npm run start
```

### Docker

```bash
docker build -t json-package .
docker run -p 3000:3000 json-package
```

---

## 🤝 Contributing

Issue や Pull Request は大歓迎です！

1. Fork this repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

MIT License - 詳細は [LICENSE](LICENSE) を参照してください。

---

<div align="center">

**[⬆ トップに戻る](#-json-package)**

<br />

Built with 🔥 by yamatonJP, for developers.

</div>
