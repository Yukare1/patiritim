import Charts
import SwiftUI

// MARK: - Tab 3: Health, Full Date-Tracked Vaccines & Preventatives (#8), Growth Curve & Passport

public struct HealthTabView: View {
    @Bindable var store: AppStore
    @State private var showWeightSheet = false
    @State private var newWeightKg: Double = 8.0
    @State private var showReportCard = false
    @State private var showCarePassport = false

    // Date-Tracked Vaccine & Preventative Sheets (#8)
    @State private var editingVaccine: VaccineItem? = nil
    @State private var editingPreventative: PreventativeReminder? = nil
    @State private var showAddCustomHealthSheet = false

    public init(store: AppStore) {
        self.store = store
    }

    public var body: some View {
        NavigationStack {
            ZStack {
                AppTheme.oatmeal.ignoresSafeArea()

                ScrollView(showsIndicators: false) {
                    VStack(spacing: 16) {
                        // Header
                        HStack {
                            VStack(alignment: .leading, spacing: 3) {
                                Text(store.t("health.title"))
                                    .font(.system(size: 25, weight: .black, design: .rounded))
                                    .foregroundStyle(AppTheme.deepPine)
                                Text("\(store.profile.avatarEmoji) \(store.profile.name) • \(store.currentBreed.displayName(locale: store.locale))")
                                    .font(.caption.weight(.semibold))
                                    .foregroundStyle(AppTheme.inkSecondary)
                            }
                            Spacer()
                            PillBadge(
                                store.profile.species.displayName(locale: store.locale),
                                tint: AppTheme.speciesAccent(for: store.profile.species),
                                filled: true
                            )
                        }

                        // Next Upcoming / Overdue Health Date Summary Card (#8)
                        if let nextEvent = store.nextUpcomingHealthEvent {
                            nextHealthDateSpotlight(nextEvent)
                        }

                        // Non-medical wellness disclaimer
                        HStack(alignment: .top, spacing: 8) {
                            Image(systemName: "info.circle.fill")
                                .foregroundStyle(AppTheme.deepPine)
                            Text(store.t("health.disclaimer"))
                                .font(.caption2)
                                .foregroundStyle(AppTheme.inkSecondary)
                        }
                        .padding(11)
                        .background(AppTheme.sageMuted)
                        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))

                        // 1. Growth -> Adult Life Stage Progress Card
                        lifeStageCard

                        // 2. Viral 9:16 Weekly Report Card + Vet Care Passport Launchers
                        HStack(spacing: 10) {
                            Button {
                                showReportCard = true
                            } label: {
                                VStack(alignment: .leading, spacing: 5) {
                                    Text("🏆 9:16")
                                        .font(.caption.weight(.black))
                                        .foregroundStyle(AppTheme.warmAmber)
                                    Text(store.t("report.title"))
                                        .font(.subheadline.weight(.black))
                                        .foregroundStyle(AppTheme.oatmeal)
                                        .lineLimit(1)
                                    Text(store.locale == .tr ? "Hikaye PNG paylaş" : "Export PNG Story")
                                        .font(.caption2)
                                        .foregroundStyle(AppTheme.oatmeal.opacity(0.8))
                                }
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .padding(14)
                                .background(AppTheme.deepPine)
                                .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                            }
                            .buttonStyle(TactileButtonStyle())

                            Button {
                                showCarePassport = true
                            } label: {
                                VStack(alignment: .leading, spacing: 5) {
                                    Text("🩺 ID")
                                        .font(.caption.weight(.black))
                                        .foregroundStyle(AppTheme.terracotta)
                                    Text(store.locale == .tr ? "Bakım Pasaportu" : "Care Passport")
                                        .font(.subheadline.weight(.black))
                                        .foregroundStyle(AppTheme.deepPine)
                                        .lineLimit(1)
                                    Text(store.locale == .tr ? "Aşı & veteriner kartı" : "Vaccines & vet card")
                                        .font(.caption2)
                                        .foregroundStyle(AppTheme.inkSecondary)
                                }
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .editorialCard(padding: 14, cornerRadius: 18)
                            }
                            .buttonStyle(TactileButtonStyle())
                        }

                        // 3. Date-Tracked Vaccines & Custom Vet Dates (#8)
                        vaccineDatesCard

                        // 4. Date-Tracked Parasite & Preventive Dates (#8)
                        preventativeDatesCard

                        // 5. Swift Charts Breed Weight Growth Percentile Curve
                        weightChartCard
                    }
                    .padding(.horizontal, 16)
                    .padding(.top, 10)
                    .padding(.bottom, 96)
                }
            }
            .navigationBarHidden(true)
            .sheet(isPresented: $showWeightSheet) {
                logWeightSheet
            }
            .sheet(isPresented: $showReportCard) {
                WeeklyReportCardView(store: store)
            }
            .sheet(isPresented: $showCarePassport) {
                CarePassportView(store: store)
            }
            .sheet(item: $editingVaccine) { item in
                VaccineDateEditorSheet(store: store, item: item)
            }
            .sheet(item: $editingPreventative) { rem in
                PreventativeDateEditorSheet(store: store, reminder: rem)
            }
            .sheet(isPresented: $showAddCustomHealthSheet) {
                AddCustomHealthRecordSheet(store: store)
            }
        }
    }

    // MARK: - Next Health Date Spotlight (#8)

    private func nextHealthDateSpotlight(_ event: UpcomingHealthEvent) -> some View {
        let tint: Color = event.isOverdue ? AppTheme.codeRed : (event.isDueSoon ? AppTheme.warmAmber : AppTheme.calmGreen)
        return HStack(spacing: 12) {
            Image(systemName: event.symbolName)
                .font(.title3.weight(.bold))
                .foregroundStyle(.white)
                .frame(width: 44, height: 44)
                .background(tint)
                .clipShape(RoundedRectangle(cornerRadius: 13, style: .continuous))

            VStack(alignment: .leading, spacing: 3) {
                Text((event.isOverdue ? store.t("vaccine.overdueBannerTitle") : store.t("vaccine.upcomingBannerTitle")).uppercased())
                    .font(.system(size: 9, weight: .black))
                    .tracking(0.8)
                    .foregroundStyle(tint)
                Text(event.title(locale: store.locale))
                    .font(.subheadline.weight(.black))
                    .foregroundStyle(AppTheme.deepPine)
                    .lineLimit(1)
                HStack(spacing: 6) {
                    Label(event.dueDateIso, systemImage: "calendar")
                        .font(.caption2.weight(.bold))
                        .foregroundStyle(AppTheme.inkSecondary)
                    Text("•").foregroundStyle(AppTheme.border)
                    Text(event.countdownText(locale: store.locale))
                        .font(.caption2.weight(.black))
                        .foregroundStyle(tint)
                }
            }
            Spacer(minLength: 0)
        }
        .padding(14)
        .background(Color.white)
        .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .stroke(tint.opacity(0.45), lineWidth: 1.5)
        )
        .shadow(color: tint.opacity(0.10), radius: 8, x: 0, y: 3)
    }

    // MARK: - Life Stage Progress

    private var lifeStageCard: some View {
        let stage = store.lifeStageInfo

        return VStack(alignment: .leading, spacing: 10) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(store.t("health.stageProgress").uppercased())
                        .font(.system(size: 10, weight: .black))
                        .tracking(0.8)
                        .foregroundStyle(AppTheme.terracotta)
                    Text(stage.label(locale: store.locale))
                        .font(.title3.weight(.black))
                        .foregroundStyle(AppTheme.deepPine)
                }
                Spacer()
                Text("\(stage.adultTransitionPercent)%")
                    .font(.system(.title2, design: .rounded).weight(.black))
                    .foregroundStyle(AppTheme.deepPine)
            }

            ProgressView(value: Double(stage.adultTransitionPercent), total: 100)
                .tint(AppTheme.deepPine)

            Text(stage.weeksUntilAdult > 0
                 ? store.t("health.weeksToAdult", vars: ["weeks": "\(stage.weeksUntilAdult)"])
                 : store.t("health.adultReached"))
                .font(.caption.weight(.semibold))
                .foregroundStyle(AppTheme.inkSecondary)
        }
        .editorialCard()
    }

    // MARK: - Full Date-Tracked Vaccines & Vet Dates (#8)

    private var vaccineDatesCard: some View {
        let allVaccines = store.vaccines
        let upToDateCount = allVaccines.filter { $0.status == .completed }.count

        return VStack(alignment: .leading, spacing: 12) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(store.t("health.vaccinesTitle"))
                        .font(.headline.weight(.black))
                        .foregroundStyle(AppTheme.deepPine)
                    Text(store.t("vaccine.reminderNote"))
                        .font(.caption2)
                        .foregroundStyle(AppTheme.inkSecondary)
                }
                Spacer()
                PillBadge("\(upToDateCount)/\(allVaccines.count)", tint: AppTheme.calmGreen)
            }

            // Add Custom Vaccine / Vet Date Button
            Button {
                HapticsManager.shared.gentleTap()
                showAddCustomHealthSheet = true
            } label: {
                HStack(spacing: 8) {
                    Image(systemName: "calendar.badge.plus")
                        .font(.subheadline.weight(.bold))
                    Text(store.t("vaccine.addCustom"))
                        .font(.caption.weight(.black))
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 11)
                .background(AppTheme.deepPine)
                .foregroundStyle(AppTheme.oatmeal)
                .clipShape(RoundedRectangle(cornerRadius: 13, style: .continuous))
            }
            .buttonStyle(TactileButtonStyle())

            VStack(spacing: 10) {
                ForEach(allVaccines) { item in
                    vaccineDateRow(item)
                }
            }
        }
        .editorialCard()
    }

    private func vaccineDateRow(_ item: VaccineItem) -> some View {
        let statusTint = AppTheme.color(for: item.status)
        let isDone = item.completedDateIso != nil

        return VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .top, spacing: 10) {
                // Quick Check / Uncheck Button
                Button {
                    if isDone {
                        editingVaccine = item
                    } else {
                        store.recordVaccine(vaccineId: item.id, completedDate: Date(), nextDueDate: nil)
                    }
                } label: {
                    Image(systemName: item.status == .completed ? "checkmark.circle.fill" : (isDone ? "clock.badge.exclamationmark.fill" : "circle"))
                        .font(.title3)
                        .foregroundStyle(item.status == .completed ? AppTheme.calmGreen : statusTint)
                }
                .buttonStyle(.plain)

                VStack(alignment: .leading, spacing: 4) {
                    HStack(alignment: .center, spacing: 6) {
                        Text(item.name(locale: store.locale))
                            .font(.caption.weight(.black))
                            .foregroundStyle(AppTheme.deepPine)
                            .lineLimit(2)
                        Spacer(minLength: 4)
                        PillBadge(
                            store.t("vaccine.status.\(item.status.rawValue)"),
                            tint: statusTint,
                            filled: item.status == .overdue
                        )
                    }

                    // Administered + Next Booster Dates Row
                    HStack(spacing: 10) {
                        if let doneIso = item.completedDateIso {
                            Label(
                                "\(store.locale == .tr ? "Yapıldı" : "Given"): \(doneIso)",
                                systemImage: "checkmark.seal"
                            )
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(AppTheme.calmGreen)
                        }

                        Label(
                            "\(store.locale == .tr ? "Sonraki" : "Next"): \(item.nextDueDateIso)",
                            systemImage: "calendar"
                        )
                        .font(.system(size: 10, weight: .bold))
                        .foregroundStyle(item.isOverdue ? AppTheme.codeRed : AppTheme.deepPine)
                    }

                    // Countdown + Clinic + Edit Date Trigger
                    HStack(spacing: 8) {
                        Text(item.countdownLabel(locale: store.locale))
                            .font(.system(size: 10, weight: .black))
                            .padding(.horizontal, 8)
                            .padding(.vertical, 3)
                            .background(statusTint.opacity(0.14))
                            .foregroundStyle(statusTint)
                            .clipShape(Capsule())

                        if let clinic = item.clinicName, !clinic.isEmpty {
                            Text("🏥 \(clinic)")
                                .font(.system(size: 10, weight: .semibold))
                                .foregroundStyle(AppTheme.inkSecondary)
                                .lineLimit(1)
                        }

                        Spacer()

                        Button {
                            editingVaccine = item
                        } label: {
                            HStack(spacing: 3) {
                                Image(systemName: "pencil")
                                Text(store.t("vaccine.editDates"))
                            }
                            .font(.system(size: 10, weight: .black))
                            .padding(.horizontal, 9)
                            .padding(.vertical, 4)
                            .background(AppTheme.softSage)
                            .foregroundStyle(AppTheme.deepPine)
                            .clipShape(Capsule())
                        }
                        .buttonStyle(TactileButtonStyle())
                    }

                    if let note = item.userNotes, !note.isEmpty {
                        Text("📝 \(note)")
                            .font(.caption2)
                            .foregroundStyle(AppTheme.inkSecondary)
                    }
                }
            }
        }
        .padding(11)
        .background(AppTheme.warmPaper)
        .clipShape(RoundedRectangle(cornerRadius: 15, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 15, style: .continuous)
                .stroke(item.isOverdue ? AppTheme.codeRed.opacity(0.45) : AppTheme.border.opacity(0.55), lineWidth: 1)
        )
        .contentShape(Rectangle())
        .onTapGesture {
            editingVaccine = item
        }
    }

    // MARK: - Full Date-Tracked Parasite & Preventatives (#8)

    private var preventativeDatesCard: some View {
        VStack(alignment: .leading, spacing: 11) {
            Text(store.t("health.preventativesTitle"))
                .font(.headline.weight(.black))
                .foregroundStyle(AppTheme.deepPine)

            ForEach(store.preventatives) { rem in
                let tint = AppTheme.color(for: rem.status)
                VStack(alignment: .leading, spacing: 7) {
                    HStack(alignment: .top, spacing: 10) {
                        VStack(alignment: .leading, spacing: 3) {
                            Text(rem.name(locale: store.locale))
                                .font(.caption.weight(.black))
                                .foregroundStyle(AppTheme.deepPine)

                            HStack(spacing: 8) {
                                if let doneIso = rem.lastCompletedIso {
                                    Text("\(store.locale == .tr ? "Son:" : "Last:") \(doneIso)")
                                        .font(.system(size: 10, weight: .semibold))
                                        .foregroundStyle(AppTheme.calmGreen)
                                }
                                Text("\(store.locale == .tr ? "Sonraki:" : "Next:") \(rem.nextDueIso)")
                                    .font(.system(size: 10, weight: .bold))
                                    .foregroundStyle(tint)
                            }
                        }

                        Spacer()

                        PillBadge(rem.countdownLabel(locale: store.locale), tint: tint, filled: rem.status == .overdue)
                    }

                    HStack(spacing: 8) {
                        Text("\(rem.cadenceDays) \(store.t("common.days"))")
                            .font(.system(size: 10, weight: .semibold))
                            .foregroundStyle(AppTheme.inkSecondary)

                        if let clinic = rem.clinicName, !clinic.isEmpty {
                            Text("• 🏥 \(clinic)")
                                .font(.system(size: 10, weight: .semibold))
                                .foregroundStyle(AppTheme.inkSecondary)
                                .lineLimit(1)
                        }

                        Spacer()

                        Button {
                            editingPreventative = rem
                        } label: {
                            Text(store.t("vaccine.editDates"))
                                .font(.system(size: 10, weight: .bold))
                                .padding(.horizontal, 9)
                                .padding(.vertical, 5)
                                .background(AppTheme.sageMuted)
                                .foregroundStyle(AppTheme.deepPine)
                                .clipShape(Capsule())
                        }
                        .buttonStyle(TactileButtonStyle())

                        Button {
                            store.markPreventativeDone(id: rem.id)
                        } label: {
                            Text(store.locale == .tr ? "Bugün Yapıldı ✓" : "Done Today ✓")
                                .font(.system(size: 10, weight: .black))
                                .padding(.horizontal, 10)
                                .padding(.vertical, 5)
                                .background(AppTheme.deepPine)
                                .foregroundStyle(AppTheme.oatmeal)
                                .clipShape(Capsule())
                        }
                        .buttonStyle(TactileButtonStyle())
                    }
                }
                .padding(11)
                .background(AppTheme.warmPaper)
                .clipShape(RoundedRectangle(cornerRadius: 15, style: .continuous))
                .overlay(
                    RoundedRectangle(cornerRadius: 15, style: .continuous)
                        .stroke(rem.status == .overdue ? AppTheme.codeRed.opacity(0.45) : AppTheme.border.opacity(0.55), lineWidth: 1)
                )
            }
        }
        .editorialCard()
    }

    // MARK: - Swift Charts Breed Growth Percentile Curve

    private var weightChartCard: some View {
        let result = store.weightPercentile
        let statusTint: Color = {
            switch result.status {
            case .healthyRange: return AppTheme.calmGreen
            case .belowRange, .aboveRange: return AppTheme.warmAmber
            }
        }()

        return VStack(alignment: .leading, spacing: 12) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(store.t("health.weightTitle"))
                        .font(.headline.weight(.black))
                        .foregroundStyle(AppTheme.deepPine)
                    Text(store.t("health.weightProjected", vars: ["kg": String(format: "%.1f", result.projectedAdultWeightKg)]))
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(AppTheme.inkSecondary)
                }
                Spacer()
                Button {
                    newWeightKg = store.profile.currentWeightKg
                    showWeightSheet = true
                } label: {
                    Label(store.locale == .tr ? "Kilo Ekle" : "Log Weight", systemImage: "plus")
                        .font(.caption.weight(.black))
                        .padding(.horizontal, 11)
                        .padding(.vertical, 7)
                        .background(AppTheme.deepPine)
                        .foregroundStyle(AppTheme.oatmeal)
                        .clipShape(Capsule())
                }
                .buttonStyle(TactileButtonStyle())
            }

            Chart {
                ForEach(result.curvePoints) { pt in
                    AreaMark(
                        x: .value("Week", Double(pt.week)),
                        yStart: .value("Min kg", pt.minKg),
                        yEnd: .value("Max kg", pt.maxKg)
                    )
                    .foregroundStyle(AppTheme.softSage.opacity(0.75))
                    .interpolationMethod(.catmullRom)
                }

                ForEach(store.weightEntries.sorted { $0.ageInWeeks < $1.ageInWeeks }) { entry in
                    LineMark(
                        x: .value("Week", entry.ageInWeeks),
                        y: .value("Weight", entry.weightKg)
                    )
                    .foregroundStyle(AppTheme.terracotta)
                    .lineStyle(StrokeStyle(lineWidth: 3))

                    PointMark(
                        x: .value("Week", entry.ageInWeeks),
                        y: .value("Weight", entry.weightKg)
                    )
                    .foregroundStyle(AppTheme.deepPine)
                    .symbolSize(55)
                }
            }
            .chartXAxisLabel(store.locale == .tr ? "Yaş (Hafta)" : "Age (Weeks)")
            .chartYAxisLabel("kg")
            .frame(height: 185)

            HStack {
                PillBadge(store.t("health.weightStatus.\(result.status.rawValue)"), tint: statusTint)
                Spacer()
                Text(store.t("health.weightPercentile", vars: ["percentile": "\(result.percentile)"]))
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AppTheme.deepPine)
            }
        }
        .editorialCard()
    }

    // MARK: - Log Weight Sheet

    private var logWeightSheet: some View {
        let isCat = store.profile.species == .cat
        return NavigationStack {
            VStack(spacing: 24) {
                Text("\(String(format: "%.1f", newWeightKg)) kg")
                    .font(.system(size: 48, weight: .black, design: .rounded))
                    .foregroundStyle(AppTheme.deepPine)

                Slider(value: $newWeightKg, in: isCat ? 0.4...14.0 : 0.6...85.0, step: 0.1)
                    .tint(AppTheme.terracotta)
                    .padding(.horizontal)

                Button {
                    store.logWeight(kg: newWeightKg)
                    showWeightSheet = false
                } label: {
                    Text(store.t("common.save"))
                        .font(.headline.weight(.bold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 15)
                        .background(AppTheme.deepPine)
                        .foregroundStyle(AppTheme.oatmeal)
                        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
                .buttonStyle(TactileButtonStyle())
                .padding(.horizontal)

                Spacer()
            }
            .padding(.top, 28)
            .background(AppTheme.oatmeal.ignoresSafeArea())
            .navigationTitle(store.locale == .tr ? "Yeni Kilo Kaydı" : "Log New Weight")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button(store.t("common.cancel")) { showWeightSheet = false }
                }
            }
        }
        .presentationDetents([.medium])
    }
}

// MARK: - Vaccine Date Editor Sheet (#8)

private struct VaccineDateEditorSheet: View {
    @Bindable var store: AppStore
    let item: VaccineItem
    @Environment(\.dismiss) private var dismiss

    @State private var isAdministered: Bool
    @State private var administeredDate: Date
    @State private var nextDueDate: Date
    @State private var autoCalcNextDue: Bool = false
    @State private var clinicName: String
    @State private var notes: String

    init(store: AppStore, item: VaccineItem) {
        self.store = store
        self.item = item
        let hasDone = item.completedDateIso != nil
        let doneDate = item.completedDateIso.flatMap { MathUtils.parseIsoDate($0) } ?? Date()
        let nextDate = MathUtils.parseIsoDate(item.nextDueDateIso)
            ?? Calendar.current.date(byAdding: .day, value: item.boosterIntervalDays, to: doneDate)
            ?? Date()

        _isAdministered = State(initialValue: hasDone)
        _administeredDate = State(initialValue: doneDate)
        _nextDueDate = State(initialValue: nextDate)
        _clinicName = State(initialValue: item.clinicName ?? store.profile.vetName)
        _notes = State(initialValue: item.userNotes ?? "")
    }

    var body: some View {
        NavigationStack {
            ZStack {
                AppTheme.oatmeal.ignoresSafeArea()

                ScrollView(showsIndicators: false) {
                    VStack(alignment: .leading, spacing: 16) {
                        VStack(alignment: .leading, spacing: 4) {
                            PillBadge(item.code, tint: AppTheme.deepPine, filled: true)
                            Text(item.name(locale: store.locale))
                                .font(.title3.weight(.black))
                                .foregroundStyle(AppTheme.deepPine)
                            Text(item.notes(locale: store.locale))
                                .font(.caption)
                                .foregroundStyle(AppTheme.inkSecondary)
                        }
                        .editorialCard()

                        VStack(alignment: .leading, spacing: 14) {
                            Toggle(isOn: $isAdministered) {
                                Text(store.locale == .tr ? "Aşı / İşlem Yapıldı" : "Marked as Administered")
                                    .font(.subheadline.weight(.bold))
                                    .foregroundStyle(AppTheme.deepPine)
                            }
                            .tint(AppTheme.calmGreen)
                            .onChange(of: isAdministered) { _, nowDone in
                                if nowDone {
                                    nextDueDate = Calendar.current.date(
                                        byAdding: .day,
                                        value: item.boosterIntervalDays,
                                        to: administeredDate
                                    ) ?? nextDueDate
                                }
                            }

                            if isAdministered {
                                DatePicker(
                                    store.t("vaccine.administeredDate"),
                                    selection: $administeredDate,
                                    in: ...Date(),
                                    displayedComponents: .date
                                )
                                .font(.subheadline.weight(.semibold))
                                .onChange(of: administeredDate) { _, newDone in
                                    if autoCalcNextDue {
                                        nextDueDate = Calendar.current.date(
                                            byAdding: .day,
                                            value: item.boosterIntervalDays,
                                            to: newDone
                                        ) ?? nextDueDate
                                    }
                                }

                                Toggle(
                                    store.locale == .tr
                                        ? "Sonraki tarihi otomatik hesapla (+\(item.boosterIntervalDays)g)"
                                        : "Auto-calc booster date (+\(item.boosterIntervalDays)d)",
                                    isOn: $autoCalcNextDue
                                )
                                .font(.caption.weight(.semibold))
                                .tint(AppTheme.deepPine)
                                .onChange(of: autoCalcNextDue) { _, enabled in
                                    if enabled {
                                        nextDueDate = Calendar.current.date(
                                            byAdding: .day,
                                            value: item.boosterIntervalDays,
                                            to: administeredDate
                                        ) ?? nextDueDate
                                    }
                                }
                            }

                            Divider()

                            DatePicker(
                                store.t("vaccine.nextDueDate"),
                                selection: $nextDueDate,
                                displayedComponents: .date
                            )
                            .font(.subheadline.weight(.bold))
                            .tint(AppTheme.terracotta)
                        }
                        .editorialCard()

                        VStack(alignment: .leading, spacing: 12) {
                            editorTextField(label: store.t("vaccine.clinicName"), text: $clinicName)
                            editorTextField(label: store.t("vaccine.notes"), text: $notes)
                        }
                        .editorialCard()

                        Button {
                            store.recordVaccine(
                                vaccineId: item.id,
                                completedDate: isAdministered ? administeredDate : nil,
                                nextDueDate: nextDueDate,
                                clinicName: clinicName,
                                notes: notes
                            )
                            dismiss()
                        } label: {
                            Text(store.t("common.save"))
                                .font(.headline.weight(.bold))
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 15)
                                .background(AppTheme.deepPine)
                                .foregroundStyle(AppTheme.oatmeal)
                                .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                        }
                        .buttonStyle(TactileButtonStyle())

                        if item.isCustom {
                            Button(role: .destructive) {
                                store.deleteCustomHealthRecord(id: item.id)
                                dismiss()
                            } label: {
                                Text(store.t("common.delete"))
                                    .font(.subheadline.weight(.bold))
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 12)
                                    .background(AppTheme.codeRed.opacity(0.12))
                                    .foregroundStyle(AppTheme.codeRed)
                                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                            }
                        } else if item.completedDateIso != nil {
                            Button {
                                store.clearVaccineLog(vaccineId: item.id)
                                dismiss()
                            } label: {
                                Text(store.t("common.reset"))
                                    .font(.subheadline.weight(.bold))
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 12)
                                    .background(AppTheme.sageMuted)
                                    .foregroundStyle(AppTheme.inkSecondary)
                                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                            }
                        }
                    }
                    .padding(16)
                }
            }
            .navigationTitle(store.t("vaccine.editDates"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button(store.t("common.cancel")) { dismiss() }
                }
            }
        }
    }

    private func editorTextField(label: String, text: Binding<String>) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(label)
                .font(.caption2.weight(.bold))
                .foregroundStyle(AppTheme.inkSecondary)
            TextField(label, text: text)
                .font(.subheadline)
                .padding(11)
                .background(AppTheme.warmPaper)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(AppTheme.border, lineWidth: 1))
        }
    }
}

// MARK: - Preventative Date Editor Sheet (#8)

private struct PreventativeDateEditorSheet: View {
    @Bindable var store: AppStore
    let reminder: PreventativeReminder
    @Environment(\.dismiss) private var dismiss

    @State private var lastCompletedDate: Date
    @State private var hasLastCompleted: Bool
    @State private var nextDueDate: Date
    @State private var clinicName: String
    @State private var notes: String

    init(store: AppStore, reminder: PreventativeReminder) {
        self.store = store
        self.reminder = reminder
        let done = reminder.lastCompletedIso.flatMap { MathUtils.parseIsoDate($0) }
        _hasLastCompleted = State(initialValue: done != nil)
        _lastCompletedDate = State(initialValue: done ?? Date())
        _nextDueDate = State(initialValue: MathUtils.parseIsoDate(reminder.nextDueIso) ?? Date())
        _clinicName = State(initialValue: reminder.clinicName ?? "")
        _notes = State(initialValue: reminder.userNotes ?? "")
    }

    var body: some View {
        NavigationStack {
            ZStack {
                AppTheme.oatmeal.ignoresSafeArea()

                ScrollView(showsIndicators: false) {
                    VStack(alignment: .leading, spacing: 16) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(reminder.name(locale: store.locale))
                                .font(.title3.weight(.black))
                                .foregroundStyle(AppTheme.deepPine)
                            Text(reminder.notes(locale: store.locale))
                                .font(.caption)
                                .foregroundStyle(AppTheme.inkSecondary)
                        }
                        .editorialCard()

                        VStack(alignment: .leading, spacing: 14) {
                            Toggle(isOn: $hasLastCompleted) {
                                Text(store.t("vaccine.administeredDate"))
                                    .font(.subheadline.weight(.bold))
                                    .foregroundStyle(AppTheme.deepPine)
                            }
                            .tint(AppTheme.calmGreen)

                            if hasLastCompleted {
                                DatePicker(
                                    store.t("vaccine.administeredDate"),
                                    selection: $lastCompletedDate,
                                    in: ...Date(),
                                    displayedComponents: .date
                                )
                                .onChange(of: lastCompletedDate) { _, newVal in
                                    nextDueDate = Calendar.current.date(byAdding: .day, value: reminder.cadenceDays, to: newVal) ?? nextDueDate
                                }
                            }

                            Divider()

                            DatePicker(
                                store.t("vaccine.nextDueDate"),
                                selection: $nextDueDate,
                                displayedComponents: .date
                            )
                            .font(.subheadline.weight(.bold))
                        }
                        .editorialCard()

                        VStack(alignment: .leading, spacing: 10) {
                            TextField(store.t("vaccine.clinicName"), text: $clinicName)
                                .padding(11)
                                .background(AppTheme.warmPaper)
                                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                            TextField(store.t("vaccine.notes"), text: $notes)
                                .padding(11)
                                .background(AppTheme.warmPaper)
                                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                        }
                        .editorialCard()

                        Button {
                            store.recordPreventative(
                                id: reminder.id,
                                completedDate: hasLastCompleted ? lastCompletedDate : nil,
                                nextDueDate: nextDueDate,
                                clinicName: clinicName,
                                notes: notes
                            )
                            dismiss()
                        } label: {
                            Text(store.t("common.save"))
                                .font(.headline.weight(.bold))
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 15)
                                .background(AppTheme.deepPine)
                                .foregroundStyle(AppTheme.oatmeal)
                                .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                        }
                        .buttonStyle(TactileButtonStyle())
                    }
                    .padding(16)
                }
            }
            .navigationTitle(store.t("vaccine.editDates"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button(store.t("common.cancel")) { dismiss() }
                }
            }
        }
        .presentationDetents([.large])
    }
}

// MARK: - Add Custom Vaccine / Vet Checkup Date Sheet (#8)

private struct AddCustomHealthRecordSheet: View {
    @Bindable var store: AppStore
    @Environment(\.dismiss) private var dismiss

    @State private var title: String = ""
    @State private var category: HealthRecordCategory = .vaccine
    @State private var alreadyCompleted: Bool = false
    @State private var completedDate: Date = Date()
    @State private var nextDueDate: Date = Calendar.current.date(byAdding: .day, value: 30, to: Date()) ?? Date()
    @State private var repeatDays: Int = 365
    @State private var clinicName: String = ""
    @State private var notes: String = ""

    private let repeatOptions: [(days: Int, labelEN: String, labelTR: String)] = [
        (0, "Once", "Tek Sefer"),
        (30, "30d", "30 Gün"),
        (90, "3 mo", "3 Ay"),
        (180, "6 mo", "6 Ay"),
        (365, "1 yr", "1 Yıl")
    ]

    var body: some View {
        NavigationStack {
            ZStack {
                AppTheme.oatmeal.ignoresSafeArea()

                ScrollView(showsIndicators: false) {
                    VStack(alignment: .leading, spacing: 16) {
                        VStack(alignment: .leading, spacing: 10) {
                            Text(store.t("vaccine.customTitle"))
                                .font(.caption.weight(.bold))
                                .foregroundStyle(AppTheme.inkSecondary)
                            TextField(store.t("vaccine.customTitle"), text: $title)
                                .font(.headline)
                                .padding(13)
                                .background(AppTheme.warmPaper)
                                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                                .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(AppTheme.border, lineWidth: 1))

                            Text(store.t("vaccine.category"))
                                .font(.caption.weight(.bold))
                                .foregroundStyle(AppTheme.inkSecondary)

                            ScrollView(.horizontal, showsIndicators: false) {
                                HStack(spacing: 8) {
                                    ForEach(HealthRecordCategory.allCases, id: \.self) { cat in
                                        let active = category == cat
                                        Button {
                                            category = cat
                                            HapticsManager.shared.gentleTap()
                                        } label: {
                                            Label(cat.label(locale: store.locale), systemImage: cat.symbolName)
                                                .font(.caption.weight(.bold))
                                                .padding(.horizontal, 12)
                                                .padding(.vertical, 8)
                                                .background(active ? AppTheme.deepPine : AppTheme.sageMuted)
                                                .foregroundStyle(active ? AppTheme.oatmeal : AppTheme.deepPine)
                                                .clipShape(Capsule())
                                        }
                                        .buttonStyle(TactileButtonStyle())
                                    }
                                }
                            }
                        }
                        .editorialCard()

                        VStack(alignment: .leading, spacing: 13) {
                            Toggle(isOn: $alreadyCompleted) {
                                Text(store.locale == .tr ? "İlk doz / kontrol yapıldı mı?" : "Already administered / done?")
                                    .font(.subheadline.weight(.bold))
                                    .foregroundStyle(AppTheme.deepPine)
                            }
                            .tint(AppTheme.calmGreen)

                            if alreadyCompleted {
                                DatePicker(
                                    store.t("vaccine.administeredDate"),
                                    selection: $completedDate,
                                    in: ...Date(),
                                    displayedComponents: .date
                                )
                            }

                            DatePicker(
                                store.t("vaccine.nextDueDate"),
                                selection: $nextDueDate,
                                displayedComponents: .date
                            )
                            .font(.subheadline.weight(.bold))

                            VStack(alignment: .leading, spacing: 6) {
                                Text(store.t("vaccine.repeatDays"))
                                    .font(.caption.weight(.bold))
                                    .foregroundStyle(AppTheme.inkSecondary)
                                HStack(spacing: 7) {
                                    ForEach(repeatOptions, id: \.days) { opt in
                                        let active = repeatDays == opt.days
                                        Button {
                                            repeatDays = opt.days
                                            HapticsManager.shared.gentleTap()
                                        } label: {
                                            Text(store.locale == .tr ? opt.labelTR : opt.labelEN)
                                                .font(.caption2.weight(.black))
                                                .frame(maxWidth: .infinity)
                                                .padding(.vertical, 8)
                                                .background(active ? AppTheme.terracotta : AppTheme.sageMuted)
                                                .foregroundStyle(active ? .white : AppTheme.deepPine)
                                                .clipShape(Capsule())
                                        }
                                        .buttonStyle(TactileButtonStyle())
                                    }
                                }
                            }
                        }
                        .editorialCard()

                        VStack(alignment: .leading, spacing: 10) {
                            TextField(store.t("vaccine.clinicName"), text: $clinicName)
                                .padding(11)
                                .background(AppTheme.warmPaper)
                                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                            TextField(store.t("vaccine.notes"), text: $notes)
                                .padding(11)
                                .background(AppTheme.warmPaper)
                                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                        }
                        .editorialCard()

                        Button {
                            _ = store.addCustomHealthRecord(
                                title: title,
                                category: category,
                                completedDate: alreadyCompleted ? completedDate : nil,
                                nextDueDate: nextDueDate,
                                repeatIntervalDays: repeatDays == 0 ? nil : repeatDays,
                                clinicName: clinicName,
                                notes: notes
                            )
                            dismiss()
                        } label: {
                            Text(store.t("common.save"))
                                .font(.headline.weight(.bold))
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 15)
                                .background(AppTheme.terracotta)
                                .foregroundStyle(.white)
                                .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                        }
                        .buttonStyle(TactileButtonStyle())
                    }
                    .padding(16)
                }
            }
            .navigationTitle(store.locale == .tr ? "Yeni Sağlık Tarihi" : "Add Health Date")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button(store.t("common.cancel")) { dismiss() }
                }
            }
        }
    }
}
