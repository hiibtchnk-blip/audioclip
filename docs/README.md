# AudioClip ドキュメント一覧

| # | ドキュメント | 内容 |
|---|---|---|
| 01 | [要件定義書](01_requirements.md) | 機能要件・非機能要件・ペルソナ・スコープ |
| 02 | [アーキテクチャ設計書](02_architecture.md) | MVVM構成・技術スタック・ファイル構成・依存ルール |
| 03 | [データモデル設計書](03_data-model.md) | Articleモデル定義・SwiftData設定・バリデーション |
| 04 | [画面設計書](04_screen-design.md) | 画面遷移・レイアウト・状態遷移・コンポーネント仕様 |
| 05 | [インターフェース設計書](05_interface-design.md) | ViewModel/Service/Modelの公開API定義 |

## 実装コード

```
Sources/
├── AudioClipApp.swift
├── Models/Article.swift
├── Services/URLContentFetcher.swift
├── ViewModels/AddArticleViewModel.swift
└── Views/
    ├── ContentView.swift
    ├── AddArticleView.swift
    └── Components/CategoryChipView.swift
```

## 実装状況

| 機能 | 状態 |
|---|---|
| 記事追加画面（URL / テキスト入力） | ✅ 実装済み |
| 記事一覧画面 | ✅ 実装済み（スタブ） |
| URLから本文自動取得（スタブ） | ✅ スタブのみ |
| URLから本文自動取得（SwiftSoup実装） | 🔲 未実装（フェーズ2） |
| 音声読み上げ | 🔲 未実装（フェーズ2） |
| 記事削除 | 🔲 未実装 |
