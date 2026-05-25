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
                    Spacer()
                    if viewModel.isFetching {
                        ProgressView()
                            .padding(.trailing, 6)
                    }
                    Text(viewModel.isFetching ? "取得中..." : "内容を取得")
                        .font(.body.weight(.medium))
                    Spacer()
                }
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
        Section(header: Text("取得結果（編集できます）")) {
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
                ) { viewModel.selectedCategory = "Adult" }

                CategoryChipView(
                    label: "子供",
                    icon: "figure.child",
                    isSelected: viewModel.selectedCategory == "Kids"
                ) { viewModel.selectedCategory = "Kids" }
            }
            .listRowInsets(EdgeInsets(top: 12, leading: 16, bottom: 12, trailing: 16))
        }
    }

    // MARK: - Toolbar

    @ToolbarContentBuilder
    private var toolbarItems: some ToolbarContent {
        ToolbarItem(placement: .cancellationAction) {
            Button("キャンセル") { dismiss() }
        }
        ToolbarItem(placement: .confirmationAction) {
            Button("保存") { saveArticle() }
                .fontWeight(.semibold)
                .disabled(!viewModel.canSave)
        }
    }

    // MARK: - Actions

    private func saveArticle() {
        let article = viewModel.makeArticle()
        context.insert(article)
        dismiss()
    }
}
