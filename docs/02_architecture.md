# アーキテクチャ設計書

**プロジェクト名:** AudioClip  
**バージョン:** 1.0  
**作成日:** 2026-04-23

---

## 1. アーキテクチャ概要

### 1.1 採用パターン：MVVM（Model-View-ViewModel）

```
┌─────────────────────────────────────────┐
│                View層                    │
│  ContentView / AddArticleView           │
│  CategoryChipView                       │
│  ※ 表示のみ。ロジックを持たない          │
└──────────────┬──────────────────────────┘
               │ @Observable バインディング
┌──────────────▼──────────────────────────┐
│             ViewModel層                  │
│  AddArticleViewModel                    │
│  ※ 入力状態管理・バリデーション・保存    │
└──────────────┬──────────────────────────┘
               │ 呼び出し
┌──────────────▼──────────────────────────┐
│            Service層                    │
│  URLContentFetcher                      │
│  ※ 外部通信・データ変換の責務を分離      │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│             Model層                     │
│  Article（SwiftData @Model）            │
│  ※ データ定義。ビジネスロジックを持たない│
└─────────────────────────────────────────┘
```

### 1.2 データフロー

```
ユーザー操作
    │
    ▼
View（ユーザー入力を受け取る）
    │ $viewModel.xxx でバインド
    ▼
ViewModel（状態を更新・バリデーション）
    │ async/await
    ▼
Service（URLフェッチ等）
    │
    ▼
ViewModel（結果をstateに反映）
    │ @Observable が自動で通知
    ▼
View（再描画）
    │ context.insert()
    ▼
SwiftData（永続化）
```

---

## 2. 技術スタック

| 項目 | 採用技術 | 理由 |
|---|---|---|
| 言語 | Swift 5.9+ | |
| UIフレームワーク | SwiftUI | 宣言的UI、iPad/iPhoneで同一コード |
| データ永続化 | SwiftData | iOS 17+標準、CoreDataより簡潔 |
| 状態管理 | @Observable（Observationフレームワーク） | iOS 17+、@ObservedObjectより軽量 |
| 非同期処理 | Swift Concurrency（async/await） | コールバック地獄を回避 |
| URL解析（将来） | SwiftSoup（OSS） | HTMLパーシング |
| 音声読み上げ（将来） | AVSpeechSynthesizer | iOS標準、オフライン動作 |

---

## 3. ファイル構成

```
AudioClip.swiftpm/
├── Sources/
│   ├── AudioClipApp.swift          # @main エントリーポイント・ModelContainer設定
│   │
│   ├── Models/
│   │   └── Article.swift           # SwiftData @Model
│   │
│   ├── Services/
│   │   └── URLContentFetcher.swift # URL→記事取得サービス（現在はスタブ）
│   │
│   ├── ViewModels/
│   │   └── AddArticleViewModel.swift  # 記事追加画面のロジック
│   │
│   └── Views/
│       ├── ContentView.swift        # 記事一覧画面（ルート）
│       ├── AddArticleView.swift     # 記事追加シート
│       └── Components/
│           └── CategoryChipView.swift  # カテゴリ選択チップ（再利用可能コンポーネント）
│
└── docs/
    ├── 01_requirements.md
    ├── 02_architecture.md
    ├── 03_data-model.md
    └── 04_screen-design.md
```

### 各ファイルの責務一覧

| ファイル | 責務 | 依存 |
|---|---|---|
| `AudioClipApp.swift` | アプリ起動・ModelContainer初期化 | Article |
| `Article.swift` | データモデル定義 | なし |
| `URLContentFetcher.swift` | URL解析・本文取得 | なし |
| `AddArticleViewModel.swift` | 入力状態・バリデーション・保存処理 | Article, URLContentFetcher |
| `AddArticleView.swift` | 記事追加UIのレイアウト | AddArticleViewModel, CategoryChipView |
| `CategoryChipView.swift` | カテゴリ選択ボタンUI | なし |
| `ContentView.swift` | 記事一覧表示・AddArticleView呼び出し | Article |

---

## 4. 依存関係ルール

- **View → ViewModel のみ参照**（ViewはServiceやModelを直接触らない）
- **ViewModel → Model / Service を参照**
- **Service → Model は参照しない**（FetchedContentという独立した型を返す）
- **循環参照禁止**

---

## 5. 将来の拡張ポイント

| 拡張 | 対応方法 |
|---|---|
| 音声読み上げ | `PlaybackViewModel` + `SpeechService` を追加 |
| URL解析の本実装 | `URLContentFetcher.fetch()` の実装を差し替え（インターフェースは変えない） |
| カテゴリフィルタ | `@Query` の `#Predicate` にフィルタ条件を追加 |
| 複数カテゴリ | `Article.category` を `[String]` に変更 |
