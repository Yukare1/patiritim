import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Polyline, Text as SvgText } from 'react-native-svg';
import type { GrowthPoint, Locale, WeightEntry } from '@pawpulse/core';
import { COLORS, RADII } from '../theme/tokens';

interface WeightGrowthChartProps {
  curvePoints: GrowthPoint[];
  loggedWeights: WeightEntry[];
  currentAgeWeeks: number;
  currentWeightKg: number;
  locale: Locale;
}

export const WeightGrowthChart: React.FC<WeightGrowthChartProps> = ({
  curvePoints,
  loggedWeights,
  currentAgeWeeks,
  currentWeightKg,
  locale,
}) => {
  const width = 320;
  const height = 185;
  const padL = 36;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const minWeek = curvePoints[0]?.week ?? 8;
  const maxWeek = Math.max(curvePoints[curvePoints.length - 1]?.week ?? 52, currentAgeWeeks + 4);
  const maxWeight = Math.max(
    ...curvePoints.map((p) => p.maxKg),
    ...loggedWeights.map((w) => w.weightKg),
    currentWeightKg,
  ) * 1.12;

  const xOf = (week: number) =>
    padL + ((Math.max(minWeek, Math.min(maxWeek, week)) - minWeek) / Math.max(1, maxWeek - minWeek)) * innerW;
  const yOf = (kg: number) =>
    padT + innerH - (Math.max(0, Math.min(maxWeight, kg)) / Math.max(1, maxWeight)) * innerH;

  // Expected healthy min-max band polygon
  const topEdge = curvePoints.map((p) => `${xOf(p.week).toFixed(1)},${yOf(p.maxKg).toFixed(1)}`);
  const bottomEdge = [...curvePoints]
    .reverse()
    .map((p) => `${xOf(p.week).toFixed(1)},${yOf(p.minKg).toFixed(1)}`);
  const bandPolygon = [...topEdge, ...bottomEdge].join(' ');

  const midLine = curvePoints
    .map((p) => `${xOf(p.week).toFixed(1)},${yOf((p.minKg + p.maxKg) / 2).toFixed(1)}`)
    .join(' ');

  const sortedLogged = [...loggedWeights]
    .filter((w) => typeof w.ageInWeeks === 'number')
    .sort((a, b) => (a.ageInWeeks ?? 0) - (b.ageInWeeks ?? 0));

  const loggedPolyline = sortedLogged
    .map((w) => `${xOf(w.ageInWeeks ?? currentAgeWeeks).toFixed(1)},${yOf(w.weightKg).toFixed(1)}`)
    .join(' ');

  const yTicks = [0, 0.33, 0.66, 1].map((ratio) => Number((maxWeight * ratio).toFixed(0)));
  const xTicks = [minWeek, Math.round((minWeek + maxWeek) / 2), Math.round(maxWeek)];

  return (
    <View style={styles.wrap}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {/* Horizontal gridlines */}
        {yTicks.map((val, idx) => {
          const y = yOf(val);
          return (
            <React.Fragment key={`y-${idx}`}>
              <Line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke={COLORS.border}
                strokeDasharray="3,3"
                strokeWidth={1}
              />
              <SvgText
                x={padL - 6}
                y={y + 4}
                fontSize={9}
                fill={COLORS.inkMuted}
                textAnchor="end"
              >
                {val}kg
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* Breed expected min-max band */}
        <Polygon points={bandPolygon} fill={COLORS.sage} fillOpacity={0.85} />

        {/* Expected breed midpoint dashed line */}
        <Polyline
          points={midLine}
          fill="none"
          stroke={COLORS.pineMuted}
          strokeWidth={1.6}
          strokeDasharray="4,4"
        />

        {/* Puppy logged weight progression */}
        {sortedLogged.length >= 2 && (
          <Polyline
            points={loggedPolyline}
            fill="none"
            stroke={COLORS.terracotta}
            strokeWidth={2.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Logged dots */}
        {sortedLogged.map((entry) => (
          <Circle
            key={entry.id}
            cx={xOf(entry.ageInWeeks ?? currentAgeWeeks)}
            cy={yOf(entry.weightKg)}
            r={4.2}
            fill={COLORS.terracotta}
            stroke={COLORS.white}
            strokeWidth={1.8}
          />
        ))}

        {/* Current highlighted dot */}
        <Circle
          cx={xOf(currentAgeWeeks)}
          cy={yOf(currentWeightKg)}
          r={6}
          fill={COLORS.pine}
          stroke={COLORS.white}
          strokeWidth={2}
        />

        {/* X axis ticks */}
        {xTicks.map((wk, idx) => (
          <SvgText
            key={`x-${idx}`}
            x={xOf(wk)}
            y={height - 6}
            fontSize={9}
            fill={COLORS.inkMuted}
            textAnchor="middle"
          >
            {wk}
            {locale === 'tr' ? 'h' : 'w'}
          </SvgText>
        ))}
      </Svg>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: COLORS.sage }]} />
          <Text style={styles.legendText}>
            {locale === 'tr' ? 'Irk Beklenen Bant' : 'Breed Healthy Band'}
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatchDot, { backgroundColor: COLORS.terracotta }]} />
          <Text style={styles.legendText}>
            {locale === 'tr' ? 'Kayıtlı Kilolar' : 'Logged Weights'}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: COLORS.oatmeal,
    borderRadius: RADII.md,
    padding: 10,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 18,
    marginTop: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  swatch: {
    width: 14,
    height: 9,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: COLORS.pineMuted,
  },
  swatchDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
});
