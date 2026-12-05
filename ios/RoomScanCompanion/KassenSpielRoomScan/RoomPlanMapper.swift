import Foundation
import RoomPlan
import simd
import UIKit

enum RoomPlanMapper {
    private struct Bounds {
        var minX: Float = .greatestFiniteMagnitude
        var maxX: Float = -.greatestFiniteMagnitude
        var minZ: Float = .greatestFiniteMagnitude
        var maxZ: Float = -.greatestFiniteMagnitude

        mutating func include(x: Float, z: Float, radius: Float = 0) {
            minX = min(minX, x - radius)
            maxX = max(maxX, x + radius)
            minZ = min(minZ, z - radius)
            maxZ = max(maxZ, z + radius)
        }

        var valid: Bool {
            minX.isFinite && maxX.isFinite && minZ.isFinite && maxZ.isFinite && maxX > minX && maxZ > minZ
        }
    }

    static func payload(from room: CapturedRoom) -> [String: Any] {
        var bounds = Bounds()

        for surface in room.walls + room.doors + room.openings + room.windows {
            let p = position(surface.transform)
            bounds.include(x: p.x, z: p.z, radius: max(surface.dimensions.x, 0.2) / 2)
        }
        for object in room.objects {
            let p = position(object.transform)
            bounds.include(x: p.x, z: p.z, radius: max(max(object.dimensions.x, object.dimensions.z), 0.2) / 2)
        }
        for section in room.sections {
            bounds.include(x: section.center.x, z: section.center.z, radius: 1)
        }

        if !bounds.valid {
            bounds.minX = -3
            bounds.maxX = 3
            bounds.minZ = -2.5
            bounds.maxZ = 2.5
        }

        let roomWidthMeters = max(1, bounds.maxX - bounds.minX)
        let roomDepthMeters = max(1, bounds.maxZ - bounds.minZ)
        let maxDimension = max(roomWidthMeters, roomDepthMeters)
        let scale = min(120, max(45, 1400 / maxDimension))
        let padding: Float = 60
        let canvasWidth = max(600, roomWidthMeters * scale + padding * 2)
        let canvasHeight = max(450, roomDepthMeters * scale + padding * 2)

        func pxX(_ worldX: Float) -> Double {
            Double((worldX - bounds.minX) * scale + padding)
        }
        func pxY(_ worldZ: Float) -> Double {
            Double((worldZ - bounds.minZ) * scale + padding)
        }
        func px(_ meters: Float, minimum: Float = 20) -> Double {
            Double(max(minimum, meters * scale))
        }

        var surfaces: [[String: Any]] = []
        func appendSurface(_ surface: CapturedRoom.Surface, kind: String) {
            let p = position(surface.transform)
            surfaces.append([
                "id": surface.identifier.uuidString,
                "kind": kind,
                "x": pxX(p.x),
                "y": pxY(p.z),
                "length": px(max(surface.dimensions.x, 0.1), minimum: 8),
                "rotation": Double(-yawDegrees(surface.transform)),
                "confidence": confidenceName(surface.confidence)
            ])
        }
        room.walls.forEach { appendSurface($0, kind: "wall") }
        room.doors.forEach { appendSurface($0, kind: "door") }
        room.windows.forEach { appendSurface($0, kind: "window") }
        room.openings.forEach { appendSurface($0, kind: "opening") }

        let tableObjects = room.objects.filter { $0.category == .table }.sorted {
            let a = position($0.transform), b = position($1.transform)
            if abs(a.z - b.z) > 0.25 { return a.z < b.z }
            return a.x < b.x
        }

        var elements: [[String: Any]] = []
        for (index, object) in tableObjects.enumerated() {
            let p = position(object.transform)
            let width = px(max(object.dimensions.x, 0.45), minimum: 52)
            let depth = px(max(object.dimensions.z, 0.45), minimum: 52)
            let shape = tableShape(object)
            elements.append([
                "id": object.identifier.uuidString,
                "type": "table",
                "x": pxX(p.x) - width / 2,
                "y": pxY(p.z) - depth / 2,
                "w": width,
                "h": depth,
                "label": "Tisch \(index + 1)",
                "number": "\(index + 1)",
                "serviceMode": "all",
                "shape": shape,
                "rotation": Double(-yawDegrees(object.transform)),
                "confidence": confidenceName(object.confidence),
                "sourceCategory": "table"
            ])
        }

        let kitchenSections = room.sections.filter { $0.label == .kitchen }
        var inferredKitchenCenter: SIMD3<Float>? = kitchenSections.first?.center
        if inferredKitchenCenter == nil {
            let kitchenObjects = room.objects.filter {
                switch $0.category {
                case .stove, .oven, .sink, .refrigerator, .dishwasher:
                    return true
                default:
                    return false
                }
            }
            if !kitchenObjects.isEmpty {
                let sum = kitchenObjects.reduce(SIMD3<Float>(repeating: 0)) { $0 + position($1.transform) }
                inferredKitchenCenter = sum / Float(kitchenObjects.count)
            }
        }
        if let center = inferredKitchenCenter {
            let w = px(2.2, minimum: 150)
            let h = px(1.5, minimum: 110)
            elements.append([
                "id": "roomplan-kitchen",
                "type": "kitchen",
                "x": pxX(center.x) - w / 2,
                "y": pxY(center.z) - h / 2,
                "w": w,
                "h": h,
                "label": "Küche",
                "shape": "rect",
                "rotation": 0,
                "confidence": kitchenSections.isEmpty ? "medium" : "high",
                "sourceCategory": kitchenSections.isEmpty ? "kitchen-appliances" : "section-kitchen"
            ])
        }

        let storageCandidates = room.objects.filter { $0.category == .storage && max($0.dimensions.x, $0.dimensions.z) >= 1.0 }
        let counterObject: CapturedRoom.Object? = {
            guard !storageCandidates.isEmpty else { return nil }
            if let kitchen = inferredKitchenCenter {
                return storageCandidates.min {
                    simd_distance(position($0.transform), kitchen) < simd_distance(position($1.transform), kitchen)
                }
            }
            return storageCandidates.max { max($0.dimensions.x, $0.dimensions.z) < max($1.dimensions.x, $1.dimensions.z) }
        }()
        if let object = counterObject {
            let p = position(object.transform)
            let w = px(max(object.dimensions.x, 0.8), minimum: 90)
            let h = px(max(object.dimensions.z, 0.45), minimum: 55)
            elements.append([
                "id": "roomplan-counter-\(object.identifier.uuidString)",
                "type": "counter",
                "x": pxX(p.x) - w / 2,
                "y": pxY(p.z) - h / 2,
                "w": w,
                "h": h,
                "label": "Theke",
                "shape": "rect",
                "rotation": Double(-yawDegrees(object.transform)),
                "confidence": confidenceName(object.confidence),
                "sourceCategory": "storage"
            ])
        }

        let entranceSurface = (room.doors + room.openings).max { $0.dimensions.x < $1.dimensions.x }
        if let door = entranceSurface {
            let p = position(door.transform)
            let w = px(max(door.dimensions.x, 0.8), minimum: 80)
            let h = 45.0
            elements.append([
                "id": "roomplan-entrance-\(door.identifier.uuidString)",
                "type": "entrance",
                "x": pxX(p.x) - w / 2,
                "y": pxY(p.z) - h / 2,
                "w": w,
                "h": h,
                "label": "Eingang",
                "shape": "rect",
                "rotation": Double(-yawDegrees(door.transform)),
                "confidence": confidenceName(door.confidence),
                "sourceCategory": room.doors.contains(where: { $0.identifier == door.identifier }) ? "door" : "opening"
            ])
        }

        let objectSummary: [[String: Any]] = room.objects.map { object in
            let p = position(object.transform)
            return [
                "id": object.identifier.uuidString,
                "category": objectCategoryName(object.category),
                "xMeters": Double(p.x),
                "yMeters": Double(p.y),
                "zMeters": Double(p.z),
                "widthMeters": Double(object.dimensions.x),
                "heightMeters": Double(object.dimensions.y),
                "depthMeters": Double(object.dimensions.z),
                "rotation": Double(-yawDegrees(object.transform)),
                "confidence": confidenceName(object.confidence)
            ]
        }

        let sectionSummary: [[String: Any]] = room.sections.map { section in
            [
                "label": sectionName(section.label),
                "xMeters": Double(section.center.x),
                "zMeters": Double(section.center.z),
                "story": section.story
            ]
        }

        return [
            "source": "apple-roomplan",
            "capturedAt": Int64(Date().timeIntervalSince1970 * 1000),
            "device": [
                "model": UIDevice.current.model,
                "systemName": UIDevice.current.systemName,
                "systemVersion": UIDevice.current.systemVersion
            ],
            "layout": [
                "width": Double(canvasWidth),
                "height": Double(canvasHeight),
                "mode": "roomplan",
                "roomMeters": [
                    "width": Double(roomWidthMeters),
                    "depth": Double(roomDepthMeters)
                ],
                "surfaces": surfaces,
                "elements": elements
            ],
            "summary": [
                "walls": room.walls.count,
                "doors": room.doors.count,
                "openings": room.openings.count,
                "windows": room.windows.count,
                "objects": objectSummary,
                "sections": sectionSummary
            ]
        ]
    }

    private static func position(_ transform: simd_float4x4) -> SIMD3<Float> {
        SIMD3(transform.columns.3.x, transform.columns.3.y, transform.columns.3.z)
    }

    private static func yawDegrees(_ transform: simd_float4x4) -> Float {
        atan2(transform.columns.0.z, transform.columns.0.x) * 180 / .pi
    }

    private static func confidenceName(_ value: CapturedRoom.Confidence) -> String {
        switch value {
        case .high: return "high"
        case .medium: return "medium"
        case .low: return "low"
        @unknown default: return "unknown"
        }
    }

    private static func tableShape(_ object: CapturedRoom.Object) -> String {
        if #available(iOS 17.0, *) {
            for attribute in object.attributes {
                if let shape = attribute as? TableShapeType {
                    switch shape {
                    case .circularElliptic: return "round"
                    case .rectangular, .lShaped, .unidentified: return "rect"
                    @unknown default: return "rect"
                    }
                }
            }
        }
        let a = max(object.dimensions.x, 0.01)
        let b = max(object.dimensions.z, 0.01)
        let ratio = max(a, b) / min(a, b)
        return ratio < 1.22 ? "round" : "rect"
    }

    private static func objectCategoryName(_ category: CapturedRoom.Object.Category) -> String {
        switch category {
        case .bathtub: return "bathtub"
        case .bed: return "bed"
        case .chair: return "chair"
        case .dishwasher: return "dishwasher"
        case .fireplace: return "fireplace"
        case .oven: return "oven"
        case .refrigerator: return "refrigerator"
        case .sink: return "sink"
        case .sofa: return "sofa"
        case .stairs: return "stairs"
        case .storage: return "storage"
        case .stove: return "stove"
        case .table: return "table"
        case .television: return "television"
        case .toilet: return "toilet"
        case .washerDryer: return "washerDryer"
        @unknown default: return "unknown"
        }
    }

    private static func sectionName(_ label: CapturedRoom.Section.Label) -> String {
        switch label {
        case .livingRoom: return "livingRoom"
        case .kitchen: return "kitchen"
        case .diningRoom: return "diningRoom"
        case .bedroom: return "bedroom"
        case .bathroom: return "bathroom"
        case .unidentified: return "unidentified"
        @unknown default: return "unknown"
        }
    }
}
