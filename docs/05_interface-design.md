# インターフェース設計書

**プロジェクト名:** AudioClip  
**バージョン:** 1.0  
**作成日:** 2026-04-23

---

## 1. AddArticleViewModel

**ファイル:** `Sources/ViewModels/AddArticleViewModel.swift`

### 1.1 公開プロパティ（@Observable）

| プロパティ | 型 | 読み書き | 説明 |
|---|---|---|---|
| `inputMode` | ArticleInputMode | 読み書き | URL入力 / テキスト直接入力の切り替え |
| `urlString` | String | 読み書き | URL入力フィールドの文字列 |
| `title` | String | 読み書き | タイトル入力値（URLフェッチ結果も同じプロパティ） |
| `content` | String | 読み書き | 本文入力値（URLフェッチ結果も同じプロパティ） |
| `selectedCategory` | String | 読み書き | "Adult" または "Kids" |
| `isFetching` | Bool | 読み取り専用（実質） | URLフェッチ中フラグ |
| `fetchError` | String? | 読み取り専用（実質） | フェッチ失敗時のエラーメッセージ |
| `canSave` | Bool | 読み取り専用（computed） | 保存ボタンの有効状態 |

### 1.2 公開メソッド

```swift
// URLから記事タイトル・本文を非同期取得する
func fetchContent() async

// 現在の入力からArticleインスタンスを生成する（保存はしない）
func makeArticle() -> Article

// 全入力フィールドを初期状態にリセットする
func reset()
```

### 1.3 ArticleInputMode

```swift
enum ArticleInputMode: String, CaseIterable {
    case url    = "URLから追加"
    case direct = "テキストを直接入力"
}
```

---

## 2. URLContentFetcher

**ファイル:** `Sources/Services/URLContentFetcher.swift`

### 2.1 メソッド

```swift
struct URLContentFetcher {
    // URLから記事タイトル・本文を取得する
    // 現在はスタブ実装（1.5秒後にサンプルデータを返す）
    func fetch(from urlString: String) async throws -> FetchedContent
}
```

### 2.2 FetchedContent（戻り値型）

```swift
struct FetchedContent {
    let title: String
    let content: String
}
```

### 2.3 FetchError（エラー型）

| ケース | エラーメッセージ | 発生条件 |
|---|---|---|
| `invalidURL` | "URLの形式が正しくありません" | URL(string:) が nil を返す場合 |
| `networkError(Error)` | "ネットワークエラー: ..." | URLSession 等の通信エラー |
| `parsingFailed` | "ページの内容を取得できませんでした" | HTMLパース失敗時 |

---

## 3. Article（SwiftDataモデル）

**ファイル:** `Sources/Models/Article.swift`

```swift
// 生成
Article(title:content:url:category:)

// SwiftDataによる操作
context.insert(article)   // 保存
context.delete(article)   // 削除
// 更新はプロパティに直接代入（自動追跡）
```

---

## 4. View間のデータ受け渡し

| 受け渡し方法 | 使用箇所 | 説明 |
|---|---|---|
| `@Environment(\.modelContext)` | AddArticleView, ContentView | SwiftDataの操作コンテキスト |
| `@Query` | ContentView | Articleの全件取得・自動更新 |
| `@State private var viewModel` | AddArticleView | ViewModelのライフサイクル管理 |
| `@Environment(\.dismiss)` | AddArticleView | シートを閉じる |
| `@State private var showAddArticle` | ContentView | シート表示フラグ |

---

## 5. 将来追加予定のインターフェース（参考）

### PlaybackViewModel（フェーズ2）

```swift
@Observable
@MainActor
final class PlaybackViewModel {
    var article: Article
    var isPlaying: Bool
    var currentProgress: Double  // 0.0 〜 1.0

    func play()
    func pause()
    func stop()
    func setSpeed(_ rate: Float)  // 0.5 〜 2.0
}
```

### SpeechService（フェーズ2）

```swift
struct SpeechService {
    func speak(text: String, rate: Float) async
    func pause()
    func stop()
}
```
