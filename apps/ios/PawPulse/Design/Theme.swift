import SwiftUI

// MARK: - PawPulse / PatiRitim Warm Editorial Design System (Dog & Cat Companion)

public enum AppTheme {
    // Primary Editorial Brand Tokens
    public static let oatmeal = Color(red: 0.980, green: 0.965, blue: 0.941)      // #FAF6F0
    public static let warmPaper = Color(red: 0.996, green: 0.988, blue: 0.973)    // #FEFCF8
    public static let cardSurface = Color.white
    public static let deepPine = Color(red: 0.118, green: 0.227, blue: 0.184)     // #1E3A2F
    public static let pineLight = Color(red: 0.173, green: 0.322, blue: 0.263)    // #2C5243
    public static let terracotta = Color(red: 0.878, green: 0.353, blue: 0.247)   // #E05A3F
    public static let warmAmber = Color(red: 0.949, green: 0.663, blue: 0.231)    // #F2A93B
    public static let softSage = Color(red: 0.863, green: 0.906, blue: 0.875)     // #DCE7DF
    public static let sageMuted = Color(red: 0.929, green: 0.953, blue: 0.933)    // #EDF3EE
    public static let ink = Color(red: 0.106, green: 0.122, blue: 0.114)          // #1B1F1D
    public static let inkSecondary = Color(red: 0.353, green: 0.388, blue: 0.369) // #5A635E
    public static let calmGreen = Color(red: 0.184, green: 0.490, blue: 0.341)    // #2F7D57
    public static let codeRed = Color(red: 0.788, green: 0.204, blue: 0.169)      // #C9342B
    public static let border = Color(red: 0.875, green: 0.855, blue: 0.824)       // #DFDAD2

    // RPG Companion Stat & Dual-Species Tokens
    public static let hydrationBlue = Color(red: 0.169, green: 0.549, blue: 0.745) // #2B8CBE
    public static let softSky = Color(red: 0.906, green: 0.957, blue: 0.984)       // #E7F4FB
    public static let restIndigo = Color(red: 0.427, green: 0.361, blue: 0.682)    // #6D5CAE
    public static let catPlum = Color(red: 0.310, green: 0.220, blue: 0.380)       // #4F3861
    public static let catPlumSoft = Color(red: 0.945, green: 0.922, blue: 0.961)   // #F1EBF5
    public static let softBlush = Color(red: 0.988, green: 0.933, blue: 0.914)     // #FCEE E9

    public static func heroGradient(for species: PetSpecies) -> LinearGradient {
        switch species {
        case .dog:
            return LinearGradient(
                colors: [deepPine, pineLight],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
        case .cat:
            return LinearGradient(
                colors: [Color(red: 0.145, green: 0.212, blue: 0.247), catPlum],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
        }
    }

    public static func speciesAccent(for species: PetSpecies) -> Color {
        species == .cat ? restIndigo : deepPine
    }

    public static func color(for statKind: WatchStatKind) -> Color {
        switch statKind {
        case .exercise: return terracotta
        case .nutrition: return warmAmber
        case .hydration: return hydrationBlue
        case .pottyOrLitter: return calmGreen
        case .rest: return restIndigo
        }
    }

    public static func darkSurfaceColor(for statKind: WatchStatKind) -> Color {
        switch statKind {
        case .exercise: return Color(red: 0.980, green: 0.498, blue: 0.376)      // bright warm coral
        case .nutrition: return warmAmber                                       // #F2A93B
        case .hydration: return Color(red: 0.416, green: 0.796, blue: 0.969)    // bright sky cyan
        case .pottyOrLitter: return Color(red: 0.420, green: 0.855, blue: 0.616) // bright mint emerald
        case .rest: return Color(red: 0.765, green: 0.694, blue: 0.992)         // bright soft lavender
        }
    }

    public static func vitalityColor(score: Int) -> Color {
        if score >= 80 { return calmGreen }
        if score >= 55 { return warmAmber }
        return terracotta
    }

    public static func color(for pottyState: PottyState) -> Color {
        switch pottyState {
        case .calm: return calmGreen
        case .warmup: return warmAmber
        case .golden: return terracotta
        case .codeRed: return codeRed
        }
    }

    public static func color(for landshark: LandsharkLevel) -> Color {
        switch landshark {
        case .angel: return calmGreen
        case .wiggly: return warmAmber
        case .nippy: return terracotta
        case .fullLandshark: return codeRed
        }
    }

    public static func color(for eventType: PetEventType) -> Color {
        switch eventType {
        case .peeOutdoor, .poopOutdoor: return deepPine
        case .peeIndoor, .poopIndoor, .accident: return codeRed
        case .poopSoft: return warmAmber
        case .water: return hydrationBlue
        case .meal: return terracotta
        case .treat: return warmAmber
        case .napStart, .napEnd: return restIndigo
        case .playStart, .playEnd, .playSession: return warmAmber
        case .walk, .walkStart, .walkEnd: return calmGreen
        case .litterClean: return calmGreen
        case .grooming: return catPlum
        case .medication: return codeRed
        }
    }

    public static func color(for vaccineStatus: VaccineStatus) -> Color {
        switch vaccineStatus {
        case .completed: return calmGreen
        case .overdue: return codeRed
        case .dueSoon: return warmAmber
        case .upcoming: return inkSecondary
        }
    }

    public static func color(for preventativeStatus: PreventativeStatus) -> Color {
        switch preventativeStatus {
        case .onTrack: return calmGreen
        case .dueSoon: return warmAmber
        case .overdue: return codeRed
        }
    }

    public static func color(for category: HealthRecordCategory) -> Color {
        switch category {
        case .vaccine: return deepPine
        case .parasite: return calmGreen
        case .vetCheckup: return hydrationBlue
        case .medication: return terracotta
        case .other: return restIndigo
        }
    }
}

// MARK: - Editorial Surface & Tactile Button Modifiers

public struct EditorialCardModifier: ViewModifier {
    var padding: CGFloat
    var cornerRadius: CGFloat
    var background: Color

    public func body(content: Content) -> some View {
        content
            .padding(padding)
            .background(background)
            .clipShape(RoundedRectangle(cornerRadius: cornerRadius, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .stroke(AppTheme.border.opacity(0.65), lineWidth: 1)
            )
            .shadow(color: AppTheme.deepPine.opacity(0.06), radius: 12, x: 0, y: 4)
    }
}

public extension View {
    func editorialCard(
        padding: CGFloat = 16,
        cornerRadius: CGFloat = 22,
        background: Color = AppTheme.cardSurface
    ) -> some View {
        modifier(EditorialCardModifier(padding: padding, cornerRadius: cornerRadius, background: background))
    }
}

public struct TactileButtonStyle: ButtonStyle {
    var scale: CGFloat = 0.96

    public init(scale: CGFloat = 0.96) {
        self.scale = scale
    }

    public func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? scale : 1.0)
            .opacity(configuration.isPressed ? 0.92 : 1.0)
            .animation(.spring(response: 0.24, dampingFraction: 0.72), value: configuration.isPressed)
    }
}

public struct PillBadge: View {
    let text: String
    let tint: Color
    var filled: Bool = false

    public init(_ text: String, tint: Color, filled: Bool = false) {
        self.text = text
        self.tint = tint
        self.filled = filled
    }

    public var body: some View {
        Text(text)
            .font(.caption2.weight(.bold))
            .padding(.horizontal, 10)
            .padding(.vertical, 5)
            .background(filled ? tint : tint.opacity(0.14))
            .foregroundStyle(filled ? Color.white : tint)
            .clipShape(Capsule())
    }
}

// MARK: - Reusable RPG Companion Ring & Bar Components

public struct CompanionProgressRing: View {
    let progress: Double
    let tint: Color
    var trackColor: Color = AppTheme.softSage
    var lineWidth: CGFloat = 10
    var size: CGFloat = 92

    public init(
        progress: Double,
        tint: Color,
        trackColor: Color = AppTheme.softSage,
        lineWidth: CGFloat = 10,
        size: CGFloat = 92
    ) {
        self.progress = progress
        self.tint = tint
        self.trackColor = trackColor
        self.lineWidth = lineWidth
        self.size = size
    }

    public var body: some View {
        let clamped = max(0.03, min(1.0, progress))
        ZStack {
            Circle()
                .stroke(trackColor, lineWidth: lineWidth)
                .frame(width: size, height: size)

            Circle()
                .trim(from: 0, to: CGFloat(clamped))
                .stroke(
                    AngularGradient(
                        colors: [tint.opacity(0.75), tint],
                        center: .center,
                        startAngle: .degrees(-90),
                        endAngle: .degrees(270)
                    ),
                    style: StrokeStyle(lineWidth: lineWidth, lineCap: .round)
                )
                .rotationEffect(.degrees(-90))
                .frame(width: size, height: size)
                .animation(.spring(response: 0.55, dampingFraction: 0.82), value: clamped)
        }
    }
}

public struct RPGStatBarRow: View {
    let item: CompanionStatItem
    let locale: AppLocale
    var onDarkBackground: Bool = true

    public init(item: CompanionStatItem, locale: AppLocale, onDarkBackground: Bool = true) {
        self.item = item
        self.locale = locale
        self.onDarkBackground = onDarkBackground
    }

    public var body: some View {
        let tint = onDarkBackground ? AppTheme.darkSurfaceColor(for: item.kind) : AppTheme.color(for: item.kind)
        let frac = max(0.06, min(1.0, Double(item.score) / 100.0))

        VStack(spacing: 5) {
            HStack(spacing: 6) {
                Image(systemName: item.symbolName)
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(tint)
                    .frame(width: 16)

                Text(item.title(locale: locale))
                    .font(.caption.weight(.bold))
                    .foregroundStyle(onDarkBackground ? AppTheme.oatmeal : AppTheme.deepPine)

                Spacer(minLength: 4)

                Text(item.detail(locale: locale))
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(onDarkBackground ? AppTheme.oatmeal.opacity(0.84) : AppTheme.inkSecondary)
                    .lineLimit(1)

                Text("\(item.score)")
                    .font(.system(size: 11, weight: .black, design: .rounded))
                    .monospacedDigit()
                    .foregroundStyle(onDarkBackground ? AppTheme.oatmeal : AppTheme.deepPine)
                    .frame(width: 26, alignment: .trailing)
            }

            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule()
                        .fill(onDarkBackground ? Color.white.opacity(0.14) : AppTheme.softSage)
                        .frame(height: 7)

                    Capsule()
                        .fill(tint)
                        .frame(width: max(10, geo.size.width * CGFloat(frac)), height: 7)
                        .animation(.spring(response: 0.5, dampingFraction: 0.8), value: frac)
                }
            }
            .frame(height: 7)
        }
    }
}
