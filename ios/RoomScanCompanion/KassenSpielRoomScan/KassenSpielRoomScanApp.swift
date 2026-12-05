import SwiftUI

@main
struct KassenSpielRoomScanApp: App {
    @StateObject private var model = AppModel()

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(model)
                .onOpenURL { url in
                    model.handlePairingURL(url)
                }
        }
    }
}
