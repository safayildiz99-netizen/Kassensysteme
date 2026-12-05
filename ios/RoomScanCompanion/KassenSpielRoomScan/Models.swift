import Foundation

struct PairingToken: Equatable {
    let id: String
    let secret: String
    let code: String

    static func parse(_ url: URL) -> PairingToken? {
        guard url.scheme?.lowercased() == "kassenspielroomscan" else { return nil }
        guard url.host?.lowercased() == "pair" else { return nil }
        let components = URLComponents(url: url, resolvingAgainstBaseURL: false)
        let values = Dictionary(uniqueKeysWithValues: (components?.queryItems ?? []).map { ($0.name, $0.value ?? "") })
        guard let id = values["id"], !id.isEmpty,
              let secret = values["secret"], !secret.isEmpty else { return nil }
        return PairingToken(id: id, secret: secret, code: values["code"] ?? "")
    }

    static func parse(_ text: String) -> PairingToken? {
        guard let url = URL(string: text.trimmingCharacters(in: .whitespacesAndNewlines)) else { return nil }
        return parse(url)
    }
}

struct PairInfo {
    let companyName: String
    let storeName: String
    let expiresAt: Double
}

enum RoomScanState: Equatable {
    case waiting
    case ready
    case scanning
    case processing
    case uploading
    case done
    case failed(String)
}
