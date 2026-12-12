import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import {
  formatCountdownSeconds,
  getBreedDisplayName,
  getEventTypeLabel,
  t,
  type EventType,
} from '@pawpulse/core';
import { LandsharkMeter } from '../components/LandsharkMeter';
import { SweetSpotGauge } from '../components/SweetSpotGauge';
import { WeeklyReportModal } from '../components/WeeklyReportModal';
import { useApp, type LogEventOptions } from '../context/AppContext';
import { COLORS, FONTS, RADII, SHADOWS } from '../theme/tokens';

interface HomeScreenProps {
  onNavigateTab?: (tab: 'home' | 'toolkit' | 'health' | 'pack') => void;
}

interface QuickLogTile {
  id: string;
  type: EventType;
  emoji: string;
  labelEN: string;
  labelTR: string;
  tint: string;
  bg: string;
  options?: LogEventOptions;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigateTab }) => {
  const {
    state,
    now,
    activePuppy,
    activeSpecies,
    activeBreed,
    activeAgeWeeks,
    activeEvents,
    companionStats,
    walkProgress,
    dailyQuests,
    nutritionSummary,
    pottyPrediction,
    napPrediction,
    gamification,
    nextUpcomingHealthEvent,
    weeklyReport,
    setLocale,
    setShowPaywallModal,
    logEvent,
    deleteEvent,
    startActivitySession,
    finishActivitySession,
    claimHandoff,
    releaseHandoff,
    completeHandoffWithOutcome,
    switchPuppy,
    showToast,
  } = useApp();

  const [showReportModal, setShowReportModal] = useState(false);

  const locale = state.locale;
  const isTR = locale === 'tr';
  const isCat = activeSpecies === 'cat';

  const handoff =
    state.handoffClaim && state.handoffClaim.puppyId === activePuppy.id
      ? state.handoffClaim
      : null;
  const claimElapsedSec = handoff ? Math.max(0, Math.floor((now - handoff.claimedAt) / 1000)) : 0;

  const recentEvents = [...activeEvents]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 6);

  const savedAmount = isTR
    ? `${gamification.carpetInsuranceSavedTry.toLocaleString('tr-TR')} TL`
    : `$${gamification.carpetInsuranceSavedUsd}`;

  const cycleNextPuppy = () => {
    if (state.puppies.length <= 1) return;
    const idx = state.puppies.findIndex((p) => p.id === activePuppy.id);
    const next = state.puppies[(idx + 1) % state.puppies.length];
    switchPuppy(next.id);
  };

  const formatTimeAgo = (ts: number) => {
    const mins = Math.max(0, Math.round((now - ts) / 60000));
    if (mins < 1) return isTR ? 'şimdi' : 'just now';
    if (mins < 60) return isTR ? `${mins} dk önce` : `${mins}m ago`;
    const hrs = Math.round(mins / 60);
    return isTR ? `${hrs} sa önce` : `${hrs}h ago`;
  };

  const quickLogGrid: QuickLogTile[] = isCat
    ? [
        {
          id: 'cat-play',
          type: 'play_session',
          emoji: '🪶',
          labelEN: 'Play +15m',
          labelTR: 'Oyun +15dk',
          tint: COLORS.terracottaDark,
          bg: COLORS.terracottaSoft,
          options: { durationMinutes: 15 },
        },
        {
          id: 'cat-wet',
          type: 'meal',
          emoji: '🥫',
          labelEN: 'Wet Meal',
          labelTR: 'Yaş Mama',
          tint: COLORS.amberDark,
          bg: COLORS.amberSoft,
          options: { foodType: 'wet', grams: 85, kcal: 75 },
        },
        {
          id: 'cat-kibble',
          type: 'meal',
          emoji: '🥣',
          labelEN: 'Dry Meal',
          labelTR: 'Kuru Mama',
          tint: COLORS.pine,
          bg: COLORS.oatmealDeep,
          options: {
            foodType: 'kibble',
            grams: Math.max(20, Math.round(nutritionSummary.plan.mixedDryGramsPerDay / 2)),
            kcal: Math.round((Math.max(20, nutritionSummary.plan.mixedDryGramsPerDay / 2) / 100) * 385),
          },
        },
        {
          id: 'cat-water',
          type: 'water',
          emoji: '💧',
          labelEN: 'Water +60ml',
          labelTR: 'Su +60ml',
          tint: COLORS.sky,
          bg: COLORS.skySoft,
          options: { amountMl: 60 },
        },
        {
          id: 'cat-litter-clean',
          type: 'litter_clean',
          emoji: '✨',
          labelEN: 'Scoop Litter',
          labelTR: 'Kum Temizle',
          tint: COLORS.calmGreen,
          bg: COLORS.calmGreenSoft,
        },
        {
          id: 'cat-litter-visit',
          type: 'litter_visit',
          emoji: '🐾',
          labelEN: 'Litter Visit',
          labelTR: 'Kum Ziyareti',
          tint: COLORS.pine,
          bg: COLORS.sageSoft,
        },
        {
          id: 'cat-nap',
          type: napPrediction.isSleeping ? 'nap_end' : 'nap_start',
          emoji: napPrediction.isSleeping ? '☀️' : '💤',
          labelEN: napPrediction.isSleeping ? 'Woke Up' : 'Catnap',
          labelTR: napPrediction.isSleeping ? 'Uyandı' : 'Kedi Uykusu',
          tint: COLORS.lavender,
          bg: COLORS.lavenderSoft,
        },
        {
          id: 'cat-groom',
          type: 'grooming',
          emoji: '🪮',
          labelEN: 'Brush Coat',
          labelTR: 'Tüy Bakımı',
          tint: COLORS.amberDark,
          bg: COLORS.amberSoft,
        },
      ]
    : [
        {
          id: 'dog-walk',
          type: 'walk_end',
          emoji: '🦮',
          labelEN: 'Walk +20m',
          labelTR: 'Yürüyüş +20dk',
          tint: COLORS.terracottaDark,
          bg: COLORS.terracottaSoft,
          options: { durationMinutes: 20, distanceKm: 1.2 },
        },
        {
          id: 'dog-meal',
          type: 'meal',
          emoji: '🍖',
          labelEN: 'Log Meal',
          labelTR: 'Mama Yedi',
          tint: COLORS.amberDark,
          bg: COLORS.amberSoft,
          options: {
            foodType: 'kibble',
            grams: nutritionSummary.plan.gramsPerMeal,
            kcal: Math.round(
              (nutritionSummary.plan.gramsPerMeal / 100) * nutritionSummary.plan.kcalPer100g,
            ),
          },
        },
        {
          id: 'dog-water',
          type: 'water',
          emoji: '💧',
          labelEN: 'Water +150ml',
          labelTR: 'Su +150ml',
          tint: COLORS.sky,
          bg: COLORS.skySoft,
          options: { amountMl: 150 },
        },
        {
          id: 'dog-treat',
          type: 'treat',
          emoji: '🦴',
          labelEN: 'Treat',
          labelTR: 'Ödül',
          tint: COLORS.amberDark,
          bg: COLORS.amberSoft,
          options: { foodType: 'treat', grams: 10, kcal: 32 },
        },
        {
          id: 'dog-pee',
          type: 'pee_outdoor',
          emoji: '🌿',
          labelEN: 'Outdoor Pee',
          labelTR: 'Dışarı Çiş',
          tint: COLORS.calmGreen,
          bg: COLORS.calmGreenSoft,
        },
        {
          id: 'dog-poop',
          type: 'poop_outdoor',
          emoji: '💩',
          labelEN: 'Outdoor Poop',
          labelTR: 'Dışarı Kaka',
          tint: COLORS.pine,
          bg: COLORS.sageSoft,
        },
        {
          id: 'dog-nap',
          type: napPrediction.isSleeping ? 'nap_end' : 'nap_start',
          emoji: napPrediction.isSleeping ? '☀️' : '💤',
          labelEN: napPrediction.isSleeping ? 'Woke Up' : 'Start Nap',
          labelTR: napPrediction.isSleeping ? 'Uyandı' : 'Uyku Başlat',
          tint: COLORS.lavender,
          bg: COLORS.lavenderSoft,
        },
        {
          id: 'dog-accident',
          type: 'pee_indoor',
          emoji: '🧻',
          labelEN: 'Accident',
          labelTR: 'Ev Kazası',
          tint: COLORS.codeRed,
          bg: COLORS.codeRedSoft,
        },
      ];

  const statPillars = [
    {
      key: 'exercise',
      emoji: isCat ? '🪶' : '🦮',
      label: isTR ? companionStats.metrics.exercise.labelTR : companionStats.metrics.exercise.labelEN,
      score: companionStats.exercise,
      color: COLORS.terracotta,
    },
    {
      key: 'nutrition',
      emoji: '🍽️',
      label: isTR ? companionStats.metrics.nutrition.labelTR : companionStats.metrics.nutrition.labelEN,
      score: companionStats.nutrition,
      color: COLORS.amber,
    },
    {
      key: 'hydration',
      emoji: '💧',
      label: isTR ? companionStats.metrics.hydration.labelTR : companionStats.metrics.hydration.labelEN,
      score: companionStats.hydration,
      color: COLORS.sky,
    },
    {
      key: 'pottyOrLitter',
      emoji: isCat ? '✨' : '🐾',
      label: isTR
        ? companionStats.metrics.pottyOrLitter.labelTR
        : companionStats.metrics.pottyOrLitter.labelEN,
      score: companionStats.pottyOrLitter,
      color: COLORS.calmGreen,
    },
    {
      key: 'rest',
      emoji: '🌙',
      label: isTR ? companionStats.metrics.rest.labelTR : companionStats.metrics.rest.labelEN,
      score: companionStats.rest,
      color: COLORS.lavender,
    },
  ];

  // Walk/Play Goal Ring geometry
  const ringSize = 86;
  const ringStroke = 8;
  const ringRadius = (ringSize - ringStroke) / 2;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringDashOffset =
    ringCirc * (1 - Math.max(0.05, Math.min(1, walkProgress.dailyProgressPercent / 100)));

  const activeSessionElapsedSec =
    walkProgress.isActiveSession && walkProgress.activeSessionStartedAt
      ? Math.max(0, Math.floor((now - walkProgress.activeSessionStartedAt) / 1000))
      : 0;

  const handleNextSuggestedAction = () => {
    const target = companionStats.nextSuggestedAction.targetEventType;
    if (target === 'walk_start' || target === 'play_start') {
      startActivitySession();
      return;
    }
    if (target === 'water') {
      logEvent('water', { amountMl: isCat ? 60 : 150 });
      return;
    }
    if (target === 'meal') {
      logEvent('meal', {
        foodType: isCat ? 'wet' : 'kibble',
        grams: isCat ? 85 : nutritionSummary.plan.gramsPerMeal,
        kcal: isCat ? 75 : Math.round((nutritionSummary.plan.gramsPerMeal / 100) * 375),
      });
      return;
    }
    if (target) {
      logEvent(target);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Editorial Top Bar */}
      <View style={styles.topHeader}>
        <Pressable onPress={cycleNextPuppy} style={styles.puppyPill}>
          <Text style={{ fontSize: 22 }}>
            {activePuppy.avatarEmoji ?? (isCat ? '🐱' : '🐶')}
          </Text>
          <View>
            <Text style={styles.puppyName}>
              {activePuppy.name} {state.puppies.length > 1 ? '▾' : ''}
            </Text>
            <Text style={styles.puppySub}>
              {getBreedDisplayName(activeBreed, locale)} • {Math.round(activeAgeWeeks)}
              {isTR ? 'h' : 'w'}
            </Text>
          </View>
        </Pressable>

        <View style={styles.topActions}>
          <Pressable
            onPress={() => setLocale(locale === 'en' ? 'tr' : 'en')}
            style={styles.pillBtn}
          >
            <Text style={styles.pillBtnText}>{locale === 'en' ? 'EN' : 'TR'}</Text>
          </Pressable>
          <Pressable
            onPress={() => setShowPaywallModal(true)}
            style={[styles.planPill, state.isPro ? styles.planPillPro : styles.planPillFree]}
          >
            <Text style={[styles.planPillText, state.isPro && { color: COLORS.amber }]}>
              {state.isPro ? `★ ${t(locale, 'common.proBadge')}` : t(locale, 'common.freeBadge')}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* ACTIONABLE UPCOMING VACCINE / PREVENTIVE ALERT BANNER (#8) */}
      {nextUpcomingHealthEvent && nextUpcomingHealthEvent.isAlertWorthy && (
        <Pressable
          onPress={() => onNavigateTab?.('health')}
          style={[
            styles.healthAlertBanner,
            nextUpcomingHealthEvent.status === 'overdue'
              ? styles.healthAlertOverdue
              : styles.healthAlertDueSoon,
            SHADOWS.card,
          ]}
        >
          <Text style={{ fontSize: 20 }}>💉</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.healthAlertEyebrow}>
              {nextUpcomingHealthEvent.status === 'overdue'
                ? t(locale, 'vaccine.overdueBannerTitle')
                : t(locale, 'vaccine.upcomingBannerTitle')}
            </Text>
            <Text style={styles.healthAlertTitle} numberOfLines={1}>
              {isTR ? nextUpcomingHealthEvent.titleTR : nextUpcomingHealthEvent.titleEN}
            </Text>
            <Text style={styles.healthAlertSub}>
              {nextUpcomingHealthEvent.dueDateIso} •{' '}
              {nextUpcomingHealthEvent.status === 'overdue'
                ? t(locale, 'vaccine.daysOverdue', { days: nextUpcomingHealthEvent.daysOverdue })
                : nextUpcomingHealthEvent.daysUntilDue === 0
                  ? t(locale, 'vaccine.dueToday')
                  : t(locale, 'vaccine.daysRemaining', {
                      days: nextUpcomingHealthEvent.daysUntilDue,
                    })}
            </Text>
          </View>
          <View style={styles.healthAlertArrow}>
            <Text style={styles.healthAlertArrowText}>{isTR ? 'Aç →' : 'View →'}</Text>
          </View>
        </Pressable>
      )}

      {/* 1. LIVE RPG COMPANION STATS DASHBOARD */}
      <View style={[styles.companionCard, SHADOWS.card]}>
        <View style={styles.companionTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.companionEyebrow}>
              {t(locale, 'stats.title').toUpperCase()} • {t(locale, 'level.label', { level: gamification.level })}
            </Text>
            <Text style={styles.companionMoodTitle}>
              {companionStats.moodEmoji}{' '}
              {isTR ? companionStats.moodLabelTR : companionStats.moodLabelEN}
            </Text>
          </View>
          <View style={styles.vitalityScorePill}>
            <Text style={styles.vitalityScoreNum}>{companionStats.overallVitality}</Text>
            <Text style={styles.vitalityScoreSub}>/100</Text>
          </View>
        </View>

        {/* 5 Stat Progress Bars */}
        <View style={styles.statBarsList}>
          {statPillars.map((bar) => (
            <View key={bar.key} style={styles.statBarRow}>
              <Text style={styles.statBarLabel} numberOfLines={1}>
                {bar.emoji} {bar.label}
              </Text>
              <View style={styles.statBarTrack}>
                <View
                  style={[
                    styles.statBarFill,
                    { width: `${Math.max(8, bar.score)}%`, backgroundColor: bar.color },
                  ]}
                />
              </View>
              <Text style={styles.statBarPct}>{bar.score}%</Text>
            </View>
          ))}
        </View>

        {/* Next Smart Action Coach Strip */}
        <Pressable onPress={handleNextSuggestedAction} style={styles.nextActionBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.nextActionEyebrow}>⚡ {t(locale, 'stats.nextAction')}</Text>
            <Text style={styles.nextActionTitle} numberOfLines={1}>
              {isTR
                ? companionStats.nextSuggestedAction.titleTR
                : companionStats.nextSuggestedAction.titleEN}
            </Text>
          </View>
          <View style={styles.nextActionBtn}>
            <Text style={styles.nextActionBtnText}>{isTR ? 'Yap' : 'Go'}</Text>
          </View>
        </Pressable>
      </View>

      {/* 2. WALK / PLAY GOAL RING & LIVE TIMER CARD */}
      <View style={[styles.walkCard, SHADOWS.card]}>
        <View style={styles.walkRow}>
          <View style={styles.walkRingWrap}>
            <Svg width={ringSize} height={ringSize}>
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={ringRadius}
                stroke={COLORS.oatmealDeep}
                strokeWidth={ringStroke}
                fill="none"
              />
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={ringRadius}
                stroke={COLORS.terracotta}
                strokeWidth={ringStroke}
                strokeLinecap="round"
                strokeDasharray={`${ringCirc} ${ringCirc}`}
                strokeDashoffset={ringDashOffset}
                rotation="-90"
                origin={`${ringSize / 2}, ${ringSize / 2}`}
                fill="none"
              />
            </Svg>
            <View style={styles.walkRingCenter}>
              <Text style={styles.walkRingPct}>{walkProgress.dailyProgressPercent}%</Text>
              <Text style={styles.walkRingSub}>
                {walkProgress.dailyCompletedMinutes}/{walkProgress.dailyGoalMinutes}m
              </Text>
            </View>
          </View>

          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.walkTitle}>
              {isCat
                ? `🪶 ${t(locale, 'activity.playGoalTitle')}`
                : `🦮 ${t(locale, 'activity.walkGoalTitle')}`}
            </Text>
            <Text style={styles.walkMeta}>
              {isCat
                ? `${walkProgress.dailyCompletedSessions}/${walkProgress.dailySessionsGoal} ${t(locale, 'activity.sessions')} • 🔥 ${t(locale, 'activity.streak', { days: walkProgress.currentStreakDays })}`
                : `${walkProgress.dailyCompletedKm}/${walkProgress.dailyGoalKm} km • 🔥 ${t(locale, 'activity.streak', { days: walkProgress.currentStreakDays })}`}
            </Text>

            <Pressable
              onPress={
                walkProgress.isActiveSession ? finishActivitySession : startActivitySession
              }
              style={({ pressed }) => [
                styles.walkTimerBtn,
                walkProgress.isActiveSession && styles.walkTimerBtnActive,
                pressed && { opacity: 0.9 },
              ]}
            >
              <Text style={styles.walkTimerBtnText}>
                {walkProgress.isActiveSession
                  ? `⏹ ${isCat ? t(locale, 'activity.endPlay') : t(locale, 'activity.endWalk')} (${formatCountdownSeconds(activeSessionElapsedSec)})`
                  : `▶ ${isCat ? t(locale, 'activity.startPlay') : t(locale, 'activity.startWalk')}`}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* 3. TACTILE 1-TAP COMPANION QUICK LOG GRID */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>⚡ {t(locale, 'logger.title')}</Text>
        <Text style={styles.sectionHint}>
          {isTR ? 'Canlı istatistikler anında güncellenir' : 'Instant vitality & goal updates'}
        </Text>
      </View>

      <View style={styles.loggerGrid}>
        {quickLogGrid.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => logEvent(item.type, item.options)}
            style={({ pressed }) => [
              styles.loggerTile,
              { backgroundColor: item.bg, borderColor: `${item.tint}35` },
              pressed && { transform: [{ scale: 0.96 }], opacity: 0.88 },
            ]}
          >
            <Text style={styles.loggerEmoji}>{item.emoji}</Text>
            <Text style={[styles.loggerLabel, { color: item.tint }]} numberOfLines={2}>
              {isTR ? item.labelTR : item.labelEN}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* 4. DAILY QUESTS CARD */}
      <View style={[styles.questsCard, SHADOWS.card]}>
        <View style={styles.questsHeader}>
          <Text style={styles.sectionTitle}>🎯 {t(locale, 'quests.title')}</Text>
          <Text style={styles.questsCount}>
            {t(locale, 'quests.completed', {
              done: dailyQuests.filter((q) => q.completed).length,
              total: dailyQuests.length,
            })}
          </Text>
        </View>

        <View style={{ gap: 8 }}>
          {dailyQuests.map((q) => (
            <View
              key={q.id}
              style={[styles.questRow, q.completed && styles.questRowDone]}
            >
              <Text style={{ fontSize: 18 }}>{q.completed ? '✅' : q.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.questTitle,
                    q.completed && { textDecorationLine: 'line-through', color: COLORS.calmGreen },
                  ]}
                >
                  {isTR ? q.titleTR : q.titleEN}
                </Text>
                <View style={styles.questTrack}>
                  <View
                    style={[
                      styles.questFill,
                      {
                        width: `${Math.max(5, q.progressPercent)}%`,
                        backgroundColor: q.completed ? COLORS.calmGreen : COLORS.amber,
                      },
                    ]}
                  />
                </View>
              </View>
              <Text style={styles.questXp}>+{q.xpReward} XP</Text>
            </View>
          ))}
        </View>
      </View>

      {/* 5. POTTY GAUGE (DOGS) OR LITTER BOX FRESHNESS (CATS) */}
      {isCat ? (
        <View style={[styles.litterCard, SHADOWS.card]}>
          <View style={styles.litterTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>✨ {t(locale, 'litter.title')}</Text>
              <Text style={styles.walkMeta}>
                {t(locale, 'litter.visitsSinceClean', {
                  count: pottyPrediction.litterVisitsSinceClean,
                })}
                {pottyPrediction.hoursSinceLitterClean !== null
                  ? ` • ${t(locale, 'litter.hoursSinceClean', {
                      hours: pottyPrediction.hoursSinceLitterClean,
                    })}`
                  : ''}
              </Text>
            </View>
            <View style={styles.litterPctBadge}>
              <Text style={styles.litterPctText}>
                {t(locale, 'litter.freshness', {
                  percent: pottyPrediction.litterFreshnessPercent,
                })}
              </Text>
            </View>
          </View>
          <View style={styles.litterBarTrack}>
            <View
              style={[
                styles.litterBarFill,
                {
                  width: `${Math.max(8, pottyPrediction.litterFreshnessPercent)}%`,
                  backgroundColor:
                    pottyPrediction.litterFreshnessPercent >= 65
                      ? COLORS.calmGreen
                      : pottyPrediction.litterFreshnessPercent >= 35
                        ? COLORS.amber
                        : COLORS.codeRed,
                },
              ]}
            />
          </View>
          <View style={styles.litterActionRow}>
            <Pressable
              style={styles.litterScoopBtn}
              onPress={() => logEvent('litter_clean')}
            >
              <Text style={styles.litterScoopText}>✨ {t(locale, 'litter.scoopNow')}</Text>
            </Pressable>
            <Pressable
              style={styles.litterVisitBtn}
              onPress={() => logEvent('litter_visit')}
            >
              <Text style={styles.litterVisitText}>🐾 {t(locale, 'logger.litter_visit')}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <SweetSpotGauge
          prediction={pottyPrediction}
          puppyName={activePuppy.name}
          locale={locale}
        />
      )}

      {/* 6. LANDSHARK / CATNAP REST METER */}
      <LandsharkMeter
        prediction={napPrediction}
        locale={locale}
        onToggleNap={() => logEvent(napPrediction.isSleeping ? 'nap_end' : 'nap_start')}
      />

      {/* 7. HOUSEHOLD HANDOFF */}
      <View style={[styles.handoffCard, handoff && styles.handoffCardActive, SHADOWS.card]}>
        <View style={styles.handoffHeader}>
          <Text style={styles.handoffTitle}>🚨 {t(locale, 'handoff.title')}</Text>
          {handoff && (
            <View style={styles.liveClaimPill}>
              <Text style={styles.liveClaimTimer}>
                🏃 {formatCountdownSeconds(claimElapsedSec)}
              </Text>
            </View>
          )}
        </View>

        {handoff ? (
          <View>
            <Text style={styles.handoffClaimedText}>
              {t(locale, 'handoff.claimedBy', {
                name: handoff.claimedBy,
                puppy: activePuppy.name,
              })}
            </Text>
            <View style={styles.handoffActions}>
              <Pressable
                style={[styles.outcomeBtn, { backgroundColor: COLORS.calmGreen }]}
                onPress={() =>
                  isCat ? logEvent('litter_clean') : completeHandoffWithOutcome('pee_outdoor')
                }
              >
                <Text style={styles.outcomeBtnText}>
                  {isCat ? t(locale, 'litter.cleanLogged') : t(locale, 'handoff.successOutdoor')}
                </Text>
              </Pressable>
              {!isCat && (
                <Pressable
                  style={[styles.outcomeBtn, { backgroundColor: COLORS.codeRed }]}
                  onPress={() => completeHandoffWithOutcome('accident')}
                >
                  <Text style={styles.outcomeBtnText}>{t(locale, 'handoff.oopsAccident')}</Text>
                </Pressable>
              )}
            </View>
            <Pressable onPress={releaseHandoff} style={styles.releaseBtn}>
              <Text style={styles.releaseBtnText}>{t(locale, 'handoff.release')}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.handoffIdleRow}>
            <Pressable
              style={({ pressed }) => [
                styles.claimCta,
                pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
              ]}
              onPress={() => claimHandoff()}
            >
              <Text style={styles.claimCtaText}>{t(locale, 'handoff.claimCta')}</Text>
            </Pressable>
            <Pressable
              style={styles.quickWinBtn}
              onPress={() =>
                isCat ? logEvent('litter_clean') : completeHandoffWithOutcome('pee_outdoor')
              }
            >
              <Text style={styles.quickWinText}>
                {isCat ? (isTR ? '✨ Kum' : '✨ Scoop') : `🎉 ${isTR ? 'Başardı' : 'Outdoor'}`}
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* 8. COMPANION LEVEL, STREAK & 9:16 REPORT CARD */}
      <View style={[styles.streakCard, SHADOWS.card]}>
        <View style={styles.streakTop}>
          <View style={styles.streakStat}>
            <Text style={styles.streakNum}>🔥 {walkProgress.currentStreakDays}d</Text>
            <Text style={styles.streakLabel}>
              {isCat
                ? isTR
                  ? 'Oyun Serisi'
                  : 'Play Streak'
                : isTR
                  ? 'Yürüyüş Serisi'
                  : 'Walk Streak'}
            </Text>
          </View>
          <View style={styles.streakDivider} />
          <View style={styles.streakStat}>
            <Text style={styles.streakNum}>
              {isCat ? `💧 ${nutritionSummary.hydrationProgressPercent}%` : `💰 ${savedAmount}`}
            </Text>
            <Text style={styles.streakLabel}>
              {isCat ? t(locale, 'stats.hydration') : t(locale, 'streak.carpetSaved')}
            </Text>
          </View>
          <View style={styles.streakDivider} />
          <View style={styles.streakStat}>
            <Text style={styles.streakNum}>⭐ Lv.{gamification.level}</Text>
            <Text style={styles.streakLabel}>{gamification.xp} XP</Text>
          </View>
        </View>

        <View style={styles.rankBarBox}>
          <View style={styles.rankRow}>
            <Text style={styles.rankTitle}>
              {gamification.currentRank.emoji}{' '}
              {isTR ? gamification.levelInfo.titleTR : gamification.levelInfo.titleEN}
            </Text>
            <Text style={styles.rankXp}>
              {t(locale, 'level.xpToNext', {
                xp: gamification.levelInfo.xpToNextLevel,
                next: gamification.levelInfo.level + 1,
              })}
            </Text>
          </View>
          <View style={styles.xpTrack}>
            <View
              style={[
                styles.xpFill,
                { width: `${Math.max(10, gamification.levelInfo.progressPercent)}%` },
              ]}
            />
          </View>
        </View>

        <Pressable style={styles.reportLaunchBtn} onPress={() => setShowReportModal(true)}>
          <Text style={styles.reportLaunchText}>
            🏆 {t(locale, 'report.title')} (9:16 Story) →
          </Text>
        </Pressable>
      </View>

      {/* 9. RECENT ACTIVITY TIMELINE */}
      <View style={styles.recentCard}>
        <Text style={styles.recentHeader}>
          🕒 {isTR ? 'Son Hareketler' : 'Recent Activity'}
        </Text>
        {recentEvents.map((ev) => (
          <View key={ev.id} style={styles.recentRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.recentLabel}>
                {getEventTypeLabel(ev.type, locale)}
                {ev.durationMinutes ? ` (${ev.durationMinutes}m)` : ''}
                {ev.amountMl ? ` (${ev.amountMl} ml)` : ''}
              </Text>
              <Text style={styles.recentMeta}>
                {ev.actorName ?? state.actorName} • {formatTimeAgo(ev.timestamp)}
              </Text>
            </View>
            <Pressable onPress={() => deleteEvent(ev.id)} style={styles.undoChip}>
              <Text style={styles.undoText}>{isTR ? 'Sil' : 'Undo'}</Text>
            </Pressable>
          </View>
        ))}
      </View>

      <WeeklyReportModal
        visible={showReportModal}
        onClose={() => setShowReportModal(false)}
        report={weeklyReport}
        puppyAvatar={activePuppy.avatarEmoji ?? (isCat ? '🐱' : '🐶')}
        locale={locale}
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
    gap: 14,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  puppyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  puppyName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.pine,
    fontFamily: FONTS.editorial,
  },
  puppySub: {
    fontSize: 11,
    color: COLORS.inkMuted,
    fontWeight: '600',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pillBtn: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.pine,
  },
  planPill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADII.pill,
  },
  planPillPro: { backgroundColor: COLORS.pine },
  planPillFree: {
    backgroundColor: COLORS.terracottaSoft,
    borderWidth: 1,
    borderColor: COLORS.terracotta,
  },
  planPillText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.terracottaDark,
    letterSpacing: 0.5,
  },
  healthAlertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: RADII.lg,
    padding: 13,
    borderWidth: 1.5,
  },
  healthAlertOverdue: {
    backgroundColor: COLORS.codeRedSoft,
    borderColor: COLORS.codeRed,
  },
  healthAlertDueSoon: {
    backgroundColor: COLORS.amberSoft,
    borderColor: COLORS.amber,
  },
  healthAlertEyebrow: {
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
    color: COLORS.terracottaDark,
    letterSpacing: 0.6,
  },
  healthAlertTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.pine,
    marginTop: 1,
  },
  healthAlertSub: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    marginTop: 1,
  },
  healthAlertArrow: {
    backgroundColor: COLORS.pine,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  healthAlertArrowText: {
    color: COLORS.amber,
    fontSize: 11,
    fontWeight: '900',
  },
  companionCard: {
    backgroundColor: COLORS.pine,
    borderRadius: RADII.xl,
    padding: 16,
    gap: 12,
  },
  companionTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  companionEyebrow: {
    color: COLORS.sage,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  companionMoodTitle: {
    color: COLORS.oatmeal,
    fontSize: 20,
    fontWeight: '800',
    fontFamily: FONTS.editorial,
    marginTop: 2,
  },
  vitalityScorePill: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: COLORS.pineLight,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: 'rgba(242,169,59,0.45)',
  },
  vitalityScoreNum: {
    color: COLORS.amber,
    fontSize: 24,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  vitalityScoreSub: {
    color: COLORS.sage,
    fontSize: 11,
    fontWeight: '700',
  },
  statBarsList: {
    gap: 7,
  },
  statBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statBarLabel: {
    width: 108,
    color: COLORS.oatmeal,
    fontSize: 11.5,
    fontWeight: '700',
  },
  statBarTrack: {
    flex: 1,
    height: 8,
    borderRadius: RADII.pill,
    backgroundColor: 'rgba(255,255,255,0.14)',
    overflow: 'hidden',
  },
  statBarFill: {
    height: '100%',
    borderRadius: RADII.pill,
  },
  statBarPct: {
    width: 36,
    textAlign: 'right',
    color: COLORS.sage,
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  nextActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.pineLight,
    borderRadius: RADII.md,
    padding: 11,
    borderWidth: 1,
    borderColor: 'rgba(220,231,223,0.18)',
  },
  nextActionEyebrow: {
    color: COLORS.amber,
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  nextActionTitle: {
    color: COLORS.oatmeal,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 1,
  },
  nextActionBtn: {
    backgroundColor: COLORS.amber,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADII.pill,
  },
  nextActionBtnText: {
    color: COLORS.pine,
    fontSize: 12,
    fontWeight: '900',
  },
  walkCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  walkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  walkRingWrap: {
    width: 86,
    height: 86,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walkRingCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  walkRingPct: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.pine,
    fontVariant: ['tabular-nums'],
  },
  walkRingSub: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },
  walkTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.pine,
  },
  walkMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  walkTimerBtn: {
    marginTop: 5,
    backgroundColor: COLORS.pine,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  walkTimerBtnActive: {
    backgroundColor: COLORS.terracotta,
  },
  walkTimerBtnText: {
    color: COLORS.white,
    fontSize: 12.5,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.pine,
  },
  sectionHint: {
    fontSize: 11,
    color: COLORS.inkMuted,
    fontWeight: '600',
  },
  loggerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  loggerTile: {
    width: '23%',
    minWidth: 74,
    flexGrow: 1,
    borderRadius: RADII.md,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  loggerEmoji: {
    fontSize: 22,
    marginBottom: 4,
  },
  loggerLabel: {
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },
  questsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  questsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  questsCount: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.terracottaDark,
    backgroundColor: COLORS.terracottaSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  questRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.oatmeal,
    padding: 10,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  questRowDone: {
    backgroundColor: COLORS.calmGreenSoft,
    borderColor: `${COLORS.calmGreen}44`,
  },
  questTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 5,
  },
  questTrack: {
    height: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.oatmealDeep,
    overflow: 'hidden',
  },
  questFill: {
    height: '100%',
    borderRadius: RADII.pill,
  },
  questXp: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.terracottaDark,
  },
  litterCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  litterTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  litterPctBadge: {
    backgroundColor: COLORS.calmGreenSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  litterPctText: {
    color: COLORS.calmGreen,
    fontSize: 12,
    fontWeight: '900',
  },
  litterBarTrack: {
    height: 10,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.oatmealDeep,
    overflow: 'hidden',
  },
  litterBarFill: {
    height: '100%',
    borderRadius: RADII.pill,
  },
  litterActionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  litterScoopBtn: {
    flex: 2,
    backgroundColor: COLORS.pine,
    paddingVertical: 11,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  litterScoopText: {
    color: COLORS.oatmeal,
    fontSize: 13,
    fontWeight: '800',
  },
  litterVisitBtn: {
    flex: 1,
    backgroundColor: COLORS.sageSoft,
    paddingVertical: 11,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  litterVisitText: {
    color: COLORS.pine,
    fontSize: 12,
    fontWeight: '800',
  },
  handoffCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 15,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  handoffCardActive: {
    borderColor: COLORS.terracotta,
    backgroundColor: COLORS.terracottaSoft,
  },
  handoffHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  handoffTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.pine,
  },
  liveClaimPill: {
    backgroundColor: COLORS.terracotta,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  liveClaimTimer: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  handoffClaimedText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 10,
  },
  handoffActions: {
    flexDirection: 'row',
    gap: 8,
  },
  outcomeBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: RADII.sm,
    alignItems: 'center',
  },
  outcomeBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  releaseBtn: {
    alignSelf: 'center',
    marginTop: 8,
    paddingVertical: 4,
  },
  releaseBtnText: {
    color: COLORS.inkSecondary,
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  handoffIdleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  claimCta: {
    flex: 2,
    backgroundColor: COLORS.terracotta,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  claimCtaText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '900',
  },
  quickWinBtn: {
    flex: 1,
    backgroundColor: COLORS.calmGreenSoft,
    paddingVertical: 12,
    borderRadius: RADII.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: `${COLORS.calmGreen}40`,
  },
  quickWinText: {
    color: COLORS.calmGreen,
    fontSize: 12,
    fontWeight: '800',
  },
  streakCard: {
    backgroundColor: COLORS.pine,
    borderRadius: RADII.lg,
    padding: 16,
  },
  streakTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  streakStat: {
    flex: 1,
    alignItems: 'center',
  },
  streakDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(220,231,223,0.2)',
  },
  streakNum: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '900',
  },
  streakLabel: {
    color: COLORS.sage,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  rankBarBox: {
    backgroundColor: COLORS.pineLight,
    borderRadius: RADII.sm,
    padding: 10,
    marginBottom: 12,
  },
  rankRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  rankTitle: {
    color: COLORS.oatmeal,
    fontSize: 13,
    fontWeight: '800',
  },
  rankXp: {
    color: COLORS.amber,
    fontSize: 11,
    fontWeight: '700',
  },
  xpTrack: {
    height: 7,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: RADII.pill,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    backgroundColor: COLORS.amber,
    borderRadius: RADII.pill,
  },
  reportLaunchBtn: {
    backgroundColor: COLORS.oatmeal,
    paddingVertical: 11,
    borderRadius: RADII.sm,
    alignItems: 'center',
  },
  reportLaunchText: {
    color: COLORS.pine,
    fontSize: 13,
    fontWeight: '900',
  },
  recentCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  recentHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.pine,
    marginBottom: 10,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.oatmealDeep,
  },
  recentLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },
  recentMeta: {
    fontSize: 11,
    color: COLORS.inkMuted,
    marginTop: 1,
  },
  undoChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.oatmeal,
  },
  undoText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
});
