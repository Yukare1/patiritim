import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  getLandsharkLabel,
  getLandsharkTip,
  t,
  type LandsharkLevel,
  type Locale,
  type NapPrediction,
} from '@pawpulse/core';
import { COLORS, RADII, SHADOWS } from '../theme/tokens';

interface LandsharkMeterProps {
  prediction: NapPrediction;
  locale: Locale;
  onToggleNap: () => void;
}

const STAGES: Array<{ level: LandsharkLevel; emoji: string; color: string }> = [
  { level: 'angel', emoji: '😇', color: COLORS.calmGreen },
  { level: 'wiggly', emoji: '🐾', color: COLORS.amber },
  { level: 'nippy', emoji: '🐊', color: COLORS.terracotta },
  { level: 'full_landshark', emoji: '🦈', color: COLORS.codeRed },
];

export const LandsharkMeter: React.FC<LandsharkMeterProps> = ({
  prediction,
  locale,
  onToggleNap,
}) => {
  const activeStage =
    STAGES.find((s) => s.level === prediction.landsharkLevel) ?? STAGES[0];
  const fillPercent = prediction.isSleeping
    ? Math.min(100, Math.round((prediction.sleepMinutes / Math.max(1, prediction.suggestedNapMinutes)) * 100))
    : Math.min(100, Math.round(prediction.wakeRatio * 100));

  const statusLine = prediction.isSleeping
    ? t(locale, 'nap.sleepingFor', {
        sleep: prediction.sleepMinutes,
        goal: prediction.suggestedNapMinutes,
      })
    : t(locale, 'nap.awakeFor', {
        awake: prediction.awakeMinutes,
        max: prediction.maxWakeWindowMinutes,
      });

  const countdownLine = prediction.isSleeping
    ? locale === 'tr'
      ? `Günlük uyku hedefi: ${prediction.dailySleepTargetHours} saat`
      : `Daily sleep target: ${prediction.dailySleepTargetHours}h`
    : prediction.minutesUntilNap > 0
    ? t(locale, 'nap.untilNap', { minutes: prediction.minutesUntilNap })
    : t(locale, 'nap.overdueNap', { minutes: Math.abs(prediction.minutesUntilNap) });

  return (
    <View style={[styles.card, SHADOWS.card]}>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Text style={styles.title}>
            {prediction.isSleeping ? '💤' : activeStage.emoji} {t(locale, 'nap.title')}
          </Text>
          <Text style={styles.subtitle}>{statusLine}</Text>
        </View>
        <View
          style={[
            styles.stagePill,
            {
              backgroundColor: prediction.isSleeping
                ? COLORS.sage
                : `${activeStage.color}20`,
            },
          ]}
        >
          <Text
            style={[
              styles.stagePillText,
              { color: prediction.isSleeping ? COLORS.pine : activeStage.color },
            ]}
          >
            {prediction.isSleeping
              ? locale === 'tr'
                ? 'Uyuyor'
                : 'Napping'
              : getLandsharkLabel(prediction.landsharkLevel, locale)}
          </Text>
        </View>
      </View>

      {/* 4-Stage Visual Segmented Bar */}
      <View style={styles.meterTrack}>
        <View
          style={[
            styles.meterFill,
            {
              width: `${Math.max(8, fillPercent)}%`,
              backgroundColor: prediction.isSleeping ? COLORS.pine : activeStage.color,
            },
          ]}
        />
      </View>

      <View style={styles.stageRow}>
        {STAGES.map((stage) => {
          const isCurrent = !prediction.isSleeping && stage.level === prediction.landsharkLevel;
          return (
            <View key={stage.level} style={styles.stageNode}>
              <Text style={[styles.stageEmoji, isCurrent && styles.stageEmojiActive]}>
                {stage.emoji}
              </Text>
              <Text
                style={[
                  styles.stageShort,
                  isCurrent && { color: stage.color, fontWeight: '800' },
                ]}
                numberOfLines={1}
              >
                {getLandsharkLabel(stage.level, locale).split(' ')[0]}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={styles.tipBox}>
        <Text style={styles.tipLead}>{countdownLine}</Text>
        <Text style={styles.tipText}>
          {prediction.isSleeping
            ? locale === 'tr'
              ? 'Uyandığında tek dokunuşla bitirin — 5 dk Altın Pencere otomatik başlar.'
              : 'Tap Woke Up the moment eyes open — the 5-minute Golden Potty Window starts automatically.'
            : getLandsharkTip(prediction.landsharkLevel, locale)}
        </Text>
      </View>

      <Pressable
        onPress={onToggleNap}
        style={({ pressed }) => [
          styles.napButton,
          prediction.isSleeping ? styles.napButtonWake : styles.napButtonSleep,
          pressed && { opacity: 0.88, transform: [{ scale: 0.985 }] },
        ]}
      >
        <Text style={styles.napButtonText}>
          {prediction.isSleeping
            ? `☀️ ${t(locale, 'nap.endButton')}`
            : `💤 ${t(locale, 'nap.startButton')}`}
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.inkMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  stagePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  stagePillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  meterTrack: {
    height: 12,
    backgroundColor: COLORS.oatmealDeep,
    borderRadius: RADII.pill,
    overflow: 'hidden',
    marginBottom: 10,
  },
  meterFill: {
    height: '100%',
    borderRadius: RADII.pill,
  },
  stageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  stageNode: {
    alignItems: 'center',
    flex: 1,
  },
  stageEmoji: {
    fontSize: 15,
    opacity: 0.55,
  },
  stageEmojiActive: {
    fontSize: 19,
    opacity: 1,
  },
  stageShort: {
    fontSize: 10,
    color: COLORS.inkMuted,
    marginTop: 2,
    fontWeight: '600',
  },
  tipBox: {
    backgroundColor: COLORS.oatmeal,
    borderRadius: RADII.sm,
    padding: 11,
    marginBottom: 12,
  },
  tipLead: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.pine,
    marginBottom: 3,
  },
  tipText: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    lineHeight: 17,
  },
  napButton: {
    paddingVertical: 13,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  napButtonSleep: {
    backgroundColor: COLORS.pine,
  },
  napButtonWake: {
    backgroundColor: COLORS.terracotta,
  },
  napButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
