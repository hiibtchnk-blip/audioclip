import Foundation
import SwiftData

@Model
final class Article {
    var id: UUID
    var title: String
    var content: String
    var url: String?
    var category: String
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
