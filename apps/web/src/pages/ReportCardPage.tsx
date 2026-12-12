import React, { useEffect, useMemo, useState } from 'react';
import {
  addDaysToIso,
  DAY_MS,
  generateWeeklyReportCard,
  getBreedById,
  getBreedDisplayName,
  getDefaultBreedId,
  HOUR_MS,
  MINUTE_MS,
  toIsoDate,
  type BreedInfo,
  type PetEvent,
  type PetProfile,
  type PetSpecies,
} from '@pawpulse/core';
import { Check, Copy, Download, FileCode2, Share2, Sparkles } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { BreedSelector } from '../components/BreedSelector';
import {
  exportReportCardPng,
  exportReportCardSvg,
  STORY_THEMES,
  type StoryTheme,
  type StoryThemeId,
} from '../utils/exportReportCard';

const DOG_AVATARS = ['🦮', '🐶', '🐩', '🐾', '🦊', '🐻', '🦴', '🌟'];
const CAT_AVATARS = ['🐱', '🐈', '🐈‍⬛', '🦁', '🐯', '🐾', '✨', '🌟'];

export const ReportCardPage: React.FC = () => {
  const { locale, brandName, tc, pick } = useLocale();

  const [species, setSpecies] = useState<PetSpecies>('dog');
  const [petName, setPetName] = useState('Milo');
  const [breedId, setBreedId] = useState<string>(() => getDefaultBreedId('dog'));
  const [ageInWeeks, setAgeInWeeks] = useState(20);
  const [avatarEmoji, setAvatarEmoji] = useState('🦮');
  const [streakDays, setStreakDays] = useState(5);
  const [outdoorTrips, setOutdoorTrips] = useState(34);
  const [accidents, setAccidents] = useState(1);
  const [weeklyActivityMinutes, setWeeklyActivityMinutes] = useState(210);
  const [litterCleans, setLitterCleans] = useState(14);
  const [mealsLogged, setMealsLogged] = useState(18);
  const [themeId, setThemeId] = useState<StoryThemeId>('pine');
  const [currency, setCurrency] = useState<'USD' | 'TRY'>(() =>
    locale === 'tr' ? 'TRY' : 'USD',
  );
  const [copiedCaption, setCopiedCaption] = useState(false);

  useEffect(() => {
    setCurrency(locale === 'tr' ? 'TRY' : 'USD');
  }, [locale]);

  const handleSpeciesSwitch = (next: PetSpecies) => {
    if (next === species) return;
    setSpecies(next);
    setBreedId(next === 'cat' ? 'turkish_van' : getDefaultBreedId('dog'));
    setAvatarEmoji(next === 'cat' ? '🐱' : '🦮');
    setWeeklyActivityMinutes(next === 'cat' ? 180 : 210);
    if (petName === 'Milo' && next === 'cat') setPetName(locale === 'tr' ? 'Pamuk' : 'Luna');
    if ((petName === 'Luna' || petName === 'Pamuk') && next === 'dog')
      setPetName(locale === 'tr' ? 'Tarçın' : 'Milo');
  };

  const avatars = species === 'cat' ? CAT_AVATARS : DOG_AVATARS;
  const theme = STORY_THEMES[themeId];
  const breed = useMemo(() => getBreedById(breedId), [breedId]);

  const report = useMemo(() => {
    const now = Date.now();
    const events: PetEvent[] = [];
    const safeStreak = Math.max(0, Math.min(30, streakDays));

    if (species === 'dog') {
      if (accidents > 0) {
        const lastAccAgeMs = Math.min(6.5, safeStreak) * DAY_MS + 2 * HOUR_MS;
        for (let i = 0; i < accidents; i++) {
          events.push({
            id: `rc-acc-${i}`,
            type: 'pee_indoor',
            timestamp: now - lastAccAgeMs - i * 4 * HOUR_MS,
          });
        }
      } else {
        events.push({
          id: 'rc-anchor-clean',
          type: 'pee_outdoor',
          timestamp: now - Math.max(1, safeStreak) * DAY_MS - HOUR_MS,
        });
      }

      const tripsToAdd = Math.max(0, outdoorTrips - (accidents === 0 && outdoorTrips > 0 ? 1 : 0));
      for (let i = 0; i < tripsToAdd; i++) {
        const frac = (i + 1) / (tripsToAdd + 1);
        events.push({
          id: `rc-out-${i}`,
          type: i % 4 === 0 ? 'poop_outdoor' : 'pee_outdoor',
          timestamp: now - Math.round(frac * 6.4 * DAY_MS),
        });
      }

      const walkSessions = Math.max(1, Math.round(weeklyActivityMinutes / 25));
      const perWalkMin = Math.round(weeklyActivityMinutes / walkSessions);
      for (let i = 0; i < walkSessions; i++) {
        const frac = (i + 0.5) / walkSessions;
        events.push({
          id: `rc-walk-${i}`,
          type: 'walk_end',
          timestamp: now - Math.round(frac * 6.2 * DAY_MS),
          durationMinutes: perWalkMin,
          distanceKm: Number(((perWalkMin / 60) * 3.6).toFixed(1)),
        });
      }
    } else {
      // Cat play sessions + litter cleans
      const playSessions = Math.max(1, Math.round(weeklyActivityMinutes / 15));
      const perPlayMin = Math.round(weeklyActivityMinutes / playSessions);
      for (let i = 0; i < playSessions; i++) {
        const frac = (i + 0.5) / playSessions;
        events.push({
          id: `rc-play-${i}`,
          type: 'play_session',
          timestamp: now - Math.round(frac * 6.2 * DAY_MS),
          durationMinutes: perPlayMin,
        });
      }
      for (let i = 0; i < litterCleans; i++) {
        const frac = (i + 0.4) / Math.max(1, litterCleans);
        events.push({
          id: `rc-clean-${i}`,
          type: 'litter_clean',
          timestamp: now - Math.round(frac * 6.3 * DAY_MS),
        });
      }
    }

    // Add meals & water logs for both species
    for (let i = 0; i < mealsLogged; i++) {
      const frac = (i + 0.3) / Math.max(1, mealsLogged);
      events.push({
        id: `rc-meal-${i}`,
        type: 'meal',
        timestamp: now - Math.round(frac * 6.2 * DAY_MS),
        foodType: species === 'cat' ? 'wet' : 'kibble',
        grams: species === 'cat' ? 85 : 120,
        kcal: species === 'cat' ? 75 : 430,
      });
      if (i % 2 === 0) {
        events.push({
          id: `rc-water-${i}`,
          type: 'water',
          timestamp: now - Math.round(frac * 6.2 * DAY_MS) + 10 * MINUTE_MS,
          amountMl: species === 'cat' ? 75 : 160,
        });
      }
    }

    const profile: PetProfile = {
      id: `web-report-${species}`,
      name:
        petName.trim() ||
        (species === 'cat'
          ? locale === 'tr'
            ? 'Pamuk'
            : 'Luna'
          : locale === 'tr'
            ? 'Tarçın'
            : 'Milo'),
      species,
      breedId,
      birthDateIso: addDaysToIso(toIsoDate(now), -ageInWeeks * 7),
      ageInWeeks,
      currentWeightKg: species === 'cat' ? 4.2 : 10.5,
    };

    const raw = generateWeeklyReportCard(profile, events, now);
    return {
      ...raw,
      cleanCarpetStreakDays: safeStreak,
      outdoorTrips,
      accidents: species === 'dog' ? accidents : 0,
      totalActivityMinutes: weeklyActivityMinutes,
      litterCleans: species === 'cat' ? litterCleans : raw.litterCleans,
      mealsLogged,
    };
  }, [
    species,
    petName,
    breedId,
    ageInWeeks,
    streakDays,
    outdoorTrips,
    accidents,
    weeklyActivityMinutes,
    litterCleans,
    mealsLogged,
    locale,
  ]);

  const savedFormatted =
    currency === 'TRY'
      ? `₺${report.carpetInsuranceSavedTry.toLocaleString('tr-TR')}`
      : `$${report.carpetInsuranceSavedUsd.toLocaleString('en-US')}`;

  const handleBreedSelect = (next: BreedInfo) => setBreedId(next.id);

  const handleCopyCaption = async () => {
    const caption =
      species === 'cat'
        ? locale === 'tr'
          ? `${avatarEmoji} ${report.petName} bu hafta ${report.grade} aldı! Canlılık Skoru ${report.averageVitalityScore}/100, ${report.totalActivityMinutes} dk oyun ve ${report.litterCleans}× tertemiz kum kabı! #PatiRitim #KediBakımı`
          : `${avatarEmoji} ${report.petName} scored an ${report.grade} this week! Vitality ${report.averageVitalityScore}/100, ${report.totalActivityMinutes}m hunt & play, and ${report.litterCleans}× spotless litter scoops! 🐾 #PawPulse #CatLife`
        : locale === 'tr'
          ? `${avatarEmoji} ${report.petName} bu hafta ${report.grade} aldı! Canlılık ${report.averageVitalityScore}/100, ${report.totalActivityMinutes} dk yürüyüş, ${report.cleanCarpetStreakDays} gün temiz halı serisi ve ${savedFormatted} halı tasarrufu! #PatiRitim #KöpekBakımı`
          : `${avatarEmoji} ${report.petName} scored an ${report.grade} this week! Vitality ${report.averageVitalityScore}/100, ${report.totalActivityMinutes}m walked, ${report.cleanCarpetStreakDays}-day Clean Carpet Streak & ${savedFormatted} saved! 🐾 #PawPulse #DogLife`;
    try {
      await navigator.clipboard.writeText(caption);
      setCopiedCaption(true);
      window.setTimeout(() => setCopiedCaption(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const previewTiles =
    species === 'cat'
      ? [
          {
            label: pick('Vitality Score', 'Canlılık Skoru'),
            value: `${report.averageVitalityScore}/100`,
            icon: '⚡',
          },
          {
            label: pick('Weekly Play', 'Haftalık Oyun'),
            value: `${report.totalActivityMinutes}m`,
            icon: '🪶',
          },
          {
            label: pick('Litter Scoops', 'Kum Temizliği'),
            value: `${report.litterCleans}×`,
            icon: '✨',
          },
          {
            label: pick('Meals & Water', 'Öğün & Su'),
            value: String(report.mealsLogged + report.waterLogsCount),
            icon: '💧',
          },
        ]
      : [
          {
            label: pick('Vitality Score', 'Canlılık Skoru'),
            value: `${report.averageVitalityScore}/100`,
            icon: '⚡',
          },
          {
            label: pick('Weekly Walks', 'Haftalık Yürüyüş'),
            value: `${report.totalActivityMinutes}m`,
            icon: '🦮',
          },
          {
            label: pick('Clean Streak', 'Temiz Seri'),
            value: `${report.cleanCarpetStreakDays} ${tc('common.days')}`,
            icon: '🔥',
          },
          {
            label: pick('Carpet Saved', 'Halı Tasarrufu'),
            value: savedFormatted,
            icon: '🛡️',
          },
        ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="max-w-3xl">
        <span className="editorial-pill bg-terracotta-soft text-terracotta-deep">
          {pick(
            '9:16 Instagram Story & TikTok Ready • Dogs & Cats',
            '9:16 Instagram Hikaye & TikTok Uyumlu • Köpek & Kedi',
          )}
        </span>
        <h1 className="mt-3 font-serif text-3xl font-bold text-pine sm:text-5xl">
          {pick('Viral 9:16 Dog & Cat Companion Report Card', 'Viral 9:16 Köpek & Kedi Haftalık Karne Stüdyosu')}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted">
          {pick(
            'Celebrate your pet’s weekly vitality score, walk/play minutes, nutrition streaks & clean home wins with a story-ready PNG or SVG card.',
            'Dostunuzun haftalık canlılık skorunu, yürüyüş/oyun dakikasını, beslenme ve temiz ev serilerini 9:16 hikaye kartıyla paylaşın.',
          )}
        </p>
      </div>

      {/* Main Split Workspace */}
      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN: Controls */}
        <div className="lg:col-span-6 space-y-6">
          <div className="editorial-card p-6 space-y-5">
            <h2 className="font-serif text-xl font-bold text-pine">
              {pick('1. Pet Details & Companion Stats', '1. Dost Bilgileri & Haftalık İstatistikler')}
            </h2>

            {/* Species Switcher */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleSpeciesSwitch('dog')}
                className={`rounded-2xl border py-2.5 text-sm font-bold transition ${
                  species === 'dog'
                    ? 'border-pine bg-pine text-oatmeal'
                    : 'border-pine/15 bg-oatmeal text-ink-muted'
                }`}
              >
                🐶 {tc('species.dog')}
              </button>
              <button
                type="button"
                onClick={() => handleSpeciesSwitch('cat')}
                className={`rounded-2xl border py-2.5 text-sm font-bold transition ${
                  species === 'cat'
                    ? 'border-terracotta bg-terracotta text-white'
                    : 'border-pine/15 bg-oatmeal text-ink-muted'
                }`}
              >
                🐱 {tc('species.cat')}
              </button>
            </div>

            {/* Name + Age */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="rc-name-input"
                  className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
                >
                  {species === 'cat' ? pick('Cat Name', 'Kedi Adı') : pick('Dog Name', 'Köpek Adı')}
                </label>
                <input
                  id="rc-name-input"
                  type="text"
                  value={petName}
                  onChange={(e) => setPetName(e.target.value)}
                  placeholder={species === 'cat' ? 'Luna / Pamuk' : 'Milo / Tarçın'}
                  className="input-editorial font-semibold"
                />
              </div>
              <div>
                <label
                  htmlFor="rc-age-input"
                  className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
                >
                  {pick('Age (weeks)', 'Yaş (hafta)')}
                </label>
                <input
                  id="rc-age-input"
                  type="number"
                  min={6}
                  max={260}
                  value={ageInWeeks}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (!Number.isNaN(v)) setAgeInWeeks(Math.min(260, Math.max(6, v)));
                  }}
                  className="input-editorial font-mono font-bold"
                />
              </div>
            </div>

            {/* Species-Filtered Breed */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                {pick('Breed', 'Irk')}
              </label>
              <BreedSelector
                species={species}
                selectedBreedId={breedId}
                onSelect={handleBreedSelect}
                compact
              />
            </div>

            {/* Avatar Picker */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                {tc('onboarding.step3.avatarLabel')}
              </label>
              <div className="flex flex-wrap gap-2">
                {avatars.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setAvatarEmoji(emoji)}
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl border text-xl transition ${
                      avatarEmoji === emoji
                        ? 'border-pine bg-sage scale-105 shadow-sm'
                        : 'border-pine/10 bg-oatmeal hover:bg-parchment'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Sliders for Weekly Companion Metrics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1">
              <div className="rounded-2xl bg-oatmeal p-4 border border-pine/10">
                <div className="flex justify-between text-xs font-bold text-pine mb-2">
                  <span>
                    {species === 'cat'
                      ? `🪶 ${pick('Weekly Play', 'Haftalık Oyun')}`
                      : `🦮 ${pick('Weekly Walks', 'Haftalık Yürüyüş')}`}
                  </span>
                  <span className="font-mono">{weeklyActivityMinutes} min</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={600}
                  step={15}
                  value={weeklyActivityMinutes}
                  onChange={(e) => setWeeklyActivityMinutes(Number(e.target.value))}
                  className="editorial-range w-full"
                />
              </div>

              <div className="rounded-2xl bg-oatmeal p-4 border border-pine/10">
                <div className="flex justify-between text-xs font-bold text-pine mb-2">
                  <span>🍽️ {pick('Meals Logged', 'Kaydedilen Öğün')}</span>
                  <span className="font-mono">{mealsLogged}</span>
                </div>
                <input
                  type="range"
                  min={7}
                  max={28}
                  value={mealsLogged}
                  onChange={(e) => setMealsLogged(Number(e.target.value))}
                  className="editorial-range w-full"
                />
              </div>

              {species === 'dog' ? (
                <>
                  <div className="rounded-2xl bg-oatmeal p-4 border border-pine/10">
                    <div className="flex justify-between text-xs font-bold text-pine mb-2">
                      <span>🔥 {tc('streak.cleanCarpet')}</span>
                      <span className="font-mono">
                        {streakDays} {tc('common.days')}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={30}
                      value={streakDays}
                      onChange={(e) => setStreakDays(Number(e.target.value))}
                      className="editorial-range w-full"
                    />
                  </div>
                  <div className="rounded-2xl bg-oatmeal p-4 border border-pine/10">
                    <div className="flex justify-between text-xs font-bold text-pine mb-2">
                      <span>🌿 {tc('report.outdoorWins')}</span>
                      <span className="font-mono">{outdoorTrips}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={70}
                      value={outdoorTrips}
                      onChange={(e) => setOutdoorTrips(Number(e.target.value))}
                      className="editorial-range w-full"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl bg-oatmeal p-4 border border-pine/10">
                    <div className="flex justify-between text-xs font-bold text-pine mb-2">
                      <span>✨ {pick('Litter Scoops / Wk', 'Haftalık Kum Temizliği')}</span>
                      <span className="font-mono">{litterCleans}×</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={21}
                      value={litterCleans}
                      onChange={(e) => setLitterCleans(Number(e.target.value))}
                      className="editorial-range w-full"
                    />
                  </div>
                  <div className="rounded-2xl bg-oatmeal p-4 border border-pine/10">
                    <div className="flex justify-between text-xs font-bold text-pine mb-2">
                      <span>🔥 {pick('Care Streak', 'Bakım Serisi')}</span>
                      <span className="font-mono">
                        {streakDays} {tc('common.days')}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={30}
                      value={streakDays}
                      onChange={(e) => setStreakDays(Number(e.target.value))}
                      className="editorial-range w-full"
                    />
                  </div>
                </>
              )}
            </div>

            {species === 'dog' && (
              <div className="rounded-2xl bg-oatmeal p-4 border border-pine/10">
                <div className="flex justify-between text-xs font-bold text-pine mb-2">
                  <span>🫧 {tc('report.accidents')}</span>
                  <span className="font-mono">{accidents}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={12}
                  value={accidents}
                  onChange={(e) => setAccidents(Number(e.target.value))}
                  className="editorial-range w-full"
                />
              </div>
            )}

            {/* Theme & Currency Picker */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 pt-1">
              <div className="sm:col-span-8">
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
                  {pick('Story Card Theme', 'Hikaye Kartı Teması')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.values(STORY_THEMES) as StoryTheme[]).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setThemeId(item.id)}
                      className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-semibold transition ${
                        themeId === item.id
                          ? 'border-pine bg-parchment text-pine ring-2 ring-pine/15'
                          : 'border-pine/10 bg-paper text-ink-muted hover:border-pine/30'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                        style={{ backgroundColor: item.bgTop }}
                      />
                      <span className="truncate">
                        {locale === 'tr' ? item.labelTR : item.labelEN}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
                  {pick('Currency', 'Para Birimi')}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrency('USD')}
                    className={`rounded-2xl border py-2 font-mono text-xs font-bold transition ${
                      currency === 'USD'
                        ? 'border-pine bg-pine text-oatmeal'
                        : 'border-pine/15 bg-paper text-ink-muted'
                    }`}
                  >
                    USD $
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrency('TRY')}
                    className={`rounded-2xl border py-2 font-mono text-xs font-bold transition ${
                      currency === 'TRY'
                        ? 'border-pine bg-pine text-oatmeal'
                        : 'border-pine/15 bg-paper text-ink-muted'
                    }`}
                  >
                    TRY ₺
                  </button>
                </div>
              </div>
            </div>

            {/* Export Action Buttons */}
            <div className="pt-2 space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  exportReportCardPng({
                    report,
                    avatarEmoji,
                    locale,
                    theme,
                    currency,
                  })
                }
                className="btn-terracotta w-full"
              >
                <Download className="h-4 w-4" />
                {pick('Download 9:16 Story PNG (1080×1920)', '9:16 Hikaye PNG İndir (1080×1920)')}
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    exportReportCardSvg({
                      report,
                      avatarEmoji,
                      locale,
                      theme,
                      currency,
                    })
                  }
                  className="btn-secondary py-2.5 text-xs"
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  {pick('Download Vector SVG', 'Vektör SVG İndir')}
                </button>
                <button
                  type="button"
                  onClick={handleCopyCaption}
                  className="btn-secondary py-2.5 text-xs"
                >
                  {copiedCaption ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-pine" />
                      {tc('common.copied')}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      {pick('Copy Story Caption', 'Hikaye Metni Kopyala')}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: LIVE 9:16 STORY PREVIEW */}
        <div className="lg:col-span-6 flex flex-col items-center">
          <div className="mb-3 flex items-center justify-between w-full max-w-[380px] text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5 font-semibold text-pine">
              <Share2 className="h-3.5 w-3.5 text-terracotta" />
              {pick('Live 9:16 Story Preview', 'Canlı 9:16 Hikaye Önizlemesi')}
            </span>
            <span className="font-mono text-[11px]">1080 × 1920 px</span>
          </div>

          <div
            className="w-full max-w-[380px] rounded-[2.4rem] p-5 shadow-phone relative overflow-hidden flex flex-col justify-between"
            style={{
              aspectRatio: '9 / 16',
              background: `linear-gradient(155deg, ${theme.bgTop}, ${theme.bgBottom})`,
              color: theme.textPrimary,
            }}
          >
            <div
              className="pointer-events-none absolute inset-3.5 rounded-[1.8rem] border"
              style={{ borderColor: theme.cardBorder }}
            />

            <div className="relative z-10 flex flex-col items-center pt-3 text-center">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[10px] font-bold uppercase tracking-widest"
                style={{ backgroundColor: theme.pillBg, color: theme.pillText }}
              >
                <Sparkles className="h-3 w-3" />
                {species === 'cat'
                  ? pick('Weekly Cat Companion Card', 'Haftalık Kedi Karnesi')
                  : pick('Weekly Dog Companion Card', 'Haftalık Köpek Karnesi')}
              </span>

              <div
                className="mt-4 flex h-16 w-16 items-center justify-center rounded-full border text-3xl"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                {avatarEmoji}
              </div>

              <h2 className="mt-2.5 font-serif text-3xl font-bold leading-none">
                {report.petName}
              </h2>
              <p className="mt-1 text-xs font-medium" style={{ color: theme.textSecondary }}>
                {getBreedDisplayName(breed, locale)} • {ageInWeeks} {tc('common.weeks')} • Lv.
                {report.companionLevel}
              </p>
            </div>

            <div
              className="relative z-10 rounded-2.5xl border p-3.5 flex items-center gap-3.5"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
            >
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full font-serif text-3xl font-bold shadow-sm"
                style={{ backgroundColor: theme.accent, color: theme.accentText }}
              >
                {report.grade}
              </div>
              <div className="min-w-0">
                <div
                  className="text-[9px] font-bold uppercase tracking-widest"
                  style={{ color: theme.textSecondary }}
                >
                  {pick('Grade & Companion Rank', 'Derece & Dost Rütbesi')}
                </div>
                <div className="font-serif text-lg font-bold truncate">
                  {report.rankBadge.emoji}{' '}
                  {locale === 'tr' ? report.rankBadge.nameTR : report.rankBadge.nameEN}
                </div>
                <div className="text-[11px] font-semibold" style={{ color: theme.textSecondary }}>
                  {species === 'cat'
                    ? `${report.totalActivityMinutes}m ${pick('play', 'oyun')} • ${report.litterCleans}× ${pick('fresh litter', 'temiz kum')}`
                    : `${report.sniperAccuracyPercent}% ${tc('streak.sniperAccuracy')} • ${report.totalWalkKm} km`}
                </div>
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-2 gap-2.5">
              {previewTiles.map((tile) => (
                <div
                  key={tile.label}
                  className="rounded-2xl border p-3"
                  style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
                >
                  <div
                    className="text-[10px] font-bold uppercase tracking-wide truncate"
                    style={{ color: theme.textSecondary }}
                  >
                    {tile.icon} {tile.label}
                  </div>
                  <div className="mt-1 font-serif text-2xl font-bold tabular-nums">
                    {tile.value}
                  </div>
                </div>
              ))}
            </div>

            <div
              className="relative z-10 rounded-2xl border px-4 py-3 text-center"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
            >
              <p className="font-serif text-sm font-bold leading-snug">
                &ldquo;{locale === 'tr' ? report.headlineTR : report.headlineEN}&rdquo;
              </p>
              <p
                className="mt-1 text-[11px] leading-relaxed"
                style={{ color: theme.textSecondary }}
              >
                {locale === 'tr' ? report.funFactTR : report.funFactEN}
              </p>
            </div>

            <div className="relative z-10 pb-2 text-center">
              <div className="font-serif text-sm font-bold">🐾 {brandName}</div>
              <div className="text-[10px] font-medium" style={{ color: theme.textSecondary }}>
                {pick('Dog & Cat Companion • pawpulse.app', 'Köpek & Kedi Dostu • pawpulse.app')}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
