# AudioClip PWA 設計書

**プロジェクト名:** AudioClip PWA  
**作成日:** 2026-05-25  
**ステータス:** 承認済み

---

## 1. 概要

Web記事・テキストをブラウザに保存し、音声読み上げで聴けるPWA。  
iOS版（Swift/SwiftUI）をWebに移植し、iOS・Android・PCのすべてで動作させる。

### 背景
- iOS版はSwift/SwiftUIで実装済みだが、App Store審査・Xcodeなど開発コストが高い
- PWA化することで全プラットフォーム対応・Vercelで即デプロイ可能になる

---

## 2. 技術スタック

| 項目 | 採用技術 | 理由 |
|---|---|---|
| フレームワーク | Next.js 15（App Router） | Vercel最適化・API Routes内蔵 |
| 言語 | TypeScript | 型安全性 |
| スタイリング | Tailwind CSS | 高速UI構築 |
| データ永続化 | IndexedDB（idb ライブラリ） | SwiftDataのWeb版相当・オフライン対応 |
| 音声読み上げ | Web Speech API（SpeechSynthesis） | ブラウザ標準・追加コストなし |
| HTMLパース | cheerio | サーバーサイドでのHTML本文抽出 |
| デプロイ | Vercel（Hobby プラン・無料） | Next.jsとの親和性最高 |

---

## 3. 機能スコープ

### フェーズ1（初回リリース）

| 機能 | 実装方法 |
|---|---|
| URL入力で記事本文自動取得 | Vercel API Route（CORSプロキシ） |
| テキスト直接入力で記事保存 | フロントエンドのみ |
| 記事一覧表示（新着順） | IndexedDB + React state |
| 記事削除（スワイプ or ボタン） | IndexedDB |
| カテゴリ分け（大人 / 子供） | Article.category フィールド |
| 音声読み上げ（再生・停止・速度調整） | Web Speech API |
| 再生進捗の保存・復元 | IndexedDB（playbackProgress） |
| オフライン動作 | Service Worker + IndexedDB |
| ホーム画面への追加（PWA） | manifest.json |

### スコープ外
- ユーザー認証・クラウド同期
- クロスデバイスデータ共有
- プッシュ通知
- Android/デスクトップ向け最適化（動作はするが最適化しない）

---

## 4. 画面構成

### 画面一覧

| 画面 | パス | 説明 |
|---|---|---|
| 記事一覧 | `/` | 保存済み記事をカード表示。＋ボタンで追加シート表示 |
| 記事追加 | Sheet（モーダル） | URL/テキスト入力・カテゴリ選択・保存 |
| 記事再生 | `/articles/[id]` | 本文表示・再生コントロール・速度調整 |

### 画面遷移

```
記事一覧（/）
  ├─ ＋ボタン → 記事追加シート（保存/キャンセルで一覧に戻る）
  └─ カードタップ → 記事再生（/articles/[id]）
                        └─ 戻るボタン → 記事一覧
```

### デザイン方向性
**リーダー重視スタイル**（Pocket / Instapaper 風）

- 背景色: `#faf8f5`（温かみのあるオフホワイト）
- カード: 白背景、左ボーダーでカテゴリ色分け（大人: `#e8b84b` / 子供: `#7bc8a4`）
- フォント: 本文は serif 系でリーダビリティ重視
- 再生UI: カード内にインライン表示（▶ ボタン + プログレスバー）

---

## 5. データモデル

```typescript
// lib/types.ts
interface Article {
  id: string              // crypto.randomUUID()
  title: string           // 記事タイトル（必須）
  content: string         // 本文プレーンテキスト（必須）
  url?: string            // 元記事URL（テキスト直接入力時はundefined）
  category: 'adult' | 'kids'  // カテゴリ
  createdAt: number       // Date.now()（一覧ソートに使用）
  playbackProgress: number    // 0.0〜1.0（再生進捗率）
  readingSpeed: number        // 0.75 / 1.0 / 1.5 / 2.0（読み上げ速度、デフォルト: 1.0）
}
```

### バリデーション
| ルール | タイミング | 担当 |
|---|---|---|
| title が空でないこと | 保存ボタン押下時 | AddArticleSheet |
| content が空でないこと | 保存ボタン押下時 | AddArticleSheet |
| URLモード時: url・title・contentすべて必須 | 保存ボタン押下時 | AddArticleSheet |

---

## 6. アーキテクチャ

### ディレクトリ構成

```
audioclip-pwa/
├── app/
│   ├── layout.tsx                  # PWA manifest・共通レイアウト
│   ├── page.tsx                    # 記事一覧画面
│   ├── articles/
│   │   └── [id]/
│   │       └── page.tsx            # 記事再生画面
│   └── api/
│       └── fetch-article/
│           └── route.ts            # CORSプロキシ API Route
├── components/
│   ├── ArticleCard.tsx             # 記事カード（一覧用）
│   ├── AddArticleSheet.tsx         # 記事追加シート（モーダル）
│   ├── PlayerBar.tsx               # 再生コントロール
│   └── CategoryChip.tsx            # カテゴリ選択チップ
├── lib/
│   ├── types.ts                    # Article型定義
│   ├── db.ts                       # IndexedDB操作（idb）
│   └── speech.ts                   # Web Speech API ラッパー
├── public/
│   ├── manifest.json               # PWA設定
│   └── icons/                      # PWAアイコン
├── next.config.ts                  # next-pwa設定含む
└── vercel.json                     # （必要に応じて）
```

### 依存関係ルール
- `app/` → `components/` → `lib/` の一方向依存
- `lib/` 内は相互参照しない
- API Route（`/api/fetch-article`）はClient Componentからfetchで呼び出す

---

## 7. 主要実装方針

### 7.1 CORSプロキシ（API Route）

```
クライアント → POST /api/fetch-article { url } 
→ Next.js サーバー側で対象URLをfetch（CORS制限なし）
→ cheerioでタイトル・本文抽出
→ { title, content } をJSONで返す
```

- `<title>` タグでタイトル取得
- `<article>`, `<main>`, `<p>` タグから本文テキスト抽出
- タイムアウト: 10秒
- エラー時: `{ error: "メッセージ" }` を返す

### 7.2 Web Speech API

```typescript
// lib/speech.ts が提供するAPI
speak(text: string, rate: number, onProgress: (ratio: number) => void): void
pause(): void
resume(): void
stop(): void
```

- `SpeechSynthesisUtterance` の `onboundary` イベントで進捗を追跡
- iOS Safari: ユーザーインタラクション後のみ再生可能（再生ボタンタップで起動するため問題なし）
- 進捗は500msごとにIndexedDBへ自動保存

### 7.3 IndexedDB操作

```typescript
// lib/db.ts が提供するAPI
getArticles(): Promise<Article[]>           // 全件取得（createdAt降順）
getArticle(id: string): Promise<Article>    // 1件取得
saveArticle(article: Article): Promise<void>
updateProgress(id: string, progress: number, speed: number): Promise<void>
deleteArticle(id: string): Promise<void>
```

### 7.4 PWA設定

- `manifest.json`: `display: "standalone"`, アイコン設定
- Service Worker: `@ducanh2912/next-pwa` ライブラリで自動生成（Next.js 13+ 対応版）
  - アプリシェル（JS/CSS/HTML）をキャッシュ
  - 記事データはIndexedDBに保存済みのためオフライン再生可能
- `.gitignore` に `.superpowers/` を追加

---

## 8. 非機能要件

| 項目 | 要件 |
|---|---|
| 対応環境 | iOS Safari 16+, Chrome 110+, Firefox 110+ |
| オフライン | アプリシェル + 保存済み記事の再生が可能 |
| パフォーマンス | 記事100件でリスト描画が遅延しないこと |
| プライバシー | ユーザーデータを外部サーバーに送信しない（APIプロキシは通過のみ） |
| デプロイ | Vercel Hobby プラン（無料）で動作すること |

---

## 9. 将来の拡張ポイント

| 拡張 | 対応方法 |
|---|---|
| カテゴリフィルタ | `getArticles(category)` にフィルタ引数追加 |
| 検索 | IndexedDB全件取得後にクライアント側フィルタ |
| クラウド同期 | Vercel KV or Supabaseを追加（認証も必要） |
| note専用パーサ | `/api/fetch-article/route.ts` のパース処理を拡張 |
