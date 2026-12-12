import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { t, type Locale } from '@pawpulse/core';
import { PAWPULSE_OFFERINGS, type SubscriptionPlanId } from '../services/purchases';
import { COLORS, FONTS, RADII, SHADOWS } from '../theme/tokens';

interface PaywallModalProps {
  visible: boolean;
  onClose: () => void;
  locale: Locale;
  isPro: boolean;
  onPurchase: (planId: SubscriptionPlanId) => Promise<{ ok: boolean; message: string }>;
  onRestore: () => Promise<{ ok: boolean; message: string }>;
  onToggleSandbox: () => void;
}

export const PaywallModal: React.FC<PaywallModalProps> = ({
  visible,
  onClose,
  locale,
  isPro,
  onPurchase,
  onRestore,
  onToggleSandbox,
}) => {
  const isTR = locale === 'tr';
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanId>(
    'pawpulse_allstages_1y_3999',
  );
  const [busy, setBusy] = useState(false);

  const features = [
    t(locale, 'paywall.feature1'),
    t(locale, 'paywall.feature2'),
    t(locale, 'paywall.feature3'),
    t(locale, 'paywall.feature4'),
    t(locale, 'paywall.feature5'),
  ];

  const handleBuy = async () => {
    setBusy(true);
    try {
      await onPurchase(selectedPlan);
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async () => {
    setBusy(true);
    try {
      await onRestore();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, SHADOWS.floating]}>
          <View style={styles.topRow}>
            <View style={styles.proPill}>
              <Text style={styles.proPillText}>
                🐾 {isTR ? 'PATİRİTİM PRO' : 'PAWPULSE PRO'}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.title}>{t(locale, 'paywall.title')}</Text>
            <Text style={styles.subtitle}>{t(locale, 'paywall.subtitle')}</Text>

            <View style={styles.featureList}>
              {features.map((feat, idx) => (
                <View key={idx} style={styles.featureRow}>
                  <Text style={styles.check}>✓</Text>
                  <Text style={styles.featureText}>{feat}</Text>
                </View>
              ))}
            </View>

            {PAWPULSE_OFFERINGS.map((plan) => {
              const active = selectedPlan === plan.id;
              const isAnnual = plan.id === 'pawpulse_allstages_1y_3999';
              return (
                <Pressable
                  key={plan.id}
                  onPress={() => setSelectedPlan(plan.id)}
                  style={[styles.planCard, active && styles.planCardActive]}
                >
                  <View style={styles.planBadge}>
                    <Text style={styles.planBadgeText}>
                      {isTR ? plan.badgeTR : plan.badgeEN}
                    </Text>
                  </View>
                  <View style={styles.planRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.planTitle}>
                        {isAnnual
                          ? t(locale, 'paywall.planAnnual.title')
                          : t(locale, 'paywall.planPuppy.title')}
                      </Text>
                      <Text style={styles.planSub}>
                        {isTR ? plan.durationLabelTR : plan.durationLabelEN}
                      </Text>
                    </View>
                    <Text style={styles.planPrice}>{plan.priceString}</Text>
                  </View>
                </Pressable>
              );
            })}

            <Pressable
              style={[styles.ctaBtn, busy && { opacity: 0.7 }]}
              onPress={handleBuy}
              disabled={busy}
            >
              {busy ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.ctaBtnText}>
                  {selectedPlan === 'pawpulse_allstages_1y_3999'
                    ? t(locale, 'paywall.ctaTrial')
                    : t(locale, 'paywall.ctaPuppyPass')}
                </Text>
              )}
            </Pressable>

            {/* Interactive Demo Sandbox Toggle */}
            <Pressable style={styles.sandboxRow} onPress={onToggleSandbox}>
              <Text style={styles.sandboxText}>
                🧪 {isTR ? 'Demo Modu:' : 'Interactive Demo:'}{' '}
                <Text style={{ fontWeight: '900', color: COLORS.pine }}>
                  {isPro ? 'PRO ACTIVE' : 'FREE STARTER'}
                </Text>{' '}
                ({isTR ? 'değiştirmek için dokun' : 'tap to toggle'})
              </Text>
            </Pressable>

            <View style={styles.linksRow}>
              <Pressable onPress={handleRestore} disabled={busy}>
                <Text style={styles.linkText}>{t(locale, 'paywall.restore')}</Text>
              </Pressable>
              <Text style={styles.linkDot}>•</Text>
              <Pressable onPress={onClose}>
                <Text style={styles.linkText}>{t(locale, 'paywall.continueFree')}</Text>
              </Pressable>
            </View>

            <Text style={styles.legal}>{t(locale, 'paywall.legalNote')}</Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 32, 26, 0.75)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.oatmeal,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    padding: 20,
    maxHeight: '92%',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  proPill: {
    backgroundColor: COLORS.pine,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  proPillText: {
    color: COLORS.amber,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.oatmealDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontSize: 14, fontWeight: '800', color: COLORS.ink },
  title: {
    fontSize: 25,
    fontWeight: '800',
    fontFamily: FONTS.editorial,
    color: COLORS.pine,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.inkSecondary,
    lineHeight: 20,
    marginBottom: 14,
  },
  featureList: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
    marginBottom: 14,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  check: {
    color: COLORS.calmGreen,
    fontWeight: '900',
    fontSize: 14,
  },
  featureText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.ink,
    lineHeight: 18,
    fontWeight: '600',
  },
  planCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 14,
    borderWidth: 2,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  planCardActive: {
    borderColor: COLORS.terracotta,
    backgroundColor: COLORS.terracottaSoft,
  },
  planBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.pine,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.pill,
    marginBottom: 6,
  },
  planBadgeText: {
    color: COLORS.oatmeal,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  planTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
  },
  planSub: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  planPrice: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.pine,
  },
  ctaBtn: {
    backgroundColor: COLORS.terracotta,
    paddingVertical: 16,
    borderRadius: RADII.md,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 12,
  },
  ctaBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '900',
  },
  sandboxRow: {
    backgroundColor: COLORS.sageSoft,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: RADII.sm,
    alignItems: 'center',
    marginBottom: 12,
  },
  sandboxText: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    fontWeight: '600',
  },
  linksRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  linkText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.pine,
    textDecorationLine: 'underline',
  },
  linkDot: {
    color: COLORS.inkMuted,
  },
  legal: {
    fontSize: 10,
    color: COLORS.inkMuted,
    textAlign: 'center',
    lineHeight: 15,
    marginBottom: 10,
  },
});
