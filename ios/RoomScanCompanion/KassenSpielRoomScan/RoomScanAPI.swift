import Foundation

enum RoomScanAPI {
    static let endpoint = URL(string: "https://uadlijkvzghxkwqgovmd.supabase.co/functions/v1/kassenspiel-roomscan")!
    static let publishableKey = "sb_publishable_NR3a_qXX01JWHXDpXn1ftw_AD45VMze"

    static func pairInfo(_ token: PairingToken) async throws -> PairInfo {
        let json = try await request([
            "action": "pair_info",
            "id": token.id,
            "secret": token.secret
        ])
        return PairInfo(
            companyName: json["companyName"] as? String ?? "Firma",
            storeName: json["storeName"] as? String ?? "Restaurant",
            expiresAt: (json["expiresAt"] as? NSNumber)?.doubleValue ?? 0
        )
    }

    static func markScanning(_ token: PairingToken) async throws {
        _ = try await request([
            "action": "mark_scanning",
            "id": token.id,
            "secret": token.secret
        ])
    }

    static func upload(_ payload: [String: Any], token: PairingToken) async throws {
        _ = try await request([
            "action": "upload_result",
            "id": token.id,
            "secret": token.secret,
            "result": payload
        ])
    }

    private static func request(_ body: [String: Any]) async throws -> [String: Any] {
        var request = URLRequest(url: endpoint)
        request.httpMethod = "POST"
        request.timeoutInterval = 30
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(publishableKey, forHTTPHeaderField: "apikey")
        request.httpBody = try JSONSerialization.data(withJSONObject: body)

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse else {
            throw URLError(.badServerResponse)
        }
        let object = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] ?? [:]
        if !(200..<300).contains(http.statusCode) || (object["ok"] as? Bool) == false {
            throw NSError(
                domain: "KassenSpielRoomScan",
                code: http.statusCode,
                userInfo: [NSLocalizedDescriptionKey: object["error"] as? String ?? "Serverfehler (\(http.statusCode))"]
            )
        }
        return object
    }
}
