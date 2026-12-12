import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  addDaysToIso,
  calculateDailyNutrition,
  computeNextBoosterDateIso,
  NON_MEDICAL_DISCLAIMER_EN,
  NON_MEDICAL_DISCLAIMER_TR,
  t,
  toIsoDate,
  type ActivityLevel,
  type CustomHealthEvent,
  type PreventativeReminder,
  type VaccineItem,
} from '@pawpulse/core';
import { CarePassportModal } from '../components/CarePassportModal';
import { WeeklyReportModal } from '../components/WeeklyReportModal';
import { WeightGrowthChart } from '../components/WeightGrowthChart';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, RADII, SHADOWS } from '../theme/tokens';

function isValidIsoDate(val: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(val.trim()) && !Number.isNaN(Date.parse(val.trim()));
}

export const HealthScreen: React.FC = () => {
  const {
    state,
    activePuppy,
    activeSpecies,
    activeAgeWeeks,
    activeWeights,
    activeCustomHealthEvents,
    nutritionSummary,
    lifeStage,
    vaccines,
    preventatives,
    weightPercentile,
    weeklyReport,
    carePassport,
    logEvent,
    saveVaccineLog,
    clearVaccineLog,
    markPreventativeCompleted,
    savePreventativeLog,
    addCustomHealthEvent,
    deleteCustomHealthEvent,
    addWeightEntry,
    updateActivePuppy,
    showToast,
  } = useApp();

  const locale = state.locale;
  const isTR = locale === 'tr';
  const isCat = activeSpecies === 'cat';
  const todayIso = toIsoDate(Date.now());

  // Interactive Nutrition Calculator local controls
  const [calcWeight, setCalcWeight] = useState(activePuppy.currentWeightKg);
  const [calcActivity, setCalcActivity] = useState<ActivityLevel>(
    activePuppy.activityLevel ?? 'moderate',
  );
  const [calcNeutered, setCalcNeutered] = useState(Boolean(activePuppy.neutered));
  const [calcKcalPer100g, setCalcKcalPer100g] = useState(
    activePuppy.kcalPer100g ?? (isCat ? 385 : 375),
  );
  const [newWeightText, setNewWeightText] = useState(activePuppy.currentWeightKg.toFixed(1));
  const [vaccineFilter, setVaccineFilter] = useState<'all' | 'core' | 'lifestyle'>('all');
  const [showReportModal, setShowReportModal] = useState(false);
  const [showPassportModal, setShowPassportModal] = useState(false);

  // Sync local calculator controls when switching pets
  useEffect(() => {
    setCalcWeight(activePuppy.currentWeightKg);
    setCalcActivity(activePuppy.activityLevel ?? 'moderate');
    setCalcNeutered(Boolean(activePuppy.neutered));
    setCalcKcalPer100g(activePuppy.kcalPer100g ?? (isCat ? 385 : 375));
    setNewWeightText(activePuppy.currentWeightKg.toFixed(1));
  }, [activePuppy.id, activePuppy.currentWeightKg, activePuppy.activityLevel, activePuppy.neutered, activePuppy.kcalPer100g, isCat]);

  // Vaccine Date Editor Modal state (#8)
  const [editingVaccine, setEditingVaccine] = useState<VaccineItem | null>(null);
  const [vaxAdminDate, setVaxAdminDate] = useState(todayIso);
  const [vaxNextDueDate, setVaxNextDueDate] = useState('');
  const [vaxClinic, setVaxClinic] = useState('');
  const [vaxNotes, setVaxNotes] = useState('');

  // Preventative Date Editor Modal state (#8)
  const [editingPrev, setEditingPrev] = useState<PreventativeReminder | null>(null);
  const [prevDoneDate, setPrevDoneDate] = useState(todayIso);
  const [prevNextDueDate, setPrevNextDueDate] = useState('');
  const [prevClinic, setPrevClinic] = useState('');
  const [prevNotes, setPrevNotes] = useState('');

  // Add Custom Vaccine / Vet Date Modal state (#8)
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customCategory, setCustomCategory] = useState<CustomHealthEvent['category']>('vaccine');
  const [customNextDue, setCustomNextDue] = useState(() => addDaysToIso(todayIso, 30));
  const [customRepeatDays, setCustomRepeatDays] = useState('365');
  const [customClinic, setCustomClinic] = useState('');
  const [customNotes, setCustomNotes] = useState('');

  const liveNutrition = useMemo(
    () =>
      calculateDailyNutrition({
        species: activeSpecies,
        weightKg: calcWeight,
        ageInWeeks: activeAgeWeeks,
        breedId: activePuppy.breedId,
        neutered: calcNeutered,
        activityLevel: calcActivity,
        kcalPer100g: calcKcalPer100g,
      }),
    [
      activeSpecies,
      calcWeight,
      activeAgeWeeks,
      activePuppy.breedId,
      calcNeutered,
      calcActivity,
      calcKcalPer100g,
    ],
  );

  const filteredVaccines = useMemo(() => {
    if (vaccineFilter === 'all') return vaccines;
    return vaccines.filter((v) => v.category === vaccineFilter);
  }, [vaccines, vaccineFilter]);

  const customNonVaccineEvents = useMemo(
    () => activeCustomHealthEvents.filter((ev) => ev.category !== 'vaccine'),
    [activeCustomHealthEvents],
  );

  const overdueCount = vaccines.filter((v) => v.status === 'overdue').length;
  const dueSoonCount = vaccines.filter((v) => v.status === 'due_soon').length;
  const completedCount = vaccines.filter((v) => v.status === 'completed').length;

  const openVaccineEditor = (vax: VaccineItem) => {
    const adminIso = vax.completedDateIso ?? todayIso;
    const computedNext =
      vax.nextDueDateIso ?? computeNextBoosterDateIso(vax.id, adminIso, vax.boosterIntervalDays);
    setEditingVaccine(vax);
    setVaxAdminDate(adminIso);
    setVaxNextDueDate(computedNext);
    setVaxClinic(vax.clinicName ?? activePuppy.vetName ?? '');
    setVaxNotes(vax.logNotes ?? '');
  };

  const handleSaveVaccineEditor = () => {
    if (!editingVaccine) return;
    if (!isValidIsoDate(vaxAdminDate)) {
      showToast(isTR ? 'Tarih YYYY-AA-GG formatında olmalı.' : 'Use YYYY-MM-DD date format.');
      return;
    }
    if (vaxNextDueDate.trim() && !isValidIsoDate(vaxNextDueDate)) {
      showToast(isTR ? 'Sonraki tarih YYYY-AA-GG formatında olmalı.' : 'Next due date must be YYYY-MM-DD.');
      return;
    }

    if (editingVaccine.isCustom) {
      deleteCustomHealthEvent(editingVaccine.id);
      addCustomHealthEvent({
        species: activeSpecies,
        code: editingVaccine.code,
        nameEN: editingVaccine.nameEN,
        nameTR: editingVaccine.nameTR,
        category: 'vaccine',
        completedDateIso: vaxAdminDate.trim(),
        nextDueDateIso:
          vaxNextDueDate.trim() ||
          computeNextBoosterDateIso(
            editingVaccine.id,
            vaxAdminDate.trim(),
            editingVaccine.boosterIntervalDays ?? 365,
          ),
        repeatIntervalDays: editingVaccine.boosterIntervalDays,
        clinicName: vaxClinic.trim() || undefined,
        notes: vaxNotes.trim() || undefined,
      });
    } else {
      saveVaccineLog({
        vaccineId: editingVaccine.id,
        completedDateIso: vaxAdminDate.trim(),
        nextDueDateIso: vaxNextDueDate.trim() || undefined,
        clinicName: vaxClinic.trim() || undefined,
        notes: vaxNotes.trim() || undefined,
      });
    }
    setEditingVaccine(null);
  };

  const openPrevEditor = (rem: PreventativeReminder) => {
    const doneIso = rem.lastCompletedIso ?? todayIso;
    setEditingPrev(rem);
    setPrevDoneDate(doneIso);
    setPrevNextDueDate(rem.nextDueIso || addDaysToIso(doneIso, rem.cadenceDays));
    setPrevClinic(rem.clinicName ?? activePuppy.vetName ?? '');
    setPrevNotes(rem.logNotes ?? '');
  };

  const handleSavePrevEditor = () => {
    if (!editingPrev) return;
    if (!isValidIsoDate(prevDoneDate)) {
      showToast(isTR ? 'Tarih YYYY-AA-GG formatında olmalı.' : 'Use YYYY-MM-DD date format.');
      return;
    }
    if (prevNextDueDate.trim() && !isValidIsoDate(prevNextDueDate)) {
      showToast(isTR ? 'Sonraki tarih YYYY-AA-GG formatında olmalı.' : 'Next due date must be YYYY-MM-DD.');
      return;
    }
    savePreventativeLog({
      preventativeId: editingPrev.id,
      completedDateIso: prevDoneDate.trim(),
      nextDueDateIso: prevNextDueDate.trim() || addDaysToIso(prevDoneDate.trim(), editingPrev.cadenceDays),
      clinicName: prevClinic.trim() || undefined,
      notes: prevNotes.trim() || undefined,
    });
    setEditingPrev(null);
  };

  const handleCreateCustomEvent = () => {
    const cleanTitle = customTitle.trim();
    if (!cleanTitle) {
      showToast(isTR ? 'Lütfen bir başlık girin.' : 'Please enter a title.');
      return;
    }
    if (!isValidIsoDate(customNextDue)) {
      showToast(isTR ? 'Geçerli bir tarih (YYYY-AA-GG) girin.' : 'Enter a valid YYYY-MM-DD date.');
      return;
    }
    const repeat = parseInt(customRepeatDays, 10);
    addCustomHealthEvent({
      species: activeSpecies,
      nameEN: cleanTitle,
      nameTR: cleanTitle,
      category: customCategory,
      nextDueDateIso: customNextDue.trim(),
      repeatIntervalDays: Number.isFinite(repeat) && repeat > 0 ? repeat : undefined,
      clinicName: customClinic.trim() || undefined,
      notes: customNotes.trim() || undefined,
    });
    setCustomTitle('');
    setCustomClinic('');
    setCustomNotes('');
    setShowCustomModal(false);
  };

  const handleLogWeight = () => {
    const parsed = parseFloat(newWeightText.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0.2 || parsed > 120) {
      showToast(isTR ? 'Geçerli bir kilo (kg) girin.' : 'Please enter a valid weight in kg.');
      return;
    }
    addWeightEntry(parsed);
    setCalcWeight(parsed);
  };

  const statusColor = (status: 'completed' | 'overdue' | 'due_soon' | 'upcoming' | 'on_track') => {
    if (status === 'completed' || status === 'on_track') return COLORS.calmGreen;
    if (status === 'overdue') return COLORS.codeRed;
    if (status === 'due_soon') return COLORS.amberDark;
    return COLORS.inkMuted;
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageTitle}>{t(locale, 'health.title')}</Text>

      {/* Non-Medical Informational Disclaimer */}
      <View style={styles.disclaimerBanner}>
        <Text style={styles.disclaimerText}>
          ℹ️ {isTR ? NON_MEDICAL_DISCLAIMER_TR : NON_MEDICAL_DISCLAIMER_EN}
        </Text>
      </View>

      {/* 1. LIVE NUTRITION & HYDRATION TRACKER */}
      <View style={[styles.nutriHeroCard, SHADOWS.card]}>
        <View style={styles.stageHeader}>
          <View>
            <Text style={styles.stageEyebrow}>
              🍽️ {t(locale, 'nutrition.title').toUpperCase()}
            </Text>
            <Text style={styles.stageName}>
              {nutritionSummary.consumedKcal} / {nutritionSummary.plan.dailyKcal} kcal
            </Text>
          </View>
          <View style={styles.stagePercentBadge}>
            <Text style={styles.stagePercentText}>{nutritionSummary.calorieProgressPercent}%</Text>
          </View>
        </View>

        <View style={styles.stageTrack}>
          <View
            style={[
              styles.stageFill,
              { width: `${Math.max(6, Math.min(100, nutritionSummary.calorieProgressPercent))}%` },
            ]}
          />
        </View>

        <Text style={styles.stageSub}>
          {t(locale, 'nutrition.mealsToday', {
            done: nutritionSummary.mealsLoggedToday,
            target: nutritionSummary.mealsTargetToday,
          })}{' '}
          • {t(locale, 'nutrition.remaining', { kcal: nutritionSummary.remainingKcal })} •{' '}
          {t(locale, 'nutrition.treatsToday', { kcal: nutritionSummary.treatKcal })}
        </Text>

        {/* Hydration Live Bar */}
        <View style={styles.hydrationBox}>
          <View style={styles.hydrationRow}>
            <Text style={styles.hydrationTitle}>💧 {t(locale, 'nutrition.hydrationTitle')}</Text>
            <Text style={styles.hydrationVal}>
              {t(locale, 'nutrition.waterLogged', {
                ml: nutritionSummary.waterLoggedMl,
                target: nutritionSummary.waterTargetMl,
              })}{' '}
              ({nutritionSummary.hydrationProgressPercent}%)
            </Text>
          </View>
          <View style={styles.hydrationTrack}>
            <View
              style={[
                styles.hydrationFill,
                {
                  width: `${Math.max(6, Math.min(100, nutritionSummary.hydrationProgressPercent))}%`,
                },
              ]}
            />
          </View>
        </View>

        {/* Quick Log Meal / Water / Treat Controls */}
        <View style={styles.quickLogRow}>
          <Pressable
            style={styles.quickLogPill}
            onPress={() =>
              logEvent('meal', {
                foodType: isCat ? 'wet' : 'kibble',
                grams: isCat ? 85 : nutritionSummary.plan.gramsPerMeal,
                kcal: isCat
                  ? 75
                  : Math.round(
                      (nutritionSummary.plan.gramsPerMeal / 100) *
                        nutritionSummary.plan.kcalPer100g,
                    ),
              })
            }
          >
            <Text style={styles.quickLogPillText}>
              + {isCat ? (isTR ? 'Yaş Mama' : 'Wet Meal') : t(locale, 'nutrition.logMeal')}
            </Text>
          </Pressable>
          <Pressable
            style={styles.quickLogPill}
            onPress={() => logEvent('water', { amountMl: isCat ? 50 : 120 })}
          >
            <Text style={styles.quickLogPillText}>
              + {isCat ? '50 ml 💧' : '120 ml 💧'}
            </Text>
          </Pressable>
          <Pressable
            style={styles.quickLogPill}
            onPress={() => logEvent('treat', { foodType: 'treat', grams: 10, kcal: 30 })}
          >
            <Text style={styles.quickLogPillText}>+ {t(locale, 'logger.treat')}</Text>
          </Pressable>
        </View>
      </View>

      {/* 2. FULL DATE-TRACKED VACCINE & PREVENTIVE SCHEDULE (#8) */}
      <View style={[styles.card, SHADOWS.card]}>
        <View style={styles.cardHeadRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>💉 {t(locale, 'health.vaccinesTitle')}</Text>
            <Text style={styles.cardSub}>
              {isTR
                ? 'Tarih düzenlemek veya yapılan aşıyı işaretlemek için dokunun.'
                : 'Tap any vaccine to log administered date, next booster date & clinic.'}
            </Text>
          </View>
          <Pressable style={styles.addCustomBtn} onPress={() => setShowCustomModal(true)}>
            <Text style={styles.addCustomBtnText}>+ {isTR ? 'Tarih Ekle' : 'Add Date'}</Text>
          </Pressable>
        </View>

        {/* Status Summary Strip */}
        <View style={styles.vaxSummaryRow}>
          <View style={[styles.vaxStatPill, { backgroundColor: COLORS.codeRedSoft }]}>
            <Text style={[styles.vaxStatText, { color: COLORS.codeRed }]}>
              {overdueCount} {t(locale, 'vaccine.status.overdue')}
            </Text>
          </View>
          <View style={[styles.vaxStatPill, { backgroundColor: COLORS.amberSoft }]}>
            <Text style={[styles.vaxStatText, { color: COLORS.amberDark }]}>
              {dueSoonCount} {t(locale, 'vaccine.status.due_soon')}
            </Text>
          </View>
          <View style={[styles.vaxStatPill, { backgroundColor: COLORS.calmGreenSoft }]}>
            <Text style={[styles.vaxStatText, { color: COLORS.calmGreen }]}>
              {completedCount} {t(locale, 'vaccine.upToDate')}
            </Text>
          </View>
        </View>

        <View style={[styles.chipRow, { marginVertical: 10 }]}>
          {(['all', 'core', 'lifestyle'] as const).map((cat) => (
            <Pressable
              key={cat}
              onPress={() => setVaccineFilter(cat)}
              style={[styles.miniChip, vaccineFilter === cat && styles.miniChipActive]}
            >
              <Text
                style={[styles.miniChipText, vaccineFilter === cat && styles.miniChipTextActive]}
              >
                {cat === 'all'
                  ? isTR
                    ? 'Tümü'
                    : 'All'
                  : cat === 'core'
                    ? isTR
                      ? 'Temel (Core)'
                      : 'Core'
                    : isTR
                      ? 'Yaşam Tarzı'
                      : 'Lifestyle'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={{ gap: 8 }}>
          {filteredVaccines.map((vax) => {
            const done = vax.status === 'completed';
            const badgeColor = statusColor(vax.status);
            const countdownLabel =
              vax.status === 'overdue'
                ? t(locale, 'vaccine.daysOverdue', { days: vax.daysOverdue })
                : vax.status === 'due_soon'
                  ? vax.daysUntilDue === 0
                    ? t(locale, 'vaccine.dueToday')
                    : t(locale, 'vaccine.daysRemaining', { days: vax.daysUntilDue })
                  : vax.status === 'completed'
                    ? t(locale, 'vaccine.upToDate')
                    : t(locale, 'vaccine.daysRemaining', { days: Math.max(0, vax.daysUntilDue) });

            return (
              <Pressable
                key={vax.id}
                onPress={() => openVaccineEditor(vax)}
                style={[
                  styles.vaxRow,
                  done && styles.vaxRowDone,
                  vax.status === 'overdue' && styles.vaxRowOverdue,
                ]}
              >
                <View style={[styles.checkbox, done && styles.checkboxDone]}>
                  <Text style={styles.checkboxMark}>{done ? '✓' : ''}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.vaxHead}>
                    <Text style={styles.vaxTitle}>
                      {isTR ? vax.nameTR : vax.nameEN}
                    </Text>
                    <Text style={[styles.vaxStatusPill, { color: badgeColor }]}>
                      {countdownLabel}
                    </Text>
                  </View>

                  {/* Exact Dates Strip */}
                  <View style={styles.datesRow}>
                    {vax.completedDateIso && (
                      <Text style={styles.dateChip}>
                        ✓ {isTR ? 'Yapıldı:' : 'Done:'} {vax.completedDateIso}
                      </Text>
                    )}
                    <Text style={styles.dateChipDue}>
                      📅 {isTR ? 'Sonraki:' : 'Next:'} {vax.nextDueDateIso ?? vax.dueDateIso}
                    </Text>
                  </View>

                  {vax.clinicName && (
                    <Text style={styles.vaxClinic}>🏥 {vax.clinicName}</Text>
                  )}
                  <Text style={styles.vaxNotes} numberOfLines={2}>
                    {vax.logNotes || (isTR ? vax.notesTR : vax.notesEN)}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Custom Non-Vaccine Vet Checkup / Dental Dates */}
        {customNonVaccineEvents.length > 0 && (
          <View style={{ marginTop: 14, gap: 8 }}>
            <Text style={styles.customSubhead}>
              📅 {t(locale, 'vaccine.customTitle')}
            </Text>
            {customNonVaccineEvents.map((ev) => (
              <View key={ev.id} style={styles.prevRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.vaxTitle}>{isTR ? ev.nameTR : ev.nameEN}</Text>
                  <Text style={styles.dateChipDue}>
                    📅 {ev.nextDueDateIso}
                    {ev.clinicName ? ` • 🏥 ${ev.clinicName}` : ''}
                  </Text>
                </View>
                <Pressable
                  onPress={() => deleteCustomHealthEvent(ev.id)}
                  style={styles.deleteMiniBtn}
                >
                  <Text style={styles.deleteMiniTxt}>{isTR ? 'Sil' : 'Remove'}</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* 3. MONTHLY / ONGOING PREVENTATIVES (DATE-TRACKED) */}
      <View style={[styles.card, SHADOWS.card]}>
        <Text style={styles.cardTitle}>🛡️ {t(locale, 'health.preventativesTitle')}</Text>
        <View style={{ gap: 9, marginTop: 10 }}>
          {preventatives.map((rem) => {
            const col = statusColor(rem.status);
            return (
              <Pressable
                key={rem.id}
                onPress={() => openPrevEditor(rem)}
                style={styles.prevRow}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.vaxTitle}>{isTR ? rem.nameTR : rem.nameEN}</Text>
                  <Text style={styles.vaxNotes}>{isTR ? rem.notesTR : rem.notesEN}</Text>
                  <View style={styles.datesRow}>
                    {rem.lastCompletedIso && (
                      <Text style={styles.dateChip}>✓ {rem.lastCompletedIso}</Text>
                    )}
                    <Text style={[styles.vaxStatus, { color: col }]}>
                      📅 {rem.nextDueIso} (
                      {rem.daysUntilDue < 0
                        ? t(locale, 'vaccine.daysOverdue', { days: Math.abs(rem.daysUntilDue) })
                        : t(locale, 'vaccine.daysRemaining', { days: rem.daysUntilDue })}
                      )
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => markPreventativeCompleted(rem.id)}
                  style={styles.prevDoneBtn}
                >
                  <Text style={styles.prevDoneText}>{isTR ? '✓ Bugün' : '✓ Today'}</Text>
                </Pressable>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* 4. VIRAL CARDS: WEEKLY REPORT CARD & VET/SITTER PASSPORT */}
      <View style={styles.cardActionRow}>
        <Pressable
          style={[styles.launchTile, { backgroundColor: COLORS.pine }, SHADOWS.card]}
          onPress={() => setShowReportModal(true)}
        >
          <Text style={styles.launchEmoji}>🏆</Text>
          <Text style={[styles.launchTitle, { color: COLORS.oatmeal }]}>
            {t(locale, 'report.title')}
          </Text>
          <Text style={[styles.launchSub, { color: COLORS.sage }]}>
            {isTR ? '9:16 Hikaye Kartı' : '9:16 Viral Story'}
          </Text>
        </Pressable>

        <Pressable
          style={[styles.launchTile, { backgroundColor: COLORS.terracotta }, SHADOWS.card]}
          onPress={() => setShowPassportModal(true)}
        >
          <Text style={styles.launchEmoji}>🪪</Text>
          <Text style={[styles.launchTitle, { color: COLORS.white }]}>
            {isTR ? 'Bakım Pasaportu' : 'Care Passport'}
          </Text>
          <Text style={[styles.launchSub, { color: COLORS.oatmeal }]}>
            {isTR ? 'Tam Aşı Tarihleri' : 'Full Vaccine Dates'}
          </Text>
        </Pressable>
      </View>

      {/* 5. LIFE STAGE PROGRESSION */}
      <View style={[styles.stageCard, SHADOWS.card]}>
        <View style={styles.stageHeader}>
          <View>
            <Text style={styles.stageEyebrow}>{t(locale, 'health.stageProgress')}</Text>
            <Text style={styles.stageName}>
              {isTR ? lifeStage.labelTR : lifeStage.labelEN}
            </Text>
          </View>
          <View style={styles.stagePercentBadge}>
            <Text style={styles.stagePercentText}>{lifeStage.adultTransitionPercent}%</Text>
          </View>
        </View>

        <View style={styles.stageTrack}>
          <View
            style={[
              styles.stageFill,
              { width: `${Math.max(8, lifeStage.adultTransitionPercent)}%` },
            ]}
          />
        </View>

        <Text style={styles.stageSub}>
          {lifeStage.weeksUntilAdult > 0
            ? t(locale, 'health.weeksToAdult', { weeks: lifeStage.weeksUntilAdult })
            : `🎓 ${isCat ? (isTR ? 'Yetişkin Kedi Bakımı!' : 'Adult Cat Stage!') : t(locale, 'health.adultReached')}`}
        </Text>
      </View>

      {/* 6. BREED WEIGHT GROWTH CURVE SVG CHART */}
      <View style={[styles.card, SHADOWS.card]}>
        <View style={styles.cardHeadRow}>
          <View>
            <Text style={styles.cardTitle}>📈 {t(locale, 'health.weightTitle')}</Text>
            <Text style={styles.cardSub}>
              {t(locale, 'health.weightExpected', {
                weeks: Math.round(activeAgeWeeks),
                min: weightPercentile.expectedMinKg,
                max: weightPercentile.expectedMaxKg,
              })}
            </Text>
          </View>
          <View style={styles.percentilePill}>
            <Text style={styles.percentileText}>
              {t(locale, 'health.weightPercentile', { percentile: weightPercentile.percentile })}
            </Text>
          </View>
        </View>

        <WeightGrowthChart
          curvePoints={weightPercentile.curvePoints}
          loggedWeights={activeWeights}
          currentAgeWeeks={activeAgeWeeks}
          currentWeightKg={activePuppy.currentWeightKg}
          locale={locale}
        />

        <View style={styles.weightMetaRow}>
          <Text style={styles.weightBadge}>
            ✅ {t(locale, `health.weightStatus.${weightPercentile.status}`)}
          </Text>
          <Text style={styles.weightProj}>
            {t(locale, 'health.weightProjected', {
              kg: weightPercentile.projectedAdultWeightKg,
            })}
          </Text>
        </View>

        <View style={styles.weightInputRow}>
          <TextInput
            value={newWeightText}
            onChangeText={setNewWeightText}
            keyboardType="decimal-pad"
            placeholder="kg"
            placeholderTextColor={COLORS.inkSubtle}
            style={styles.weightInput}
          />
          <Pressable style={styles.logWeightBtn} onPress={handleLogWeight}>
            <Text style={styles.logWeightBtnText}>
              + {isTR ? 'Kilo Kaydet (kg)' : 'Log Weight (kg)'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* 7. INTERACTIVE RER x MER PORTION CALCULATOR */}
      <View style={[styles.card, SHADOWS.card]}>
        <Text style={styles.cardTitle}>🥣 {t(locale, 'health.nutritionTitle')}</Text>
        <Text style={styles.cardSub}>
          RER = 70 × kg^0.75 • MER ×{liveNutrition.merFactor} (
          {isTR ? lifeStage.labelTR : lifeStage.labelEN})
        </Text>

        <View style={styles.calcRow}>
          <View style={styles.calcBox}>
            <Text style={styles.calcLabel}>{isTR ? 'Kilo (kg)' : 'Weight (kg)'}</Text>
            <View style={styles.stepper}>
              <Pressable
                style={styles.stepMini}
                onPress={() =>
                  setCalcWeight((w) => Math.max(0.5, Number((w - 0.5).toFixed(1))))
                }
              >
                <Text style={styles.stepMiniTxt}>−</Text>
              </Pressable>
              <Text style={styles.stepVal}>{calcWeight.toFixed(1)}</Text>
              <Pressable
                style={styles.stepMini}
                onPress={() =>
                  setCalcWeight((w) => Math.min(85, Number((w + 0.5).toFixed(1))))
                }
              >
                <Text style={styles.stepMiniTxt}>+</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.calcBox}>
            <Text style={styles.calcLabel}>kcal / 100g</Text>
            <View style={styles.stepper}>
              <Pressable
                style={styles.stepMini}
                onPress={() => setCalcKcalPer100g((k) => Math.max(280, k - 15))}
              >
                <Text style={styles.stepMiniTxt}>−</Text>
              </Pressable>
              <Text style={styles.stepVal}>{calcKcalPer100g}</Text>
              <Pressable
                style={styles.stepMini}
                onPress={() => setCalcKcalPer100g((k) => Math.min(480, k + 15))}
              >
                <Text style={styles.stepMiniTxt}>+</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.chipRow}>
          {(['low', 'moderate', 'high'] as const).map((lvl) => (
            <Pressable
              key={lvl}
              onPress={() => setCalcActivity(lvl)}
              style={[styles.miniChip, calcActivity === lvl && styles.miniChipActive]}
            >
              <Text
                style={[styles.miniChipText, calcActivity === lvl && styles.miniChipTextActive]}
              >
                {lvl === 'low'
                  ? isTR
                    ? 'Sakin'
                    : 'Low'
                  : lvl === 'moderate'
                    ? isTR
                      ? 'Orta'
                      : 'Moderate'
                    : isTR
                      ? 'Aktif'
                      : 'High'}
              </Text>
            </Pressable>
          ))}
          <Pressable
            onPress={() => setCalcNeutered((n) => !n)}
            style={[styles.miniChip, calcNeutered && styles.miniChipActive]}
          >
            <Text style={[styles.miniChipText, calcNeutered && styles.miniChipTextActive]}>
              {calcNeutered ? '✓ ' : ''}
              {isTR ? 'Kısırlaştırılmış' : 'Neutered'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.nutritionGrid}>
          <View style={styles.nutriTile}>
            <Text style={styles.nutriNum}>{liveNutrition.dailyKcal}</Text>
            <Text style={styles.nutriLbl}>{t(locale, 'health.dailyKcal')} (kcal)</Text>
          </View>
          <View style={styles.nutriTile}>
            <Text style={styles.nutriNum}>
              {isCat
                ? `${liveNutrition.mixedDryGramsPerDay}g+${liveNutrition.mixedWetGramsPerDay}g`
                : `${liveNutrition.dryFoodGramsPerDay}g`}
            </Text>
            <Text style={styles.nutriLbl}>
              {isCat
                ? t(locale, 'nutrition.mixedPlan')
                : `${t(locale, 'health.dryFoodDay')} (~${liveNutrition.cupsPerDayApprox}c)`}
            </Text>
          </View>
          <View style={styles.nutriTile}>
            <Text style={styles.nutriNum}>{liveNutrition.gramsPerMeal}g</Text>
            <Text style={styles.nutriLbl}>
              {t(locale, 'health.perMeal', { meals: liveNutrition.mealsPerDay })}
            </Text>
          </View>
          <View style={styles.nutriTile}>
            <Text style={styles.nutriNum}>{liveNutrition.dailyWaterTargetMl} ml</Text>
            <Text style={styles.nutriLbl}>{t(locale, 'health.waterRange')}</Text>
          </View>
        </View>
      </View>

      {/* VACCINE DATE EDITOR MODAL (#8) */}
      <Modal
        visible={editingVaccine !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setEditingVaccine(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, SHADOWS.floating]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={2}>
                💉 {editingVaccine ? (isTR ? editingVaccine.nameTR : editingVaccine.nameEN) : ''}
              </Text>
              <Pressable onPress={() => setEditingVaccine(null)} style={styles.modalCloseBtn}>
                <Text style={styles.modalCloseTxt}>✕</Text>
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 430 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalLabel}>{t(locale, 'vaccine.administeredDate')}</Text>
              <TextInput
                value={vaxAdminDate}
                onChangeText={setVaxAdminDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={COLORS.inkSubtle}
                style={styles.modalInput}
              />
              <View style={styles.quickDateRow}>
                {[
                  { label: isTR ? 'Bugün' : 'Today', offset: 0 },
                  { label: isTR ? 'Dün' : 'Yesterday', offset: -1 },
                  { label: isTR ? '1 Hafta Önce' : '1w Ago', offset: -7 },
                ].map((opt) => (
                  <Pressable
                    key={opt.label}
                    onPress={() => {
                      const d = addDaysToIso(todayIso, opt.offset);
                      setVaxAdminDate(d);
                      if (editingVaccine) {
                        setVaxNextDueDate(
                          computeNextBoosterDateIso(
                            editingVaccine.id,
                            d,
                            editingVaccine.boosterIntervalDays,
                          ),
                        );
                      }
                    }}
                    style={styles.quickDateChip}
                  >
                    <Text style={styles.quickDateText}>{opt.label}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.modalLabel}>{t(locale, 'vaccine.nextDueDate')}</Text>
              <TextInput
                value={vaxNextDueDate}
                onChangeText={setVaxNextDueDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={COLORS.inkSubtle}
                style={styles.modalInput}
              />
              <View style={styles.quickDateRow}>
                {[
                  { label: '+28d', days: 28 },
                  { label: '+90d', days: 90 },
                  { label: '+1y', days: 365 },
                ].map((opt) => (
                  <Pressable
                    key={opt.label}
                    onPress={() => {
                      const base = isValidIsoDate(vaxAdminDate) ? vaxAdminDate : todayIso;
                      setVaxNextDueDate(addDaysToIso(base, opt.days));
                    }}
                    style={styles.quickDateChip}
                  >
                    <Text style={styles.quickDateText}>{opt.label}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.modalLabel}>{t(locale, 'vaccine.clinicName')}</Text>
              <TextInput
                value={vaxClinic}
                onChangeText={setVaxClinic}
                placeholder={isTR ? 'ör. Pati Veteriner Kliniği' : 'e.g. Oakwood Vet Care'}
                placeholderTextColor={COLORS.inkSubtle}
                style={styles.modalInput}
              />

              <Text style={styles.modalLabel}>{t(locale, 'vaccine.notes')}</Text>
              <TextInput
                value={vaxNotes}
                onChangeText={setVaxNotes}
                placeholder={isTR ? 'Lot no veya hekim notu...' : 'Batch # or vet notes...'}
                placeholderTextColor={COLORS.inkSubtle}
                style={styles.modalInput}
              />
            </ScrollView>

            <View style={styles.modalFooterRow}>
              {editingVaccine?.completedDateIso && (
                <Pressable
                  style={styles.clearDateBtn}
                  onPress={() => {
                    if (editingVaccine.isCustom) {
                      deleteCustomHealthEvent(editingVaccine.id);
                    } else {
                      clearVaccineLog(editingVaccine.id);
                    }
                    setEditingVaccine(null);
                  }}
                >
                  <Text style={styles.clearDateTxt}>
                    {editingVaccine.isCustom ? (isTR ? 'Sil' : 'Delete') : isTR ? 'Temizle' : 'Clear'}
                  </Text>
                </Pressable>
              )}
              <Pressable style={styles.saveModalBtn} onPress={handleSaveVaccineEditor}>
                <Text style={styles.saveModalTxt}>💾 {t(locale, 'common.save')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* PREVENTATIVE DATE EDITOR MODAL (#8) */}
      <Modal
        visible={editingPrev !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setEditingPrev(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, SHADOWS.floating]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={2}>
                🛡️ {editingPrev ? (isTR ? editingPrev.nameTR : editingPrev.nameEN) : ''}
              </Text>
              <Pressable onPress={() => setEditingPrev(null)} style={styles.modalCloseBtn}>
                <Text style={styles.modalCloseTxt}>✕</Text>
              </Pressable>
            </View>

            <Text style={styles.modalLabel}>{t(locale, 'vaccine.administeredDate')}</Text>
            <TextInput
              value={prevDoneDate}
              onChangeText={setPrevDoneDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.modalInput}
            />
            <Text style={styles.modalLabel}>{t(locale, 'vaccine.nextDueDate')}</Text>
            <TextInput
              value={prevNextDueDate}
              onChangeText={setPrevNextDueDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.modalInput}
            />
            <Text style={styles.modalLabel}>{t(locale, 'vaccine.clinicName')}</Text>
            <TextInput
              value={prevClinic}
              onChangeText={setPrevClinic}
              placeholder={isTR ? 'Klinik veya ürün adı' : 'Clinic or product brand'}
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.modalInput}
            />
            <Text style={styles.modalLabel}>{t(locale, 'vaccine.notes')}</Text>
            <TextInput
              value={prevNotes}
              onChangeText={setPrevNotes}
              placeholder={isTR ? 'Doz veya notlar...' : 'Dose or notes...'}
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.modalInput}
            />

            <Pressable style={[styles.saveModalBtn, { marginTop: 12 }]} onPress={handleSavePrevEditor}>
              <Text style={styles.saveModalTxt}>💾 {t(locale, 'common.save')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ADD CUSTOM VACCINE / VET DATE MODAL (#8) */}
      <Modal
        visible={showCustomModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCustomModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, SHADOWS.floating]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>📅 {t(locale, 'vaccine.addCustom')}</Text>
              <Pressable onPress={() => setShowCustomModal(false)} style={styles.modalCloseBtn}>
                <Text style={styles.modalCloseTxt}>✕</Text>
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 430 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalLabel}>
                {isTR ? 'Kategori' : 'Category'}
              </Text>
              <View style={styles.chipRow}>
                {(['vaccine', 'parasite', 'checkup', 'dental', 'other'] as const).map((cat) => (
                  <Pressable
                    key={cat}
                    onPress={() => setCustomCategory(cat)}
                    style={[styles.miniChip, customCategory === cat && styles.miniChipActive]}
                  >
                    <Text
                      style={[
                        styles.miniChipText,
                        customCategory === cat && styles.miniChipTextActive,
                      ]}
                    >
                      {t(locale, `vaccine.customCategory.${cat}`)}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.modalLabel}>
                {isTR ? 'Aşı veya Randevu Adı' : 'Vaccine or Checkup Name'}
              </Text>
              <TextInput
                value={customTitle}
                onChangeText={setCustomTitle}
                placeholder={
                  isTR
                    ? 'ör. Yıllık Veteriner Muayenesi, İç Parazit'
                    : 'e.g. Annual Wellness Exam, Lyme Booster'
                }
                placeholderTextColor={COLORS.inkSubtle}
                style={styles.modalInput}
              />

              <Text style={styles.modalLabel}>{t(locale, 'vaccine.nextDueDate')}</Text>
              <TextInput
                value={customNextDue}
                onChangeText={setCustomNextDue}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={COLORS.inkSubtle}
                style={styles.modalInput}
              />
              <View style={styles.quickDateRow}>
                {[
                  { label: '+14d', days: 14 },
                  { label: '+30d', days: 30 },
                  { label: '+90d', days: 90 },
                  { label: '+1y', days: 365 },
                ].map((opt) => (
                  <Pressable
                    key={opt.label}
                    onPress={() => setCustomNextDue(addDaysToIso(todayIso, opt.days))}
                    style={styles.quickDateChip}
                  >
                    <Text style={styles.quickDateText}>{opt.label}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.modalLabel}>{t(locale, 'vaccine.repeatDays')}</Text>
              <TextInput
                value={customRepeatDays}
                onChangeText={setCustomRepeatDays}
                keyboardType="number-pad"
                placeholder="365"
                placeholderTextColor={COLORS.inkSubtle}
                style={styles.modalInput}
              />

              <Text style={styles.modalLabel}>{t(locale, 'vaccine.clinicName')}</Text>
              <TextInput
                value={customClinic}
                onChangeText={setCustomClinic}
                placeholder={isTR ? 'Klinik adı (isteğe bağlı)' : 'Clinic name (optional)'}
                placeholderTextColor={COLORS.inkSubtle}
                style={styles.modalInput}
              />

              <Text style={styles.modalLabel}>{t(locale, 'vaccine.notes')}</Text>
              <TextInput
                value={customNotes}
                onChangeText={setCustomNotes}
                placeholder={isTR ? 'Notlar...' : 'Notes...'}
                placeholderTextColor={COLORS.inkSubtle}
                style={styles.modalInput}
              />
            </ScrollView>

            <Pressable
              style={[styles.saveModalBtn, { marginTop: 12 }]}
              onPress={handleCreateCustomEvent}
            >
              <Text style={styles.saveModalTxt}>+ {t(locale, 'common.save')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <WeeklyReportModal
        visible={showReportModal}
        onClose={() => setShowReportModal(false)}
        report={weeklyReport}
        puppyAvatar={activePuppy.avatarEmoji ?? (isCat ? '🐱' : '🐶')}
        locale={locale}
        onToast={showToast}
      />

      <CarePassportModal
        visible={showPassportModal}
        onClose={() => setShowPassportModal(false)}
        passport={carePassport}
        puppy={activePuppy}
        locale={locale}
        onSaveDetails={updateActivePuppy}
        onToast={showToast}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.oatmeal },
  content: {
    padding: 16,
    paddingBottom: 100,
    gap: 13,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  pageTitle: {
    fontSize: 25,
    fontWeight: '800',
    fontFamily: FONTS.editorial,
    color: COLORS.pine,
  },
  disclaimerBanner: {
    backgroundColor: COLORS.amberSoft,
    borderRadius: RADII.md,
    padding: 12,
    borderWidth: 1,
    borderColor: `${COLORS.amber}66`,
  },
  disclaimerText: {
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.ink,
    fontWeight: '600',
  },
  nutriHeroCard: {
    backgroundColor: COLORS.pine,
    borderRadius: RADII.xl,
    padding: 16,
    gap: 10,
  },
  hydrationBox: {
    backgroundColor: COLORS.pineLight,
    borderRadius: RADII.md,
    padding: 10,
    gap: 6,
  },
  hydrationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hydrationTitle: {
    color: COLORS.oatmeal,
    fontSize: 12,
    fontWeight: '800',
  },
  hydrationVal: {
    color: COLORS.amber,
    fontSize: 11.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  hydrationTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: RADII.pill,
    overflow: 'hidden',
  },
  hydrationFill: {
    height: '100%',
    backgroundColor: '#56B8D9',
    borderRadius: RADII.pill,
  },
  quickLogRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickLogPill: {
    flex: 1,
    backgroundColor: COLORS.oatmeal,
    paddingVertical: 10,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  quickLogPillText: {
    color: COLORS.pine,
    fontSize: 11.5,
    fontWeight: '900',
  },
  stageCard: {
    backgroundColor: COLORS.pine,
    borderRadius: RADII.lg,
    padding: 16,
  },
  stageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  stageEyebrow: {
    color: COLORS.sage,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  stageName: {
    color: COLORS.oatmeal,
    fontSize: 21,
    fontWeight: '800',
    fontFamily: FONTS.editorial,
    marginTop: 2,
  },
  stagePercentBadge: {
    backgroundColor: COLORS.amber,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  stagePercentText: {
    color: COLORS.pine,
    fontSize: 13,
    fontWeight: '900',
  },
  stageTrack: {
    height: 10,
    backgroundColor: COLORS.pineLight,
    borderRadius: RADII.pill,
    overflow: 'hidden',
    marginBottom: 6,
  },
  stageFill: {
    height: '100%',
    backgroundColor: COLORS.amber,
    borderRadius: RADII.pill,
  },
  stageSub: {
    color: COLORS.sage,
    fontSize: 12,
    fontWeight: '600',
  },
  cardActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  launchTile: {
    flex: 1,
    borderRadius: RADII.lg,
    padding: 15,
  },
  launchEmoji: { fontSize: 24, marginBottom: 6 },
  launchTitle: { fontSize: 15, fontWeight: '800' },
  launchSub: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
  },
  cardSub: {
    fontSize: 12,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  addCustomBtn: {
    backgroundColor: COLORS.terracotta,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADII.pill,
  },
  addCustomBtnText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '900',
  },
  vaxSummaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  vaxStatPill: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: RADII.sm,
    alignItems: 'center',
  },
  vaxStatText: {
    fontSize: 11,
    fontWeight: '900',
  },
  percentilePill: {
    backgroundColor: COLORS.sageSoft,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  percentileText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.pine,
  },
  weightMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 10,
    flexWrap: 'wrap',
    gap: 6,
  },
  weightBadge: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.calmGreen,
  },
  weightProj: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.pine,
  },
  weightInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  weightInput: {
    width: 96,
    backgroundColor: COLORS.oatmeal,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  logWeightBtn: {
    flex: 1,
    backgroundColor: COLORS.pine,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
  },
  logWeightBtnText: {
    color: COLORS.oatmeal,
    fontSize: 13,
    fontWeight: '800',
  },
  calcRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    marginBottom: 10,
  },
  calcBox: { flex: 1 },
  calcLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.inkMuted,
    marginBottom: 5,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.oatmeal,
    borderRadius: RADII.sm,
    padding: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stepMini: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: COLORS.sage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepMiniTxt: { fontSize: 16, fontWeight: '900', color: COLORS.pine },
  stepVal: { fontSize: 14, fontWeight: '800', color: COLORS.ink },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 10,
  },
  miniChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.oatmeal,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  miniChipActive: {
    backgroundColor: COLORS.pine,
    borderColor: COLORS.pine,
  },
  miniChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.ink,
  },
  miniChipTextActive: {
    color: COLORS.oatmeal,
  },
  nutritionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  nutriTile: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: COLORS.oatmeal,
    borderRadius: RADII.md,
    padding: 12,
  },
  nutriNum: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.pine,
  },
  nutriLbl: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  vaxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 11,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  vaxRowDone: {
    backgroundColor: COLORS.calmGreenSoft,
    borderColor: `${COLORS.calmGreen}44`,
  },
  vaxRowOverdue: {
    backgroundColor: COLORS.codeRedSoft,
    borderColor: `${COLORS.codeRed}44`,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.pine,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxDone: {
    backgroundColor: COLORS.calmGreen,
    borderColor: COLORS.calmGreen,
  },
  checkboxMark: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '900',
  },
  vaxHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  vaxTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  vaxStatusPill: {
    fontSize: 10.5,
    fontWeight: '900',
  },
  datesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  dateChip: {
    fontSize: 10.5,
    fontWeight: '800',
    color: COLORS.calmGreen,
    fontFamily: FONTS.mono,
  },
  dateChipDue: {
    fontSize: 10.5,
    fontWeight: '800',
    color: COLORS.pine,
    fontFamily: FONTS.mono,
  },
  vaxClinic: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.pineMuted,
    marginTop: 2,
  },
  vaxNotes: {
    fontSize: 11,
    color: COLORS.inkSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  vaxStatus: {
    fontSize: 11,
    fontWeight: '800',
  },
  customSubhead: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.pine,
    textTransform: 'uppercase',
  },
  prevRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.oatmeal,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  prevDoneBtn: {
    backgroundColor: COLORS.pine,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: RADII.sm,
  },
  prevDoneText: {
    color: COLORS.oatmeal,
    fontSize: 11.5,
    fontWeight: '800',
  },
  deleteMiniBtn: {
    backgroundColor: COLORS.codeRedSoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADII.sm,
  },
  deleteMiniTxt: {
    color: COLORS.codeRed,
    fontSize: 11,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 32, 26, 0.72)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.oatmeal,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  modalTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    fontFamily: FONTS.editorial,
    color: COLORS.pine,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.oatmealDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseTxt: { fontSize: 14, fontWeight: '800', color: COLORS.ink },
  modalLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: COLORS.pine,
    marginTop: 8,
    marginBottom: 5,
  },
  modalInput: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
    fontFamily: FONTS.mono,
  },
  quickDateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
    marginBottom: 4,
  },
  quickDateChip: {
    backgroundColor: COLORS.sageSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  quickDateText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.pine,
  },
  modalFooterRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  clearDateBtn: {
    backgroundColor: COLORS.codeRedSoft,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: RADII.md,
    justifyContent: 'center',
  },
  clearDateTxt: {
    color: COLORS.codeRed,
    fontSize: 13,
    fontWeight: '800',
  },
  saveModalBtn: {
    flex: 1,
    backgroundColor: COLORS.pine,
    paddingVertical: 13,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  saveModalTxt: {
    color: COLORS.oatmeal,
    fontSize: 14,
    fontWeight: '900',
  },
});
