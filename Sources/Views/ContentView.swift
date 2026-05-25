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
                            .font(.title3.weight(.semibold))
                    }
                }
            }
            .sheet(isPresented: $showAddArticle) {
                AddArticleView()
            }
        }
    }

    private var emptyState: some View {
        VStack(spacing: 20) {
            Image(systemName: "headphones.circle")
                .font(.system(size: 72))
                .foregroundStyle(.tint)
            Text("記事がありません")
                .font(.title2.weight(.semibold))
            Text("右上の＋ボタンから\nURLまたはテキストで記事を追加してください")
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
                    Label(
                        article.category == "Kids" ? "子供" : "大人",
                        systemImage: article.category == "Kids" ? "figure.child" : "person.fill"
                    )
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

                ProgressView(value: article.playbackProgress)
                    .tint(.accentColor)
            }
            .padding(.vertical, 4)
        }
    }
}
