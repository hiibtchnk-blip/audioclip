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
