import React from 'react';
import { Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { t, type Locale, type WeeklyReportCard } from '@pawpulse/core';
import { COLORS, FONTS, RADII, SHADOWS } from '../theme/tokens';

interface WeeklyReportModalProps {
  visible: boolean;
  onClose: () => void;
  report: WeeklyReportCard;
  puppyAvatar: string;
  locale: Locale;
  onToast: (msg: string) => void;
}

export const WeeklyReportModal: React.FC<WeeklyReportModalProps> = ({
  visible,
  onClose,
  report,
  puppyAvatar,
  locale,
  onToast,
}) => {
  const isTR = locale === 'tr';
  const isCat = report.species === 'cat';
  const breedLabel = isTR ? report.breedNameTR : report.breedNameEN;
  const headline = isTR ? report.headlineTR : report.headlineEN;
  const funFact = isTR ? report.funFactTR : report.funFactEN;
  const rankName = isTR ? report.rankBadge.nameTR : report.rankBadge.nameEN;
  const savedLabel = isTR
    ? `${report.carpetInsuranceSavedTry.toLocaleString('tr-TR')} TL`
    : `$${report.carpetInsuranceSavedUsd}`;

  const shareSummary = isCat
    ? isTR
      ? `🐾 PatiRitim Haftalık Kedi Karnesi — ${report.petName} (${breedLabel})\nNot: ${report.grade} | Canlılık: ${report.averageVitalityScore}/100 | Oyun: ${report.totalActivityMinutes} dk | Kum Temizliği: ${report.litterCleans}×\n"${headline}"\n#PatiRitim #PawPulse`
      : `🐾 PawPulse Weekly Cat Report — ${report.petName} (${breedLabel})\nGrade: ${report.grade} | Vitality: ${report.averageVitalityScore}/100 | Play: ${report.totalActivityMinutes}m | Fresh Litter: ${report.litterCleans}×\n"${headline}"\n#PawPulse #CatCompanion`
    : isTR
      ? `🐾 PatiRitim Haftalık Karne — ${report.petName} (${breedLabel})\nNot: ${report.grade} | Canlılık: ${report.averageVitalityScore}/100 | Yürüyüş: ${report.totalActivityMinutes} dk | Temiz Seri: ${report.cleanCarpetStreakDays} gün | Kurtarılan Halı: ${savedLabel}\n"${headline}"\n#PatiRitim #PawPulse`
      : `🐾 PawPulse Weekly Report Card — ${report.petName} (${breedLabel})\nGrade: ${report.grade} | Vitality: ${report.averageVitalityScore}/100 | Walks: ${report.totalActivityMinutes}m | Clean Streak: ${report.cleanCarpetStreakDays}d | Saved: ${savedLabel}\n"${headline}"\n#PawPulse #DogCompanion`;

  const handleShare = async () => {
    try {
      await Share.share({ message: shareSummary });
    } catch {
      await Clipboard.setStringAsync(shareSummary);
      onToast(t(locale, 'common.copied'));
    }
  };

  const handleCopy = async () => {
    await Clipboard.setStringAsync(shareSummary);
    onToast(t(locale, 'common.copied'));
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* 9:16 Editorial Story Card */}
          <View style={[styles.storyCard, SHADOWS.floating]}>
            <View style={styles.storyTopRow}>
              <Text style={styles.brandTag}>
                🐾 {isTR ? 'PATİRİTİM • HAFTALIK KARNE' : 'PAWPULSE • WEEKLY REPORT'}
              </Text>
              <Text style={styles.dateTag}>
                {report.weekStartIso.slice(5)} → {report.weekEndIso.slice(5)}
              </Text>
            </View>

            <View style={styles.heroRow}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarEmoji}>{puppyAvatar}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.puppyName}>{report.puppyName}</Text>
                <Text style={styles.breedText}>
                  {breedLabel} • {Math.round(report.ageInWeeks)} {t(locale, 'common.weeks')}
                </Text>
              </View>
              <View style={styles.gradeBadge}>
                <Text style={styles.gradeLabel}>{t(locale, 'report.grade')}</Text>
                <Text style={styles.gradeValue}>{report.grade}</Text>
              </View>
            </View>

            <Text style={styles.headline}>{headline}</Text>

            {/* 2x2 Viral Metric Grid */}
            <View style={styles.grid}>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>⚡ {report.averageVitalityScore}/100</Text>
                <Text style={styles.statLabel}>{t(locale, 'stats.vitality')}</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>
                  {isCat ? '🪶' : '🦮'} {report.totalActivityMinutes}m
                </Text>
                <Text style={styles.statLabel}>
                  {isCat
                    ? isTR
                      ? 'Haftalık Oyun'
                      : 'Weekly Play'
                    : isTR
                      ? 'Haftalık Yürüyüş'
                      : 'Weekly Walks'}
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>
                  {isCat ? `✨ ${report.litterCleans}×` : `🔥 ${report.cleanCarpetStreakDays}d`}
                </Text>
                <Text style={styles.statLabel}>
                  {isCat
                    ? isTR
                      ? 'Kum Temizliği'
                      : 'Litter Scoops'
                    : t(locale, 'streak.cleanCarpet')}
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>
                  {isCat ? `🍽️ ${report.mealsLogged}` : `💰 ${savedLabel}`}
                </Text>
                <Text style={styles.statLabel}>
                  {isCat
                    ? isTR
                      ? 'Kaydedilen Öğün'
                      : 'Meals Logged'
                    : t(locale, 'streak.carpetSaved')}
                </Text>
              </View>
            </View>

            {/* Rank & Fun Fact */}
            <View style={styles.rankRibbon}>
              <Text style={styles.rankEmoji}>{report.rankBadge.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.rankTitle}>{rankName}</Text>
                <Text style={styles.funFact}>{funFact}</Text>
              </View>
            </View>

            <Text style={styles.watermark}>
              {isTR
                ? 'patiritim.app • %100 Cihaz İçi SweetSpot™ Tahmin'
                : 'pawpulse.app • 100% On-Device SweetSpot™ Timing'}
            </Text>
          </View>

          {/* Actions */}
          <View style={styles.actionRow}>
            <Pressable style={styles.primaryBtn} onPress={handleShare}>
              <Text style={styles.primaryBtnText}>📤 {t(locale, 'common.share')} Story</Text>
            </Pressable>
            <Pressable style={styles.secondaryBtn} onPress={handleCopy}>
              <Text style={styles.secondaryBtnText}>📋 {t(locale, 'common.copy')}</Text>
            </Pressable>
          </View>

          <Pressable style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>{t(locale, 'common.done')}</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 32, 26, 0.78)',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 20,
    paddingVertical: 40,
    alignItems: 'center',
  },
  storyCard: {
    width: '100%',
    maxWidth: 370,
    backgroundColor: COLORS.pine,
    borderRadius: RADII.xl,
    padding: 22,
    borderWidth: 2,
    borderColor: COLORS.amber,
  },
  storyTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  brandTag: {
    color: COLORS.amber,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  dateTag: {
    color: COLORS.sage,
    fontSize: 11,
    fontWeight: '700',
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  avatarCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.oatmeal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 30,
  },
  puppyName: {
    color: COLORS.oatmeal,
    fontSize: 24,
    fontWeight: '800',
    fontFamily: FONTS.editorial,
  },
  breedText: {
    color: COLORS.sage,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  gradeBadge: {
    backgroundColor: COLORS.terracotta,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  gradeLabel: {
    color: COLORS.oatmeal,
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  gradeValue: {
    color: COLORS.white,
    fontSize: 26,
    fontWeight: '900',
  },
  headline: {
    color: COLORS.oatmeal,
    fontSize: 16,
    fontFamily: FONTS.editorial,
    lineHeight: 22,
    marginBottom: 18,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  statBox: {
    width: '48%',
    backgroundColor: COLORS.pineLight,
    borderRadius: RADII.md,
    padding: 13,
    borderWidth: 1,
    borderColor: 'rgba(220,231,223,0.18)',
  },
  statNum: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '900',
  },
  statLabel: {
    color: COLORS.sage,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
  },
  rankRibbon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.oatmeal,
    borderRadius: RADII.md,
    padding: 13,
    marginBottom: 16,
  },
  rankEmoji: {
    fontSize: 28,
  },
  rankTitle: {
    color: COLORS.pine,
    fontSize: 14,
    fontWeight: '900',
  },
  funFact: {
    color: COLORS.inkSecondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  watermark: {
    color: COLORS.sage,
    opacity: 0.72,
    fontSize: 10,
    textAlign: 'center',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    maxWidth: 370,
    marginTop: 16,
  },
  primaryBtn: {
    flex: 2,
    backgroundColor: COLORS.terracotta,
    paddingVertical: 14,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: COLORS.oatmeal,
    paddingVertical: 14,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: COLORS.pine,
    fontSize: 14,
    fontWeight: '800',
  },
  closeBtn: {
    marginTop: 14,
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  closeBtnText: {
    color: COLORS.oatmeal,
    fontSize: 15,
    fontWeight: '700',
  },
});
