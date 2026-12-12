import React, { useMemo, useState } from 'react';
import {
  calculateDailyNutrition,
  calculateWeightPercentile,
  getBaseDaytimePeeMinutes,
  getBreedById,
  getBreedDisplayName,
  getDailyActivityGoal,
  getDefaultBreedId,
  getMaxWakeWindowMinutes,
  type BreedInfo,
  type PetSpecies,
} from '@pawpulse/core';
import {
  Building2,
  Check,
  Copy,
  Download,
  HeartHandshake,
  Printer,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { BrandMark } from '../components/BrandMark';
import { BreedSelector } from '../components/BreedSelector';
import { buildQrSvgMarkup, QrCodeSvg } from '../components/QrCodeSvg';

type PartnerType = 'breeder' | 'shelter' | 'vet';
type AccentTheme = 'pine' | 'terracotta' | 'sand';

interface ThemePalette {
  id: AccentTheme;
  labelEN: string;
  labelTR: string;
  swatch: string;
  headerBg: string;
  headerText: string;
  accentHex: string;
  softBg: string;
  borderHex: string;
  qrFg: string;
  badgeBg: string;
  badgeText: string;
}

const THEMES: Record<AccentTheme, ThemePalette> = {
  pine: {
    id: 'pine',
    labelEN: 'Forest Pine',
    labelTR: 'Orman Çamı',
    swatch: '#1E3A2F',
    headerBg: '#1E3A2F',
    headerText: '#FAF6F0',
    accentHex: '#E05A3F',
    softBg: '#EDF3EE',
    borderHex: '#1E3A2F',
    qrFg: '#1E3A2F',
    badgeBg: '#F2A93B',
    badgeText: '#142820',
  },
  terracotta: {
    id: 'terracotta',
    labelEN: 'Terracotta Coral',
    labelTR: 'Terakota Mercan',
    swatch: '#E05A3F',
    headerBg: '#C84B31',
    headerText: '#FFFDF9',
    accentHex: '#1E3A2F',
    softBg: '#FCE8E3',
    borderHex: '#C84B31',
    qrFg: '#9E3621',
    badgeBg: '#FFFDF9',
    badgeText: '#C84B31',
  },
  sand: {
    id: 'sand',
    labelEN: 'Warm Sand & Amber',
    labelTR: 'Sıcak Kum & Kehribar',
    swatch: '#8C5E28',
    headerBg: '#5C3D1E',
    headerText: '#FAF6F0',
    accentHex: '#C78428',
    softBg: '#F7EFE1',
    borderHex: '#8C5E28',
    qrFg: '#4A3117',
    badgeBg: '#F2A93B',
    badgeText: '#2E1E0E',
  },
};

function sanitizeCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 14);
}

function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

export const PartnersPage: React.FC = () => {
  const { locale, brandName, tc, pick } = useLocale();

  const [partnerType, setPartnerType] = useState<PartnerType>('breeder');
  const [kennelName, setKennelName] = useState('Sunshine Golden Retrievers');
  const [city, setCity] = useState('Austin, TX');
  const [handle, setHandle] = useState('@sunshinegoldens');
  const [referralCode, setReferralCode] = useState('SUNSHINE30');
  const [themeId, setThemeId] = useState<AccentTheme>('pine');

  // Dual-species personalization
  const [species, setSpecies] = useState<PetSpecies>('dog');
  const [petName, setPetName] = useState('Milo');
  const [breedId, setBreedId] = useState<string>(() => getDefaultBreedId('dog'));
  const [ageWeeks, setAgeWeeks] = useState(10);
  const [customNote, setCustomNote] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const theme = THEMES[themeId];
  const breed = useMemo(() => getBreedById(breedId), [breedId]);

  const cleanCode = sanitizeCode(referralCode) || 'PAW30';
  const partnerSlug = slugify(kennelName) || 'partner';
  const referralUrl = `https://pawpulse.app/welcome?code=${cleanCode}&partner=${partnerSlug}&type=${partnerType}&species=${species}`;

  const handleSpeciesSwitch = (next: PetSpecies) => {
    setSpecies(next);
    setBreedId(next === 'cat' ? 'turkish_van' : getDefaultBreedId('dog'));
    if (petName === 'Milo' && next === 'cat') setPetName(locale === 'tr' ? 'Pamuk' : 'Luna');
    if ((petName === 'Luna' || petName === 'Pamuk') && next === 'dog')
      setPetName(locale === 'tr' ? 'Tarçın' : 'Milo');
  };

  const breedHoldMinutes = useMemo(() => {
    const base = getBaseDaytimePeeMinutes(ageWeeks);
    return Math.round(base * breed.bladderMultiplier);
  }, [ageWeeks, breed]);

  const breedWakeMinutes = useMemo(
    () => getMaxWakeWindowMinutes(ageWeeks, breed),
    [ageWeeks, breed],
  );

  const activityGoal = useMemo(
    () => getDailyActivityGoal({ species, breedId, ageInWeeks: ageWeeks }),
    [species, breedId, ageWeeks],
  );

  const estNutrition = useMemo(() => {
    const wt = calculateWeightPercentile(breedId, ageWeeks, 4).expectedMidKg;
    return calculateDailyNutrition({ species, breedId, ageInWeeks: ageWeeks, weightKg: wt });
  }, [species, breedId, ageWeeks]);

  const partnerBadgeText =
    partnerType === 'breeder'
      ? pick('Official Breeder Partner', 'Resmi Etik Üretici Ortağı')
      : partnerType === 'shelter'
        ? pick('Official Shelter & Rescue Partner', 'Resmi Barınak & Kurtarma Ortağı')
        : pick('Certified Vet & Trainer Partner', 'Veteriner & Eğitmen Ortağı');

  const perkHeadline =
    partnerType === 'shelter'
      ? pick(
          '30 Days Free Companion Pass + $2 Shelter Donation',
          '30 Gün Ücretsiz Dost Paketi + Barınak Desteği',
        )
      : pick('30 Days Free Dog & Cat Companion Pass', '30 Gün Ücretsiz Köpek & Kedi Paketi');

  const defaultWelcomeNote =
    species === 'cat'
      ? pick(
          'Congratulations on welcoming your new cat home! Scan below to unlock daily play goals, wet/dry nutrition grams, litter freshness & vaccine date reminders.',
          'Yeni kedi dostunuzla harika bir yolculuğa hoş geldiniz! Günlük oyun hedefleri, yaş/kuru beslenme, kum takibi ve aşı tarihlerini açmak için kodu okutun.',
        )
      : partnerType === 'shelter'
        ? pick(
            'Thank you for adopting! Scan below to activate your complimentary 30-day pass with walk goals, meal grams, vaccine dates & potty countdowns.',
            'Sahiplendiğiniz için teşekkürler! Yürüyüş hedefleri, beslenme, aşı tarihleri ve tuvalet takibi için ücretsiz 30 günlük hediyenizi okutun.',
          )
        : pick(
            'Congratulations on bringing your new dog home! Scan below to unlock live Companion Stats, walk goals, nutrition grams, vaccine dates & potty timing.',
            'Yeni dostunuzla harika bir yolculuğa hoş geldiniz! Canlı istatistikler, yürüyüş hedefleri, mama gramajı ve aşı tarihlerini açmak için kodu okutun.',
          );

  const handleGenerateCode = () => {
    const letters = sanitizeCode(kennelName).slice(0, 6) || 'PAW';
    const suffix = String(Math.floor(20 + Math.random() * 79));
    setReferralCode(`${letters}${suffix}`);
  };

  const handlePrintCard = () => {
    document.body.classList.add('printing-partner-card');
    const cleanup = () => {
      document.body.classList.remove('printing-partner-card');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1200);
  };

  const handleDownloadQrSvg = () => {
    const svg = buildQrSvgMarkup(referralUrl, theme.qrFg, '#FFFFFF', 512);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cleanCode.toLowerCase()}-pawpulse-qr.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Ignore if clipboard blocked
    }
  };

  const handleBreedSelect = (next: BreedInfo) => {
    setBreedId(next.id);
  };

  const partnerTypeOptions: Array<{
    id: PartnerType;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'breeder', label: pick('Breeder / Cattery', 'Üretici'), icon: Building2 },
    { id: 'shelter', label: pick('Shelter / Rescue', 'Barınak'), icon: HeartHandshake },
    { id: 'vet', label: pick('Vet / Trainer', 'Vet / Eğitmen'), icon: Stethoscope },
  ];

  const cheatSheetItems =
    species === 'cat'
      ? [
          {
            title: pick('1. Hunt → Eat → Groom → Nap', '1. Av → Mama → Bakım → Uyku'),
            body: pick(
              `Aim for ${activityGoal.dailyGoalMinutes}m interactive wand play across ${activityGoal.dailySessionsGoal} sessions before meals.`,
              `Öğün öncesi ${activityGoal.dailySessionsGoal} seansta toplam ${activityGoal.dailyGoalMinutes} dk olta oyunu hedefleyin.`,
            ),
          },
          {
            title: pick('2. Hydration & Wet Food', '2. Su & Yaş Mama Dengesi'),
            body: pick(
              `Target ~${estNutrition.dailyWaterTargetMl} ml/day; fountain water + wet food boost kidney comfort.`,
              `Günde ~${estNutrition.dailyWaterTargetMl} ml su hedefleyin; şelale su kabı ve yaş mama destek sağlar.`,
            ),
          },
          {
            title: pick('3. Litter Box Rule (N+1)', '3. Kum Kabı Kuralı (N+1)'),
            body: pick(
              'Scoop morning & night; place box in a quiet corner far from food and water bowls.',
              'Sabah ve akşam topakları alın; kabı mama ve su kaplarından uzak sakin bir köşeye koyun.',
            ),
          },
          {
            title: pick('4. Vaccines & Parasites', '4. Aşı & Parazit Tarihleri'),
            body: pick(
              'Track FVRCP, Rabies, FeLV & monthly flea/deworming dates in the Health Passport.',
              'Kedi Karma (FVRCP), Kuduz, FeLV ve aylık parazit tarihlerini Sağlık Pasaportunda tutun.',
            ),
          },
        ]
      : [
          {
            title: pick('1. Woke Up → 5 Min Sprint', '1. Uyandı → 5 Dk Kuralı'),
            body: pick(
              'Carry straight to grass immediately after every nap and 15–20m after meals or drinks.',
              'Her uyku sonrası hemen, mama ve su sonrası 15–20 dk içinde dışarı çıkarın.',
            ),
          },
          {
            title: pick('2. Daily Walk & Enrichment', '2. Günlük Yürüyüş Hedefi'),
            body: pick(
              `Aim for ~${activityGoal.dailyGoalMinutes}m/day (${activityGoal.dailyGoalKm} km) across calm sniff sessions.`,
              `Sakin keşif yürüyüşleriyle günde ~${activityGoal.dailyGoalMinutes} dk (${activityGoal.dailyGoalKm} km) hedefleyin.`,
            ),
          },
          {
            title: pick('3. Measured Meals & Water', '3. Ölçülü Öğün & Su'),
            body: pick(
              `~${estNutrition.dailyKcal} kcal/day (${estNutrition.gramsPerMeal}g × ${estNutrition.mealsPerDay} meals) + ${estNutrition.dailyWaterTargetMl} ml water.`,
              `Günde ~${estNutrition.dailyKcal} kcal (${estNutrition.mealsPerDay}×${estNutrition.gramsPerMeal}g) + ${estNutrition.dailyWaterTargetMl} ml su.`,
            ),
          },
          {
            title: pick('4. Vaccines & Crate Rest', '4. Aşı Tarihleri & Uyku'),
            body: pick(
              `Track DHPP, Rabies & parasites; enforce ${breedWakeMinutes}m max wake limits to stop biting.`,
              `Karma, Kuduz ve parazit tarihlerini izleyin; ısırmayı önlemek için ${breedWakeMinutes}dk uyanıklık sınırı uygulayın.`,
            ),
          },
        ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Studio Header */}
      <div className="no-print max-w-3xl">
        <span className="editorial-pill bg-amber-soft text-amber-deep">
          {pick(
            '100% Free Forever • Dog & Cat Adoptions',
            'Sonsuza Kadar Ücretsiz • Köpek & Kedi Sahiplendirme',
          )}
        </span>
        <h1 className="mt-3 font-serif text-3xl font-bold text-pine sm:text-5xl">
          {pick('Free Printable Dog & Cat Welcome Card Studio', 'Ücretsiz Köpek & Kedi Karşılama Kart Stüdyosu')}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted">
          {tc('web.partners.subtitle')}
        </p>
      </div>

      {/* Two-Column Studio Workspace */}
      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN: Customizer Form */}
        <div className="no-print lg:col-span-5 space-y-6">
          <div className="editorial-card p-6 space-y-5">
            <h2 className="font-serif text-xl font-bold text-pine">
              {pick('1. Partner Identity', '1. Kurum / Ortak Bilgileri')}
            </h2>

            {/* Partner Type */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
                {pick('Partner Type', 'Ortak Türü')}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {partnerTypeOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = partnerType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPartnerType(opt.id)}
                      className={`flex flex-col items-center gap-1.5 rounded-2xl border px-2.5 py-3 text-xs font-bold transition ${
                        active
                          ? 'border-pine bg-pine text-oatmeal shadow-sm'
                          : 'border-pine/15 bg-oatmeal/60 text-ink-muted hover:border-pine/35 hover:text-pine'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Kennel / Shelter Name */}
            <div>
              <label
                htmlFor="partner-name-input"
                className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
              >
                {pick('Kennel, Cattery, Shelter, or Clinic Name', 'Kulübe, Barınak veya Klinik Adı')}
              </label>
              <input
                id="partner-name-input"
                type="text"
                value={kennelName}
                onChange={(e) => setKennelName(e.target.value)}
                placeholder="Sunshine Golden Retrievers"
                className="input-editorial font-semibold"
              />
            </div>

            {/* City + Website/IG */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="partner-city-input"
                  className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
                >
                  {pick('City / Location', 'Şehir / Bölge')}
                </label>
                <input
                  id="partner-city-input"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Austin, TX"
                  className="input-editorial"
                />
              </div>
              <div>
                <label
                  htmlFor="partner-handle-input"
                  className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
                >
                  {pick('Website or Instagram', 'Web Sitesi veya Instagram')}
                </label>
                <input
                  id="partner-handle-input"
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="@sunshinegoldens"
                  className="input-editorial"
                />
              </div>
            </div>

            {/* Custom Referral Code */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="partner-code-input"
                  className="text-xs font-bold uppercase tracking-wider text-ink-muted"
                >
                  {pick('Custom Referral Code', 'Özel Davet Kodu')}
                </label>
                <button
                  type="button"
                  onClick={handleGenerateCode}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-terracotta-deep hover:underline"
                >
                  <RefreshCw className="h-3 w-3" />
                  {pick('Auto-Generate', 'Otomatik Üret')}
                </button>
              </div>
              <input
                id="partner-code-input"
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(sanitizeCode(e.target.value))}
                placeholder="SUNSHINE30"
                className="input-editorial font-mono text-base font-bold uppercase tracking-widest text-pine"
              />
              <p className="mt-1.5 truncate font-mono text-[11px] text-ink-subtle">
                QR → {referralUrl}
              </p>
            </div>

            {/* Accent Theme Swatches */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
                {pick('Card Accent Theme', 'Kart Renk Teması')}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.values(THEMES) as ThemePalette[]).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setThemeId(item.id)}
                    className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                      themeId === item.id
                        ? 'border-pine bg-parchment text-pine ring-2 ring-pine/15'
                        : 'border-pine/10 bg-paper text-ink-muted hover:border-pine/30'
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full ring-2 ring-white shadow-sm"
                      style={{ backgroundColor: item.swatch }}
                    />
                    <span className="truncate">{locale === 'tr' ? item.labelTR : item.labelEN}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Dog or Cat Personalization */}
          <div className="editorial-card p-6 space-y-4">
            <h2 className="font-serif text-xl font-bold text-pine">
              {pick('2. Dog or Cat Personalization', '2. Köpek veya Kedi Kişiselleştirme')}
            </h2>

            {/* Species Toggle */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSpeciesSwitch('dog')}
                className={`rounded-2xl border py-2.5 text-xs font-bold transition ${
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
                className={`rounded-2xl border py-2.5 text-xs font-bold transition ${
                  species === 'cat'
                    ? 'border-terracotta bg-terracotta text-white'
                    : 'border-pine/15 bg-oatmeal text-ink-muted'
                }`}
              >
                🐱 {tc('species.cat')}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="card-pet-name"
                  className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
                >
                  {pick('Pet Name (optional)', 'Dost Adı (isteğe bağlı)')}
                </label>
                <input
                  id="card-pet-name"
                  type="text"
                  value={petName}
                  onChange={(e) => setPetName(e.target.value)}
                  placeholder={species === 'cat' ? 'Luna / Pamuk' : 'Milo / Tarçın'}
                  className="input-editorial"
                />
              </div>
              <div>
                <label
                  htmlFor="card-pet-age"
                  className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
                >
                  {pick('Age (weeks)', 'Yaş (hafta)')}
                </label>
                <input
                  id="card-pet-age"
                  type="number"
                  min={6}
                  max={156}
                  value={ageWeeks}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (!Number.isNaN(v)) setAgeWeeks(Math.min(156, Math.max(6, v)));
                  }}
                  className="input-editorial font-mono font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                {pick('Breed (auto-fills daily companion targets)', 'Irk (günlük bakım hedeflerini doldurur)')}
              </label>
              <BreedSelector
                species={species}
                selectedBreedId={breedId}
                onSelect={handleBreedSelect}
                compact
              />
            </div>

            <div>
              <label
                htmlFor="card-custom-note"
                className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
              >
                {pick('Custom Welcome Message (optional)', 'Özel Karşılama Notu (isteğe bağlı)')}
              </label>
              <textarea
                id="card-custom-note"
                rows={2}
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder={defaultWelcomeNote}
                className="input-editorial resize-none"
              />
            </div>

            {/* Print & Export CTA Buttons */}
            <div className="pt-2 space-y-2.5">
              <button type="button" onClick={handlePrintCard} className="btn-terracotta w-full">
                <Printer className="h-4 w-4" />
                {pick('Print / Save A5 Card as PDF', 'A5 Kartı Yazdır / PDF Kaydet')}
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadQrSvg}
                  className="btn-secondary py-2.5 text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  {pick('Download QR SVG', 'QR SVG İndir')}
                </button>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="btn-secondary py-2.5 text-xs"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-pine" />
                      {tc('common.copied')}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      {pick('Copy Gift Link', 'Davet Linki')}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: LIVE A5 PRINTABLE WELCOME CARD PREVIEW */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="no-print mb-3 flex items-center justify-between w-full max-w-[560px] text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5 font-semibold text-pine">
              <QrCode className="h-4 w-4 text-terracotta" />
              {pick('Live A5 Print Preview (148 × 210 mm)', 'Canlı A5 Baskı Önizlemesi (148 × 210 mm)')}
            </span>
            <span className="font-mono text-[11px]">
              {species === 'cat' ? '🐱 Cat Edition' : '🐶 Dog Edition'} • SVG QR
            </span>
          </div>

          <div
            id="a5-welcome-card-print-root"
            className="w-full max-w-[560px] rounded-[2rem] bg-paper shadow-editorial overflow-hidden border-2"
            style={{
              borderColor: theme.borderHex,
              aspectRatio: '148 / 210',
            }}
          >
            <div className="flex h-full flex-col justify-between">
              {/* Top Editorial Header Band */}
              <div
                className="px-7 py-6 relative"
                style={{ backgroundColor: theme.headerBg, color: theme.headerText }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest"
                      style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
                    >
                      <Sparkles className="h-3 w-3" />
                      {partnerBadgeText}
                    </span>
                    <h2 className="mt-3 font-serif text-2xl sm:text-3xl font-bold leading-tight">
                      {kennelName.trim() || pick('Your Kennel or Shelter Name', 'Kulübe veya Barınak Adı')}
                    </h2>
                    <p className="mt-1 text-xs opacity-85">
                      {[city.trim(), handle.trim()].filter(Boolean).join('  •  ')}
                    </p>
                  </div>
                  <div className="shrink-0 flex flex-col items-end">
                    <BrandMark className="h-10 w-10" inverted />
                    <span className="mt-1 text-[10px] font-bold tracking-wider uppercase opacity-80">
                      {brandName}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="flex-1 flex flex-col justify-between px-7 py-5 gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-serif text-2xl font-bold text-ink">
                      {petName.trim()
                        ? pick(`Welcome Home, ${petName.trim()}!`, `Eve Hoş Geldin, ${petName.trim()}!`)
                        : pick('Welcome Home, New Best Friend!', 'Eve Hoş Geldin, Yeni Dostumuz!')}
                    </h3>
                    <span
                      className="rounded-full px-3 py-1 text-[11px] font-bold"
                      style={{ backgroundColor: theme.softBg, color: theme.headerBg }}
                    >
                      {species === 'cat' ? '🐱' : '🐶'} {getBreedDisplayName(breed, locale)} •{' '}
                      {ageWeeks}
                      {pick('w', 'h')}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                    {customNote.trim() || defaultWelcomeNote}
                  </p>
                </div>

                {/* Gift Pass + Real Scannable QR Ticket */}
                <div
                  className="rounded-2.5xl border-2 border-dashed p-4 flex items-center justify-between gap-4"
                  style={{
                    backgroundColor: theme.softBg,
                    borderColor: theme.borderHex,
                  }}
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div
                      className="text-[10px] font-bold uppercase tracking-widest"
                      style={{ color: theme.accentHex }}
                    >
                      {pick('Your Complimentary Family Gift', 'Ailenize Özel Hediye')}
                    </div>
                    <div className="font-serif text-lg sm:text-xl font-bold leading-snug text-ink">
                      {perkHeadline}
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      {pick('Courtesy of', 'Hediyesiyle:')}{' '}
                      <span className="font-semibold text-ink">
                        {kennelName.trim() || brandName}
                      </span>
                    </div>
                    <div className="pt-1 flex items-center gap-2 flex-wrap">
                      <span
                        className="inline-block rounded-xl px-3 py-1.5 font-mono text-sm font-bold tracking-widest text-white"
                        style={{ backgroundColor: theme.headerBg }}
                      >
                        {cleanCode}
                      </span>
                      <span className="text-[10px] font-semibold text-ink-muted">
                        {pick('Scan QR or enter code in app', 'QR okutun veya kodu girin')}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 rounded-2xl bg-white p-2 shadow-sm border border-pine/10 text-center">
                    <QrCodeSvg
                      value={referralUrl}
                      size={112}
                      fgColor={theme.qrFg}
                      bgColor="#FFFFFF"
                      title={`QR code for ${cleanCode}`}
                    />
                    <div className="mt-1 font-mono text-[9px] font-bold uppercase tracking-wider text-ink-subtle">
                      {pick('Scan Me 🐾', 'Okutun 🐾')}
                    </div>
                  </div>
                </div>

                {/* Species-Tailored 72-Hour Companion Cheat Sheet */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-[11px] font-bold uppercase tracking-widest text-pine">
                      {species === 'cat'
                        ? pick('First 72-Hour Cat Companion Blueprint', 'İlk 72 Saat Kedi Bakım Rehberi')
                        : pick('First 72-Hour Dog Companion Blueprint', 'İlk 72 Saat Köpek Bakım Rehberi')}
                    </h4>
                    <span className="font-mono text-[10px] font-bold text-ink-subtle">
                      {species === 'cat'
                        ? `${activityGoal.dailyGoalMinutes}m play • ${estNutrition.dailyKcal} kcal`
                        : `~${breedHoldMinutes}m hold • ${activityGoal.dailyGoalMinutes}m walk`}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    {cheatSheetItems.map((item) => (
                      <div
                        key={item.title}
                        className="rounded-xl border border-pine/10 bg-oatmeal/75 px-3 py-2"
                      >
                        <div className="font-bold text-pine">{item.title}</div>
                        <p className="text-ink-muted leading-snug mt-0.5">{item.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Card Footer */}
              <div className="border-t border-pine/10 bg-oatmeal/60 px-7 py-2.5 flex items-center justify-between text-[10px] text-ink-subtle">
                <span className="font-semibold text-pine">
                  pawpulse.app • {pick('Dogs & Cats • iOS & Apple Watch', 'Köpek & Kedi • iOS & Apple Watch')}
                </span>
                <span>
                  {pick('Wellness routine guide — not veterinary advice', 'Rutin rehberidir — veteriner tavsiyesi değildir')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Partner Program How-It-Works Strip */}
      <section className="no-print mt-16 rounded-3xl border border-pine/10 bg-paper p-7 sm:p-8 shadow-card">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-terracotta">
          <ShieldCheck className="h-4 w-4" />
          {pick('Why Ethical Breeders, Catteries & Shelters Love This Card', 'Üreticiler ve Barınaklar Neden Bu Kartı Seviyor?')}
        </div>
        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div>
            <div className="font-serif text-lg font-bold text-pine">
              1. {pick('Print on Standard A5 Cardstock', 'A5 Kartona Tek Tıkla Yazdırın')}
            </div>
            <p className="mt-1.5 text-sm text-ink-muted leading-relaxed">
              {pick(
                'Our print CSS strips all website clutter automatically—exporting a crisp 148×210mm stationery sheet ready for dog or cat adoption folders.',
                'Özel baskı stili tüm web arayüzünü gizleyerek köpek veya kedi teslim dosyalarına tam uyan temiz bir A5 kart çıktısı verir.',
              )}
            </p>
          </div>
          <div>
            <div className="font-serif text-lg font-bold text-pine">
              2. {pick('Confident Families From Day One', 'İlk Günden Bilinçli Aileler')}
            </div>
            <p className="mt-1.5 text-sm text-ink-muted leading-relaxed">
              {pick(
                'Giving new adopters exact breed walk/play goals, measured meal grams, vaccine booster dates, and potty/litter routines reduces early stress dramatically.',
                'Yeni ailelere ırka özel yürüyüş/oyun, ölçülü mama gramı, aşı tarihleri ve tuvalet/kum rehberi sunmak ilk hafta stresini azaltır.',
              )}
            </p>
          </div>
          <div>
            <div className="font-serif text-lg font-bold text-pine">
              3. {pick('Free Forever + $2 Shelter Impact', 'Sonsuza Dek Ücretsiz + Barınak Katkısı')}
            </div>
            <p className="mt-1.5 text-sm text-ink-muted leading-relaxed">
              {pick(
                'Zero fees for partners. Verified rescues & shelters can opt into our $2 donation per family upgrading to an Annual Pass.',
                'Ortaklar için sıfır maliyet. Doğrulanmış barınaklar yıllık pakete geçen her aile için bağış programımıza katılabilir.',
              )}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
