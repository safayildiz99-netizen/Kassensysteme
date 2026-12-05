# KassenSpiel RoomScan Companion

Native iOS/iPadOS companion for the Kassenspiel Restaurant RoomScan workflow.

## What it does
1. Kassenspiel web app creates a short-lived pairing QR.
2. Scan that QR with the iPhone/iPad Camera app.
3. The custom URL scheme opens **KassenSpiel RoomScan**.
4. The app verifies the pairing with Supabase.
5. On a LiDAR-capable device it starts Apple **RoomPlan** / `RoomCaptureView`.
6. The user walks/turns through the room and scans all walls and furniture.
7. RoomPlan returns measured transforms/dimensions for walls, doors and objects.
8. The app maps detected tables, kitchen area, likely counter and entrance into the Kassenspiel 2D floor plan.
9. The result is uploaded to the short-lived pairing session and the web POS imports it automatically.

## Requirements
- iOS / iPadOS 17+
- A device where `RoomCaptureSession.isSupported == true` (LiDAR)
- Camera permission
- Xcode with the iOS SDK

## Build
This folder contains an **XcodeGen** `project.yml`.

```bash
brew install xcodegen
cd ios/RoomScanCompanion
xcodegen generate
open KassenSpielRoomScan.xcodeproj
```

Choose your Apple Development Team, connect the LiDAR iPhone/iPad, and Run.

For TestFlight/App Store distribution, use the same project and configure your signing/team normally.

## URL scheme
`kassenspielroomscan://pair?...`

The web app generates the full one-time URL. The secret expires after 15 minutes and is only accepted for the corresponding RoomScan session.

## Important
RoomPlan recognizes geometry and furniture categories. Exact semantic labels such as "Theke" can depend on what RoomPlan classifies in the physical room. The transferred geometry/positions are measured; all generated restaurant elements remain editable in Kassenspiel after import.
