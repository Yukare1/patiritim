import Foundation

public enum MathUtils {
    public static let minuteSeconds: TimeInterval = 60
    public static let hourSeconds: TimeInterval = 3600
    public static let daySeconds: TimeInterval = 86_400
    public static let weekSeconds: TimeInterval = 7 * 86_400

    private static let inviteAlphabet = Array("ABCDEFGHJKLMNPQRSTUVWXYZ23456789")

    public static func clamp<T: Comparable>(_ value: T, min minVal: T, max maxVal: T) -> T {
        Swift.min(maxVal, Swift.max(minVal, value))
    }

    public static func roundTo(_ value: Double, decimals: Int = 1) -> Double {
        let factor = pow(10.0, Double(decimals))
        return (value * factor).rounded() / factor
    }

    public static func interpolateCurve(_ points: [(Double, Double)], x: Double) -> Double {
        guard let first = points.first, let last = points.last else { return 0 }
        if x <= first.0 { return first.1 }
        if x >= last.0 { return last.1 }

        for i in 0..<(points.count - 1) {
            let (x0, y0) = points[i]
            let (x1, y1) = points[i + 1]
            if x >= x0 && x <= x1 {
                let span = x1 - x0
                if span <= 0 { return y0 }
                let ratio = (x - x0) / span
                return y0 + (y1 - y0) * ratio
            }
        }
        return last.1
    }

    private static func makeIsoFormatter() -> DateFormatter {
        let formatter = DateFormatter()
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = .current
        formatter.calendar = cal
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter
    }

    public static func toIsoDate(_ date: Date) -> String {
        makeIsoFormatter().string(from: date)
    }

    public static func parseIsoDate(_ iso: String) -> Date? {
        makeIsoFormatter().date(from: iso)
    }

    public static func addDaysToIso(_ dateIso: String, days: Int) -> String {
        let base = parseIsoDate(dateIso) ?? Calendar.current.startOfDay(for: Date())
        let target = Calendar.current.date(byAdding: .day, value: days, to: base)
            ?? base.addingTimeInterval(Double(days) * daySeconds)
        return toIsoDate(target)
    }

    public static func daysBetweenIso(from startIso: String, to endIso: String) -> Int {
        guard let start = parseIsoDate(startIso), let end = parseIsoDate(endIso) else { return 0 }
        return Calendar.current.dateComponents([.day], from: start, to: end).day ?? 0
    }

    public static func getAgeInWeeks(birthDateIso: String, now: Date = Date()) -> Double {
        guard let birth = parseIsoDate(birthDateIso) else { return 12 }
        let diff = max(0, now.timeIntervalSince(birth))
        let weeks = diff / weekSeconds
        return max(6.0, roundTo(weeks, decimals: 1))
    }

    public static func getMinutesOfDay(_ date: Date) -> Int {
        let comps = Calendar.current.dateComponents([.hour, .minute], from: date)
        return (comps.hour ?? 0) * 60 + (comps.minute ?? 0)
    }

    public static func formatMinutesToTime(_ minutesFromMidnight: Int, use12Hour: Bool = false) -> String {
        let normalized = ((minutesFromMidnight % 1440) + 1440) % 1440
        let hours24 = normalized / 60
        let mins = normalized % 60
        let minStr = String(format: "%02d", mins)

        if !use12Hour {
            return String(format: "%02d:%@", hours24, minStr)
        }
        let period = hours24 >= 12 ? "PM" : "AM"
        let hours12 = hours24 % 12 == 0 ? 12 : hours24 % 12
        return "\(hours12):\(minStr) \(period)"
    }

    public static func formatCountdownSeconds(_ totalSeconds: Int) -> String {
        let clamped = max(0, totalSeconds)
        let hours = clamped / 3600
        let mins = (clamped % 3600) / 60
        let secs = clamped % 60
        if hours > 0 {
            return String(format: "%d:%02d:%02d", hours, mins, secs)
        }
        return String(format: "%02d:%02d", mins, secs)
    }

    public static func formatDurationMinutes(_ minutes: Int, locale: AppLocale) -> String {
        let rounded = abs(minutes)
        let hours = rounded / 60
        let mins = rounded % 60
        if locale == .tr {
            if hours == 0 { return "\(mins) dk" }
            if mins == 0 { return "\(hours) sa" }
            return "\(hours) sa \(mins) dk"
        }
        if hours == 0 { return "\(mins)m" }
        if mins == 0 { return "\(hours)h" }
        return "\(hours)h \(mins)m"
    }

    public static func generateInviteCode(seed: UInt32? = nil) -> String {
        var state = seed ?? UInt32.random(in: 1...UInt32.max)
        var result = ""
        for _ in 0..<6 {
            if seed != nil {
                state = state &* 1664525 &+ 1013904223
                let idx = Int(state % UInt32(inviteAlphabet.count))
                result.append(inviteAlphabet[idx])
            } else {
                let idx = Int.random(in: 0..<inviteAlphabet.count)
                result.append(inviteAlphabet[idx])
            }
        }
        return result
    }

    public static func isValidInviteCode(_ code: String) -> Bool {
        let cleaned = code.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
        guard cleaned.count == 6 else { return false }
        return cleaned.allSatisfy { inviteAlphabet.contains($0) }
    }

    public static func normalizeText(_ text: String) -> String {
        let lower = text
            .replacingOccurrences(of: "İ", with: "i")
            .replacingOccurrences(of: "I", with: "i")
            .lowercased()
            .replacingOccurrences(of: "ı", with: "i")
            .replacingOccurrences(of: "ğ", with: "g")
            .replacingOccurrences(of: "ü", with: "u")
            .replacingOccurrences(of: "ş", with: "s")
            .replacingOccurrences(of: "ö", with: "o")
            .replacingOccurrences(of: "ç", with: "c")
        return lower.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: .current)
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }
}
