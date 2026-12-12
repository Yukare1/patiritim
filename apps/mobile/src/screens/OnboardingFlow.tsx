import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  calculateDailyNutrition,
  calculateWeightPercentile,
  CAT_BREEDS,
  DOG_BREEDS,
  generateOnboardingShockReport,
  getBreedById,
  getBreedDisplayName,
  getBreedsBySpecies,
  getDailyActivityGoal,
  getDefaultBreedId,
  searchBreeds,
  t,
  type Locale,
  type PetSpecies,
  type SizeClass,
} from '@pawpulse/core';
import { useApp } from '../context/AppContext';
import { PAWPULSE_OFFERINGS, type SubscriptionPlanId } from '../services/purchases';
import { createDefaultBirthDate } from '../services/storage';
import { triggerHaptic } from '../services/soundEngine';
import {
  CAT_AVATAR_OPTIONS,
  COLORS,
  DOG_AVATAR_OPTIONS,
  FONTS,
  RADII,
  SHADOWS,
} from '../theme/tokens';

const TOTAL_STEPS = 8;

export const OnboardingFlow: React.FC = () => {
  const { state, setLocale, completeOnboarding } = useApp();

  const [step, setStep] = useState(1);
  const [locale, setLocalLocale] = useState<Locale>(state.locale);
  const [species, setSpecies] = useState<PetSpecies>(state.onboardingQuiz.species ?? 'dog');
  const [puppyName, setPuppyName] = useState(state.onboardingQuiz.puppyName || 'Milo');
  const [avatarIdx, setAvatarIdx] = useState(0);
  const [breedQuery, setBreedQuery] = useState('');
  const [sizeFilter, setSizeFilter] = useState<SizeClass | 'all'>('all');
  const [breedId, setBreedId] = useState(state.onboardingQuiz.breedId || getDefaultBreedId('dog'));
  const [ageWeeks, setAgeWeeks] = useState(state.onboardingQuiz.ageInWeeks || 16);
  const [weightKg, setWeightKg] = useState(7.4);

  // Household Reality Check
  const [accidentsPerWeek, setAccidentsPerWeek] = useState(
    state.onboardingQuiz.accidentsPerWeek || 6,
  );
  const [nightWakeups, setNightWakeups] = useState(state.onboardingQuiz.nightWakeups || 2);
  const [bitingSeverity, setBitingSeverity] = useState<'low' | 'medium' | 'high'>(
    state.onboardingQuiz.bitingSeverity || 'medium',
  );
  const [householdSize, setHouseholdSize] = useState(state.onboardingQuiz.householdSize || 2);

  // Paywall Selection
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanId>(
    'pawpulse_allstages_1y_3999',
  );
  const [submitting, setSubmitting] = useState(false);

  const isTR = locale === 'tr';
  const avatarChoices = species === 'cat' ? CAT_AVATAR_OPTIONS : DOG_AVATAR_OPTIONS;
  const chosenAvatar = avatarChoices[avatarIdx] ?? avatarChoices[0];
  const selectedBreed = useMemo(() => getBreedById(breedId), [breedId]);

  const speciesBreeds = useMemo(() => getBreedsBySpecies(species), [species]);
  const availableSizes = useMemo(() => {
    const present = new Set(speciesBreeds.map((b) => b.sizeClass));
    return (['all', 'toy', 'small', 'medium', 'large', 'giant'] as const).filter(
      (s) => s === 'all' || present.has(s),
    );
  }, [speciesBreeds]);

  const filteredBreeds = useMemo(() => {
    const matches = breedQuery.trim()
      ? searchBreeds(breedQuery, locale, species)
      : speciesBreeds;
    if (sizeFilter === 'all') return matches;
    return matches.filter((b) => b.sizeClass === sizeFilter);
  }, [breedQuery, locale, species, speciesBreeds, sizeFilter]);

  const weightPreview = useMemo(
    () => calculateWeightPercentile(breedId, ageWeeks, weightKg),
    [breedId, ageWeeks, weightKg],
  );

  const activityGoalPreview = useMemo(
    () => getDailyActivityGoal({ species, breedId, ageInWeeks: ageWeeks }),
    [species, breedId, ageWeeks],
  );

  const nutritionPreview = useMemo(
    () => calculateDailyNutrition({ species, breedId, ageInWeeks: ageWeeks, weightKg }),
    [species, breedId, ageWeeks, weightKg],
  );

  const shockReport = useMemo(
    () =>
      generateOnboardingShockReport({
        species,
        puppyName: puppyName.trim() || (species === 'cat' ? 'Luna' : 'Milo'),
        breedId,
        ageInWeeks: ageWeeks,
        accidentsPerWeek,
        nightWakeups,
        bitingSeverity,
        householdSize,
      }),
    [
      species,
      puppyName,
      breedId,
      ageWeeks,
      accidentsPerWeek,
      nightWakeups,
      bitingSeverity,
      householdSize,
    ],
  );

  const handleSelectLocale = (next: Locale) => {
    setLocalLocale(next);
    setLocale(next);
    void triggerHaptic('light');
  };

  const handleSelectSpecies = (next: PetSpecies) => {
    setSpecies(next);
    setAvatarIdx(0);
    setSizeFilter('all');
    setBreedQuery('');
    const nextBreed = next === 'cat' ? 'turkish_van' : getDefaultBreedId('dog');
    const nextAge = next === 'cat' ? 32 : 16;
    setBreedId(nextBreed);
    setAgeWeeks(nextAge);
    const exp = calculateWeightPercentile(nextBreed, nextAge, 4);
    setWeightKg(Number(exp.expectedMidKg.toFixed(1)));
    if (next === 'cat' && (puppyName === 'Milo' || puppyName === 'Tarçın')) {
      setPuppyName(isTR ? 'Pamuk' : 'Luna');
    } else if (next === 'dog' && (puppyName === 'Luna' || puppyName === 'Pamuk')) {
      setPuppyName(isTR ? 'Tarçın' : 'Milo');
    }
    void triggerHaptic('light');
  };

  const handlePickBreed = (nextBreedId: string) => {
    setBreedId(nextBreedId);
    const expected = calculateWeightPercentile(nextBreedId, ageWeeks, weightKg);
    setWeightKg(Number(expected.expectedMidKg.toFixed(1)));
    void triggerHaptic('light');
  };

  const goNext = () => {
    void triggerHaptic('light');
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  };

  const goBack = () => {
    setStep((s) => Math.max(1, s - 1));
  };

  const finishOnboarding = async (planChoice: SubscriptionPlanId | 'free') => {
    setSubmitting(true);
    try {
      const cleanName = puppyName.trim() || (species === 'cat' ? 'Luna' : 'Milo');
      await completeOnboarding({
        locale,
        species,
        puppyName: cleanName,
        avatarEmoji: chosenAvatar.emoji,
        avatarColor: chosenAvatar.color,
        breedId,
        ageInWeeks: ageWeeks,
        currentWeightKg: weightKg,
        quiz: {
          species,
          puppyName: cleanName,
          breedId,
          ageInWeeks: ageWeeks,
          accidentsPerWeek,
          nightWakeups,
          bitingSeverity,
          householdSize,
        },
        selectedPlanId: planChoice,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const birthDatePreview = createDefaultBirthDate(ageWeeks);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Progress Header */}
      <View style={styles.topBar}>
        {step > 1 ? (
          <Pressable onPress={goBack} style={styles.backBtn}>
            <Text style={styles.backBtnText}>← {t(locale, 'common.back')}</Text>
          </Pressable>
        ) : (
          <View style={styles.brandChip}>
            <Text style={styles.brandChipText}>🐾 {t(locale, 'brand.name')}</Text>
          </View>
        )}

        <View style={styles.progressWrap}>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.round((step / TOTAL_STEPS) * 100)}%` },
              ]}
            />
          </View>
          <Text style={styles.stepLabel}>
            {step}/{TOTAL_STEPS}
          </Text>
        </View>

        <Pressable
          onPress={() => handleSelectLocale(locale === 'en' ? 'tr' : 'en')}
          style={styles.langToggle}
        >
          <Text style={styles.langToggleText}>{locale === 'en' ? '🇺🇸 EN' : '🇹🇷 TR'}</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* STEP 1: DOG & CAT COMPANION WELCOME HERO */}
        {step === 1 && (
          <View style={styles.stepCard}>
            <View style={[styles.dynamicIslandMock, SHADOWS.floating]}>
              <View style={styles.islandLeft}>
                <Text style={{ fontSize: 18 }}>🐶🐱</Text>
                <View>
                  <Text style={styles.islandTitle}>
                    {isTR ? 'Canlılık %92 • Yürüyüş 25/40 dk' : 'Vitality 92% • Walk 25/40m'}
                  </Text>
                  <Text style={styles.islandSub}>
                    {isTR
                      ? 'Apple Watch & Dinamik Ada Senkron'
                      : 'Apple Watch & Dynamic Island Synced'}
                  </Text>
                </View>
              </View>
              <View style={styles.islandBadge}>
                <Text style={styles.islandBadgeText}>Lv.4</Text>
              </View>
            </View>

            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>
                {isTR
                  ? `KÖPEK & KEDİ • ${DOG_BREEDS.length + CAT_BREEDS.length} IRK • %100 CİHAZ İÇİ`
                  : `DOGS & CATS • ${DOG_BREEDS.length + CAT_BREEDS.length} BREEDS • 100% ON-DEVICE`}
              </Text>
            </View>

            <Text style={styles.heroTitle}>{t(locale, 'web.companion.heroTitle')}</Text>
            <Text style={styles.heroSubtitle}>{t(locale, 'brand.subtitle')}</Text>

            <View style={styles.pillarList}>
              <View style={styles.pillarRow}>
                <Text style={styles.pillarIcon}>📊</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pillarHead}>{t(locale, 'stats.title')}</Text>
                  <Text style={styles.pillarBody}>
                    {isTR
                      ? 'Yürüyüş/oyun, beslenme, su, tuvalet/kum ve uyku için canlı 0–100 canlılık skoru.'
                      : 'Live 0–100 vitality rings across exercise/play, nutrition, hydration, potty/litter & rest.'}
                  </Text>
                </View>
              </View>

              <View style={styles.pillarRow}>
                <Text style={styles.pillarIcon}>🏆</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pillarHead}>
                    {isTR
                      ? 'Yürüyüş / Oyun Hedefleri & Günlük Görevler'
                      : 'Gamified Walk / Play Goals & Daily Quests'}
                  </Text>
                  <Text style={styles.pillarBody}>
                    {isTR
                      ? 'Canlı yürüyüş sayacı, günlük görevler, XP seviyeleri, rozetler ve Apple Watch desteği.'
                      : 'Live session timer, daily missions, XP levels, 12 badges & native Apple Watch sync.'}
                  </Text>
                </View>
              </View>

              <View style={styles.pillarRow}>
                <Text style={styles.pillarIcon}>💉</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pillarHead}>
                    {isTR
                      ? 'Beslenme, Su & Tam Aşı Tarih Takibi'
                      : 'Nutrition, Hydration & Full Vaccine Dates'}
                  </Text>
                  <Text style={styles.pillarBody}>
                    {isTR
                      ? 'RER×MER gramaj, su ml hedefi, yapılan/sonraki aşı tarihleri ve Veteriner Pasaportu.'
                      : 'RER×MER food grams, water ml targets, administered/next vaccine dates & Care Passport.'}
                  </Text>
                </View>
              </View>
            </View>

            <Pressable style={[styles.primaryCta, SHADOWS.button]} onPress={goNext}>
              <Text style={styles.primaryCtaText}>
                {isTR ? 'Dost Planımı Oluştur →' : 'Build Companion Plan →'}
              </Text>
            </Pressable>
          </View>
        )}

        {/* STEP 2: LANGUAGE + DOG OR CAT SPECIES PICKER */}
        {step === 2 && (
          <View style={styles.stepCard}>
            <Text style={styles.stepTitle}>{t(locale, 'species.chooseTitle')}</Text>
            <Text style={styles.stepSubtitle}>{t(locale, 'species.chooseSubtitle')}</Text>

            <View style={styles.speciesGrid}>
              <Pressable
                onPress={() => handleSelectSpecies('dog')}
                style={[styles.speciesCard, species === 'dog' && styles.speciesCardActive]}
              >
                <Text style={{ fontSize: 42 }}>🐶</Text>
                <Text
                  style={[styles.speciesName, species === 'dog' && { color: COLORS.oatmeal }]}
                >
                  {t(locale, 'species.dog')}
                </Text>
                <Text style={[styles.speciesSub, species === 'dog' && { color: COLORS.sage }]}>
                  {DOG_BREEDS.length} {isTR ? 'ırk • Yürüyüş & Tuvalet' : 'breeds • Walks & Potty'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleSelectSpecies('cat')}
                style={[
                  styles.speciesCard,
                  species === 'cat' && styles.speciesCardActiveCat,
                ]}
              >
                <Text style={{ fontSize: 42 }}>🐱</Text>
                <Text
                  style={[styles.speciesName, species === 'cat' && { color: COLORS.white }]}
                >
                  {t(locale, 'species.cat')}
                </Text>
                <Text
                  style={[styles.speciesSub, species === 'cat' && { color: COLORS.oatmeal }]}
                >
                  {CAT_BREEDS.length} {isTR ? 'ırk • Oyun, Kum & Su' : 'breeds • Play, Litter & Water'}
                </Text>
              </Pressable>
            </View>

            <Text style={[styles.fieldLabel, { marginTop: 18 }]}>
              {t(locale, 'onboarding.step2.title')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={() => handleSelectLocale('en')}
                style={[styles.langPillCard, locale === 'en' && styles.langCardActive]}
              >
                <Text style={{ fontSize: 22 }}>🇺🇸</Text>
                <Text style={styles.langName}>English</Text>
              </Pressable>
              <Pressable
                onPress={() => handleSelectLocale('tr')}
                style={[styles.langPillCard, locale === 'tr' && styles.langCardActive]}
              >
                <Text style={{ fontSize: 22 }}>🇹🇷</Text>
                <Text style={styles.langName}>Türkçe</Text>
              </Pressable>
            </View>

            <Pressable style={[styles.primaryCta, SHADOWS.button]} onPress={goNext}>
              <Text style={styles.primaryCtaText}>{t(locale, 'common.continue')} →</Text>
            </Pressable>
          </View>
        )}

        {/* STEP 3: PET NAME & SPECIES AVATAR */}
        {step === 3 && (
          <View style={styles.stepCard}>
            <View style={[styles.avatarPreview, { borderColor: chosenAvatar.color }]}>
              <Text style={{ fontSize: 48 }}>{chosenAvatar.emoji}</Text>
            </View>
            <Text style={styles.stepTitle}>{t(locale, 'onboarding.step3.title')}</Text>

            <TextInput
              value={puppyName}
              onChangeText={setPuppyName}
              placeholder={
                species === 'cat'
                  ? isTR
                    ? 'Kedinizin adı (ör. Pamuk, Mırnav, Luna)'
                    : 'Cat name (e.g. Luna, Mochi, Oliver)'
                  : t(locale, 'onboarding.step3.namePlaceholder')
              }
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.largeInput}
            />

            <Text style={styles.fieldLabel}>{t(locale, 'onboarding.step3.avatarLabel')}</Text>
            <View style={styles.avatarGrid}>
              {avatarChoices.map((opt, idx) => {
                const selected = idx === avatarIdx;
                return (
                  <Pressable
                    key={opt.emoji}
                    onPress={() => {
                      setAvatarIdx(idx);
                      void triggerHaptic('light');
                    }}
                    style={[
                      styles.avatarChoice,
                      selected && {
                        borderColor: opt.color,
                        backgroundColor: COLORS.surface,
                        transform: [{ scale: 1.06 }],
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 28 }}>{opt.emoji}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable style={[styles.primaryCta, SHADOWS.button]} onPress={goNext}>
              <Text style={styles.primaryCtaText}>{t(locale, 'common.continue')} →</Text>
            </Pressable>
          </View>
        )}

        {/* STEP 4: SEARCHABLE SPECIES BREED PICKER */}
        {step === 4 && (
          <View style={styles.stepCard}>
            <Text style={styles.stepTitle}>{t(locale, 'onboarding.step4.title')}</Text>
            <Text style={styles.stepSubtitle}>
              {species === 'cat'
                ? isTR
                  ? `${CAT_BREEDS.length} kedi ırkı (Van Kedisi, Ankara Kedisi, Tekir, British Shorthair...)`
                  : `${CAT_BREEDS.length} cat breeds with play targets, coat care & growth bands.`
                : t(locale, 'onboarding.step4.subtitle')}
            </Text>

            <TextInput
              value={breedQuery}
              onChangeText={setBreedQuery}
              placeholder={
                species === 'cat'
                  ? isTR
                    ? 'Van Kedisi, Tekir, British, Scottish Fold ara...'
                    : 'Search Turkish Van, Tekir, British Shorthair, Maine Coon...'
                  : t(locale, 'onboarding.step4.searchPlaceholder')
              }
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.searchInput}
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.sizeFilterRow}
            >
              {availableSizes.map((sz) => {
                const active = sizeFilter === sz;
                return (
                  <Pressable
                    key={sz}
                    onPress={() => setSizeFilter(sz)}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                  >
                    <Text
                      style={[styles.filterChipText, active && styles.filterChipTextActive]}
                    >
                      {sz === 'all' ? t(locale, 'common.allSizes') : t(locale, `size.${sz}`)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.breedList}>
              {filteredBreeds.map((b) => {
                const active = b.id === breedId;
                return (
                  <Pressable
                    key={b.id}
                    onPress={() => handlePickBreed(b.id)}
                    style={[styles.breedRow, active && styles.breedRowActive]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.breedName, active && styles.breedNameActive]}>
                        {b.species === 'cat' ? '🐱' : '🐶'} {getBreedDisplayName(b, locale)}
                      </Text>
                      <Text style={[styles.breedMeta, active && { color: COLORS.sage }]}>
                        {t(locale, `size.${b.sizeClass}`)} • {b.adultWeightRangeKg.min}–
                        {b.adultWeightRangeKg.max} kg •{' '}
                        {b.species === 'cat'
                          ? `${b.dailyExerciseMinutes}m ${isTR ? 'oyun' : 'play'}`
                          : `${b.dailyExerciseMinutes}m ${isTR ? 'yürüyüş' : 'walk'}`}
                      </Text>
                    </View>
                    <Text style={[styles.radioDot, active && { color: COLORS.amber }]}>
                      {active ? '✓' : '○'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable style={[styles.primaryCta, SHADOWS.button]} onPress={goNext}>
              <Text style={styles.primaryCtaText}>
                {t(locale, 'common.continue')} ({getBreedDisplayName(selectedBreed, locale)}) →
              </Text>
            </Pressable>
          </View>
        )}

        {/* STEP 5: EXACT AGE IN WEEKS + WEIGHT */}
        {step === 5 && (
          <View style={styles.stepCard}>
            <Text style={styles.stepTitle}>{t(locale, 'onboarding.step5.title')}</Text>
            <Text style={styles.stepSubtitle}>{t(locale, 'onboarding.step5.subtitle')}</Text>

            <View style={styles.metricCard}>
              <Text style={styles.fieldLabel}>{t(locale, 'onboarding.step5.ageLabel')}</Text>
              <View style={styles.stepperRow}>
                <Pressable
                  style={styles.stepRoundBtn}
                  onPress={() => setAgeWeeks((w) => Math.max(7, w - 2))}
                >
                  <Text style={styles.stepRoundText}>−</Text>
                </Pressable>
                <View style={{ alignItems: 'center' }}>
                  <Text style={styles.bigNumber}>
                    {ageWeeks} {t(locale, 'common.weeks')}
                  </Text>
                  <Text style={styles.birthSub}>
                    {isTR ? 'Tahmini doğum:' : 'Est. birthdate:'} {birthDatePreview}
                  </Text>
                </View>
                <Pressable
                  style={styles.stepRoundBtn}
                  onPress={() => setAgeWeeks((w) => Math.min(260, w + 2))}
                >
                  <Text style={styles.stepRoundText}>+</Text>
                </Pressable>
              </View>

              <View style={styles.presetRow}>
                {[8, 12, 16, 26, 52, 104].map((wk) => (
                  <Pressable
                    key={wk}
                    onPress={() => {
                      setAgeWeeks(wk);
                      const exp = calculateWeightPercentile(breedId, wk, weightKg);
                      setWeightKg(Number(exp.expectedMidKg.toFixed(1)));
                    }}
                    style={[styles.presetChip, ageWeeks === wk && styles.presetChipActive]}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        ageWeeks === wk && styles.presetChipTextActive,
                      ]}
                    >
                      {wk >= 52 ? `${wk / 52}y` : `${wk}${isTR ? 'h' : 'w'}`}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.metricCard}>
              <Text style={styles.fieldLabel}>{t(locale, 'onboarding.step5.weightLabel')}</Text>
              <View style={styles.stepperRow}>
                <Pressable
                  style={styles.stepRoundBtn}
                  onPress={() =>
                    setWeightKg((w) => Math.max(0.4, Number((w - 0.3).toFixed(1))))
                  }
                >
                  <Text style={styles.stepRoundText}>−</Text>
                </Pressable>
                <View style={{ alignItems: 'center' }}>
                  <Text style={styles.bigNumber}>{weightKg.toFixed(1)} kg</Text>
                  <Text style={styles.birthSub}>
                    {t(locale, 'health.weightExpected', {
                      weeks: ageWeeks,
                      min: weightPreview.expectedMinKg,
                      max: weightPreview.expectedMaxKg,
                    })}
                  </Text>
                </View>
                <Pressable
                  style={styles.stepRoundBtn}
                  onPress={() =>
                    setWeightKg((w) => Math.min(80, Number((w + 0.3).toFixed(1))))
                  }
                >
                  <Text style={styles.stepRoundText}>+</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.tipBanner}>
              <Text style={styles.tipBannerText}>
                🐾 {isTR ? selectedBreed.breedTipTR : selectedBreed.breedTipEN}
              </Text>
            </View>

            <Pressable style={[styles.primaryCta, SHADOWS.button]} onPress={goNext}>
              <Text style={styles.primaryCtaText}>{t(locale, 'common.continue')} →</Text>
            </Pressable>
          </View>
        )}

        {/* STEP 6: HOUSEHOLD REALITY CHECK */}
        {step === 6 && (
          <View style={styles.stepCard}>
            <Text style={styles.stepTitle}>{t(locale, 'onboarding.step6.title')}</Text>
            <Text style={styles.stepSubtitle}>
              {species === 'cat'
                ? isTR
                  ? 'Kedinizin günlük oyun, kum ve beslenme rutinini kalibre etmek için 4 hızlı soru.'
                  : '4 quick taps to calibrate daily play, hydration, litter & household care.'
                : t(locale, 'onboarding.step6.subtitle')}
            </Text>

            <View style={styles.quizBlock}>
              <Text style={styles.fieldLabel}>
                {species === 'cat'
                  ? isTR
                    ? 'Haftalık kum/ev dışı kazalar'
                    : 'Litter or indoor misses per week'
                  : t(locale, 'onboarding.step6.accidentsLabel')}
              </Text>
              <View style={styles.optionRow}>
                {[0, 2, 6, 12].map((n) => (
                  <Pressable
                    key={n}
                    onPress={() => setAccidentsPerWeek(n)}
                    style={[styles.quizChip, accidentsPerWeek === n && styles.quizChipActive]}
                  >
                    <Text
                      style={[
                        styles.quizChipText,
                        accidentsPerWeek === n && styles.quizChipTextActive,
                      ]}
                    >
                      {n === 12 ? '12+' : `${n}/wk`}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.quizBlock}>
              <Text style={styles.fieldLabel}>
                {species === 'cat'
                  ? isTR
                    ? 'Gece enerjisi / uyanma sayısı'
                    : 'Nighttime zoomies / wakeups'
                  : t(locale, 'onboarding.step6.nightLabel')}
              </Text>
              <View style={styles.optionRow}>
                {[0, 1, 2, 3].map((n) => (
                  <Pressable
                    key={n}
                    onPress={() => setNightWakeups(n)}
                    style={[styles.quizChip, nightWakeups === n && styles.quizChipActive]}
                  >
                    <Text
                      style={[
                        styles.quizChipText,
                        nightWakeups === n && styles.quizChipTextActive,
                      ]}
                    >
                      {n === 3 ? '3+' : `${n}x`}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.quizBlock}>
              <Text style={styles.fieldLabel}>
                {species === 'cat'
                  ? isTR
                    ? 'Akşam oyun / enerji yoğunluğu'
                    : 'Evening zoomies / play energy'
                  : t(locale, 'onboarding.step6.bitingLabel')}
              </Text>
              <View style={styles.optionRow}>
                {(
                  [
                    { id: 'low', label: `😇 ${t(locale, 'onboarding.step6.bitingLow')}` },
                    { id: 'medium', label: `⚡ ${t(locale, 'onboarding.step6.bitingMedium')}` },
                    {
                      id: 'high',
                      label:
                        species === 'cat'
                          ? isTR
                            ? '🚀 Süper Aktif'
                            : '🚀 Turbo Zoomies'
                          : `🦈 ${t(locale, 'onboarding.step6.bitingHigh')}`,
                    },
                  ] as const
                ).map((opt) => (
                  <Pressable
                    key={opt.id}
                    onPress={() => setBitingSeverity(opt.id)}
                    style={[styles.quizChip, bitingSeverity === opt.id && styles.quizChipActive]}
                  >
                    <Text
                      style={[
                        styles.quizChipText,
                        bitingSeverity === opt.id && styles.quizChipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.quizBlock}>
              <Text style={styles.fieldLabel}>{t(locale, 'onboarding.step6.householdLabel')}</Text>
              <View style={styles.optionRow}>
                {[1, 2, 3, 4].map((n) => (
                  <Pressable
                    key={n}
                    onPress={() => setHouseholdSize(n)}
                    style={[styles.quizChip, householdSize === n && styles.quizChipActive]}
                  >
                    <Text
                      style={[
                        styles.quizChipText,
                        householdSize === n && styles.quizChipTextActive,
                      ]}
                    >
                      {n === 4 ? '4+' : `${n}`}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <Pressable style={[styles.primaryCta, SHADOWS.button]} onPress={goNext}>
              <Text style={styles.primaryCtaText}>
                {isTR ? 'Kişisel Dost Planını Hesapla →' : 'Generate Companion Blueprint →'}
              </Text>
            </Pressable>
          </View>
        )}

        {/* STEP 7: PERSONALIZED COMPANION BLUEPRINT REPORT */}
        {step === 7 && (
          <View style={styles.stepCard}>
            <View style={styles.shockBadge}>
              <Text style={styles.shockBadgeText}>
                {species === 'cat'
                  ? isTR
                    ? 'KİŞİSEL KEDİ BAKIM PLANI'
                    : 'PERSONALIZED CAT BLUEPRINT'
                  : t(locale, 'onboarding.shock.badge')}
              </Text>
            </View>
            <Text style={styles.stepTitle}>
              {isTR
                ? `${shockReport.petName} İçin Günlük Dost Planı`
                : `${shockReport.petName}'s Companion Blueprint`}
            </Text>

            <View style={[styles.shockHeroCard, SHADOWS.card]}>
              <View style={styles.shockGrid}>
                <View style={styles.shockStat}>
                  <Text style={styles.shockNum}>{activityGoalPreview.dailyGoalMinutes}m</Text>
                  <Text style={styles.shockLabel}>
                    {species === 'cat'
                      ? t(locale, 'activity.playGoalTitle')
                      : t(locale, 'activity.walkGoalTitle')}
                  </Text>
                </View>
                <View style={styles.shockStat}>
                  <Text style={[styles.shockNum, { color: COLORS.amber }]}>
                    {nutritionPreview.dailyKcal}
                  </Text>
                  <Text style={styles.shockLabel}>
                    kcal / {isTR ? 'gün' : 'day'} ({nutritionPreview.dailyWaterTargetMl} ml)
                  </Text>
                </View>
              </View>

              <View style={styles.shockDivider} />

              <Text style={styles.shockTriggerLabel}>
                {species === 'cat'
                  ? isTR
                    ? 'Öncelikli Günlük Odak'
                    : 'Top Daily Wellness Focus'
                  : t(locale, 'onboarding.shock.topTrigger')}
              </Text>
              <Text style={styles.shockTriggerVal}>
                🎯 {isTR ? shockReport.topAccidentTriggerTR : shockReport.topAccidentTriggerEN}
              </Text>

              <View style={styles.projectedBox}>
                <View>
                  <Text style={styles.projectedLabel}>
                    {species === 'cat'
                      ? isTR
                        ? 'Önerilen Öğün & Su'
                        : 'Daily Portions & Hydration'
                      : t(locale, 'onboarding.shock.projectedDate')}
                  </Text>
                  <Text style={styles.projectedDate}>
                    {species === 'cat'
                      ? `🥣 ${nutritionPreview.mealsPerDay}× • ${nutritionPreview.mixedDryGramsPerDay}g + ${nutritionPreview.mixedWetGramsPerDay}g`
                      : `🎉 ${shockReport.projectedPottyTrainedDateIso}`}
                  </Text>
                </View>
                <View style={styles.savedWeeksPill}>
                  <Text style={styles.savedWeeksText}>
                    {species === 'cat'
                      ? `💧 ${nutritionPreview.dailyWaterTargetMl} ml`
                      : t(locale, 'onboarding.shock.weeksSaved', {
                          weeks: shockReport.weeksSavedWithPawPulse,
                        })}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.summaryBox}>
              <Text style={styles.summaryText}>
                {isTR ? shockReport.personalizedSummaryTR : shockReport.personalizedSummaryEN}
              </Text>
            </View>

            <Pressable style={[styles.primaryCta, SHADOWS.button]} onPress={goNext}>
              <Text style={styles.primaryCtaText}>
                {t(locale, 'onboarding.shock.cta', { name: shockReport.petName })} →
              </Text>
            </Pressable>
          </View>
        )}

        {/* STEP 8: PAYWALL */}
        {step === 8 && (
          <View style={styles.stepCard}>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>
                {species === 'cat' ? '🐱' : '🐶'} {shockReport.petName.toUpperCase()} •{' '}
                {isTR ? 'KİŞİSEL PLAN HAZIR' : 'CUSTOM PLAN READY'}
              </Text>
            </View>
            <Text style={styles.stepTitle}>{t(locale, 'paywall.title')}</Text>
            <Text style={styles.stepSubtitle}>{t(locale, 'paywall.subtitle')}</Text>

            <View style={styles.paywallFeatures}>
              {[
                t(locale, 'paywall.feature1'),
                t(locale, 'paywall.feature2'),
                t(locale, 'paywall.feature3'),
                t(locale, 'paywall.feature4'),
                t(locale, 'paywall.feature5'),
              ].map((feat, idx) => (
                <View key={idx} style={styles.paywallFeatRow}>
                  <Text style={styles.paywallCheck}>✓</Text>
                  <Text style={styles.paywallFeatText}>{feat}</Text>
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
                  <View style={styles.planTag}>
                    <Text style={styles.planTagText}>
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
              style={[styles.primaryCta, SHADOWS.button, submitting && { opacity: 0.7 }]}
              onPress={() => void finishOnboarding(selectedPlan)}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.primaryCtaText}>
                  {selectedPlan === 'pawpulse_allstages_1y_3999'
                    ? t(locale, 'paywall.ctaTrial')
                    : t(locale, 'paywall.ctaPuppyPass')}
                </Text>
              )}
            </Pressable>

            <Pressable
              style={styles.freeSkipBtn}
              onPress={() => void finishOnboarding('free')}
              disabled={submitting}
            >
              <Text style={styles.freeSkipText}>{t(locale, 'paywall.continueFree')}</Text>
            </Pressable>

            <Text style={styles.legalText}>{t(locale, 'paywall.legalNote')}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.oatmeal,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
  },
  brandChip: {
    backgroundColor: COLORS.pine,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  brandChipText: {
    color: COLORS.oatmeal,
    fontSize: 12,
    fontWeight: '800',
  },
  backBtn: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  backBtnText: {
    color: COLORS.pine,
    fontWeight: '800',
    fontSize: 13,
  },
  progressWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressTrack: {
    flex: 1,
    height: 7,
    backgroundColor: COLORS.oatmealDeep,
    borderRadius: RADII.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.terracotta,
    borderRadius: RADII.pill,
  },
  stepLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  langToggle: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  langToggleText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.pine,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 42,
    maxWidth: 540,
    width: '100%',
    alignSelf: 'center',
  },
  stepCard: {
    gap: 14,
  },
  dynamicIslandMock: {
    backgroundColor: COLORS.black,
    borderRadius: RADII.pill,
    paddingVertical: 11,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  islandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  islandTitle: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  islandSub: {
    color: COLORS.sage,
    fontSize: 11,
    fontWeight: '600',
  },
  islandBadge: {
    backgroundColor: COLORS.terracotta,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  islandBadgeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '900',
  },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.sageSoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  heroBadgeText: {
    color: COLORS.pine,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  heroTitle: {
    fontSize: 30,
    lineHeight: 35,
    fontWeight: '800',
    fontFamily: FONTS.editorial,
    color: COLORS.pine,
  },
  heroSubtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.inkSecondary,
  },
  pillarList: {
    gap: 10,
    marginTop: 4,
  },
  pillarRow: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: COLORS.surface,
    padding: 13,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillarIcon: {
    fontSize: 24,
  },
  pillarHead: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.pine,
    marginBottom: 2,
  },
  pillarBody: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.inkSecondary,
  },
  stepTitle: {
    fontSize: 26,
    fontWeight: '800',
    fontFamily: FONTS.editorial,
    color: COLORS.pine,
  },
  stepSubtitle: {
    fontSize: 14,
    color: COLORS.inkSecondary,
    lineHeight: 20,
  },
  speciesGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  speciesCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    paddingVertical: 20,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
    gap: 6,
  },
  speciesCardActive: {
    backgroundColor: COLORS.pine,
    borderColor: COLORS.pine,
  },
  speciesCardActiveCat: {
    backgroundColor: COLORS.terracotta,
    borderColor: COLORS.terracottaDark,
  },
  speciesName: {
    fontSize: 19,
    fontWeight: '900',
    fontFamily: FONTS.editorial,
    color: COLORS.pine,
  },
  speciesSub: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
    textAlign: 'center',
  },
  langPillCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    paddingVertical: 14,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  langCardActive: {
    borderColor: COLORS.pine,
    backgroundColor: COLORS.sageSoft,
  },
  langName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.pine,
  },
  radioDot: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.pine,
  },
  avatarPreview: {
    alignSelf: 'center',
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: COLORS.surface,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  largeInput: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.ink,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.pine,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  avatarChoice: {
    width: '22%',
    aspectRatio: 1,
    borderRadius: RADII.md,
    backgroundColor: COLORS.oatmealDeep,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.ink,
  },
  sizeFilterRow: {
    flexDirection: 'row',
    gap: 7,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.pine,
    borderColor: COLORS.pine,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
  },
  filterChipTextActive: {
    color: COLORS.oatmeal,
  },
  breedList: {
    gap: 7,
  },
  breedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  breedRowActive: {
    backgroundColor: COLORS.pine,
    borderColor: COLORS.pine,
  },
  breedName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  breedNameActive: {
    color: COLORS.oatmeal,
  },
  breedMeta: {
    fontSize: 11,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  metricCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepRoundBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.sage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepRoundText: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.pine,
  },
  bigNumber: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.pine,
  },
  birthSub: {
    fontSize: 11,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    justifyContent: 'center',
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.oatmeal,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  presetChipActive: {
    backgroundColor: COLORS.terracotta,
    borderColor: COLORS.terracotta,
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.ink,
  },
  presetChipTextActive: {
    color: COLORS.white,
  },
  tipBanner: {
    backgroundColor: COLORS.sageSoft,
    borderRadius: RADII.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.sage,
  },
  tipBannerText: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.pine,
    fontWeight: '600',
  },
  quizBlock: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 9,
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quizChip: {
    flex: 1,
    minWidth: 72,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.oatmeal,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  quizChipActive: {
    backgroundColor: COLORS.pine,
    borderColor: COLORS.pine,
  },
  quizChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.ink,
    textAlign: 'center',
  },
  quizChipTextActive: {
    color: COLORS.oatmeal,
  },
  shockBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.terracottaSoft,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  shockBadgeText: {
    color: COLORS.terracottaDark,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  shockHeroCard: {
    backgroundColor: COLORS.pine,
    borderRadius: RADII.xl,
    padding: 18,
    gap: 12,
  },
  shockGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  shockStat: {
    flex: 1,
    backgroundColor: COLORS.pineLight,
    borderRadius: RADII.md,
    padding: 12,
    alignItems: 'center',
  },
  shockNum: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.white,
  },
  shockLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.sage,
    marginTop: 2,
    textAlign: 'center',
  },
  shockDivider: {
    height: 1,
    backgroundColor: 'rgba(220,231,223,0.18)',
  },
  shockTriggerLabel: {
    color: COLORS.sage,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  shockTriggerVal: {
    color: COLORS.oatmeal,
    fontSize: 15,
    fontWeight: '800',
  },
  projectedBox: {
    backgroundColor: COLORS.pineLight,
    borderRadius: RADII.md,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  projectedLabel: {
    color: COLORS.sage,
    fontSize: 11,
    fontWeight: '700',
  },
  projectedDate: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 2,
  },
  savedWeeksPill: {
    backgroundColor: COLORS.amber,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  savedWeeksText: {
    color: COLORS.pine,
    fontSize: 11,
    fontWeight: '900',
  },
  summaryBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryText: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.inkSecondary,
  },
  paywallFeatures: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  paywallFeatRow: {
    flexDirection: 'row',
    gap: 8,
  },
  paywallCheck: {
    color: COLORS.calmGreen,
    fontWeight: '900',
    fontSize: 14,
  },
  paywallFeatText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.ink,
    fontWeight: '600',
    lineHeight: 18,
  },
  planCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 14,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  planCardActive: {
    borderColor: COLORS.terracotta,
    backgroundColor: COLORS.terracottaSoft,
  },
  planTag: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.pine,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.pill,
    marginBottom: 6,
  },
  planTagText: {
    color: COLORS.oatmeal,
    fontSize: 9,
    fontWeight: '900',
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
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
  primaryCta: {
    backgroundColor: COLORS.terracotta,
    paddingVertical: 16,
    borderRadius: RADII.md,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryCtaText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '900',
  },
  freeSkipBtn: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  freeSkipText: {
    color: COLORS.pine,
    fontSize: 13,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  legalText: {
    fontSize: 10,
    color: COLORS.inkMuted,
    textAlign: 'center',
    lineHeight: 15,
  },
});
