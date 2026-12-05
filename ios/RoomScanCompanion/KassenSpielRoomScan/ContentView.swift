import SwiftUI
import RoomPlan

@MainActor
final class AppModel: ObservableObject {
    @Published var pairing: PairingToken?
    @Published var pairInfo: PairInfo?
    @Published var state: RoomScanState = .waiting
    @Published var message = "Öffne den Pairing-QR-Code aus Kassenspiel."
    @Published var showScanner = false
    @Published var pasteText = ""

    func handlePairingURL(_ url: URL) {
        guard let token = PairingToken.parse(url) else {
            message = "Dieser QR-Code gehört nicht zu Kassenspiel RoomScan."
            state = .failed(message)
            return
        }
        connect(token)
    }

    func connectPastedLink() {
        guard let token = PairingToken.parse(pasteText) else {
            message = "Pairing-Link ist ungültig."
            state = .failed(message)
            return
        }
        connect(token)
    }

    private func connect(_ token: PairingToken) {
        pairing = token
        state = .waiting
        message = "Pairing wird geprüft …"
        Task {
            do {
                let info = try await RoomScanAPI.pairInfo(token)
                pairInfo = info
                state = .ready
                message = "Verbunden. Du kannst den echten Raumscan starten."
            } catch {
                state = .failed(error.localizedDescription)
                message = error.localizedDescription
            }
        }
    }

    func startScan() {
        guard let token = pairing else { return }
        guard RoomCaptureSession.isSupported else {
            let text = "Dieses Gerät hat keinen unterstützten LiDAR-Scanner."
            state = .failed(text)
            message = text
            return
        }
        state = .scanning
        message = "RoomPlan startet …"
        Task {
            do {
                try await RoomScanAPI.markScanning(token)
                showScanner = true
            } catch {
                state = .failed(error.localizedDescription)
                message = error.localizedDescription
            }
        }
    }

    func cancelScanView() {
        showScanner = false
        state = .ready
        message = "Scan abgebrochen. Du kannst neu starten."
    }

    func finish(room: CapturedRoom) async {
        guard let token = pairing else { return }
        state = .processing
        message = "Wände, Türen, Tische und Raumpositionen werden berechnet …"
        let payload = RoomPlanMapper.payload(from: room)
        state = .uploading
        message = "Grundriss wird an Kassenspiel übertragen …"
        do {
            try await RoomScanAPI.upload(payload, token: token)
            showScanner = false
            state = .done
            message = "Fertig. Der echte Raumplan wurde an Kassenspiel gesendet."
        } catch {
            showScanner = false
            state = .failed(error.localizedDescription)
            message = error.localizedDescription
        }
    }

    func reset() {
        pairing = nil
        pairInfo = nil
        state = .waiting
        message = "Öffne den Pairing-QR-Code aus Kassenspiel."
        pasteText = ""
        showScanner = false
    }
}

struct ContentView: View {
    @EnvironmentObject private var model: AppModel

    var body: some View {
        NavigationStack {
            VStack(spacing: 20) {
                Spacer()

                Image(systemName: RoomCaptureSession.isSupported ? "viewfinder.circle.fill" : "iphone.slash")
                    .font(.system(size: 66))
                    .foregroundStyle(RoomCaptureSession.isSupported ? .green : .orange)

                Text("KassenSpiel RoomScan")
                    .font(.largeTitle.bold())

                if let info = model.pairInfo, let token = model.pairing {
                    VStack(spacing: 5) {
                        Text(info.companyName).font(.headline)
                        Text(info.storeName).foregroundStyle(.secondary)
                        if !token.code.isEmpty {
                            Text("Pairing \(token.code)")
                                .font(.caption.monospaced().weight(.bold))
                                .foregroundStyle(.secondary)
                        }
                    }
                }

                Text(model.message)
                    .multilineTextAlignment(.center)
                    .foregroundStyle(.secondary)
                    .padding(.horizontal)

                if model.pairing == nil {
                    VStack(spacing: 10) {
                        Text("Scanne in Kassenspiel den QR-Code mit der normalen iPhone-Kamera. Die App öffnet sich automatisch.")
                            .font(.footnote)
                            .multilineTextAlignment(.center)
                            .foregroundStyle(.secondary)

                        TextField("Oder Pairing-Link einfügen", text: $model.pasteText, axis: .vertical)
                            .textFieldStyle(.roundedBorder)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()

                        Button("Pairing-Link verbinden") {
                            model.connectPastedLink()
                        }
                        .buttonStyle(.bordered)
                        .disabled(model.pasteText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                    }
                    .padding()
                    .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 18))
                } else if model.state == .ready {
                    Button {
                        model.startScan()
                    } label: {
                        Label("Raumscan starten", systemImage: "camera.viewfinder")
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(.green)
                } else if model.state == .done {
                    VStack(spacing: 12) {
                        Label("Übertragen", systemImage: "checkmark.circle.fill")
                            .font(.title2.bold())
                            .foregroundStyle(.green)
                        Button("Neuen Scan verbinden") { model.reset() }
                            .buttonStyle(.bordered)
                    }
                } else if case .failed = model.state {
                    Button("Neu versuchen") { model.reset() }
                        .buttonStyle(.bordered)
                } else {
                    ProgressView()
                }

                if !RoomCaptureSession.isSupported {
                    Text("Für den echten Scan ist ein Gerät nötig, bei dem RoomCaptureSession.isSupported = true ist – also ein iPhone/iPad mit LiDAR.")
                        .font(.caption)
                        .multilineTextAlignment(.center)
                        .foregroundStyle(.secondary)
                }

                Spacer()
            }
            .padding(24)
            .fullScreenCover(isPresented: $model.showScanner) {
                RoomCaptureScreen()
                    .environmentObject(model)
            }
        }
    }
}
