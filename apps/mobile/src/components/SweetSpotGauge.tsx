import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import {
  formatCountdownSeconds,
  formatDurationMinutes,
  getPottyStateLabel,
  getTriggerLabel,
  t,
  type Locale,
  type PottyPrediction,
  type PottyState,
} from '@pawpulse/core';
import { COLORS, FONTS, RADII, SHADOWS } from '../theme/tokens';

interface SweetSpotGaugeProps {
  prediction: PottyPrediction;
  puppyName: string;
  locale: Locale;
}

const STATE_PALETTE: Record<
  PottyState,
  { ring: string; softBg: string; badgeText: string; track: string }
> = {
  calm: {
    ring: COLORS.calmGreen,
    softBg: COLORS.calmGreenSoft,
    badgeText: COLORS.calmGreen,
    track: COLORS.sage,
  },
  warmup: {
    ring: COLORS.amber,
    softBg: COLORS.amberSoft,
    badgeText: COLORS.amberDark,
    track: '#F7E7CA',
  },
  golden: {
    ring: COLORS.terracotta,
    softBg: COLORS.terracottaSoft,
    badgeText: COLORS.terracottaDark,
    track: '#F6D8D1',
  },
  code_red: {
    ring: COLORS.codeRed,
    softBg: COLORS.codeRedSoft,
    badgeText: COLORS.codeRed,
    track: '#F5C9C6',
  },
};

export const SweetSpotGauge: React.FC<SweetSpotGaugeProps> = ({
  prediction,
  puppyName,
  locale,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const shouldPulse = prediction.state === 'golden' || prediction.state === 'code_red';

  useEffect(() => {
    if (!shouldPulse) {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.035,
          duration: prediction.state === 'code_red' ? 520 : 850,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: prediction.state === 'code_red' ? 520 : 850,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [shouldPulse, prediction.state, pulseAnim]);

  const palette = STATE_PALETTE[prediction.state];
  const size = 224;
  const strokeWidth = 16;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0.05, Math.min(1, prediction.riskPercent / 100));
  const strokeDashoffset = circumference * (1 - progress);

  const isOverdue = prediction.secondsUntilPee <= 0;
  const countdownText = formatCountdownSeconds(Math.abs(prediction.secondsUntilPee));
  const triggerText = getTriggerLabel(
    prediction.activeTriggerReason,
    locale,
    prediction.triggerAgeMinutes,
  );
  const stateLabel = prediction.isSleeping
    ? t(locale, 'potty.state.sleeping')
    : getPottyStateLabel(prediction.state, locale);

  const calibrationText =
    prediction.calibrationSampleCount >= 3
      ? t(locale, 'potty.calibratedBadge', {
          multiplier: prediction.calibratedMultiplier.toFixed(2),
        })
      : t(locale, 'potty.learningBadge', {
          count: prediction.calibrationSampleCount,
        });

  return (
    <View style={[styles.card, SHADOWS.card]}>
      {/* Top Row: State Pill & Adaptive Calibration Badge */}
      <View style={styles.topRow}>
        <View style={[styles.statePill, { backgroundColor: palette.softBg }]}>
          <View style={[styles.dot, { backgroundColor: palette.ring }]} />
          <Text style={[styles.statePillText, { color: palette.badgeText }]}>
            {stateLabel}
          </Text>
        </View>
        <View style={styles.calibrationPill}>
          <Text style={styles.calibrationText}>⚡ {calibrationText}</Text>
        </View>
      </View>

      {/* Live Animated SVG Ring */}
      <Animated.View style={[styles.ringContainer, { transform: [{ scale: pulseAnim }] }]}>
        <Svg width={size} height={size}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={palette.track}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={palette.ring}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
            fill="none"
          />
        </Svg>

        <View style={styles.ringCenter}>
          <Text style={styles.eyebrow}>
            {isOverdue
              ? t(locale, 'potty.dueNow').toUpperCase()
              : t(locale, 'potty.nextPee').toUpperCase()}
          </Text>
          <Text
            style={[
              styles.countdown,
              { color: isOverdue ? COLORS.codeRed : COLORS.ink },
            ]}
          >
            {isOverdue ? `+${countdownText}` : countdownText}
          </Text>
          <Text style={styles.riskSub}>
            {t(locale, 'potty.riskLabel')}:{' '}
            <Text style={{ fontWeight: '800', color: palette.badgeText }}>
              {prediction.riskPercent}%
            </Text>
          </Text>
        </View>
      </Animated.View>

      {/* Active Trigger Chip */}
      <View style={[styles.triggerChip, { backgroundColor: palette.softBg }]}>
        <Text style={[styles.triggerText, { color: palette.badgeText }]}>
          {prediction.isSleeping ? '💤' : '🎯'} {triggerText}
        </Text>
      </View>

      {/* Bottom Metric Strip: Next Poop, Hold Interval, Confidence */}
      <View style={styles.metaRow}>
        <View style={styles.metaBox}>
          <Text style={styles.metaLabel}>{t(locale, 'potty.nextPoop')}</Text>
          <Text style={styles.metaValue}>
            💩{' '}
            {prediction.minutesUntilPoop <= 0
              ? locale === 'tr'
                ? 'Şimdi'
                : 'Now'
              : formatDurationMinutes(prediction.minutesUntilPoop, locale)}
          </Text>
        </View>
        <View style={styles.metaDivider} />
        <View style={styles.metaBox}>
          <Text style={styles.metaLabel}>
            {locale === 'tr' ? `${puppyName} Ritmi` : `${puppyName}'s Hold`}
          </Text>
          <Text style={styles.metaValue}>
            ⏱️ {formatDurationMinutes(prediction.effectiveIntervalMinutes, locale)}
          </Text>
        </View>
        <View style={styles.metaDivider} />
        <View style={styles.metaBox}>
          <Text style={styles.metaLabel}>{t(locale, 'potty.confidenceLabel')}</Text>
          <Text style={styles.metaValue}>🎯 {prediction.confidencePercent}%</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  statePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statePillText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  calibrationPill: {
    backgroundColor: COLORS.oatmeal,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  calibrationText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.pine,
  },
  ringContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 14,
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: COLORS.inkMuted,
    textAlign: 'center',
    marginBottom: 4,
  },
  countdown: {
    fontSize: 44,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
    letterSpacing: -1,
  },
  riskSub: {
    marginTop: 4,
    fontSize: 13,
    color: COLORS.inkSecondary,
    fontWeight: '600',
  },
  triggerChip: {
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    marginBottom: 14,
  },
  triggerText: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.oatmeal,
    borderRadius: RADII.md,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  metaBox: {
    flex: 1,
    alignItems: 'center',
  },
  metaDivider: {
    width: 1,
    height: 28,
    backgroundColor: COLORS.border,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.inkMuted,
    marginBottom: 3,
    textAlign: 'center',
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
    fontFamily: FONTS.sans,
  },
});
