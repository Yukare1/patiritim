import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  addDaysToIso,
  calculateCompanionStats,
  calculateDailyNutrition,
  calculateNutritionSummary,
  calculateWalkGoalProgress,
  calculateWeightPercentile,
  CAT_BREEDS,
  DOG_BREEDS,
  formatCountdownSeconds,
  formatMinutesToTime,
  generateDailyQuests,
  generateDailySchedule,
  getBreedById,
  getBreedDisplayName,
  getDefaultBreedId,
  getEventTypeLabel,
  getLandsharkLabel,
  getLandsharkTip,
  getLifeStage,
  getPottyStateLabel,
  getTriggerLabel,
  getVaccineSchedule,
  MINUTE_MS,
  NON_MEDICAL_DISCLAIMER_EN,
  NON_MEDICAL_DISCLAIMER_TR,
  predictNapAndLandshark,
  predictPottyWindow,
  toIsoDate,
  type ActivityLevel,
  type BreedInfo,
  type EventType,
  type PetEvent,
  type PetProfile,
  type PetSpecies,
  type ScheduleBlockType,
} from '@pawpulse/core';
import {
  Activity,
  Award,
  Clock,
  Droplets,
  FastForward,
  Flame,
  Footprints,
  Info,
  Moon,
  Printer,
  RotateCcw,
  Scale,
  Sparkles,
  Sun,
  Syringe,
  Trophy,
  Utensils,
  Waves,
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { BreedSelector } from '../components/BreedSelector';

function suggestedWeightForBreed(breedId: string, ageInWeeks: number): number {
  const result = calculateWeightPercentile(breedId, ageInWeeks, 4);
  return Math.max(0.5, Number(result.expectedMidKg.toFixed(1)));
}

function createSeedEvents(species: PetSpecies, base: number): PetEvent[] {
  if (species === 'cat') {
    return [
      { id: `calc-cat-wake-${base}`, type: 'nap_end', timestamp: base - 45 * MINUTE_MS },
      { id: `calc-cat-clean-${base}`, type: 'litter_clean', timestamp: base - 160 * MINUTE_MS },
      { id: `calc-cat-visit-${base}`, type: 'litter_visit', timestamp: base - 55 * MINUTE_MS },
      {
        id: `calc-cat-meal-${base}`,
        type: 'meal',
        timestamp: base - 90 * MINUTE_MS,
        foodType: 'wet',
        grams: 85,
        kcal: 75,
      },
      {
        id: `calc-cat-water-${base}`,
        type: 'water',
        timestamp: base - 25 * MINUTE_MS,
        amountMl: 65,
      },
    ];
  }
  return [
    { id: `calc-dog-wake-${base}`, type: 'nap_end', timestamp: base - 32 * MINUTE_MS },
    { id: `calc-dog-pee-${base}`, type: 'pee_outdoor', timestamp: base - 28 * MINUTE_MS },
    {
      id: `calc-dog-walk-${base}`,
      type: 'walk_end',
      timestamp: base - 75 * MINUTE_MS,
      durationMinutes: 15,
      distanceKm: 0.9,
    },
    {
      id: `calc-dog-meal-${base}`,
      type: 'meal',
      timestamp: base - 60 * MINUTE_MS,
      foodType: 'kibble',
      grams: 120,
      kcal: 440,
    },
    {
      id: `calc-dog-water-${base}`,
      type: 'water',
      timestamp: base - 14 * MINUTE_MS,
      amountMl: 140,
    },
  ];
}

const WAKE_OPTIONS = [330, 360, 390, 420, 450, 480, 510, 540]; // 05:30 - 09:00
const BED_OPTIONS = [1230, 1260, 1290, 1320, 1350, 1380, 1410]; // 20:30 - 23:30
const AGE_PRESETS = [8, 12, 16, 24, 52, 104];

export const CalculatorPage: React.FC = () => {
  const { locale, brandName, tc, pick } = useLocale();

  const [species, setSpecies] = useState<PetSpecies>('dog');
  const [petName, setPetName] = useState('');
  const [breedId, setBreedId] = useState<string>(() => getDefaultBreedId('dog'));
  const [ageInWeeks, setAgeInWeeks] = useState(16);
  const [weightKg, setWeightKg] = useState(() =>
    suggestedWeightForBreed(getDefaultBreedId('dog'), 16),
  );
  const [weightManuallyEdited, setWeightManuallyEdited] = useState(false);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
  const [neutered, setNeutered] = useState(false);
  const [wakeTimeMinutes, setWakeTimeMinutes] = useState(420); // 07:00
  const [bedTimeMinutes, setBedTimeMinutes] = useState(1320); // 22:00
  const [clockFormat, setClockFormat] = useState<'12h' | '24h'>(() =>
    locale === 'tr' ? '24h' : '12h',
  );

  // Live clock + optional simulated time offset for "+15m Fast-Forward"
  const [realNow, setRealNow] = useState<number>(() => Date.now());
  const [offsetMs, setOffsetMs] = useState<number>(0);

  const [events, setEvents] = useState<PetEvent[]>(() => createSeedEvents('dog', Date.now()));

  useEffect(() => {
    setClockFormat(locale === 'tr' ? '24h' : '12h');
  }, [locale]);

  useEffect(() => {
    const id = window.setInterval(() => setRealNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const simulatedNow = realNow + offsetMs;
  const breed = useMemo(() => getBreedById(breedId), [breedId]);
  const displayName =
    petName.trim() ||
    (species === 'cat'
      ? locale === 'tr'
        ? 'Pamuk'
        : 'Luna'
      : locale === 'tr'
        ? 'Tarçın'
        : 'Milo');

  const handleSpeciesChange = (nextSpecies: PetSpecies) => {
    if (nextSpecies === species) return;
    const nextBreed = nextSpecies === 'cat' ? 'turkish_van' : getDefaultBreedId('dog');
    const nextAge = nextSpecies === 'cat' ? 40 : 16;
    const base = Date.now();
    setSpecies(nextSpecies);
    setBreedId(nextBreed);
    setAgeInWeeks(nextAge);
    setWeightManuallyEdited(false);
    setWeightKg(suggestedWeightForBreed(nextBreed, nextAge));
    setOffsetMs(0);
    setRealNow(base);
    setEvents(createSeedEvents(nextSpecies, base));
  };

  const handleBreedSelect = (nextBreed: BreedInfo) => {
    setBreedId(nextBreed.id);
    if (!weightManuallyEdited) {
      setWeightKg(suggestedWeightForBreed(nextBreed.id, ageInWeeks));
    }
  };

  const handleAgeChange = (nextAge: number) => {
    setAgeInWeeks(nextAge);
    if (!weightManuallyEdited) {
      setWeightKg(suggestedWeightForBreed(breedId, nextAge));
    }
  };

  const birthDateIso = useMemo(
    () => addDaysToIso(toIsoDate(simulatedNow), -Math.round(ageInWeeks * 7)),
    [simulatedNow, ageInWeeks],
  );

  const profile: PetProfile = useMemo(
    () => ({
      id: `web-calc-${species}`,
      name: displayName,
      species,
      breedId,
      birthDateIso,
      ageInWeeks,
      currentWeightKg: weightKg,
      activityLevel,
      neutered,
      wakeTimeMinutes,
      bedTimeMinutes,
    }),
    [
      species,
      displayName,
      breedId,
      birthDateIso,
      ageInWeeks,
      weightKg,
      activityLevel,
      neutered,
      wakeTimeMinutes,
      bedTimeMinutes,
    ],
  );

  const companionStats = useMemo(
    () => calculateCompanionStats(profile, events, simulatedNow),
    [profile, events, simulatedNow],
  );

  const walkProgress = useMemo(
    () => calculateWalkGoalProgress(profile, events, simulatedNow),
    [profile, events, simulatedNow],
  );

  const dailyQuests = useMemo(
    () => generateDailyQuests(profile, events, simulatedNow),
    [profile, events, simulatedNow],
  );

  const nutritionSummary = useMemo(
    () => calculateNutritionSummary(profile, events, simulatedNow),
    [profile, events, simulatedNow],
  );

  const nutrition = useMemo(
    () =>
      calculateDailyNutrition({
        species,
        weightKg,
        ageInWeeks,
        breedId,
        neutered,
        activityLevel,
      }),
    [species, weightKg, ageInWeeks, breedId, neutered, activityLevel],
  );

  const potty = useMemo(
    () => predictPottyWindow(profile, events, simulatedNow),
    [profile, events, simulatedNow],
  );

  const nap = useMemo(
    () => predictNapAndLandshark(profile, events, simulatedNow),
    [profile, events, simulatedNow],
  );

  const schedule = useMemo(
    () =>
      generateDailySchedule({
        species,
        breedId,
        ageInWeeks,
        wakeTimeMinutes,
        bedTimeMinutes,
        activityLevel,
        weightKg,
      }),
    [species, breedId, ageInWeeks, wakeTimeMinutes, bedTimeMinutes, activityLevel, weightKg],
  );

  const weightStats = useMemo(
    () => calculateWeightPercentile(breedId, ageInWeeks, weightKg),
    [breedId, ageInWeeks, weightKg],
  );

  const lifeStage = useMemo(() => getLifeStage(ageInWeeks, breed), [ageInWeeks, breed]);

  const upcomingVaccines = useMemo(
    () => getVaccineSchedule(birthDateIso, [], simulatedNow, species).slice(0, 4),
    [birthDateIso, simulatedNow, species],
  );

  const triggerEvent = (
    type: EventType,
    extra?: Partial<
      Pick<PetEvent, 'durationMinutes' | 'distanceKm' | 'amountMl' | 'grams' | 'kcal' | 'foodType'>
    >,
  ) => {
    const ts = Date.now() + offsetMs;
    setRealNow(Date.now());
    setEvents((prev) => [
      ...prev.slice(-24),
      {
        id: `calc-${type}-${ts}`,
        petId: profile.id,
        type,
        timestamp: ts,
        ...extra,
      },
    ]);
  };

  const handleFastForward = (minutes: number) => {
    setOffsetMs((prev) => prev + minutes * MINUTE_MS);
  };

  const handleResetSimulation = () => {
    const base = Date.now();
    setRealNow(base);
    setOffsetMs(0);
    setEvents(createSeedEvents(species, base));
  };

  const handlePrintSchedule = () => {
    document.body.classList.add('printing-schedule');
    const cleanup = () => {
      document.body.classList.remove('printing-schedule');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1200);
  };

  // Visual gauge helpers
  const stateColor =
    species === 'cat'
      ? potty.litterFreshnessPercent >= 70
        ? '#2F6F52'
        : potty.litterFreshnessPercent >= 40
          ? '#F2A93B'
          : '#E05A3F'
      : potty.isSleeping
        ? '#1E3A2F'
        : potty.state === 'code_red'
          ? '#E05A3F'
          : potty.state === 'golden'
            ? '#F2A93B'
            : potty.state === 'warmup'
              ? '#D99330'
              : '#2F6F52';

  const blockStyle = (type: ScheduleBlockType) => {
    switch (type) {
      case 'wake':
      case 'potty':
        return {
          badge: 'bg-terracotta-soft text-terracotta-deep',
          dot: 'bg-terracotta',
          label: pick('Potty', 'Tuvalet'),
        };
      case 'litter_clean':
        return {
          badge: 'bg-terracotta-soft text-terracotta-deep',
          dot: 'bg-terracotta',
          label: pick('Litter Scoop', 'Kum Temizliği'),
        };
      case 'walk':
        return {
          badge: 'bg-pine text-oatmeal',
          dot: 'bg-pine',
          label: pick('Walk', 'Yürüyüş'),
        };
      case 'overnight_potty':
        return {
          badge: 'bg-pine text-amber-warm',
          dot: 'bg-pine',
          label: pick('Overnight', 'Gece'),
        };
      case 'meal':
        return {
          badge: 'bg-amber-soft text-amber-deep',
          dot: 'bg-amber-warm',
          label: pick('Meal', 'Mama'),
        };
      case 'water':
      case 'water_cutoff':
        return {
          badge: 'bg-sage text-pine',
          dot: 'bg-pine-soft',
          label: type === 'water_cutoff' ? pick('Water Cutoff', 'Su Kesimi') : pick('Hydration', 'Su'),
        };
      case 'grooming':
        return {
          badge: 'bg-amber-soft/70 text-pine',
          dot: 'bg-amber-warm',
          label: pick('Grooming', 'Bakım'),
        };
      case 'nap':
      case 'bedtime':
        return {
          badge: 'bg-parchment text-pine',
          dot: 'bg-pine/60',
          label: pick('Sleep', 'Uyku'),
        };
      default:
        return {
          badge: 'bg-sage-tint text-pine',
          dot: 'bg-sage-deep',
          label: pick('Play / Train', 'Oyun / Eğitim'),
        };
    }
  };

  const recentEvents = [...events].reverse().slice(0, 5);

  const statPillars = [
    {
      key: 'exercise',
      emoji: species === 'cat' ? '🪶' : '🦮',
      label: locale === 'tr' ? companionStats.metrics.exercise.labelTR : companionStats.metrics.exercise.labelEN,
      score: companionStats.exercise,
      detail:
        locale === 'tr'
          ? companionStats.metrics.exercise.detailTR
          : companionStats.metrics.exercise.detailEN,
      color: '#E05A3F',
    },
    {
      key: 'nutrition',
      emoji: '🍽️',
      label: locale === 'tr' ? companionStats.metrics.nutrition.labelTR : companionStats.metrics.nutrition.labelEN,
      score: companionStats.nutrition,
      detail:
        locale === 'tr'
          ? companionStats.metrics.nutrition.detailTR
          : companionStats.metrics.nutrition.detailEN,
      color: '#F2A93B',
    },
    {
      key: 'hydration',
      emoji: '💧',
      label: locale === 'tr' ? companionStats.metrics.hydration.labelTR : companionStats.metrics.hydration.labelEN,
      score: companionStats.hydration,
      detail:
        locale === 'tr'
          ? companionStats.metrics.hydration.detailTR
          : companionStats.metrics.hydration.detailEN,
      color: '#2B7A9E',
    },
    {
      key: 'pottyOrLitter',
      emoji: species === 'cat' ? '✨' : '🐾',
      label:
        locale === 'tr'
          ? companionStats.metrics.pottyOrLitter.labelTR
          : companionStats.metrics.pottyOrLitter.labelEN,
      score: companionStats.pottyOrLitter,
      detail:
        locale === 'tr'
          ? companionStats.metrics.pottyOrLitter.detailTR
          : companionStats.metrics.pottyOrLitter.detailEN,
      color: '#2F7D57',
    },
    {
      key: 'rest',
      emoji: '🌙',
      label: locale === 'tr' ? companionStats.metrics.rest.labelTR : companionStats.metrics.rest.labelEN,
      score: companionStats.rest,
      detail:
        locale === 'tr'
          ? companionStats.metrics.rest.detailTR
          : companionStats.metrics.rest.detailEN,
      color: '#6E5AA8',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="no-print max-w-3xl">
        <span className="editorial-pill bg-terracotta-soft text-terracotta-deep">
          {pick(
            `100% On-Device @pawpulse/core • ${DOG_BREEDS.length} Dogs + ${CAT_BREEDS.length} Cats`,
            `%100 Cihaz İçi @pawpulse/core • ${DOG_BREEDS.length} Köpek + ${CAT_BREEDS.length} Kedi`,
          )}
        </span>
        <h1 className="mt-3 font-serif text-3xl font-bold text-pine sm:text-5xl">
          {tc('web.companion.calcTitle')}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted">
          {tc('web.companion.calcSubtitle')}
        </p>
      </div>

      {/* Main Two-Column Interactive Workspace */}
      <div className="no-print mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN: Controls + Live Simulator */}
        <div className="lg:col-span-5 space-y-6">
          <div className="editorial-card p-6 space-y-5">
            <h2 className="font-serif text-xl font-bold text-pine">
              {pick('1. Your Dog or Cat Profile', '1. Köpek veya Kedi Profili')}
            </h2>

            {/* Species Toggle */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
                {tc('species.chooseTitle')}
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSpeciesChange('dog')}
                  className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold transition ${
                    species === 'dog'
                      ? 'border-pine bg-pine text-oatmeal shadow-sm'
                      : 'border-pine/15 bg-oatmeal/70 text-ink-muted hover:border-pine/40 hover:text-pine'
                  }`}
                >
                  <span className="text-lg">🐶</span>
                  <span>{tc('species.dog')} ({DOG_BREEDS.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSpeciesChange('cat')}
                  className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold transition ${
                    species === 'cat'
                      ? 'border-terracotta bg-terracotta text-white shadow-sm'
                      : 'border-pine/15 bg-oatmeal/70 text-ink-muted hover:border-pine/40 hover:text-pine'
                  }`}
                >
                  <span className="text-lg">🐱</span>
                  <span>{tc('species.cat')} ({CAT_BREEDS.length})</span>
                </button>
              </div>
            </div>

            {/* Pet Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                {species === 'cat'
                  ? pick('Cat Name (optional)', 'Kedi Adı (isteğe bağlı)')
                  : pick('Dog Name (optional)', 'Köpek Adı (isteğe bağlı)')}
              </label>
              <input
                type="text"
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                placeholder={
                  species === 'cat'
                    ? locale === 'tr'
                      ? 'Örn: Pamuk, Mırnav, Luna'
                      : 'e.g. Luna, Mochi, Oliver'
                    : locale === 'tr'
                      ? 'Örn: Tarçın, Lokum, Milo'
                      : 'e.g. Milo, Cooper, Daisy'
                }
                className="input-editorial"
              />
            </div>

            {/* Searchable Species-Filtered Breed Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                {species === 'cat'
                  ? pick(`Cat Breed (${CAT_BREEDS.length} Calibrated Breeds)`, `Kedi Irkı (${CAT_BREEDS.length} Kalibreli Irk)`)
                  : pick(`Dog Breed (${DOG_BREEDS.length} Calibrated Breeds)`, `Köpek Irkı (${DOG_BREEDS.length} Kalibreli Irk)`)}
              </label>
              <BreedSelector
                species={species}
                selectedBreedId={breedId}
                onSelect={handleBreedSelect}
                showTip
              />
            </div>

            {/* Age Slider */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="age-weeks-slider"
                  className="text-xs font-bold uppercase tracking-wider text-ink-muted"
                >
                  {tc('onboarding.step5.ageLabel')}
                </label>
                <span className="rounded-full bg-pine px-3 py-0.5 font-mono text-xs font-bold text-oatmeal tabular-nums">
                  {ageInWeeks} {tc('common.weeks')} (
                  {ageInWeeks >= 52
                    ? `${(ageInWeeks / 52).toFixed(1)} ${pick('yr', 'yıl')}`
                    : `${Math.round((ageInWeeks / 4.33) * 10) / 10} ${pick('mo', 'ay')}`}
                  )
                </span>
              </div>
              <input
                id="age-weeks-slider"
                type="range"
                min={8}
                max={156}
                step={1}
                value={ageInWeeks}
                onChange={(e) => handleAgeChange(Number(e.target.value))}
                className="editorial-range w-full"
              />
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {AGE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleAgeChange(preset)}
                    className={`rounded-full px-2.5 py-1 font-mono text-xs font-semibold transition ${
                      ageInWeeks === preset
                        ? 'bg-terracotta text-white'
                        : 'bg-parchment text-ink-muted hover:bg-sage hover:text-pine'
                    }`}
                  >
                    {preset >= 52 ? `${preset / 52}${pick('y', 'y')}` : `${preset}${pick('w', 'h')}`}
                  </button>
                ))}
              </div>
            </div>

            {/* Weight Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="weight-kg-input"
                  className="text-xs font-bold uppercase tracking-wider text-ink-muted"
                >
                  {tc('onboarding.step5.weightLabel')}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setWeightManuallyEdited(false);
                    setWeightKg(suggestedWeightForBreed(breedId, ageInWeeks));
                  }}
                  className="text-[11px] font-semibold text-terracotta-deep hover:underline"
                >
                  {pick(
                    `Auto-fit (${weightStats.expectedMidKg} kg)`,
                    `Irk ortalaması (${weightStats.expectedMidKg} kg)`,
                  )}
                </button>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="weight-kg-input"
                  type="number"
                  min={0.4}
                  max={75}
                  step={0.1}
                  value={weightKg}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v) && v > 0) {
                      setWeightManuallyEdited(true);
                      setWeightKg(Math.min(75, Math.max(0.4, v)));
                    }
                  }}
                  className="input-editorial w-28 font-mono font-bold tabular-nums"
                />
                <div className="flex-1 rounded-2xl bg-oatmeal border border-pine/10 px-3 py-2 text-xs">
                  <div className="font-semibold text-pine">
                    {tc('health.weightExpected', {
                      weeks: ageInWeeks,
                      min: weightStats.expectedMinKg,
                      max: weightStats.expectedMaxKg,
                    })}
                  </div>
                  <div className="text-[11px] text-ink-muted">
                    {tc('health.weightPercentile', { percentile: weightStats.percentile })} •{' '}
                    {tc(`health.weightStatus.${weightStats.status}`)}
                  </div>
                </div>
              </div>
            </div>

            {/* Activity Level & Neutered Toggle */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                  {pick('Activity Level', 'Enerji Düzeyi')}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['low', 'moderate', 'high'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setActivityLevel(lvl)}
                      className={`rounded-xl border py-2 text-xs font-bold transition ${
                        activityLevel === lvl
                          ? 'border-pine bg-pine text-oatmeal'
                          : 'border-pine/15 bg-oatmeal text-ink-muted hover:text-pine'
                      }`}
                    >
                      {lvl === 'low'
                        ? pick('Calm', 'Sakin')
                        : lvl === 'moderate'
                          ? pick('Balanced', 'Orta')
                          : pick('Active', 'Aktif')}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                  {pick('Neutered', 'Kısırlaştırma')}
                </label>
                <button
                  type="button"
                  onClick={() => setNeutered((n) => !n)}
                  className={`w-full rounded-xl border py-2 text-xs font-bold transition ${
                    neutered
                      ? 'border-terracotta bg-terracotta-soft text-terracotta-deep'
                      : 'border-pine/15 bg-oatmeal text-ink-muted hover:text-pine'
                  }`}
                >
                  {neutered ? pick('✓ Yes', '✓ Evet') : pick('No', 'Hayır')}
                </button>
              </div>
            </div>

            {/* Wake & Bedtime */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="wake-time-select"
                  className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
                >
                  <Sun className="h-3.5 w-3.5 text-amber-warm" />
                  {pick('Wake Time', 'Uyanış Saati')}
                </label>
                <select
                  id="wake-time-select"
                  value={wakeTimeMinutes}
                  onChange={(e) => setWakeTimeMinutes(Number(e.target.value))}
                  className="input-editorial font-mono"
                >
                  {WAKE_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {formatMinutesToTime(m, clockFormat)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="bed-time-select"
                  className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
                >
                  <Moon className="h-3.5 w-3.5 text-pine" />
                  {pick('Bedtime', 'Uyku Saati')}
                </label>
                <select
                  id="bed-time-select"
                  value={bedTimeMinutes}
                  onChange={(e) => setBedTimeMinutes(Number(e.target.value))}
                  className="input-editorial font-mono"
                >
                  {BED_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {formatMinutesToTime(m, clockFormat)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* LIVE INTERACTIVE TRIGGERS PANEL */}
          <div className="editorial-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-bold text-pine">
                {pick('2. Simulate Live Care Logs', '2. Canlı Bakım Kayıtlarını Dene')}
              </h2>
              <button
                type="button"
                onClick={handleResetSimulation}
                className="inline-flex items-center gap-1 rounded-full border border-pine/15 px-3 py-1 text-xs font-semibold text-ink-muted transition hover:bg-parchment hover:text-pine"
              >
                <RotateCcw className="h-3 w-3" />
                {tc('common.reset')}
              </button>
            </div>

            <p className="text-xs text-ink-muted">
              {pick(
                'Log walks/play, meals, water, or potty/litter events below to watch live Companion Stats, Quests, and Timers recalculate instantly.',
                'Canlı Dost İstatistikleri, Görevler ve Sayaçların anında nasıl güncellendiğini görmek için aşağıdaki butonlara dokunun.',
              )}
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {species === 'cat' ? (
                <>
                  <button
                    type="button"
                    onClick={() => triggerEvent('play_session', { durationMinutes: 15 })}
                    className="flex items-center gap-2 rounded-2xl border border-terracotta/30 bg-terracotta-soft px-3.5 py-3 text-left text-xs font-bold text-terracotta-deep transition hover:bg-terracotta hover:text-white"
                  >
                    <Sparkles className="h-4 w-4 shrink-0" />
                    <span>{pick('Play Session (+15m)', 'Oyun Seansı (+15dk)')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerEvent('meal', { foodType: 'wet', grams: 85, kcal: 75 })
                    }
                    className="flex items-center gap-2 rounded-2xl border border-amber-warm/35 bg-amber-soft px-3.5 py-3 text-left text-xs font-bold text-amber-deep transition hover:bg-amber-warm hover:text-pine-deep"
                  >
                    <Utensils className="h-4 w-4 shrink-0" />
                    <span>{pick('Serve Wet Meal (85g)', 'Yaş Mama Ver (85g)')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerEvent('water', { amountMl: 60 })}
                    className="flex items-center gap-2 rounded-2xl border border-pine/15 bg-sage/55 px-3.5 py-3 text-left text-xs font-bold text-pine transition hover:bg-pine hover:text-oatmeal"
                  >
                    <Droplets className="h-4 w-4 shrink-0" />
                    <span>{pick('Drank Water (+60ml)', 'Su İçti (+60ml)')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerEvent('litter_clean')}
                    className="flex items-center gap-2 rounded-2xl bg-pine px-3.5 py-3 text-left text-xs font-bold text-oatmeal transition hover:bg-pine-deep"
                  >
                    <Waves className="h-4 w-4 shrink-0 text-amber-warm" />
                    <span>{pick('Scoop Litter ✨', 'Kumu Temizle ✨')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerEvent('litter_visit')}
                    className="flex items-center gap-2 rounded-2xl border border-pine/15 bg-parchment px-3.5 py-3 text-left text-xs font-bold text-pine transition hover:bg-pine hover:text-oatmeal"
                  >
                    <Activity className="h-4 w-4 shrink-0" />
                    <span>{pick('Litter Box Visit', 'Kum Kabı Ziyareti')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerEvent(nap.isSleeping ? 'nap_end' : 'nap_start')}
                    className="flex items-center gap-2 rounded-2xl border border-pine/20 bg-paper px-3.5 py-3 text-left text-xs font-bold text-pine transition hover:bg-sage-tint"
                  >
                    <Moon className="h-4 w-4 shrink-0" />
                    <span>
                      {nap.isSleeping
                        ? pick('Woke from Catnap', 'Uykudan Uyandı')
                        : pick('Start Catnap', 'Kedi Uykusu Başlat')}
                    </span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      triggerEvent('walk_end', { durationMinutes: 20, distanceKm: 1.3 })
                    }
                    className="flex items-center gap-2 rounded-2xl border border-terracotta/30 bg-terracotta-soft px-3.5 py-3 text-left text-xs font-bold text-terracotta-deep transition hover:bg-terracotta hover:text-white"
                  >
                    <Footprints className="h-4 w-4 shrink-0" />
                    <span>{pick('Log Walk (+20m)', 'Yürüyüş (+20dk)')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerEvent('meal', {
                        foodType: 'kibble',
                        grams: nutrition.gramsPerMeal,
                        kcal: Math.round((nutrition.gramsPerMeal / 100) * nutrition.kcalPer100g),
                      })
                    }
                    className="flex items-center gap-2 rounded-2xl border border-amber-warm/35 bg-amber-soft px-3.5 py-3 text-left text-xs font-bold text-amber-deep transition hover:bg-amber-warm hover:text-pine-deep"
                  >
                    <Utensils className="h-4 w-4 shrink-0" />
                    <span>
                      {pick(`Ate Meal (${nutrition.gramsPerMeal}g)`, `Mama Yedi (${nutrition.gramsPerMeal}g)`)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerEvent('water', { amountMl: 150 })}
                    className="flex items-center gap-2 rounded-2xl border border-pine/15 bg-sage/55 px-3.5 py-3 text-left text-xs font-bold text-pine transition hover:bg-pine hover:text-oatmeal"
                  >
                    <Droplets className="h-4 w-4 shrink-0" />
                    <span>{pick('Drank Water (+150ml)', 'Su İçti (+150ml)')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerEvent('pee_outdoor')}
                    className="flex items-center gap-2 rounded-2xl bg-pine px-3.5 py-3 text-left text-xs font-bold text-oatmeal transition hover:bg-pine-deep"
                  >
                    <Waves className="h-4 w-4 shrink-0 text-amber-warm" />
                    <span>{pick('Outdoor Pee ✓', 'Dışarı Çiş ✓')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerEvent('nap_end')}
                    className="flex items-center gap-2 rounded-2xl border border-pine/15 bg-parchment px-3.5 py-3 text-left text-xs font-bold text-pine transition hover:bg-pine hover:text-oatmeal"
                  >
                    <Sparkles className="h-4 w-4 shrink-0" />
                    <span>{pick('Just Woke Up (5m!)', 'Yeni Uyandı (5dk!)')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerEvent('nap_start')}
                    className="flex items-center gap-2 rounded-2xl border border-pine/20 bg-paper px-3.5 py-3 text-left text-xs font-bold text-pine transition hover:bg-sage-tint"
                  >
                    <Moon className="h-4 w-4 shrink-0" />
                    <span>{pick('Start Crate Nap', 'Kafes Uykusu')}</span>
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl bg-oatmeal px-3.5 py-2.5 border border-pine/10">
              <span className="text-xs text-ink-muted">
                {pick('Fast-forward clock:', 'Zamanı ileri sar:')}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleFastForward(15)}
                  className="inline-flex items-center gap-1 rounded-full bg-paper border border-pine/15 px-3 py-1 font-mono text-xs font-bold text-pine hover:bg-parchment"
                >
                  <FastForward className="h-3 w-3" />
                  +15m
                </button>
                <button
                  type="button"
                  onClick={() => handleFastForward(60)}
                  className="inline-flex items-center gap-1 rounded-full bg-paper border border-pine/15 px-3 py-1 font-mono text-xs font-bold text-pine hover:bg-parchment"
                >
                  <FastForward className="h-3 w-3" />
                  +1h
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Companion Stats + Walk/Play Goals + Nutrition + Potty/Litter + Vaccines */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. LIVE RPG COMPANION STATS DASHBOARD */}
          <div className="editorial-card p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-ink-subtle">
                  {species === 'cat' ? '🐱' : '🐶'} {displayName} • {getBreedDisplayName(breed, locale)} •{' '}
                  {locale === 'tr' ? lifeStage.labelTR : lifeStage.labelEN}
                </div>
                <h2 className="mt-0.5 font-serif text-2xl font-bold text-pine">
                  {tc('stats.title')}
                </h2>
              </div>
              <span className="rounded-full bg-pine px-3.5 py-1.5 text-xs font-bold text-amber-warm">
                {companionStats.moodEmoji}{' '}
                {locale === 'tr' ? companionStats.moodLabelTR : companionStats.moodLabelEN} •{' '}
                {companionStats.overallVitality}/100
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-5">
              {statPillars.map((pillar) => (
                <div
                  key={pillar.key}
                  className="rounded-2xl border border-pine/10 bg-oatmeal p-3.5 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base">{pillar.emoji}</span>
                    <span className="font-mono text-base font-bold text-pine tabular-nums">
                      {pillar.score}%
                    </span>
                  </div>
                  <div className="mt-2">
                    <div className="text-[11px] font-bold text-ink truncate">{pillar.label}</div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-paper">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(8, pillar.score)}%`,
                          backgroundColor: pillar.color,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Smart Next Action & Recent Log */}
            <div className="mt-4 rounded-2xl bg-sage-tint/80 border border-pine/10 p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-pine">
                  ⚡ {tc('stats.nextAction')}
                </div>
                <div className="text-sm font-bold text-ink mt-0.5">
                  {locale === 'tr'
                    ? companionStats.nextSuggestedAction.titleTR
                    : companionStats.nextSuggestedAction.titleEN}
                </div>
                <p className="text-xs text-ink-muted">
                  {locale === 'tr'
                    ? companionStats.nextSuggestedAction.detailTR
                    : companionStats.nextSuggestedAction.detailEN}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-paper border border-pine/15 px-3 py-1 font-mono text-xs font-bold text-pine">
                {tc('stats.bondLevel', { level: companionStats.bondLevel })}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-semibold text-ink-subtle">
                {pick('Recent log:', 'Son kayıtlar:')}
              </span>
              {recentEvents.map((ev) => {
                const minsAgo = Math.max(0, Math.round((simulatedNow - ev.timestamp) / MINUTE_MS));
                return (
                  <span
                    key={ev.id}
                    className="rounded-full bg-parchment px-2.5 py-0.5 font-medium text-pine"
                  >
                    {getEventTypeLabel(ev.type, locale)} ({minsAgo}m)
                  </span>
                );
              })}
            </div>
          </div>

          {/* 2. WALK / PLAY GOALS & DAILY QUESTS */}
          <div className="editorial-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-terracotta" />
                <h3 className="font-serif text-xl font-bold text-pine">
                  {species === 'cat' ? tc('activity.playGoalTitle') : tc('activity.walkGoalTitle')}
                </h3>
              </div>
              <span className="rounded-full bg-terracotta-soft px-3 py-1 font-mono text-xs font-bold text-terracotta-deep">
                {walkProgress.dailyCompletedMinutes} / {walkProgress.dailyGoalMinutes}{' '}
                {tc('common.minutes')} ({walkProgress.dailyProgressPercent}%)
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-oatmeal p-3.5 border border-pine/10">
                <div className="text-[11px] font-semibold text-ink-muted">
                  {tc('activity.dailyGoal')}
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-pine tabular-nums">
                  {walkProgress.dailyGoalMinutes} {tc('common.minutes')}
                </div>
                <div className="text-[10px] text-ink-subtle">
                  {species === 'cat'
                    ? `${walkProgress.dailySessionsGoal}× ${tc('activity.sessions')}`
                    : `${walkProgress.dailyGoalKm} km / ${pick('day', 'gün')}`}
                </div>
              </div>
              <div className="rounded-2xl bg-oatmeal p-3.5 border border-pine/10">
                <div className="text-[11px] font-semibold text-ink-muted">
                  {tc('activity.weeklyGoal')}
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-pine tabular-nums">
                  {walkProgress.weeklyGoalMinutes} {tc('common.minutes')}
                </div>
                <div className="text-[10px] text-ink-subtle">
                  {walkProgress.dailyRemainingMinutes === 0
                    ? tc('activity.goalComplete')
                    : tc('activity.remaining', { minutes: walkProgress.dailyRemainingMinutes })}
                </div>
              </div>
              <div className="rounded-2xl bg-oatmeal p-3.5 border border-pine/10">
                <div className="text-[11px] font-semibold text-ink-muted">
                  {tc('quests.title')}
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-terracotta tabular-nums">
                  {dailyQuests.filter((q) => q.completed).length}/{dailyQuests.length}
                </div>
                <div className="text-[10px] text-ink-subtle">
                  +{dailyQuests.reduce((s, q) => s + (q.completed ? q.xpReward : 0), 0)} XP{' '}
                  {pick('earned', 'kazanıldı')}
                </div>
              </div>
            </div>

            {/* Live Quests List */}
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {dailyQuests.map((q) => (
                <div
                  key={q.id}
                  className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs ${
                    q.completed
                      ? 'border-pine/30 bg-sage/55 text-pine'
                      : 'border-pine/10 bg-oatmeal/75 text-ink'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate">
                      {q.completed ? '✅' : q.emoji} {locale === 'tr' ? q.titleTR : q.titleEN}
                    </div>
                    <div className="text-[10.5px] text-ink-muted font-mono">
                      {q.currentValue}/{q.targetValue} {locale === 'tr' ? q.unitTR : q.unitEN}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[10.5px] font-bold text-terracotta">
                    +{q.xpReward} XP
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 3. NUTRITION & HYDRATION BREAKDOWN (RER x MER + WET/DRY + WATER ML) */}
          <div className="editorial-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-pine" />
                <h3 className="font-serif text-xl font-bold text-pine">
                  {tc('nutrition.title')}
                </h3>
              </div>
              <span className="rounded-full bg-sage px-3 py-1 font-mono text-xs font-bold text-pine">
                {nutritionSummary.consumedKcal} / {nutrition.dailyKcal} kcal •{' '}
                {nutritionSummary.waterLoggedMl}/{nutrition.dailyWaterTargetMl} ml
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl bg-oatmeal p-3.5 border border-pine/10">
                <div className="text-[11px] font-semibold text-ink-muted">
                  {tc('health.dailyKcal')}
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-pine tabular-nums">
                  {nutrition.dailyKcal}
                </div>
                <div className="text-[10px] text-ink-subtle">
                  RER {nutrition.rerKcal} × {nutrition.merFactor}
                </div>
              </div>

              <div className="rounded-2xl bg-oatmeal p-3.5 border border-pine/10">
                <div className="text-[11px] font-semibold text-ink-muted">
                  {species === 'cat'
                    ? pick('Mixed Dry + Wet', 'Karma Kuru + Yaş')
                    : tc('health.dryFoodDay')}
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-terracotta tabular-nums">
                  {species === 'cat'
                    ? `${nutrition.mixedDryGramsPerDay}g + ${nutrition.mixedWetGramsPerDay}g`
                    : `${nutrition.dryFoodGramsPerDay}g`}
                </div>
                <div className="text-[10px] text-ink-subtle">
                  {species === 'cat'
                    ? pick('Dry + wet grams/day', 'Kuru + yaş gram/gün')
                    : `~${nutrition.cupsPerDayApprox} ${pick('cups/day', 'su bardağı')}`}
                </div>
              </div>

              <div className="rounded-2xl bg-oatmeal p-3.5 border border-pine/10">
                <div className="text-[11px] font-semibold text-ink-muted">
                  {tc('health.perMeal', { meals: nutrition.mealsPerDay })}
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-pine tabular-nums">
                  {nutrition.gramsPerMeal}g
                </div>
                <div className="text-[10px] text-ink-subtle">
                  {pick('Treat cap:', 'Ödül sınırı:')} {nutrition.treatBudgetKcal} kcal
                </div>
              </div>

              <div className="rounded-2xl bg-oatmeal p-3.5 border border-pine/10">
                <div className="text-[11px] font-semibold text-ink-muted">
                  {tc('health.waterRange')}
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-pine tabular-nums">
                  {nutrition.dailyWaterTargetMl} ml
                </div>
                <div className="text-[10px] text-ink-subtle">
                  {nutrition.dailyWaterMlMin}–{nutrition.dailyWaterMlMax} ml / {pick('day', 'gün')}
                </div>
              </div>
            </div>
          </div>

          {/* 4. POTTY / LITTER RHYTHM & LANDSHARK / CATNAP + VACCINE DATES PREVIEW */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {/* Potty or Litter Card */}
            <div className="editorial-card p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-lg font-bold text-pine">
                  {species === 'cat' ? `✨ ${tc('litter.title')}` : `🐾 ${tc('potty.nextPee')}`}
                </h3>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase text-white"
                  style={{ backgroundColor: stateColor }}
                >
                  {species === 'cat'
                    ? `${potty.litterFreshnessPercent}%`
                    : getPottyStateLabel(potty.state, locale)}
                </span>
              </div>

              {species === 'cat' ? (
                <div className="space-y-2">
                  <div className="font-mono text-2xl font-bold text-pine">
                    {tc('litter.freshness', { percent: potty.litterFreshnessPercent })}
                  </div>
                  <p className="text-xs text-ink-muted">
                    {tc('litter.visitsSinceClean', { count: potty.litterVisitsSinceClean })} •{' '}
                    {potty.hoursSinceLitterClean !== null
                      ? tc('litter.hoursSinceClean', { hours: potty.hoursSinceLitterClean })
                      : pick('Scoop twice daily', 'Günde 2 kez temizle')}
                  </p>
                  <div className="rounded-xl bg-oatmeal p-3 text-xs text-pine">
                    <Flame className="inline h-3.5 w-3.5 text-terracotta mr-1" />
                    {tc('cat.zoomiesTitle')}:{' '}
                    <span className="font-bold">{getLandsharkLabel(nap.landsharkLevel, locale)}</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="font-mono text-2xl font-bold text-pine tabular-nums">
                    {potty.isSleeping
                      ? `${nap.sleepMinutes}m (${pick('Napping', 'Uyuyor')})`
                      : formatCountdownSeconds(potty.secondsUntilPee)}
                  </div>
                  <p className="text-xs text-ink-muted">
                    {getTriggerLabel(
                      potty.activeTriggerReason,
                      locale,
                      potty.triggerAgeMinutes ?? undefined,
                    )}
                  </p>
                  <div className="rounded-xl bg-oatmeal p-3 text-xs text-pine">
                    <Flame className="inline h-3.5 w-3.5 text-terracotta mr-1" />
                    {getLandsharkLabel(nap.landsharkLevel, locale)} —{' '}
                    <span className="text-ink-muted">{getLandsharkTip(nap.landsharkLevel, locale)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Upcoming Vaccine Dates Preview */}
            <div className="editorial-card p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-lg font-bold text-pine flex items-center gap-1.5">
                  <Syringe className="h-4 w-4 text-terracotta" />
                  {tc('health.vaccinesTitle')}
                </h3>
                <span className="text-[10px] font-bold uppercase text-ink-subtle">
                  {species === 'cat' ? 'FVRCP / FeLV' : 'DHPP / Rabies'}
                </span>
              </div>
              <div className="space-y-2">
                {upcomingVaccines.map((vax) => (
                  <div
                    key={vax.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-oatmeal px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-pine truncate">
                        {locale === 'tr' ? vax.nameTR : vax.nameEN}
                      </div>
                      <div className="font-mono text-[10px] text-ink-muted">
                        {vax.dueDateIso}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        vax.status === 'overdue'
                          ? 'bg-terracotta text-white'
                          : vax.status === 'due_soon'
                            ? 'bg-amber-soft text-amber-deep'
                            : 'bg-sage text-pine'
                      }`}
                    >
                      {tc(`vaccine.status.${vax.status}`)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
       * FULL PRINTABLE 24-HOUR COMPANION SCHEDULE (#schedule-print-root)
       * =================================================================== */}
      <section
        id="schedule-print-root"
        className="mt-12 rounded-3xl border border-pine/15 bg-paper p-6 sm:p-8 shadow-editorial"
      >
        <div className="flex flex-col gap-4 border-b border-pine/10 pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-terracotta">
              {brandName} •{' '}
              {species === 'cat'
                ? pick('Printable 24-Hour Cat Companion Schedule', 'Yazdırılabilir 24 Saatlik Kedi Bakım Programı')
                : pick('Printable 24-Hour Dog Companion Schedule', 'Yazdırılabilir 24 Saatlik Köpek Bakım Programı')}
            </div>
            <h2 className="mt-1.5 font-serif text-2xl font-bold text-pine sm:text-3xl">
              {displayName} — {getBreedDisplayName(breed, locale)} ({ageInWeeks}{' '}
              {tc('common.weeks')}, {weightKg} kg)
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              {pick(
                `Tailored around ${formatMinutesToTime(wakeTimeMinutes, clockFormat)} wake & ${formatMinutesToTime(bedTimeMinutes, clockFormat)} bedtime.`,
                `${formatMinutesToTime(wakeTimeMinutes, clockFormat)} uyanış ve ${formatMinutesToTime(bedTimeMinutes, clockFormat)} uyku saatine göre uyarlandı.`,
              )}
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-full border border-pine/15 bg-oatmeal p-0.5">
              <button
                type="button"
                onClick={() => setClockFormat('12h')}
                className={`rounded-full px-3 py-1 font-mono text-xs font-bold transition ${
                  clockFormat === '12h' ? 'bg-pine text-oatmeal' : 'text-ink-muted'
                }`}
              >
                12h
              </button>
              <button
                type="button"
                onClick={() => setClockFormat('24h')}
                className={`rounded-full px-3 py-1 font-mono text-xs font-bold transition ${
                  clockFormat === '24h' ? 'bg-pine text-oatmeal' : 'text-ink-muted'
                }`}
              >
                24h
              </button>
            </div>
            <button type="button" onClick={handlePrintSchedule} className="btn-primary py-2.5">
              <Printer className="h-4 w-4" />
              {pick('Print / Save PDF Blueprint', 'Planı Yazdır / PDF Kaydet')}
            </button>
          </div>
        </div>

        {/* Schedule KPI Summary Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            {
              label:
                species === 'cat'
                  ? pick('Daily Play Goal', 'Günlük Oyun')
                  : pick('Daily Walk Goal', 'Günlük Yürüyüş'),
              value: `${schedule.dailyActivityGoalMinutes}m`,
            },
            {
              label: pick('Daily Calories', 'Günlük Kalori'),
              value: `${nutrition.dailyKcal} kcal`,
            },
            {
              label: pick('Meals / Day', 'Günlük Öğün'),
              value: `${schedule.mealsPerDay}× (${nutrition.gramsPerMeal}g)`,
            },
            {
              label: pick('Water Target', 'Su Hedefi'),
              value: `${nutrition.dailyWaterTargetMl} ml`,
            },
            {
              label:
                species === 'cat'
                  ? pick('Litter Scoops / Day', 'Kum Temizliği')
                  : pick('Potty Trips / Day', 'Günlük Tuvalet'),
              value:
                species === 'cat'
                  ? `${schedule.litterChecksPerDay}× / ${pick('day', 'gün')}`
                  : `${schedule.totalPottyTripsPerDay}×`,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-pine/10 bg-oatmeal/90 px-4 py-3"
            >
              <div className="text-[11px] font-semibold text-ink-muted">{item.label}</div>
              <div className="mt-0.5 font-mono text-base font-bold text-pine tabular-nums">
                {item.value}
              </div>
            </div>
          ))}
        </div>

        {/* Hour-by-Hour Timeline */}
        <div className="mt-6 divide-y divide-pine/10">
          {schedule.blocks.map((block) => {
            const style = blockStyle(block.type);
            const displayTime = clockFormat === '12h' ? block.timeLabel12h : block.timeLabel;
            return (
              <div
                key={block.id}
                className={`flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:gap-5 ${
                  block.priority === 'critical' ? 'bg-terracotta-soft/20 -mx-3 px-3 rounded-xl' : ''
                }`}
              >
                <div className="flex items-center gap-3 sm:w-36 shrink-0">
                  <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${style.dot}`} />
                  <span className="font-mono text-sm font-bold text-pine tabular-nums">
                    {displayTime}
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-ink">
                      {locale === 'tr' ? block.titleTR : block.titleEN}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${style.badge}`}
                    >
                      {style.label}
                    </span>
                    {block.priority === 'critical' && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-terracotta">
                        ★ {pick('Key Window', 'Kritik Pencere')}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {locale === 'tr' ? block.detailTR : block.detailEN}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex items-start gap-2 rounded-2xl bg-oatmeal p-3.5 text-[11px] text-ink-muted border border-pine/10">
          <Info className="h-4 w-4 shrink-0 text-pine mt-0.5" />
          <p>{locale === 'tr' ? NON_MEDICAL_DISCLAIMER_TR : NON_MEDICAL_DISCLAIMER_EN}</p>
        </div>
      </section>

      {/* Bottom Cross-Sell */}
      <div className="no-print mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          to="/report-card"
          className="editorial-card p-6 flex items-center justify-between gap-4 transition hover:-translate-y-0.5"
        >
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-terracotta">
              {pick('Share Your Weekly Mastery', 'Haftalık Başarını Paylaş')}
            </div>
            <h3 className="mt-1 font-serif text-xl font-bold text-pine">
              {pick('Create a 9:16 Dog & Cat Report Card', '9:16 Köpek & Kedi Karnesi Oluştur')}
            </h3>
          </div>
          <Award className="h-8 w-8 shrink-0 text-terracotta" />
        </Link>

        <Link
          to="/partners"
          className="editorial-card p-6 flex items-center justify-between gap-4 transition hover:-translate-y-0.5"
        >
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-pine">
              {pick('Breeder, Shelter or Vet Clinic?', 'Üretici, Barınak veya Veteriner misiniz?')}
            </div>
            <h3 className="mt-1 font-serif text-xl font-bold text-pine">
              {pick('Print Free A5 Dog & Cat Welcome Cards', 'Ücretsiz A5 Köpek & Kedi Kartları Yazdır')}
            </h3>
          </div>
          <Clock className="h-8 w-8 shrink-0 text-pine" />
        </Link>
      </div>
    </div>
  );
};
