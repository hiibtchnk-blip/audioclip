# AudioClip - 記事保存画面 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** iOS（SwiftUI + SwiftData）で、URLまたは直接テキスト入力から記事を保存できる「記事追加画面（AddArticleView）」を実装する。

**Architecture:** SwiftDataの`@Model`クラスをデータ層、`AddArticleViewModel`（`@Observable`）をビジネスロジック層、SwiftUIのViewを表示層として分離する。URLフェッチは`URLContentFetcher`サービスクラスに切り出し、View側はViewModelのみに依存させる。

**Tech Stack:** Swift 5.9+, SwiftUI, SwiftData (iOS 17+), XCTest（単体テスト）

> ⚠️ **注意（Windows環境の場合）:** Swift/Xcodeのビルド・テスト実行にはmacOS + Xcodeが必要。このプランはSwiftソースファイルを生成し、Xcodeプロジェクト作成後にファイルを追加する形で利用する。

---

## ファイル構成

| ファイルパス | 役割 |
|---|---|
| `AudioClip/AudioClipApp.swift` | アプリエントリーポイント、ModelContainer設定 |
| `AudioClip/Models/Article.swift` | SwiftDataの`@Model`クラス |
| `AudioClip/Services/URLContentFetcher.swift` | URLから記事タイトル・本文を取得するサービス（スタブ含む） |
| `AudioClip/ViewModels/AddArticleViewModel.swift` | 入力管理・バリデーション・保存ロジック |
| `AudioClip/Views/AddArticleView.swift` | 記事追加シート全体のView |
| `AudioClip/Views/Components/CategoryChipView.swift` | カテゴリ選択チップUI |
| `AudioClip/Views/ContentView.swift` | 記事一覧画面（スタブ）、AddArticleViewを呼び出す |
| `AudioClipTests/AddArticleViewModelTests.swift` | ViewModelの単体テスト |

---

### Task 1: Articleデータモデルの作成

**Files:**
- Create: `AudioClip/Models/Article.swift`
- Test: `AudioClipTests/AddArticleViewModelTests.swift`（Task 2で使用）

- [ ] **Step 1: `Article.swift` を作成する**

```swift
// AudioClip/Models/Article.swift
import Foundation
import SwiftData

@Model
final class Article {
    var id: UUID
    var title: String
    var content: String
    var url: String?
    var category: String  // "Adult" or "Kids"
    var createdAt: Date
    var playbackProgress: Double

    init(
        title: String,
        content: String,
        url: String? = nil,
        category: String = "Adult"
    ) {
        self.id = UUID()
        self.title = title
        self.content = content
        self.url = url
        self.category = category
        self.createdAt = Date()
        self.playbackProgress = 0.0
    }
}
```

- [ ] **Step 2: ファイルをXcodeプロジェクトの `AudioClip/Models/` グループに追加する**

Xcodeでプロジェクトを開き、`AudioClip` グループを右クリック → "Add Files to AudioClip" でファイルを追加。

---

### Task 2: AddArticleViewModelの作成とテスト

**Files:**
- Create: `AudioClip/ViewModels/AddArticleViewModel.swift`
- Create: `AudioClipTests/AddArticleViewModelTests.swift`

- [ ] **Step 1: テストファイルを先に作成する（TDD）**

```swift
// AudioClipTests/AddArticleViewModelTests.swift
import XCTest
import SwiftData
@testable import AudioClip

@MainActor
final class AddArticleViewModelTests: XCTestCase {

    func test_canSave_falseWhenTitleIsEmpty_inDirectMode() {
        let vm = AddArticleViewModel()
        vm.inputMode = .direct
        vm.title = ""
        vm.content = "Some content"
        XCTAssertFalse(vm.canSave)
    }

    func test_canSave_falseWhenContentIsEmpty_inDirectMode() {
        let vm = AddArticleViewModel()
        vm.inputMode = .direct
        vm.title = "Test Title"
        vm.content = ""
        XCTAssertFalse(vm.canSave)
    }

    func test_canSave_trueWhenBothFilled_inDirectMode() {
        let vm = AddArticleViewModel()
        vm.inputMode = .direct
        vm.title = "Test Title"
        vm.content = "Test Content"
        XCTAssertTrue(vm.canSave)
    }

    func test_canSave_falseWhenURLIsEmpty_inURLMode() {
        let vm = AddArticleViewModel()
        vm.inputMode = .url
        vm.urlString = ""
        XCTAssertFalse(vm.canSave)
    }

    func test_canSave_falseWhenFetchedTitleIsEmpty_inURLMode() {
        let vm = AddArticleViewModel()
        vm.inputMode = .url
        vm.urlString = "https://example.com"
        vm.title = ""
        vm.content = ""
        XCTAssertFalse(vm.canSave)
    }

    func test_canSave_trueWhenURLFetched() {
        let vm = AddArticleViewModel()
        vm.inputMode = .url
        vm.urlString = "https://example.com"
        vm.title = "Fetched Title"
        vm.content = "Fetched Content"
        XCTAssertTrue(vm.canSave)
    }

    func test_makeArticle_returnsCorrectModel() {
        let vm = AddArticleViewModel()
        vm.inputMode = .direct
        vm.title = "Hello"
        vm.content = "World"
        vm.selectedCategory = "Kids"
        let article = vm.makeArticle()
        XCTAssertEqual(article.title, "Hello")
        XCTAssertEqual(article.content, "World")
        XCTAssertEqual(article.category, "Kids")
        XCTAssertNil(article.url)
        XCTAssertEqual(article.playbackProgress, 0.0)
    }

    func test_makeArticle_includesURL_inURLMode() {
        let vm = AddArticleViewModel()
        vm.inputMode = .url
        vm.urlString = "https://example.com"
        vm.title = "Title"
        vm.content = "Content"
        let article = vm.makeArticle()
        XCTAssertEqual(article.url, "https://example.com")
    }

    func test_reset_clearsAllFields() {
        let vm = AddArticleViewModel()
        vm.title = "Old Title"
        vm.content = "Old Content"
        vm.urlString = "https://old.com"
        vm.reset()
        XCTAssertEqual(vm.title, "")
        XCTAssertEqual(vm.content, "")
        XCTAssertEqual(vm.urlString, "")
        XCTAssertEqual(vm.selectedCategory, "Adult")
    }
}
```

- [ ] **Step 2: テストがコンパイルエラーになることを確認（ViewModelがまだ存在しないため）**

Xcodeで `Cmd+U` を実行 → `AddArticleViewModel` が未定義のためビルドエラーになる。

- [ ] **Step 3: `AddArticleViewModel.swift` を作成する**

```swift
// AudioClip/ViewModels/AddArticleViewModel.swift
import Foundation
import SwiftData

enum ArticleInputMode: String, CaseIterable {
    case url = "URLから追加"
    case direct = "テキストを直接入力"
}

@Observable
@MainActor
final class AddArticleViewModel {
    var inputMode: ArticleInputMode = .url
    var urlString: String = ""
    var title: String = ""
    var content: String = ""
    var selectedCategory: String = "Adult"
    var isFetching: Bool = false
    var fetchError: String? = nil

    var canSave: Bool {
        switch inputMode {
        case .url:
            return !urlString.trimmingCharacters(in: .whitespaces).isEmpty
                && !title.trimmingCharacters(in: .whitespaces).isEmpty
                && !content.trimmingCharacters(in: .whitespaces).isEmpty
        case .direct:
            return !title.trimmingCharacters(in: .whitespaces).isEmpty
                && !content.trimmingCharacters(in: .whitespaces).isEmpty
        }
    }

    func makeArticle() -> Article {
        Article(
            title: title,
            content: content,
            url: inputMode == .url ? urlString : nil,
            category: selectedCategory
        )
    }

    func reset() {
        inputMode = .url
        urlString = ""
        title = ""
        content = ""
        selectedCategory = "Adult"
        isFetching = false
        fetchError = nil
    }
}
```

- [ ] **Step 4: テストを実行して全件パスすることを確認**

```
Cmd+U → 全8テストがグリーンになること
```

- [ ] **Step 5: コミット**

```bash
git add AudioClip/Models/Article.swift \
        AudioClip/ViewModels/AddArticleViewModel.swift \
        AudioClipTests/AddArticleViewModelTests.swift
git commit -m "feat: Article SwiftData model and AddArticleViewModel with validation"
```

---

### Task 3: URLContentFetcherサービスの作成

**Files:**
- Create: `AudioClip/Services/URLContentFetcher.swift`

- [ ] **Step 1: `URLContentFetcher.swift` を作成する（スタブ実装）**

```swift
// AudioClip/Services/URLContentFetcher.swift
import Foundation

struct FetchedContent {
    let title: String
    let content: String
}

enum FetchError: LocalizedError {
    case invalidURL
    case networkError(Error)
    case parsingFailed

    var errorDescription: String? {
        switch self {
        case .invalidURL: return "URLの形式が正しくありません"
        case .networkError(let e): return "ネットワークエラー: \(e.localizedDescription)"
        case .parsingFailed: return "ページの内容を取得できませんでした"
        }
    }
}

struct URLContentFetcher {
    func fetch(from urlString: String) async throws -> FetchedContent {
        guard URL(string: urlString) != nil else {
            throw FetchError.invalidURL
        }
        // TODO: SwiftSoupを使った本文抽出を実装する
        // 現在はスタブ実装：3秒後にサンプルデータを返す
        try await Task.sleep(nanoseconds: 1_500_000_000)
        return FetchedContent(
            title: "（取得されたタイトル）",
            content: "（取得された本文がここに入ります。SwiftSoupを使ってNote等のURLから本文を抽出する処理を追加してください）"
        )
    }
}
```

- [ ] **Step 2: ViewModelにフェッチ呼び出しを追加する**

`AudioClip/ViewModels/AddArticleViewModel.swift` に以下のメソッドを追加する：

```swift
// AddArticleViewModel に追加
private let fetcher = URLContentFetcher()

func fetchContent() async {
    let trimmedURL = urlString.trimmingCharacters(in: .whitespaces)
    guard !trimmedURL.isEmpty else {
        fetchError = "URLを入力してください"
        return
    }
    isFetching = true
    fetchError = nil
    do {
        let result = try await fetcher.fetch(from: trimmedURL)
        title = result.title
        content = result.content
    } catch {
        fetchError = (error as? FetchError)?.errorDescription ?? error.localizedDescription
    }
    isFetching = false
}
```

- [ ] **Step 3: テストが引き続きパスすることを確認**

```
Cmd+U → 全テストがグリーンであること
```

- [ ] **Step 4: コミット**

```bash
git add AudioClip/Services/URLContentFetcher.swift \
        AudioClip/ViewModels/AddArticleViewModel.swift
git commit -m "feat: URLContentFetcher stub and fetchContent action in ViewModel"
```

---

### Task 4: CategoryChipViewコンポーネントの作成

**Files:**
- Create: `AudioClip/Views/Components/CategoryChipView.swift`

- [ ] **Step 1: `CategoryChipView.swift` を作成する**

```swift
// AudioClip/Views/Components/CategoryChipView.swift
import SwiftUI

struct CategoryChipView: View {
    let label: String
    let icon: String
    let isSelected: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Label(label, systemImage: icon)
                .font(.subheadline.weight(.semibold))
                .padding(.horizontal, 16)
                .padding(.vertical, 10)
                .background(isSelected ? Color.accentColor : Color(.systemGray5))
                .foregroundStyle(isSelected ? .white : .primary)
                .clipShape(Capsule())
                .animation(.easeInOut(duration: 0.15), value: isSelected)
        }
        .buttonStyle(.plain)
    }
}

#Preview {
    HStack {
        CategoryChipView(label: "大人", icon: "person.fill", isSelected: true) {}
        CategoryChipView(label: "子供", icon: "figure.child", isSelected: false) {}
    }
    .padding()
}
```

---

### Task 5: AddArticleViewの作成

**Files:**
- Create: `AudioClip/Views/AddArticleView.swift`

- [ ] **Step 1: `AddArticleView.swift` を作成する**

```swift
// AudioClip/Views/AddArticleView.swift
import SwiftUI
import SwiftData

struct AddArticleView: View {
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss

    @State private var viewModel = AddArticleViewModel()

    var body: some View {
        NavigationStack {
            Form {
                inputModeSection
                contentSection
                categorySection
            }
            .navigationTitle("記事を追加")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { toolbarItems }
        }
    }

    // MARK: - Sections

    private var inputModeSection: some View {
        Section {
            Picker("入力方式", selection: $viewModel.inputMode) {
                ForEach(ArticleInputMode.allCases, id: \.self) { mode in
                    Text(mode.rawValue).tag(mode)
                }
            }
            .pickerStyle(.segmented)
            .listRowInsets(EdgeInsets(top: 12, leading: 16, bottom: 12, trailing: 16))
        }
    }

    @ViewBuilder
    private var contentSection: some View {
        if viewModel.inputMode == .url {
            urlModeSection
        } else {
            directModeSection
        }
    }

    private var urlModeSection: some View {
        Section(header: Text("URL")) {
            TextField("https://...", text: $viewModel.urlString)
                .keyboardType(.URL)
                .autocorrectionDisabled()
                .textInputAutocapitalization(.never)

            Button {
                Task { await viewModel.fetchContent() }
            } label: {
                HStack {
                    if viewModel.isFetching {
                        ProgressView()
                            .padding(.trailing, 4)
                    }
                    Text(viewModel.isFetching ? "取得中..." : "内容を取得")
                        .font(.body.weight(.medium))
                }
                .frame(maxWidth: .infinity)
            }
            .disabled(viewModel.urlString.trimmingCharacters(in: .whitespaces).isEmpty || viewModel.isFetching)

            if let error = viewModel.fetchError {
                Text(error)
                    .font(.caption)
                    .foregroundStyle(.red)
            }

            if !viewModel.title.isEmpty || !viewModel.content.isEmpty {
                fetchedPreviewSection
            }
        }
    }

    private var fetchedPreviewSection: some View {
        Section(header: Text("取得結果")) {
            TextField("タイトル", text: $viewModel.title)
                .font(.body.weight(.medium))

            TextField("本文", text: $viewModel.content, axis: .vertical)
                .lineLimit(4...8)
                .font(.subheadline)
                .foregroundStyle(.secondary)
        }
    }

    private var directModeSection: some View {
        Section(header: Text("記事内容")) {
            TextField("タイトルを入力", text: $viewModel.title)
                .font(.body.weight(.medium))

            TextField("本文を入力してください", text: $viewModel.content, axis: .vertical)
                .lineLimit(6...12)
                .font(.subheadline)
        }
    }

    private var categorySection: some View {
        Section(header: Text("カテゴリ")) {
            HStack(spacing: 12) {
                CategoryChipView(
                    label: "大人",
                    icon: "person.fill",
                    isSelected: viewModel.selectedCategory == "Adult"
                ) {
                    viewModel.selectedCategory = "Adult"
                }
                CategoryChipView(
                    label: "子供",
                    icon: "figure.child",
                    isSelected: viewModel.selectedCategory == "Kids"
                ) {
                    viewModel.selectedCategory = "Kids"
                }
            }
            .listRowInsets(EdgeInsets(top: 12, leading: 16, bottom: 12, trailing: 16))
        }
    }

    // MARK: - Toolbar

    @ToolbarContentBuilder
    private var toolbarItems: some ToolbarContent {
        ToolbarItem(placement: .cancellationAction) {
            Button("キャンセル") {
                dismiss()
            }
        }
        ToolbarItem(placement: .confirmationAction) {
            Button("保存") {
                saveArticle()
            }
            .fontWeight(.semibold)
            .disabled(!viewModel.canSave)
        }
    }

    // MARK: - Actions

    private func saveArticle() {
        let article = viewModel.makeArticle()
        context.insert(article)
        do {
            try context.save()
        } catch {
            // TODO: エラーをUIに表示する（AlertやToastで通知）
        }
        dismiss()
    }
}

#Preview {
    AddArticleView()
        .modelContainer(for: Article.self, inMemory: true)
}
```

- [ ] **Step 2: PreviewがXcodeのCanvasで表示されることを確認**

Xcodeで `AddArticleView.swift` を開き、Canvas（Cmd+Option+Return）でPreviewが表示されることを確認する。

- [ ] **Step 3: コミット**

```bash
git add AudioClip/Views/AddArticleView.swift \
        AudioClip/Views/Components/CategoryChipView.swift
git commit -m "feat: AddArticleView with URL/direct input modes and category selection"
```

---

### Task 6: ContentView（記事一覧）とAppエントリーポイントの作成

**Files:**
- Create: `AudioClip/AudioClipApp.swift`
- Create: `AudioClip/Views/ContentView.swift`

- [ ] **Step 1: `ContentView.swift` を作成する**

```swift
// AudioClip/Views/ContentView.swift
import SwiftUI
import SwiftData

struct ContentView: View {
    @Environment(\.modelContext) private var context
    @Query(sort: \Article.createdAt, order: .reverse) private var articles: [Article]
    @State private var showAddArticle = false

    var body: some View {
        NavigationStack {
            Group {
                if articles.isEmpty {
                    emptyState
                } else {
                    articleList
                }
            }
            .navigationTitle("AudioClip")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button {
                        showAddArticle = true
                    } label: {
                        Image(systemName: "plus")
                    }
                }
            }
            .sheet(isPresented: $showAddArticle) {
                AddArticleView()
            }
        }
    }

    private var emptyState: some View {
        VStack(spacing: 16) {
            Image(systemName: "text.word.spacing")
                .font(.system(size: 60))
                .foregroundStyle(.secondary)
            Text("記事がありません")
                .font(.title3.weight(.semibold))
            Text("右上の＋ボタンから記事を追加してください")
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
        }
        .padding()
    }

    private var articleList: some View {
        List(articles) { article in
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text(article.category == "Kids" ? "👦 子供" : "👤 大人")
                        .font(.caption.weight(.medium))
                        .foregroundStyle(.secondary)
                    Spacer()
                    Text(article.createdAt, style: .date)
                        .font(.caption2)
                        .foregroundStyle(.tertiary)
                }
                Text(article.title)
                    .font(.headline)
                    .lineLimit(2)
                Text(article.content)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .lineLimit(2)
            }
            .padding(.vertical, 4)
        }
    }
}

#Preview {
    ContentView()
        .modelContainer(for: Article.self, inMemory: true)
}
```

- [ ] **Step 2: `AudioClipApp.swift` を作成する**

```swift
// AudioClip/AudioClipApp.swift
import SwiftUI
import SwiftData

@main
struct AudioClipApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
        .modelContainer(for: Article.self)
    }
}
```

- [ ] **Step 3: アプリをシミュレータで実行して動作確認する**

Xcodeで `Cmd+R` を実行。以下の操作を確認する：
1. 一覧画面が空の状態で表示される
2. ＋ボタンでAddArticleViewがSheetとして開く
3. 「テキストを直接入力」モードでタイトル・本文を入力し「保存」で一覧に追加される
4. 「URLから追加」モードでURLを入力し「内容を取得」ボタンが動作する（スタブで1.5秒後にサンプルが入る）
5. カテゴリチップの切り替えが機能する

- [ ] **Step 4: コミット**

```bash
git add AudioClip/AudioClipApp.swift \
        AudioClip/Views/ContentView.swift
git commit -m "feat: ContentView article list and app entry point with ModelContainer"
```

---

## Self-Review（スペックカバレッジ確認）

| 要件 | 実装タスク | 状態 |
|---|---|---|
| URLから追加 / テキスト直接入力のPicker | Task 5 `inputModeSection` | ✅ |
| URL入力フィールド | Task 5 `urlModeSection` | ✅ |
| 「内容を取得」ボタン（スタブ） | Task 3, 5 | ✅ |
| タイトル・本文入力フィールド | Task 5 `directModeSection` | ✅ |
| カテゴリ選択（大人/子供） | Task 4, 5 `categorySection` | ✅ |
| 保存・キャンセルボタン | Task 5 `toolbarItems` | ✅ |
| バリデーション（空チェック） | Task 2 `canSave` | ✅ |
| SwiftDataモデル（全フィールド） | Task 1 | ✅ |
| Sheet/NavigationStack内での表示 | Task 6（Sheetで表示） | ✅ |
| キーボード表示時の自動調整 | Task 5（`Form`が自動対応） | ✅ |
| 視認性の高い清潔なデザイン | Task 4, 5（Capsule/Formスタイル） | ✅ |
