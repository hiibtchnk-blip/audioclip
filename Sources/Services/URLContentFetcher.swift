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
        case .invalidURL:       return "URLの形式が正しくありません"
        case .networkError(let e): return "ネットワークエラー: \(e.localizedDescription)"
        case .parsingFailed:    return "ページの内容を取得できませんでした"
        }
    }
}

struct URLContentFetcher {
    func fetch(from urlString: String) async throws -> FetchedContent {
        guard URL(string: urlString) != nil else {
            throw FetchError.invalidURL
        }
        // TODO: SwiftSoupを使った本文抽出に置き換える
        try await Task.sleep(nanoseconds: 1_500_000_000)
        return FetchedContent(
            title: "（取得されたタイトル）",
            content: "ここに取得された本文が入ります。後でSwiftSoupを使ってNoteなどのURLから本文を抽出する処理を追加します。"
        )
    }
}
