import SwiftUI

// MARK: - watchOS Warm Editorial OLED Palette & Bilingual Helpers

public enum WatchTheme {
    // Rich dark-OLED surfaces paired with PawPulse warm accents
    public static let deepPine = Color(red: 0.118, green: 0.227, blue: 0.184)      // #1E3A2F
    public static let pineNight = Color(red: 0.067, green: 0.129, blue: 0.106)     // #11211B
    public static let pineSurface = Color(red: 0.133, green: 0.208, blue: 0.176)   // #22352D
    public static let cardSurface = Color.white.opacity(0.10)
    public static let terracotta = Color(red: 0.878, green: 0.353, blue: 0.247)    // #E05A3F
    public static let warmAmber = Color(red: 0.949, green: 0.663, blue: 0.231)     // #F2A93B
    public static let calmGreen = Color(red: 0.235, green: 0.678, blue: 0.459)     // #3CAD75 (OLED pop)
    public static let softSage = Color(red: 0.722, green: 0.855, blue: 0.773)      // #B8DAC5
    public static let skyWater = Color(red: 0.243, green: 0.675, blue: 0.898)      // #3EACE5
    public static let twilightPlum = Color(red: 0.569, green: 0.494, blue: 0.859)  // #917EDB
    public static let codeRed = Color(red: 0.918, green: 0.298, blue: 0.251)       // #EA4C40
    public static let oatmealText = Color(red: 0.980, green: 0.965, blue: 0.941)   // #FAF6F0

    public static func color(for kind: WatchStatKind) -> Color {
        switch kind {
        case .exercise: return terracotta
        case .nutrition: return warmAmber
        case .hydration: return skyWater
        case .pottyOrLitter: return calmGreen
        case .rest: return twilightPlum
        }
    }

    public static func color(hex: String, fallback: Color = terracotta) -> Color {
        let cleaned = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        guard cleaned.count == 6, let value = UInt64(cleaned, radix: 16) else {
            return fallback
        }
        let r = Double((value >> 16) & 0xFF) / 255.0
        let g = Double((value >> 8) & 0xFF) / 255.0
        let b = Double(value & 0xFF) / 255.0
        return Color(red: r, green: g, blue: b)
    }

    public static func formatTimer(_ totalSeconds: Int) -> String {
        let safe = max(0, totalSeconds)
        let hours = safe / 3600
        let minutes = (safe % 3600) / 60
        let seconds = safe % 60
        if hours > 0 {
            return String(format: "%d:%02d:%02d", hours, minutes, seconds)
        }
        return String(format: "%02d:%02d", minutes, seconds)
    }

    public static func vaccineBadgeText(title: String, dueDays: Int, isTR: Bool) -> String {
        if dueDays < 0 {
            let overdue = abs(dueDays)
            return isTR ? "\(title) • \(overdue)g gecikti" : "\(title) • \(overdue)d overdue"
        }
        if dueDays == 0 {
            return isTR ? "\(title) • Bugün!" : "\(title) • Today!"
        }
        return isTR ? "\(title) • \(dueDays)g kaldı" : "\(title) • in \(dueDays)d"
    }
}
