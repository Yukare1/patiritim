import React, { useEffect, useMemo, useState } from 'react';
import {
  addDaysToIso,
  calculateCompanionStats,
  calculateNutritionSummary,
  calculateWalkGoalProgress,
  formatCountdownSeconds,
  getBreedById,
  getBreedDisplayName,
  getNextUpcomingHealthEvent,
  MINUTE_MS,
  predictPottyWindow,
  toIsoDate,
  type EventType,
  type PetEvent,
  type PetProfile,
  type PetSpecies,
} from '@pawpulse/core';
import {
  Droplets,
  Footprints,
  Sparkles,
  Syringe,
  Utensils,
  Watch,
  Waves,
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

function createInitialEvents(species: PetSpecies, mountTime: number): PetEvent[] {
  if (species === 'cat') {
    return [
      { id: 'cat-nap-end', type: 'nap_end', timestamp: mountTime - 48 * MINUTE_MS },
      { id: 'cat-litter-clean', type: 'litter_clean', timestamp: mountTime - 190 * MINUTE_MS },
      { id: 'cat-litter-visit', type: 'litter_visit', timestamp: mountTime - 70 * MINUTE_MS },
      {
        id: 'cat-meal',
        type: 'meal',
        timestamp: mountTime - 110 * MINUTE_MS,
        foodType: 'wet',
        grams: 85,
        kcal: 75,
      },
      {
        id: 'cat-play',
        type: 'play_session',
        timestamp: mountTime - 40 * MINUTE_MS,
        durationMinutes: 15,
      },
      {
        id: 'cat-water',
        type: 'water',
        timestamp: mountTime - 25 * MINUTE_MS,
        amountMl: 70,
      },
    ];
  }
  return [
    { id: 'dog-nap-end', type: 'nap_end', timestamp: mountTime - 38 * MINUTE_MS },
    { id: 'dog-pee-1', type: 'pee_outdoor', timestamp: mountTime - 165 * MINUTE_MS },
    { id: 'dog-pee-2', type: 'pee_outdoor', timestamp: mountTime - 62 * MINUTE_MS },
    {
      id: 'dog-walk',
      type: 'walk_end',
      timestamp: mountTime - 95 * MINUTE_MS,
      durationMinutes: 25,
      distanceKm: 1.8,
    },
    {
      id: 'dog-meal',
      type: 'meal',
      timestamp: mountTime - 85 * MINUTE_MS,
      foodType: 'kibble',
      grams: 130,
      kcal: 480,
    },
    {
      id: 'dog-water',
      type: 'water',
      timestamp: mountTime - 12 * MINUTE_MS,
      amountMl: 240,
    },
  ];
}

/**
 * Interactive LIVE iPhone + Apple Watch Mockup rendered in the Hero section.
 * Lets visitors flip between Dog & Cat and tap real quick-log buttons powered by
 * @pawpulse/core (`calculateCompanionStats`, `calculateWalkGoalProgress`, `calculateNutritionSummary`).
 */
export const HeroPhoneMockup: React.FC = () => {
  const { locale, pick } = useLocale();
  const [species, setSpecies] = useState<PetSpecies>('dog');
  const [mountTime] = useState<number>(() => Date.now());
  const [now, setNow] = useState<number>(() => Date.now());

  const [dogEvents, setDogEvents] = useState<PetEvent[]>(() =>
    createInitialEvents('dog', mountTime),
  );
  const [catEvents, setCatEvents] = useState<PetEvent[]>(() =>
    createInitialEvents('cat', mountTime),
  );

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const events = species === 'cat' ? catEvents : dogEvents;

  const profile: PetProfile = useMemo(() => {
    const birthDateIso = addDaysToIso(toIsoDate(mountTime), species === 'cat' ? -420 : -112);
    if (species === 'cat') {
      return {
        id: 'hero-cat',
        name: locale === 'tr' ? 'Pamuk' : 'Luna',
        species: 'cat',
        breedId: 'turkish_van',
        birthDateIso,
        ageInWeeks: 60,
        currentWeightKg: 4.3,
        neutered: true,
        activityLevel: 'high',
        wakeTimeMinutes: 420,
        bedTimeMinutes: 1380,
      };
    }
    return {
      id: 'hero-dog',
      name: locale === 'tr' ? 'Tarçın' : 'Milo',
      species: 'dog',
      breedId: 'golden_retriever',
      birthDateIso,
      ageInWeeks: 16,
      currentWeightKg: 11.4,
      neutered: false,
      activityLevel: 'moderate',
      wakeTimeMinutes: 420,
      bedTimeMinutes: 1320,
    };
  }, [species, locale, mountTime]);

  const breed = useMemo(() => getBreedById(profile.breedId), [profile.breedId]);
  const stats = useMemo(
    () => calculateCompanionStats(profile, events, now),
    [profile, events, now],
  );
  const walkProgress = useMemo(
    () => calculateWalkGoalProgress(profile, events, now),
    [profile, events, now],
  );
  const nutrition = useMemo(
    () => calculateNutritionSummary(profile, events, now),
    [profile, events, now],
  );
  const potty = useMemo(
    () => predictPottyWindow(profile, events, now),
    [profile, events, now],
  );
  const nextHealth = useMemo(() => {
    const todayIso = toIsoDate(now);
    const customNextDue = addDaysToIso(todayIso, 6);
    return getNextUpcomingHealthEvent(profile, {
      customEvents: [
        {
          id: 'hero-vax',
          species,
          code: species === 'cat' ? 'FVRCP' : 'RABIES',
          nameEN: species === 'cat' ? 'FVRCP Booster' : 'Rabies Booster',
          nameTR: species === 'cat' ? 'Kedi Karma Tekrarı' : 'Kuduz Aşısı Tekrarı',
          category: 'vaccine',
          nextDueDateIso: customNextDue,
        },
      ],
      now,
    });
  }, [profile, species, now]);

  const pushDemoEvent = (
    type: EventType,
    extra?: Partial<Pick<PetEvent, 'durationMinutes' | 'distanceKm' | 'amountMl' | 'grams' | 'kcal' | 'foodType'>>,
  ) => {
    const ts = Date.now();
    setNow(ts);
    const nextEvent: PetEvent = {
      id: `hero-${species}-${type}-${ts}`,
      petId: profile.id,
      type,
      timestamp: ts,
      ...extra,
    };
    if (species === 'cat') {
      setCatEvents((prev) => [...prev.slice(-18), nextEvent]);
    } else {
      setDogEvents((prev) => [...prev.slice(-18), nextEvent]);
    }
  };

  const vitalityColor =
    stats.overallVitality >= 80
      ? '#2F7D57'
      : stats.overallVitality >= 60
        ? '#F2A93B'
        : '#E05A3F';

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference * (1 - Math.max(0.08, Math.min(1, stats.overallVitality / 100)));

  const islandText =
    species === 'cat'
      ? pick(
          `Play ${walkProgress.dailyCompletedMinutes}/${walkProgress.dailyGoalMinutes}m • Litter ${potty.litterFreshnessPercent}%`,
          `Oyun ${walkProgress.dailyCompletedMinutes}/${walkProgress.dailyGoalMinutes}dk • Kum %${potty.litterFreshnessPercent}`,
        )
      : potty.minutesUntilPee <= 0
        ? pick('Potty NOW! 🐾', 'ŞİMDİ tuvalete! 🐾')
        : pick(
            `Walk ${walkProgress.dailyCompletedMinutes}/${walkProgress.dailyGoalMinutes}m • Potty ${potty.minutesUntilPee}m`,
            `Yürüyüş ${walkProgress.dailyCompletedMinutes}/${walkProgress.dailyGoalMinutes}dk • Çiş ${potty.minutesUntilPee}dk`,
          );

  const statBars = [
    {
      key: 'exercise',
      emoji: species === 'cat' ? '🪶' : '🦮',
      label: species === 'cat' ? pick('Play', 'Oyun') : pick('Walk', 'Yürüyüş'),
      score: stats.exercise,
      color: '#E05A3F',
    },
    {
      key: 'nutrition',
      emoji: '🍽️',
      label: pick('Food', 'Mama'),
      score: stats.nutrition,
      color: '#F2A93B',
    },
    {
      key: 'hydration',
      emoji: '💧',
      label: pick('Water', 'Su'),
      score: stats.hydration,
      color: '#2B7A9E',
    },
    {
      key: 'potty',
      emoji: species === 'cat' ? '✨' : '🐾',
      label: species === 'cat' ? pick('Litter', 'Kum') : pick('Potty', 'Tuvalet'),
      score: stats.pottyOrLitter,
      color: '#2F7D57',
    },
    {
      key: 'rest',
      emoji: '🌙',
      label: pick('Rest', 'Uyku'),
      score: stats.rest,
      color: '#6E5AA8',
    },
  ];

  return (
    <div className="relative mx-auto w-full max-w-[370px]">
      {/* Interactive Dog / Cat Dual-Species Switcher Pill */}
      <div className="mb-3 flex items-center justify-center">
        <div className="inline-flex items-center gap-1 rounded-full border border-pine/15 bg-paper p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setSpecies('dog')}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              species === 'dog'
                ? 'bg-pine text-oatmeal shadow-sm'
                : 'text-ink-muted hover:text-pine'
            }`}
          >
            <span>🐶</span>
            <span>{locale === 'tr' ? 'Köpek (Tarçın)' : 'Dog (Milo)'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSpecies('cat')}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              species === 'cat'
                ? 'bg-terracotta text-white shadow-sm'
                : 'text-ink-muted hover:text-pine'
            }`}
          >
            <span>🐱</span>
            <span>{locale === 'tr' ? 'Kedi (Pamuk)' : 'Cat (Luna)'}</span>
          </button>
        </div>
      </div>

      {/* Decorative warm organic glow behind phone */}
      <div
        className="pointer-events-none absolute -inset-6 -z-10 rounded-[3.2rem] opacity-75 blur-2xl"
        style={{
          background:
            'radial-gradient(circle at 30% 20%, rgba(242, 169, 59, 0.28), transparent 58%), radial-gradient(circle at 80% 80%, rgba(224, 90, 63, 0.22), transparent 55%)',
        }}
      />

      {/* iPhone Hardware Shell */}
      <div className="relative rounded-[3rem] bg-[#141A17] p-[11px] shadow-phone ring-1 ring-white/15">
        <div className="relative overflow-hidden rounded-[2.45rem] bg-oatmeal text-ink">
          {/* Status bar + Live Dynamic Island */}
          <div className="bg-pine px-4 pb-3.5 pt-2.5 text-oatmeal">
            <div className="flex items-center justify-between text-[10px] font-semibold opacity-80">
              <span className="tabular-nums">9:41</span>
              <span className="tracking-wider uppercase">
                {locale === 'tr' ? 'PatiRitim' : 'PawPulse'}
              </span>
              <span>5G • 94%</span>
            </div>

            {/* LIVE DYNAMIC ISLAND PILL */}
            <div className="mt-2 flex items-center justify-between gap-2 rounded-full bg-[#0C1210] px-3.5 py-2 shadow-lg ring-1 ring-white/10">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-full animate-pulse-soft"
                  style={{ backgroundColor: vitalityColor }}
                />
                <span className="truncate text-[10.5px] font-semibold text-oatmeal">
                  {islandText}
                </span>
              </div>
              <span className="shrink-0 font-mono text-[10.5px] font-bold text-amber-warm tabular-nums">
                {species === 'cat'
                  ? `${stats.overallVitality}%`
                  : formatCountdownSeconds(Math.max(0, potty.secondsUntilPee))}
              </span>
            </div>
          </div>

          {/* App Interior */}
          <div className="space-y-2.5 p-3.5">
            {/* Pet Header + Bond Level */}
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-base">{species === 'cat' ? '🐱' : '🦮'}</span>
                  <span className="font-serif text-base font-bold text-pine">{profile.name}</span>
                  <span className="rounded-full bg-sage px-2 py-0.5 text-[10px] font-bold text-pine">
                    Lv.{stats.bondLevel}
                  </span>
                </div>
                <p className="text-[11px] text-ink-muted truncate">
                  {getBreedDisplayName(breed, locale)} • {profile.currentWeightKg} kg
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-amber-soft px-2.5 py-1 text-[10px] font-bold text-amber-deep">
                {stats.moodEmoji} {locale === 'tr' ? stats.moodLabelTR : stats.moodLabelEN}
              </span>
            </div>

            {/* Upcoming Vaccine Alert Chip */}
            {nextHealth && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-warm/40 bg-amber-soft/75 px-3 py-1.5 text-[10.5px]">
                <span className="flex items-center gap-1.5 font-bold text-pine truncate">
                  <Syringe className="h-3 w-3 shrink-0 text-terracotta" />
                  <span className="truncate">
                    {locale === 'tr' ? nextHealth.titleTR : nextHealth.titleEN}
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-pine px-2 py-0.5 font-mono text-[9.5px] font-bold text-amber-warm">
                  {nextHealth.daysUntilDue <= 0
                    ? pick('Due now', 'Bugün')
                    : pick(`In ${nextHealth.daysUntilDue}d`, `${nextHealth.daysUntilDue}g kaldı`)}
                </span>
              </div>
            )}

            {/* RPG Companion Vitality Ring + 5 Live Stat Bars */}
            <div className="rounded-2.5xl border border-pine/10 bg-paper p-3 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="relative flex h-[100px] w-[100px] shrink-0 items-center justify-center">
                  <svg className="h-full w-full -rotate-90" viewBox="0 0 104 104">
                    <circle
                      cx="52"
                      cy="52"
                      r={radius}
                      fill="none"
                      stroke="#EDE7DC"
                      strokeWidth="9"
                    />
                    <circle
                      cx="52"
                      cy="52"
                      r={radius}
                      fill="none"
                      stroke={vitalityColor}
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-all duration-500"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[8.5px] font-bold uppercase tracking-wider text-ink-subtle">
                      {pick('Vitality', 'Canlılık')}
                    </span>
                    <span className="font-mono text-2xl font-bold text-pine tabular-nums leading-none mt-0.5">
                      {stats.overallVitality}
                    </span>
                    <span className="text-[9.5px] font-bold mt-0.5" style={{ color: vitalityColor }}>
                      / 100
                    </span>
                  </div>
                </div>

                {/* 5 Stat Progress Bars */}
                <div className="min-w-0 flex-1 space-y-1.5">
                  {statBars.map((bar) => (
                    <div key={bar.key} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-semibold text-ink">
                          {bar.emoji} {bar.label}
                        </span>
                        <span className="font-mono font-bold text-pine tabular-nums">
                          {bar.score}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-oatmeal">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.max(6, bar.score)}%`,
                            backgroundColor: bar.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Smart Next Action Coach Strip */}
              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-sage-tint/85 px-2.5 py-1.5 text-[10.5px]">
                <span className="font-semibold text-pine truncate">
                  ⚡{' '}
                  {locale === 'tr'
                    ? stats.nextSuggestedAction.titleTR
                    : stats.nextSuggestedAction.titleEN}
                </span>
                <span className="shrink-0 font-mono text-[10px] font-bold text-terracotta">
                  {nutrition.consumedKcal}/{nutrition.plan.dailyKcal} kcal
                </span>
              </div>
            </div>

            {/* Interactive Quick-Log Triggers */}
            <div>
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-subtle">
                {pick('Tap to boost live companion stats', 'Canlı istatistikleri artırmak için dokun')}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {species === 'cat' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => pushDemoEvent('play_session', { durationMinutes: 15 })}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-terracotta-soft px-2.5 py-2 text-[11px] font-semibold text-terracotta-deep transition hover:bg-terracotta hover:text-white"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {pick('Play +15m', 'Oyun +15dk')}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        pushDemoEvent('meal', { foodType: 'wet', grams: 85, kcal: 75 })
                      }
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-soft px-2.5 py-2 text-[11px] font-semibold text-amber-deep transition hover:bg-amber-warm hover:text-pine-deep"
                    >
                      <Utensils className="h-3.5 w-3.5" />
                      {pick('Wet Meal', 'Yaş Mama')}
                    </button>
                    <button
                      type="button"
                      onClick={() => pushDemoEvent('water', { amountMl: 60 })}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-sage px-2.5 py-2 text-[11px] font-semibold text-pine transition hover:bg-pine hover:text-oatmeal"
                    >
                      <Droplets className="h-3.5 w-3.5" />
                      {pick('Water +60ml', 'Su +60ml')}
                    </button>
                    <button
                      type="button"
                      onClick={() => pushDemoEvent('litter_clean')}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-pine px-2.5 py-2 text-[11px] font-semibold text-oatmeal transition hover:bg-pine-deep"
                    >
                      <Waves className="h-3.5 w-3.5 text-amber-warm" />
                      {pick('Scoop Litter ✨', 'Kum Temizle ✨')}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        pushDemoEvent('walk_end', { durationMinutes: 15, distanceKm: 1.0 })
                      }
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-terracotta-soft px-2.5 py-2 text-[11px] font-semibold text-terracotta-deep transition hover:bg-terracotta hover:text-white"
                    >
                      <Footprints className="h-3.5 w-3.5" />
                      {pick('Walk +15m', 'Yürüyüş +15dk')}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        pushDemoEvent('meal', { foodType: 'kibble', grams: 120, kcal: 440 })
                      }
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-soft px-2.5 py-2 text-[11px] font-semibold text-amber-deep transition hover:bg-amber-warm hover:text-pine-deep"
                    >
                      <Utensils className="h-3.5 w-3.5" />
                      {pick('Log Meal', 'Mama Ekle')}
                    </button>
                    <button
                      type="button"
                      onClick={() => pushDemoEvent('water', { amountMl: 150 })}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-sage px-2.5 py-2 text-[11px] font-semibold text-pine transition hover:bg-pine hover:text-oatmeal"
                    >
                      <Droplets className="h-3.5 w-3.5" />
                      {pick('Water +150ml', 'Su +150ml')}
                    </button>
                    <button
                      type="button"
                      onClick={() => pushDemoEvent('pee_outdoor')}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-pine px-2.5 py-2 text-[11px] font-semibold text-oatmeal transition hover:bg-pine-deep"
                    >
                      <Waves className="h-3.5 w-3.5 text-amber-warm" />
                      {pick('Outdoor Pee ✓', 'Dışarı Çiş ✓')}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Home Indicator */}
          <div className="flex justify-center pb-2.5 pt-0.5">
            <div className="h-1 w-28 rounded-full bg-pine/20" />
          </div>
        </div>
      </div>

      {/* Paired Apple Watch Companion Sync Pill */}
      <div className="animate-float-slow mt-3.5 flex items-center justify-between gap-2.5 rounded-2xl border border-pine/15 bg-pine px-4 py-2.5 text-oatmeal shadow-tactile">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0C1210] ring-1 ring-amber-warm/40">
            <Watch className="h-4 w-4 text-amber-warm" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-oatmeal truncate">
              {pick('Apple Watch Synced (watchOS)', 'Apple Watch Senkron (watchOS)')}
            </div>
            <div className="text-[10px] text-sage truncate">
              {species === 'cat'
                ? pick(
                    `Vitality ${stats.overallVitality}% • Play ${walkProgress.dailyCompletedMinutes}m • Water ${nutrition.waterLoggedMl}ml`,
                    `Canlılık %${stats.overallVitality} • Oyun ${walkProgress.dailyCompletedMinutes}dk • Su ${nutrition.waterLoggedMl}ml`,
                  )
                : pick(
                    `Vitality ${stats.overallVitality}% • Walk ${walkProgress.dailyCompletedMinutes}m (${walkProgress.dailyCompletedKm} km)`,
                    `Canlılık %${stats.overallVitality} • Yürüyüş ${walkProgress.dailyCompletedMinutes}dk (${walkProgress.dailyCompletedKm} km)`,
                  )}
            </div>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-amber-warm px-2 py-0.5 font-mono text-[10px] font-bold text-pine-deep">
          LIVE
        </span>
      </div>
    </div>
  );
};
