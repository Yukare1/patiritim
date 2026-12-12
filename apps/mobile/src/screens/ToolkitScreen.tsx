import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  formatCountdownSeconds,
  formatMinutesToTime,
  getCurrentScheduleBlock,
  getMinutesOfDay,
  t,
  type ScheduleBlockType,
} from '@pawpulse/core';
import { useApp } from '../context/AppContext';
import { soundEngine, type SoothingSoundKind } from '../services/soundEngine';
import { COLORS, FONTS, RADII, SHADOWS } from '../theme/tokens';

const BLOCK_EMOJI: Record<ScheduleBlockType, string> = {
  wake: '☀️',
  potty: '🐾',
  litter_clean: '✨',
  meal: '🍖',
  water: '💧',
  water_cutoff: '🚱',
  nap: '💤',
  play: '🎾',
  training: '🎯',
  walk: '🦮',
  grooming: '🪮',
  bedtime: '🌙',
  overnight_potty: '🔦',
};

const TIMER_OPTIONS = [15, 30, 60, 0] as const;

export const ToolkitScreen: React.FC = () => {
  const {
    state,
    now,
    activePuppy,
    activeSpecies,
    walkProgress,
    companionBadges,
    gamification,
    dailySchedule,
    logEvent,
    startActivitySession,
    finishActivitySession,
    incrementClickerRep,
    resetClickerReps,
    showToast,
  } = useApp();

  const locale = state.locale;
  const isTR = locale === 'tr';
  const isCat = activeSpecies === 'cat';

  const clickerScale = useRef(new Animated.Value(1)).current;
  const [activeLoop, setActiveLoop] = useState<SoothingSoundKind | null>(null);
  const [selectedTimerMin, setSelectedTimerMin] = useState<number>(30);
  const [loopEndsAt, setLoopEndsAt] = useState<number | null>(null);
  const [expandedCrisis, setExpandedCrisis] = useState<'3am' | 'biting' | 'accident' | null>('3am');

  useEffect(() => {
    if (!activeLoop || !loopEndsAt) return;
    if (now >= loopEndsAt) {
      void soundEngine.stopSoothingLoop();
      setActiveLoop(null);
      setLoopEndsAt(null);
      showToast(isTR ? '💤 Uyku sesi zamanlayıcısı bitti.' : '💤 Sleep sound timer completed.');
    }
  }, [activeLoop, loopEndsAt, now, isTR, showToast]);

  useEffect(() => {
    return () => {
      void soundEngine.stopSoothingLoop();
    };
  }, []);

  const currentMinutes = getMinutesOfDay(now);
  const currentBlock = useMemo(
    () => getCurrentScheduleBlock(dailySchedule, currentMinutes),
    [dailySchedule, currentMinutes],
  );

  const activeSessionElapsedSec =
    walkProgress.isActiveSession && walkProgress.activeSessionStartedAt
      ? Math.max(0, Math.floor((now - walkProgress.activeSessionStartedAt) / 1000))
      : 0;

  const handleClick = () => {
    void soundEngine.playClicker();
    incrementClickerRep();
    Animated.sequence([
      Animated.timing(clickerScale, { toValue: 0.92, duration: 65, useNativeDriver: true }),
      Animated.spring(clickerScale, {
        toValue: 1,
        friction: 4,
        tension: 180,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePottyBell = () => {
    void soundEngine.playPottyBell();
    showToast(
      isCat
        ? isTR
          ? '🔔 Oyun / mama zili çalındı — rutin çağrısı güçleniyor!'
          : '🔔 Play & meal chime rung — builds calm daily recall!'
        : isTR
          ? '🔔 Kapı zili çalındı — hemen kapıyı açıp dışarı çıkarın!'
          : '🔔 Potty chime rung — open door immediately to build the cue!',
    );
  };

  const handleToggleLoop = async (kind: SoothingSoundKind) => {
    if (activeLoop === kind) {
      await soundEngine.stopSoothingLoop();
      setActiveLoop(null);
      setLoopEndsAt(null);
      return;
    }
    await soundEngine.startSoothingLoop(kind);
    setActiveLoop(kind);
    setLoopEndsAt(selectedTimerMin > 0 ? Date.now() + selectedTimerMin * 60_000 : null);
  };

  const remainingLoopSec =
    activeLoop && loopEndsAt ? Math.max(0, Math.floor((loopEndsAt - now) / 1000)) : null;

  const crisisCards: Array<{
    id: '3am' | 'biting' | 'accident';
    emoji: string;
    title: string;
    body: string;
  }> = [
    {
      id: '3am',
      emoji: '🌙',
      title: t(locale, 'toolkit.crisis.3am.title'),
      body: t(locale, 'toolkit.crisis.3am.body'),
    },
    {
      id: 'biting',
      emoji: isCat ? '🪶' : '🦈',
      title: t(locale, 'toolkit.crisis.biting.title'),
      body: t(locale, 'toolkit.crisis.biting.body'),
    },
    {
      id: 'accident',
      emoji: '🧼',
      title: t(locale, 'toolkit.crisis.accident.title'),
      body: t(locale, 'toolkit.crisis.accident.body'),
    },
  ];

  const unlockedBadgesCount = companionBadges.filter((b) => b.unlocked).length;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageTitle}>
        {isCat
          ? isTR
            ? 'Oyun, Program & Sesler'
            : 'Play, Schedule & Toolkit'
          : isTR
            ? 'Yürüyüş, Program & Sesler'
            : 'Walks, Schedule & Toolkit'}
      </Text>
      <Text style={styles.pageSubtitle}>
        {isTR
          ? 'Günlük yürüyüş/oyun hedefleri, 7 günlük aktivite grafiği, 24 saatlik program ve ses araçları.'
          : 'Gamified walk/play goals, 7-day history, tailored 24-hour rhythm & on-device sound tools.'}
      </Text>

      {/* SECTION 1: GAMIFIED WALK / PLAY GOALS & 7-DAY HISTORY */}
      <Text style={styles.sectionLabel}>
        {isCat ? `🪶 ${t(locale, 'activity.playGoalTitle')}` : `🦮 ${t(locale, 'activity.walkGoalTitle')}`}
      </Text>

      <View style={[styles.heroGoalCard, SHADOWS.card]}>
        <View style={styles.heroGoalHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroGoalEyebrow}>
              {t(locale, 'activity.dailyGoal').toUpperCase()} •{' '}
              {t(locale, 'activity.streak', { days: walkProgress.currentStreakDays })}
            </Text>
            <Text style={styles.heroGoalBig}>
              {walkProgress.dailyCompletedMinutes} / {walkProgress.dailyGoalMinutes}{' '}
              {t(locale, 'common.minutes')}
            </Text>
            <Text style={styles.heroGoalSub}>
              {isCat
                ? `${walkProgress.dailyCompletedSessions}/${walkProgress.dailySessionsGoal} ${t(locale, 'activity.sessions')} • ${t(locale, 'activity.weeklyGoal')}: ${walkProgress.weeklyCompletedMinutes}/${walkProgress.weeklyGoalMinutes}m`
                : `${walkProgress.dailyCompletedKm}/${walkProgress.dailyGoalKm} km • ${t(locale, 'activity.weeklyGoal')}: ${walkProgress.weeklyCompletedMinutes}/${walkProgress.weeklyGoalMinutes}m`}
            </Text>
          </View>
          <View style={styles.goalPctPill}>
            <Text style={styles.goalPctText}>{walkProgress.dailyProgressPercent}%</Text>
          </View>
        </View>

        {/* Live Session Start/Stop + Quick Add Buttons */}
        <View style={styles.goalActionsRow}>
          <Pressable
            onPress={walkProgress.isActiveSession ? finishActivitySession : startActivitySession}
            style={[
              styles.timerPrimaryBtn,
              walkProgress.isActiveSession && { backgroundColor: COLORS.terracotta },
            ]}
          >
            <Text style={styles.timerPrimaryText}>
              {walkProgress.isActiveSession
                ? `⏹ ${isCat ? t(locale, 'activity.endPlay') : t(locale, 'activity.endWalk')} (${formatCountdownSeconds(activeSessionElapsedSec)})`
                : `▶ ${isCat ? t(locale, 'activity.startPlay') : t(locale, 'activity.startWalk')}`}
            </Text>
          </Pressable>
          <Pressable
            onPress={() =>
              isCat
                ? logEvent('play_session', { durationMinutes: 15 })
                : logEvent('walk_end', { durationMinutes: 15, distanceKm: 1.0 })
            }
            style={styles.quickAddMinBtn}
          >
            <Text style={styles.quickAddMinText}>+15m</Text>
          </Pressable>
        </View>

        {/* 7-Day Activity Bar Chart */}
        <View style={styles.chartBox}>
          <Text style={styles.chartLabel}>
            {isTR ? 'Son 7 Gün Aktivite' : 'Last 7 Days Activity'}
          </Text>
          <View style={styles.barsRow}>
            {walkProgress.dailyHistory.map((day) => {
              const pct = Math.min(100, Math.round((day.minutes / Math.max(1, day.goalMinutes)) * 100));
              const dayShort = day.dateIso.slice(5);
              return (
                <View key={day.dateIso} style={styles.barCol}>
                  <Text style={styles.barVal}>{day.minutes > 0 ? `${day.minutes}m` : ''}</Text>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: `${Math.max(8, pct)}%`,
                          backgroundColor: day.goalMet ? COLORS.amber : COLORS.sage,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.barDay}>{dayShort}</Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>

      {/* COMPANION BADGES SHOWCASE */}
      <View style={[styles.card, SHADOWS.card]}>
        <View style={styles.clickerTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>🏅 {t(locale, 'badges.title')}</Text>
            <Text style={styles.cardSub}>
              {t(locale, 'level.label', { level: gamification.level })} • {unlockedBadgesCount}/
              {companionBadges.length} {t(locale, 'badges.unlocked')}
            </Text>
          </View>
        </View>
        <View style={styles.badgesGrid}>
          {companionBadges.slice(0, 6).map((badge) => (
            <View
              key={badge.id}
              style={[styles.badgeTile, badge.unlocked && styles.badgeTileUnlocked]}
            >
              <Text style={[styles.badgeEmoji, !badge.unlocked && { opacity: 0.45 }]}>
                {badge.emoji}
              </Text>
              <Text style={styles.badgeName} numberOfLines={1}>
                {isTR ? badge.nameTR : badge.nameEN}
              </Text>
              <Text style={styles.badgePct}>
                {badge.unlocked ? `✓ +${badge.xpBonus} XP` : `${badge.progressPercent}%`}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* SECTION 2: 24-HOUR SMART COMPANION SCHEDULE */}
      <Text style={styles.sectionLabel}>
        📅 {t(locale, 'toolkit.scheduleSection')} — {activePuppy.name}
      </Text>

      <View style={[styles.card, SHADOWS.card]}>
        <View style={styles.schedSummaryRow}>
          <View style={styles.schedStat}>
            <Text style={styles.schedStatNum}>{dailySchedule.dailyActivityGoalMinutes}m</Text>
            <Text style={styles.schedStatLbl}>
              {isCat ? (isTR ? 'Oyun' : 'Play') : isTR ? 'Yürüyüş' : 'Walk'}
            </Text>
          </View>
          <View style={styles.schedStat}>
            <Text style={styles.schedStatNum}>{dailySchedule.mealsPerDay}×</Text>
            <Text style={styles.schedStatLbl}>{isTR ? 'Öğün' : 'Meals'}</Text>
          </View>
          <View style={styles.schedStat}>
            <Text style={styles.schedStatNum}>
              {isCat
                ? `${dailySchedule.litterChecksPerDay}×`
                : dailySchedule.totalPottyTripsPerDay}
            </Text>
            <Text style={styles.schedStatLbl}>
              {isCat ? (isTR ? 'Kum' : 'Litter') : isTR ? 'Tuvalet' : 'Potty'}
            </Text>
          </View>
          <View style={styles.schedStat}>
            <Text style={styles.schedStatNum}>
              {isCat
                ? `${dailySchedule.totalNapHours}h`
                : formatMinutesToTime(dailySchedule.waterCutoffMinutes, isTR ? '24h' : '12h')}
            </Text>
            <Text style={styles.schedStatLbl}>
              {isCat ? (isTR ? 'Uyku' : 'Rest') : isTR ? 'Su Kesimi' : 'Water Cut'}
            </Text>
          </View>
        </View>

        <View style={styles.timeline}>
          {dailySchedule.blocks.map((block) => {
            const isNow = currentBlock?.id === block.id;
            return (
              <View
                key={block.id}
                style={[styles.timelineRow, isNow && styles.timelineRowActive]}
              >
                <Text style={[styles.timeText, isNow && { color: COLORS.amber }]}>
                  {isTR ? block.timeLabel : block.timeLabel12h}
                </Text>
                <Text style={{ fontSize: 16 }}>{BLOCK_EMOJI[block.type] ?? '🐾'}</Text>
                <View style={{ flex: 1 }}>
                  <View style={styles.blockTitleRow}>
                    <Text
                      style={[styles.blockTitle, isNow && { color: COLORS.oatmeal }]}
                      numberOfLines={1}
                    >
                      {isTR ? block.titleTR : block.titleEN}
                    </Text>
                    {isNow && (
                      <View style={styles.nowPill}>
                        <Text style={styles.nowPillText}>{isTR ? 'ŞU AN' : 'NOW'}</Text>
                      </View>
                    )}
                  </View>
                  <Text
                    style={[styles.blockDetail, isNow && { color: COLORS.sage }]}
                    numberOfLines={2}
                  >
                    {isTR ? block.detailTR : block.detailEN}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* SECTION 3: ON-DEVICE SYNTHESIZED AUDIO STUDIO */}
      <Text style={styles.sectionLabel}>🔊 {t(locale, 'toolkit.soundsSection')}</Text>

      <View style={[styles.card, SHADOWS.card]}>
        <View style={styles.clickerTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>🎯 {t(locale, 'toolkit.clicker.title')}</Text>
            <Text style={styles.cardSub}>{t(locale, 'toolkit.clicker.subtitle')}</Text>
          </View>
          <View style={styles.repPill}>
            <Text style={styles.repText}>
              {t(locale, 'toolkit.clicker.reps', { count: state.clickerRepsToday })}
            </Text>
          </View>
        </View>

        <Animated.View style={{ transform: [{ scale: clickerScale }] }}>
          <Pressable
            onPress={handleClick}
            style={({ pressed }) => [styles.clickerPad, pressed && { opacity: 0.94 }]}
          >
            <View style={styles.clickerInnerRing}>
              <Text style={styles.clickerIcon}>🐾</Text>
              <Text style={styles.clickerCta}>{isTR ? 'KLİK!' : 'CLICK!'}</Text>
              <Text style={styles.clickerHint}>
                {isTR ? 'Akustik klik + titreşim' : 'Crisp box click + haptic'}
              </Text>
            </View>
          </Pressable>
        </Animated.View>

        {state.clickerRepsToday > 0 && (
          <Pressable onPress={resetClickerReps} style={styles.resetLink}>
            <Text style={styles.resetLinkText}>↺ {t(locale, 'common.reset')}</Text>
          </Pressable>
        )}
      </View>

      <Pressable
        onPress={handlePottyBell}
        style={({ pressed }) => [
          styles.bellCard,
          SHADOWS.card,
          pressed && { transform: [{ scale: 0.985 }] },
        ]}
      >
        <View style={styles.bellIconCircle}>
          <Text style={{ fontSize: 28 }}>🔔</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{t(locale, 'toolkit.bell.title')}</Text>
          <Text style={styles.cardSub}>{t(locale, 'toolkit.bell.subtitle')}</Text>
        </View>
        <View style={styles.ringBtn}>
          <Text style={styles.ringBtnText}>{isTR ? 'Çal' : 'Chime'}</Text>
        </View>
      </Pressable>

      <View style={[styles.card, SHADOWS.card]}>
        <View style={styles.lullabyHeader}>
          <Text style={styles.cardTitle}>
            💤 {isTR ? 'Sakinleştirici Uyku Sesleri' : 'Soothing Rest Lullaby Engine'}
          </Text>
          {activeLoop && (
            <View style={styles.playingPill}>
              <Text style={styles.playingPillText}>
                ● {t(locale, 'toolkit.playing')}
                {remainingLoopSec !== null ? ` • ${formatCountdownSeconds(remainingLoopSec)}` : ''}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.timerRow}>
          <Text style={styles.timerLabel}>{isTR ? 'Zamanlayıcı:' : 'Timer:'}</Text>
          {TIMER_OPTIONS.map((mins) => {
            const selected = selectedTimerMin === mins;
            return (
              <Pressable
                key={mins}
                onPress={() => {
                  setSelectedTimerMin(mins);
                  if (activeLoop) {
                    setLoopEndsAt(mins > 0 ? Date.now() + mins * 60_000 : null);
                  }
                }}
                style={[styles.timerChip, selected && styles.timerChipActive]}
              >
                <Text style={[styles.timerChipText, selected && styles.timerChipTextActive]}>
                  {mins === 0 ? '∞' : `${mins}m`}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.soundPairRow}>
          <Pressable
            onPress={() => void handleToggleLoop('pink_noise')}
            style={[styles.soundTile, activeLoop === 'pink_noise' && styles.soundTileActive]}
          >
            <Text style={styles.soundTileEmoji}>🌊</Text>
            <Text
              style={[
                styles.soundTileTitle,
                activeLoop === 'pink_noise' && { color: COLORS.oatmeal },
              ]}
            >
              {t(locale, 'toolkit.noise.title')}
            </Text>
            <Text
              style={[styles.soundTileSub, activeLoop === 'pink_noise' && { color: COLORS.sage }]}
            >
              {activeLoop === 'pink_noise'
                ? isTR
                  ? 'Durdurmak için dokun'
                  : 'Tap to stop'
                : t(locale, 'toolkit.stopped')}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void handleToggleLoop('heartbeat')}
            style={[styles.soundTile, activeLoop === 'heartbeat' && styles.soundTileActive]}
          >
            <Text style={styles.soundTileEmoji}>💓</Text>
            <Text
              style={[
                styles.soundTileTitle,
                activeLoop === 'heartbeat' && { color: COLORS.oatmeal },
              ]}
            >
              {t(locale, 'toolkit.heartbeat.title')}
            </Text>
            <Text
              style={[styles.soundTileSub, activeLoop === 'heartbeat' && { color: COLORS.sage }]}
            >
              {activeLoop === 'heartbeat'
                ? isTR
                  ? 'Durdurmak için dokun'
                  : 'Tap to stop'
                : t(locale, 'toolkit.stopped')}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* SECTION 4: CARE CRISIS PLAYBOOK */}
      <Text style={styles.sectionLabel}>🛟 {t(locale, 'toolkit.crisisSection')}</Text>
      <View style={{ gap: 10 }}>
        {crisisCards.map((item) => {
          const open = expandedCrisis === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setExpandedCrisis(open ? null : item.id)}
              style={[styles.crisisCard, SHADOWS.card]}
            >
              <View style={styles.crisisHeader}>
                <Text style={styles.crisisTitle}>
                  {item.emoji} {item.title}
                </Text>
                <Text style={styles.chevron}>{open ? '▲' : '▼'}</Text>
              </View>
              {open && <Text style={styles.crisisBody}>{item.body}</Text>}
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.oatmeal },
  content: {
    padding: 16,
    paddingBottom: 100,
    gap: 12,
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
  pageSubtitle: {
    fontSize: 13,
    color: COLORS.inkSecondary,
    lineHeight: 19,
    marginBottom: 4,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.pine,
    marginTop: 6,
  },
  heroGoalCard: {
    backgroundColor: COLORS.pine,
    borderRadius: RADII.xl,
    padding: 16,
    gap: 12,
  },
  heroGoalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroGoalEyebrow: {
    color: COLORS.sage,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  heroGoalBig: {
    color: COLORS.oatmeal,
    fontSize: 26,
    fontWeight: '900',
    fontFamily: FONTS.editorial,
    marginTop: 2,
  },
  heroGoalSub: {
    color: COLORS.sage,
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
  },
  goalPctPill: {
    backgroundColor: COLORS.amber,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADII.pill,
  },
  goalPctText: {
    color: COLORS.pine,
    fontSize: 15,
    fontWeight: '900',
  },
  goalActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  timerPrimaryBtn: {
    flex: 1,
    backgroundColor: COLORS.amber,
    paddingVertical: 11,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  timerPrimaryText: {
    color: COLORS.pine,
    fontSize: 13,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  quickAddMinBtn: {
    backgroundColor: COLORS.pineLight,
    paddingHorizontal: 14,
    borderRadius: RADII.md,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(220,231,223,0.25)',
  },
  quickAddMinText: {
    color: COLORS.oatmeal,
    fontSize: 13,
    fontWeight: '900',
  },
  chartBox: {
    backgroundColor: COLORS.pineLight,
    borderRadius: RADII.md,
    padding: 12,
    gap: 8,
  },
  chartLabel: {
    color: COLORS.sage,
    fontSize: 11,
    fontWeight: '800',
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 92,
    gap: 6,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
    gap: 4,
  },
  barVal: {
    color: COLORS.amber,
    fontSize: 9.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    width: '72%',
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: RADII.xs,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: RADII.xs,
  },
  barDay: {
    color: COLORS.sage,
    fontSize: 9.5,
    fontWeight: '700',
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badgeTile: {
    width: '31%',
    flexGrow: 1,
    backgroundColor: COLORS.oatmeal,
    borderRadius: RADII.md,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badgeTileUnlocked: {
    backgroundColor: COLORS.amberSoft,
    borderColor: COLORS.amber,
  },
  badgeEmoji: { fontSize: 22, marginBottom: 4 },
  badgeName: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.pine,
    textAlign: 'center',
  },
  badgePct: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.terracottaDark,
    marginTop: 2,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  clickerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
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
    lineHeight: 17,
  },
  repPill: {
    backgroundColor: COLORS.sageSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  repText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.pine,
  },
  clickerPad: {
    backgroundColor: COLORS.terracotta,
    borderRadius: RADII.xl,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clickerInnerRing: {
    width: '100%',
    borderRadius: RADII.lg,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clickerIcon: { fontSize: 28, marginBottom: 4 },
  clickerCta: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  clickerHint: {
    color: COLORS.oatmeal,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 3,
  },
  resetLink: {
    alignSelf: 'center',
    marginTop: 10,
  },
  resetLinkText: {
    fontSize: 12,
    color: COLORS.inkMuted,
    fontWeight: '700',
  },
  bellCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bellIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.amberSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringBtn: {
    backgroundColor: COLORS.pine,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  ringBtnText: {
    color: COLORS.oatmeal,
    fontSize: 13,
    fontWeight: '800',
  },
  lullabyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  playingPill: {
    backgroundColor: COLORS.calmGreenSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  playingPillText: {
    color: COLORS.calmGreen,
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  timerLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },
  timerChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.oatmeal,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  timerChipActive: {
    backgroundColor: COLORS.pine,
    borderColor: COLORS.pine,
  },
  timerChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.ink,
  },
  timerChipTextActive: {
    color: COLORS.oatmeal,
  },
  soundPairRow: {
    flexDirection: 'row',
    gap: 10,
  },
  soundTile: {
    flex: 1,
    backgroundColor: COLORS.oatmeal,
    borderRadius: RADII.md,
    padding: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  soundTileActive: {
    backgroundColor: COLORS.pine,
    borderColor: COLORS.pine,
  },
  soundTileEmoji: { fontSize: 24, marginBottom: 6 },
  soundTileTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  soundTileSub: {
    fontSize: 11,
    color: COLORS.inkMuted,
    marginTop: 4,
    fontWeight: '600',
  },
  schedSummaryRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.oatmeal,
    borderRadius: RADII.md,
    padding: 10,
    marginBottom: 12,
    gap: 6,
  },
  schedStat: {
    flex: 1,
    alignItems: 'center',
  },
  schedStatNum: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.pine,
  },
  schedStatLbl: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.inkMuted,
    marginTop: 2,
    textAlign: 'center',
  },
  timeline: {
    gap: 8,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 10,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.oatmealDeep,
  },
  timelineRowActive: {
    backgroundColor: COLORS.pine,
    borderColor: COLORS.pine,
  },
  timeText: {
    width: 60,
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.pine,
    fontVariant: ['tabular-nums'],
    paddingTop: 2,
  },
  blockTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  blockTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
    flex: 1,
  },
  nowPill: {
    backgroundColor: COLORS.terracotta,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADII.pill,
  },
  nowPillText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '900',
  },
  blockDetail: {
    fontSize: 11,
    color: COLORS.inkSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  crisisCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  crisisHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  crisisTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.pine,
    flex: 1,
  },
  chevron: {
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  crisisBody: {
    marginTop: 10,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.inkSecondary,
  },
});
