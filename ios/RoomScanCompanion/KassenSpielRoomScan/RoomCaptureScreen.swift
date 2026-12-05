import SwiftUI
import RoomPlan

@MainActor
final class RoomScanController: NSObject, ObservableObject, RoomCaptureViewDelegate {
    let captureView = RoomCaptureView(frame: .zero)
    private let configuration = RoomCaptureSession.Configuration()

    @Published var isScanning = false
    @Published var statusText = "Bereit"
    @Published var errorText: String?

    var onFinished: ((CapturedRoom) -> Void)?

    override init() {
        super.init()
        captureView.delegate = self
        captureView.isModelEnabled = true
    }

    func start() {
        guard RoomCaptureSession.isSupported else {
            errorText = "Dieses Gerät unterstützt Apple RoomPlan nicht. Ein iPhone/iPad mit LiDAR-Scanner ist erforderlich."
            return
        }
        errorText = nil
        statusText = "Scanne langsam alle Wände und Möbel."
        isScanning = true
        captureView.captureSession.run(configuration: configuration)
    }

    func stop() {
        guard isScanning else { return }
        statusText = "Scan wird verarbeitet …"
        isScanning = false
        captureView.captureSession.stop()
    }

    func captureView(shouldPresent roomDataForProcessing: CapturedRoomData, error: Error?) -> Bool {
        if let error {
            errorText = error.localizedDescription
        }
        statusText = "RoomPlan berechnet den fertigen Raum …"
        return true
    }

    func captureView(didPresent processedResult: CapturedRoom, error: Error?) {
        if let error {
            errorText = error.localizedDescription
            return
        }
        statusText = "Raum erkannt."
        onFinished?(processedResult)
    }
}

struct RoomCaptureRepresentable: UIViewRepresentable {
    @ObservedObject var controller: RoomScanController

    func makeUIView(context: Context) -> RoomCaptureView {
        controller.captureView
    }

    func updateUIView(_ uiView: RoomCaptureView, context: Context) {}
}

struct RoomCaptureScreen: View {
    @EnvironmentObject private var model: AppModel
    @StateObject private var controller = RoomScanController()

    var body: some View {
        ZStack(alignment: .bottom) {
            RoomCaptureRepresentable(controller: controller)
                .ignoresSafeArea()

            VStack(spacing: 10) {
                if let error = controller.errorText {
                    Text(error)
                        .font(.footnote.weight(.semibold))
                        .foregroundStyle(.white)
                        .padding(10)
                        .background(.red.opacity(0.9), in: RoundedRectangle(cornerRadius: 12))
                } else {
                    Text(controller.statusText)
                        .font(.footnote.weight(.semibold))
                        .foregroundStyle(.white)
                        .padding(10)
                        .background(.black.opacity(0.62), in: RoundedRectangle(cornerRadius: 12))
                }

                HStack(spacing: 12) {
                    Button("Abbrechen") {
                        controller.captureView.captureSession.stop()
                        model.cancelScanView()
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(.gray)

                    Button(controller.isScanning ? "Scan beenden" : "Verarbeiten …") {
                        controller.stop()
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(.green)
                    .disabled(!controller.isScanning)
                }
            }
            .padding(.bottom, 28)
        }
        .onAppear {
            controller.onFinished = { room in
                Task { await model.finish(room: room) }
            }
            controller.start()
        }
    }
}
