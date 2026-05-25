import Foundation
import Observation

enum ArticleInputMode: String, CaseIterable {
    case url    = "URLから追加"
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

    private let fetcher = URLContentFetcher()

    var canSave: Bool {
        let hasTitle   = !title.trimmingCharacters(in: .whitespaces).isEmpty
        let hasContent = !content.trimmingCharacters(in: .whitespaces).isEmpty
        let hasURL     = !urlString.trimmingCharacters(in: .whitespaces).isEmpty
        switch inputMode {
        case .url:    return hasURL && hasTitle && hasContent
        case .direct: return hasTitle && hasContent
        }
    }

    func fetchContent() async {
        let trimmed = urlString.trimmingCharacters(in: .whitespaces)
        guard !trimmed.isEmpty else {
            fetchError = "URLを入力してください"
            return
        }
        isFetching = true
        fetchError = nil
        do {
            let result = try await fetcher.fetch(from: trimmed)
            title   = result.title
            content = result.content
        } catch {
            fetchError = (error as? FetchError)?.errorDescription ?? error.localizedDescription
        }
        isFetching = false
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
