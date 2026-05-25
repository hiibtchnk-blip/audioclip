# データモデル設計書

**プロジェクト名:** AudioClip  
**バージョン:** 1.0  
**作成日:** 2026-04-23

---

## 1. Articleモデル

### 1.1 定義

```swift
@Model
final class Article {
    var id: UUID
    var title: String
    var content: String
    var url: String?
    var category: String      // "Adult" | "Kids"
    var createdAt: Date
    var playbackProgress: Double  // 0.0 〜 1.0
}
```

### 1.2 フィールド仕様

| フィールド | 型 | 必須 | デフォルト | 説明 |
|---|---|---|---|---|
| `id` | UUID | ✅ | 自動生成 | 一意識別子 |
| `title` | String | ✅ | — | 記事タイトル。UI上での空チェックあり |
| `content` | String | ✅ | — | 記事本文（プレーンテキスト） |
| `url` | String? | ❌ | nil | 元記事URL。直接入力の場合はnil |
| `category` | String | ✅ | "Adult" | "Adult"（大人）または "Kids"（子供） |
| `createdAt` | Date | ✅ | 現在時刻 | 保存日時。一覧の並び順に使用 |
| `playbackProgress` | Double | ✅ | 0.0 | 再生進捗率。0.0（未再生）〜 1.0（完了） |

### 1.3 カテゴリ値の定義

| 値 | 表示名 | アイコン | 用途 |
|---|---|---|---|
| `"Adult"` | 大人 | `person.fill` | note記事・情報収集用 |
| `"Kids"` | 子供 | `figure.child` | 学習・読み聞かせ用 |

> ⚠️ `category` はenumではなくStringで保持する。将来カテゴリを追加する際にマイグレーション不要にするため。

### 1.4 制約・バリデーション

| ルール | チェックタイミング | 担当 |
|---|---|---|
| title が空でないこと | 保存ボタン押下時 | AddArticleViewModel.canSave |
| content が空でないこと | 保存ボタン押下時 | AddArticleViewModel.canSave |
| URLモード時はurl・title・contentすべて必須 | 保存ボタン押下時 | AddArticleViewModel.canSave |
| playbackProgress が 0.0〜1.0 の範囲内 | 再生時（フェーズ2） | PlaybackViewModel（未実装） |

---

## 2. 永続化設定（SwiftData）

### 2.1 ModelContainer設定

```swift
// AudioClipApp.swift
.modelContainer(for: Article.self)
```

- ストア場所：デバイスのアプリサンドボックス内（`Application Support/`）
- iCloudSync：フェーズ1ではオフ

### 2.2 クエリ（@Query）

| 使用箇所 | クエリ | ソート |
|---|---|---|
| ContentView（全記事一覧） | `@Query(sort: \Article.createdAt, order: .reverse)` | 新着順 |
| カテゴリフィルタ（将来） | `#Predicate<Article> { $0.category == filter }` | 新着順 |

---

## 3. データ操作フロー

### 3.1 記事保存

```
ユーザーが「保存」ボタンを押す
    │
    ▼
AddArticleViewModel.makeArticle() → Article インスタンスを生成
    │
    ▼
AddArticleView.saveArticle() で context.insert(article) を呼ぶ
    │
    ▼
SwiftData が自動的に永続化
    │
    ▼
@Query が変更を検知 → ContentView が自動的に再描画
```

### 3.2 記事削除（フェーズ1・スワイプ削除）

```swift
// ContentView の articleList に追加予定
.onDelete { offsets in
    offsets.forEach { context.delete(articles[$0]) }
}
```

---

## 4. 将来のモデル拡張（参考）

フェーズ2以降で追加が想定されるフィールド：

| フィールド | 型 | 用途 |
|---|---|---|
| `readingSpeed` | Double | 記事ごとの読み上げ速度設定（0.5〜2.0） |
| `tags` | [String] | タグによる分類 |
| `isFavorite` | Bool | お気に入りフラグ |
| `lastPlayedAt` | Date? | 最後に再生した日時 |
