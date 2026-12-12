import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import {
  getBreedById,
  getBreedDisplayName,
  resolvePetSpecies,
  t,
} from '@pawpulse/core';
import { AddPuppyModal } from '../components/AddPuppyModal';
import { useApp } from '../context/AppContext';
import { isSupabaseConfigured } from '../services/packSync';
import type { ReminderSettings } from '../services/storage';
import { COLORS, FONTS, RADII, SHADOWS } from '../theme/tokens';

export const PackSettingsScreen: React.FC = () => {
  const {
    state,
    now,
    activePuppy,
    companionStats,
    nextUpcomingHealthEvent,
    setLocale,
    setShowPaywallModal,
    switchPuppy,
    addPuppy,
    toggleReminder,
    syncToAppleWatch,
    joinPackByCode,
    rotateInviteCode,
    simulatePartnerAction,
    applyBreederPartnerCode,
    toggleSandboxPro,
    exportAllDataJson,
    replayOnboarding,
    showToast,
  } = useApp();

  const locale = state.locale;
  const isTR = locale === 'tr';

  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [partnerCodeInput, setPartnerCodeInput] = useState(state.partnerCode ?? '');
  const [showAddPuppy, setShowAddPuppy] = useState(false);
  const [exportJsonModal, setExportJsonModal] = useState<string | null>(null);

  const cloudReady = isSupabaseConfigured();

  const handleCopyInvite = async () => {
    await Clipboard.setStringAsync(state.pack.inviteCode);
    showToast(
      isTR
        ? `📋 Sürü kodu kopyalandı: ${state.pack.inviteCode}`
        : `📋 Pack invite code copied: ${state.pack.inviteCode}`,
    );
  };

  const handleJoinPack = async () => {
    const res = await joinPackByCode(joinCodeInput);
    if (!res.ok) {
      showToast(`⚠️ ${res.message}`);
    } else {
      setJoinCodeInput('');
    }
  };

  const handleApplyPartner = async () => {
    const res = await applyBreederPartnerCode(partnerCodeInput);
    if (!res.ok) {
      showToast(`⚠️ ${res.message}`);
    }
  };

  const handleExport = async () => {
    const json = exportAllDataJson();
    await Clipboard.setStringAsync(json);
    setExportJsonModal(json);
    showToast(isTR ? '📋 JSON verisi panoya kopyalandı!' : '📋 Full JSON copied to clipboard!');
  };

  const formatAgo = (ts: number) => {
    const mins = Math.max(0, Math.round((now - ts) / 60000));
    if (mins < 1) return isTR ? 'şimdi' : 'just now';
    if (mins < 60) return isTR ? `${mins} dk önce` : `${mins}m ago`;
    return isTR ? `${Math.round(mins / 60)} sa önce` : `${Math.round(mins / 60)}h ago`;
  };

  const reminderItems: Array<{
    key: keyof ReminderSettings;
    emoji: string;
    labelKey:
      | 'settings.walkReminders'
      | 'settings.mealReminders'
      | 'settings.hydrationReminders'
      | 'settings.vaccineReminders';
  }> = [
    { key: 'walkPlay', emoji: '🦮', labelKey: 'settings.walkReminders' },
    { key: 'meals', emoji: '🍽️', labelKey: 'settings.mealReminders' },
    { key: 'hydration', emoji: '💧', labelKey: 'settings.hydrationReminders' },
    { key: 'vaccines', emoji: '💉', labelKey: 'settings.vaccineReminders' },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageTitle}>{t(locale, 'pack.title')}</Text>
      <Text style={styles.pageSubtitle}>{t(locale, 'pack.subtitle')}</Text>

      {/* 1. MULTI-PET DOG & CAT SWITCHER */}
      <View style={[styles.card, SHADOWS.card]}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>
            🐾 {isTR ? 'Dostlarım (Köpek & Kedi)' : 'My Pets (Dogs & Cats)'}
          </Text>
          <Pressable onPress={() => setShowAddPuppy(true)} style={styles.addDogBtn}>
            <Text style={styles.addDogBtnText}>+ {t(locale, 'settings.addPet')}</Text>
          </Pressable>
        </View>

        <View style={{ gap: 8, marginTop: 10 }}>
          {state.puppies.map((pet) => {
            const active = pet.id === activePuppy.id;
            const b = getBreedById(pet.breedId);
            const sp = resolvePetSpecies(pet);
            return (
              <Pressable
                key={pet.id}
                onPress={() => switchPuppy(pet.id)}
                style={[styles.dogRow, active && styles.dogRowActive]}
              >
                <Text style={{ fontSize: 26 }}>
                  {pet.avatarEmoji ?? (sp === 'cat' ? '🐱' : '🐶')}
                </Text>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={[styles.dogName, active && { color: COLORS.oatmeal }]}>
                      {pet.name}
                    </Text>
                    <View
                      style={[
                        styles.speciesMiniPill,
                        active && { backgroundColor: COLORS.pineLight },
                      ]}
                    >
                      <Text
                        style={[
                          styles.speciesMiniText,
                          active && { color: COLORS.amber },
                        ]}
                      >
                        {sp === 'cat' ? `🐱 ${t(locale, 'species.cat')}` : `🐶 ${t(locale, 'species.dog')}`}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.dogSub, active && { color: COLORS.sage }]}>
                    {getBreedDisplayName(b, locale)} • {pet.currentWeightKg} kg
                  </Text>
                </View>
                <Text style={[styles.activeTag, active && { color: COLORS.amber }]}>
                  {active ? (isTR ? '✓ Aktif' : '✓ Active') : isTR ? 'Seç' : 'Switch'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* 2. APPLE WATCH COMPANION (watchOS) CARD */}
      <View style={[styles.watchCard, SHADOWS.card]}>
        <View style={styles.packTopRow}>
          <Text style={styles.packCodeLabel}>⌚ {t(locale, 'watch.title')}</Text>
          <View style={styles.syncBadgeCloud}>
            <Text style={styles.syncBadgeText}>● {t(locale, 'watch.connected')}</Text>
          </View>
        </View>
        <Text style={styles.watchSub}>{t(locale, 'watch.subtitle')}</Text>

        <View style={styles.watchMetaBox}>
          <Text style={styles.watchMetaLine}>
            • {t(locale, 'watch.liveStats')}: {activePuppy.name} ({companionStats.overallVitality}/100)
          </Text>
          <Text style={styles.watchMetaLine}>
            • {t(locale, 'watch.startWalk')} + {t(locale, 'watch.quickLog')}
          </Text>
          {nextUpcomingHealthEvent && (
            <Text style={styles.watchMetaLine}>
              • 💉 {t(locale, 'watch.vaccineAlert')}:{' '}
              {isTR ? nextUpcomingHealthEvent.titleTR : nextUpcomingHealthEvent.titleEN} (
              {nextUpcomingHealthEvent.dueDateIso})
            </Text>
          )}
        </View>

        <View style={styles.watchFooterRow}>
          <Text style={styles.watchLastSync}>
            {state.lastWatchSyncAt
              ? `${isTR ? 'Son eşitleme:' : 'Last sync:'} ${formatAgo(state.lastWatchSyncAt)}`
              : 'WatchConnectivity Ready'}
          </Text>
          <Pressable style={styles.watchSyncBtn} onPress={syncToAppleWatch}>
            <Text style={styles.watchSyncBtnText}>↻ {t(locale, 'watch.syncNow')}</Text>
          </Pressable>
        </View>
      </View>

      {/* 3. SMART REMINDERS CARD */}
      <View style={[styles.card, SHADOWS.card]}>
        <Text style={styles.cardTitle}>🔔 {t(locale, 'settings.remindersTitle')}</Text>
        <Text style={styles.cardSub}>
          {isTR
            ? 'Yürüyüş/oyun, öğün, su ve yaklaşan aşı tarihleri için akıllı hatırlatıcılar.'
            : 'Smart reminders for walks/play, meals, hydration & 7-day vaccine date alerts.'}
        </Text>
        {reminderItems.map((item) => (
          <View key={item.key} style={styles.settingRow}>
            <Text style={styles.settingLabel}>
              {item.emoji} {t(locale, item.labelKey)}
            </Text>
            <Switch
              value={state.reminders[item.key]}
              onValueChange={() => toggleReminder(item.key)}
              trackColor={{ false: COLORS.oatmealDeep, true: COLORS.pine }}
              thumbColor={COLORS.white}
            />
          </View>
        ))}
      </View>

      {/* 4. 6-CHAR HOUSEHOLD INVITE CODE & SYNC */}
      <View style={[styles.packHero, SHADOWS.card]}>
        <View style={styles.packTopRow}>
          <Text style={styles.packCodeLabel}>{t(locale, 'pack.yourCode')}</Text>
          <View style={[styles.syncBadge, cloudReady && styles.syncBadgeCloud]}>
            <Text style={styles.syncBadgeText}>
              {cloudReady ? '● Supabase Realtime' : '● Offline-First Local'}
            </Text>
          </View>
        </View>

        <View style={styles.codeDisplayRow}>
          <Text style={styles.inviteCode}>{state.pack.inviteCode}</Text>
          <View style={styles.codeActions}>
            <Pressable style={styles.copyCodeBtn} onPress={handleCopyInvite}>
              <Text style={styles.copyCodeText}>📋 {t(locale, 'common.copy')}</Text>
            </Pressable>
            <Pressable style={styles.rotateBtn} onPress={rotateInviteCode}>
              <Text style={styles.rotateBtnText}>↻</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.joinRow}>
          <TextInput
            value={joinCodeInput}
            onChangeText={(txt) => setJoinCodeInput(txt.toUpperCase())}
            maxLength={6}
            autoCapitalize="characters"
            placeholder={t(locale, 'pack.joinPlaceholder')}
            placeholderTextColor={COLORS.sage}
            style={styles.joinInput}
          />
          <Pressable style={styles.joinBtn} onPress={handleJoinPack}>
            <Text style={styles.joinBtnText}>{t(locale, 'pack.joinCta')}</Text>
          </Pressable>
        </View>

        {!cloudReady && (
          <Text style={styles.offlineNotice}>ℹ️ {t(locale, 'pack.offlineNotice')}</Text>
        )}
      </View>

      {/* 5. LIVE HOUSEHOLD FEED */}
      <View style={[styles.card, SHADOWS.card]}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>📡 {t(locale, 'pack.feedTitle')}</Text>
          <Pressable onPress={simulatePartnerAction} style={styles.simBtn}>
            <Text style={styles.simBtnText}>
              + {isTR ? 'Partner Olayı Test Et' : 'Simulate Partner'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.membersStrip}>
          {state.pack.members.map((m) => (
            <View key={m.id} style={styles.memberPill}>
              <Text style={styles.memberText}>
                {m.role === 'owner' ? '👑' : '🤝'} {m.name}
              </Text>
            </View>
          ))}
        </View>

        <View style={{ gap: 8, marginTop: 10 }}>
          {state.pack.feed.slice(0, 6).map((item) => (
            <View key={item.id} style={styles.feedRow}>
              <Text style={{ fontSize: 18 }}>{item.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.feedMsg}>
                  <Text style={{ fontWeight: '800', color: COLORS.pine }}>{item.actorName}: </Text>
                  {isTR ? item.messageTR : item.messageEN}
                </Text>
                <Text style={styles.feedTime}>{formatAgo(item.timestamp)}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* 6. BREEDER / SHELTER PARTNER REFERRAL CODE */}
      <View style={[styles.card, SHADOWS.card]}>
        <Text style={styles.cardTitle}>🎁 {t(locale, 'settings.breederCode')}</Text>
        <Text style={styles.cardSub}>
          {isTR
            ? 'Üretici veya barınak hoş geldin kartındaki kodu girerek 30 gün ücretsiz Pro kazanın (ör. SUNSHINE30, PATI30).'
            : 'Redeem your breeder or rescue shelter Welcome Card code for a 30-day Companion Pass (try SUNSHINE30 or SHELTER30).'}
        </Text>
        <View style={styles.partnerInputRow}>
          <TextInput
            value={partnerCodeInput}
            onChangeText={(txt) => setPartnerCodeInput(txt.toUpperCase())}
            autoCapitalize="characters"
            placeholder={t(locale, 'settings.breederPlaceholder')}
            placeholderTextColor={COLORS.inkSubtle}
            style={styles.partnerInput}
          />
          <Pressable style={styles.partnerBtn} onPress={handleApplyPartner}>
            <Text style={styles.partnerBtnText}>{t(locale, 'settings.applyCode')}</Text>
          </Pressable>
        </View>
        {state.partnerOrgName && (
          <View style={styles.partnerActiveBanner}>
            <Text style={styles.partnerActiveText}>
              ✅ {state.partnerCode} — {state.partnerOrgName}
            </Text>
          </View>
        )}
      </View>

      {/* 7. SETTINGS, EN/TR, SANDBOX PRO/FREE, EXPORT JSON, REPLAY ONBOARDING */}
      <View style={[styles.card, SHADOWS.card]}>
        <Text style={styles.cardTitle}>⚙️ {t(locale, 'settings.title')}</Text>

        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>{t(locale, 'settings.language')}</Text>
          <View style={styles.segControl}>
            <Pressable
              onPress={() => setLocale('en')}
              style={[styles.segBtn, locale === 'en' && styles.segBtnActive]}
            >
              <Text style={[styles.segText, locale === 'en' && styles.segTextActive]}>
                🇺🇸 EN
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setLocale('tr')}
              style={[styles.segBtn, locale === 'tr' && styles.segBtnActive]}
            >
              <Text style={[styles.segText, locale === 'tr' && styles.segTextActive]}>
                🇹🇷 TR
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.settingLabel}>{t(locale, 'settings.planSandbox')}</Text>
            <Text style={styles.settingSub}>
              {state.isPro ? '★ Pro Active' : 'Free Starter'} ({state.activePlanId})
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Pressable onPress={toggleSandboxPro} style={styles.sandboxChip}>
              <Text style={styles.sandboxChipText}>
                {state.isPro ? 'Switch Free' : 'Switch Pro'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setShowPaywallModal(true)}
              style={styles.paywallOpenChip}
            >
              <Text style={styles.paywallOpenText}>Paywall</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.bottomButtons}>
          <Pressable style={styles.outlineBtn} onPress={handleExport}>
            <Text style={styles.outlineBtnText}>📦 {t(locale, 'settings.exportJson')}</Text>
          </Pressable>
          <Pressable style={styles.outlineBtn} onPress={replayOnboarding}>
            <Text style={styles.outlineBtnText}>
              🔄 {t(locale, 'settings.replayOnboarding')}
            </Text>
          </Pressable>
        </View>
      </View>

      <AddPuppyModal
        visible={showAddPuppy}
        onClose={() => setShowAddPuppy(false)}
        locale={locale}
        onAdd={addPuppy}
      />

      <Modal
        visible={exportJsonModal !== null}
        animationType="fade"
        transparent
        onRequestClose={() => setExportJsonModal(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.jsonSheet}>
            <Text style={styles.cardTitle}>📦 {t(locale, 'settings.exportJson')}</Text>
            <ScrollView style={styles.jsonScroll}>
              <Text style={styles.jsonText}>{exportJsonModal}</Text>
            </ScrollView>
            <Pressable style={styles.closeJsonBtn} onPress={() => setExportJsonModal(null)}>
              <Text style={styles.closeJsonText}>{t(locale, 'common.done')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
  pageSubtitle: {
    fontSize: 13,
    color: COLORS.inkSecondary,
    lineHeight: 19,
  },
  watchCard: {
    backgroundColor: '#141B18',
    borderRadius: RADII.xl,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(242,169,59,0.28)',
  },
  watchSub: {
    color: COLORS.sage,
    fontSize: 12,
    lineHeight: 17,
  },
  watchMetaBox: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: RADII.md,
    padding: 11,
    gap: 5,
  },
  watchMetaLine: {
    color: COLORS.oatmeal,
    fontSize: 11.5,
    fontWeight: '600',
  },
  watchFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  watchLastSync: {
    color: COLORS.sage,
    fontSize: 11,
    fontWeight: '600',
  },
  watchSyncBtn: {
    backgroundColor: COLORS.amber,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADII.pill,
  },
  watchSyncBtnText: {
    color: COLORS.pine,
    fontSize: 12,
    fontWeight: '900',
  },
  packHero: {
    backgroundColor: COLORS.pine,
    borderRadius: RADII.xl,
    padding: 18,
  },
  packTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  packCodeLabel: {
    color: COLORS.amber,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  syncBadge: {
    backgroundColor: COLORS.pineLight,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  syncBadgeCloud: {
    backgroundColor: COLORS.calmGreen,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  syncBadgeText: {
    color: COLORS.oatmeal,
    fontSize: 10,
    fontWeight: '800',
  },
  codeDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.pineLight,
    borderRadius: RADII.md,
    padding: 12,
    marginBottom: 12,
  },
  inviteCode: {
    color: COLORS.amber,
    fontSize: 28,
    fontWeight: '900',
    fontFamily: FONTS.mono,
    letterSpacing: 4,
  },
  codeActions: { flexDirection: 'row', gap: 6 },
  copyCodeBtn: {
    backgroundColor: COLORS.oatmeal,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.sm,
  },
  copyCodeText: { color: COLORS.pine, fontSize: 12, fontWeight: '900' },
  rotateBtn: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: RADII.sm,
  },
  rotateBtnText: { color: COLORS.oatmeal, fontSize: 15, fontWeight: '900' },
  joinRow: { flexDirection: 'row', gap: 8 },
  joinInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: 'rgba(220,231,223,0.25)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
    fontFamily: FONTS.mono,
    letterSpacing: 1.5,
  },
  joinBtn: {
    backgroundColor: COLORS.terracotta,
    paddingHorizontal: 16,
    borderRadius: RADII.sm,
    justifyContent: 'center',
  },
  joinBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '900' },
  offlineNotice: {
    color: COLORS.sage,
    fontSize: 11,
    marginTop: 10,
    lineHeight: 16,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  cardSub: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    lineHeight: 17,
    marginTop: 4,
    marginBottom: 8,
  },
  simBtn: {
    backgroundColor: COLORS.sageSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  simBtnText: { fontSize: 11, fontWeight: '800', color: COLORS.pine },
  membersStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  memberPill: {
    backgroundColor: COLORS.oatmeal,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  memberText: { fontSize: 12, fontWeight: '700', color: COLORS.ink },
  feedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 7,
    borderTopWidth: 1,
    borderTopColor: COLORS.oatmealDeep,
  },
  feedMsg: { fontSize: 13, color: COLORS.ink, lineHeight: 18 },
  feedTime: { fontSize: 11, color: COLORS.inkMuted, marginTop: 2 },
  addDogBtn: {
    backgroundColor: COLORS.terracottaSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  addDogBtnText: { fontSize: 11, fontWeight: '800', color: COLORS.terracottaDark },
  dogRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: RADII.md,
    backgroundColor: COLORS.oatmeal,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  dogRowActive: { backgroundColor: COLORS.pine, borderColor: COLORS.pine },
  dogName: { fontSize: 15, fontWeight: '800', color: COLORS.ink },
  speciesMiniPill: {
    backgroundColor: COLORS.sageSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADII.pill,
  },
  speciesMiniText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.pine,
  },
  dogSub: { fontSize: 12, color: COLORS.inkMuted, marginTop: 2 },
  activeTag: { fontSize: 12, fontWeight: '800', color: COLORS.pine },
  partnerInputRow: { flexDirection: 'row', gap: 8 },
  partnerInput: {
    flex: 1,
    backgroundColor: COLORS.oatmeal,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  partnerBtn: {
    backgroundColor: COLORS.pine,
    paddingHorizontal: 14,
    borderRadius: RADII.sm,
    justifyContent: 'center',
  },
  partnerBtnText: { color: COLORS.oatmeal, fontSize: 12, fontWeight: '800' },
  partnerActiveBanner: {
    backgroundColor: COLORS.calmGreenSoft,
    borderRadius: RADII.sm,
    padding: 10,
    marginTop: 10,
  },
  partnerActiveText: { color: COLORS.calmGreen, fontSize: 12, fontWeight: '800' },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.oatmealDeep,
    marginTop: 4,
    gap: 8,
  },
  settingLabel: { fontSize: 13.5, fontWeight: '700', color: COLORS.ink, flex: 1 },
  settingSub: { fontSize: 11, color: COLORS.inkMuted, marginTop: 2 },
  segControl: {
    flexDirection: 'row',
    backgroundColor: COLORS.oatmeal,
    borderRadius: RADII.pill,
    padding: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADII.pill },
  segBtnActive: { backgroundColor: COLORS.pine },
  segText: { fontSize: 12, fontWeight: '800', color: COLORS.ink },
  segTextActive: { color: COLORS.oatmeal },
  sandboxChip: {
    backgroundColor: COLORS.sageSoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADII.sm,
  },
  sandboxChipText: { fontSize: 11, fontWeight: '800', color: COLORS.pine },
  paywallOpenChip: {
    backgroundColor: COLORS.terracotta,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADII.sm,
  },
  paywallOpenText: { fontSize: 11, fontWeight: '800', color: COLORS.white },
  bottomButtons: { gap: 8, marginTop: 8 },
  outlineBtn: {
    backgroundColor: COLORS.oatmeal,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    borderRadius: RADII.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  outlineBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.pine },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 32, 26, 0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  jsonSheet: {
    backgroundColor: COLORS.oatmeal,
    borderRadius: RADII.lg,
    padding: 18,
    maxHeight: '80%',
  },
  jsonScroll: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.sm,
    padding: 10,
    marginVertical: 12,
    maxHeight: 340,
  },
  jsonText: { fontSize: 10, fontFamily: FONTS.mono, color: COLORS.ink },
  closeJsonBtn: {
    backgroundColor: COLORS.pine,
    paddingVertical: 12,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  closeJsonText: { color: COLORS.oatmeal, fontWeight: '800' },
});
