import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BREEDS,
  CAT_BREEDS,
  DOG_BREEDS,
  type PetSpecies,
} from '@pawpulse/core';
import {
  Activity,
  ArrowRight,
  Award,
  Bell,
  Calculator,
  CalendarCheck2,
  Check,
  ChevronDown,
  Clock,
  Droplets,
  Footprints,
  HeartPulse,
  Moon,
  Printer,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Syringe,
  Trophy,
  Users,
  Utensils,
  Volume2,
  Watch,
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { HeroPhoneMockup } from '../components/HeroPhoneMockup';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { playDemoClicker, playDemoPottyBell } from '../utils/webAudioDemo';

export const LandingPage: React.FC = () => {
  const { locale, tc, pick } = useLocale();
  const [showcaseSpecies, setShowcaseSpecies] = useState<PetSpecies>('dog');
  const [watchTab, setWatchTab] = useState<'stats' | 'walk' | 'log'>('stats');
  const [watchWalkRunning, setWatchWalkRunning] = useState(false);
  const [completedDemoQuests, setCompletedDemoQuests] = useState<string[]>(['q1']);
  const [handoffClaimed, setHandoffClaimed] = useState(false);
  const [clickerReps, setClickerReps] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [storeNotice, setStoreNotice] = useState<'ios' | 'android' | null>(null);

  const toggleDemoQuest = (id: string) => {
    setCompletedDemoQuests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const speciesPillars =
    showcaseSpecies === 'cat'
      ? [
          {
            icon: Sparkles,
            badge: pick('Hunt • Catch • Eat', 'Avla • Yakala • Ye'),
            title: pick('Interactive Play & Enrichment Goals', 'Etkileşimli Av & Oyun Hedefleri'),
            desc: pick(
              'Breed-calibrated daily feather/wand play targets for high-energy Bengals, Turkish Vans, or chill Ragdolls—building play streaks & XP.',
              'Bengal ve Van Kedisi gibi enerjik ırklardan sakin Ragdoll’lara kadar ırka özel günlük oyun hedefleri, seriler ve XP.',
            ),
            accent: 'bg-terracotta-soft text-terracotta-deep border-terracotta/25',
          },
          {
            icon: Droplets,
            badge: pick('Wet + Dry Moisture Math', 'Yaş + Kuru Su Dengesi'),
            title: pick('Feline Hydration & Mixed Feeding', 'Kedi Su Dengesi & Karma Beslenme'),
            desc: pick(
              'Tracks daily water ml alongside wet-food moisture credit and RER×MER kcal/grams so indoor cats protect kidney wellness effortlessly.',
              'Günlük su hedefini yaş mama nem katkısı ve RER×MER kalori/gram hesabıyla birleştirerek kedi böbrek sağlığını destekler.',
            ),
            accent: 'bg-sage text-pine border-pine/20',
          },
          {
            icon: Moon,
            badge: pick('0–100% Freshness Score', '%0–100 Tazelik Skoru'),
            title: pick('Litter Box Freshness & Catnaps', 'Kum Kabı Tazeliği & Kedi Uykusu'),
            desc: pick(
              'Monitors visits and hours since your last scoop, cues gentle twice-daily refreshes, and tracks zoomies vs restorative catnaps.',
              'Son temizlikten bu yana ziyaret sayısını ve saatleri izler, günde iki kez temizlik hatırlatır ve kedi uyku/enerji ritmini takip eder.',
            ),
            accent: 'bg-amber-soft text-amber-deep border-amber-warm/35',
          },
          {
            icon: Syringe,
            badge: pick('FVRCP • FeLV • Rabies', 'Kedi Karma • Lösemi • Kuduz'),
            title: pick('Full Cat Vaccine & Parasite Dates', 'Tam Kedi Aşı & Parazit Tarihleri'),
            desc: pick(
              'Record exact administered dates, auto-calculate next annual boosters, add custom vet checkups, and surface alerts 14 days early.',
              'Uygulama tarihlerini kaydedin, sonraki tekrar tarihlerini otomatik hesaplayın, özel veteriner randevusu ekleyin ve 14 gün önceden uyarı alın.',
            ),
            accent: 'bg-parchment text-pine border-pine/15',
          },
        ]
      : [
          {
            icon: Footprints,
            badge: pick('Daily Minutes & km Goals', 'Günlük Dk & km Hedefi'),
            title: pick('Gamified Walk Goals & Reminders', 'Oyunlaştırılmış Yürüyüş Hedefleri'),
            desc: pick(
              'Joint-safe puppy strolls through high-energy adult trails—live walk timer, 7-day history charts, Daily Quests, XP levels & badges.',
              'Yavrular için eklem dostu kısa yürüyüşlerden yetişkin rotalarına: canlı sayaç, 7 günlük grafik, Günlük Görevler, XP ve rozetler.',
            ),
            accent: 'bg-terracotta-soft text-terracotta-deep border-terracotta/25',
          },
          {
            icon: Utensils,
            badge: pick('RER × MER + 10% Treat Cap', 'RER × MER + %10 Ödül Sınırı'),
            title: pick('Precision Nutrition & Hydration', 'Hassas Beslenme & Su Takibi'),
            desc: pick(
              'Calculates exact daily kcal, kibble/wet grams per meal, and ml water targets while tracking every bowl & treat logged across the family.',
              'Günlük kalori, öğün başı mama gramajı ve su hedefini hesaplar; ailece kaydedilen her öğünü ve ödül mamasını anlık takip eder.',
            ),
            accent: 'bg-amber-soft text-amber-deep border-amber-warm/35',
          },
          {
            icon: Activity,
            badge: pick('EMA Calibration 0.72×–1.35×', 'EMA Kalibrasyon 0.72×–1.35×'),
            title: pick('SweetSpot™ Potty & Landshark™ Naps', 'SweetSpot™ Tuvalet & Uyku Ritmi'),
            desc: pick(
              'Still the #1 deterministic potty engine: reacts to nap wakes (5m), water (15–20m), and meals while preventing witching-hour overtiredness.',
              'Hâlâ en akıllı deterministik tuvalet motoru: uyku uyanışı (5dk), su ve mama reflekslerine anında tepki verir, yorgunluk krizini önler.',
            ),
            accent: 'bg-sage text-pine border-pine/20',
          },
          {
            icon: Syringe,
            badge: pick('DHPP • Rabies • Parasites', 'Karma • Kuduz • Parazit'),
            title: pick('Full Vaccine & Preventive Dates', 'Tam Aşı & Parazit Tarih Takibi'),
            desc: pick(
              'Track administered dates, auto-computed next booster dates, clinic notes, monthly flea/tick/deworming cycles, and custom vet dates.',
              'Yapılan aşı tarihlerini, otomatik hesaplanan tekrar günlerini, klinik notlarını, aylık parazit döngülerini ve özel kontrolleri izleyin.',
            ),
            accent: 'bg-parchment text-pine border-pine/15',
          },
        ];

  const demoQuests = [
    {
      id: 'q1',
      emoji: '🦮',
      title: pick('Complete Morning Walk (20m)', 'Sabah Yürüyüşünü Tamamla (20dk)'),
      xp: 45,
    },
    {
      id: 'q2',
      emoji: '💧',
      title: pick('Hit 100% Daily Hydration Goal', 'Günlük %100 Su Hedefine Ulaş'),
      xp: 35,
    },
    {
      id: 'q3',
      emoji: '🍽️',
      title: pick('Log All Measured Meals Today', 'Bugünün Tüm Öğünlerini Kaydet'),
      xp: 30,
    },
    {
      id: 'q4',
      emoji: '✨',
      title: pick('Zero Accidents / Spotless Litter', 'Sıfır Kaza / Tertemiz Kum Kabı'),
      xp: 50,
    },
  ];

  const totalDemoXp = demoQuests
    .filter((q) => completedDemoQuests.includes(q.id))
    .reduce((sum, q) => sum + q.xp, 0);

  const faqs = [
    {
      q: pick(
        'Does PawPulse support both Dogs and Cats in the same app?',
        'PatiRitim aynı uygulamada hem Köpek hem Kedi destekliyor mu?',
      ),
      a: pick(
        `Yes! You can add multiple dogs AND cats under one household pack. With ${DOG_BREEDS.length} calibrated dog breeds and ${CAT_BREEDS.length} cat breeds (including Turkish Van, Turkish Angora, Domestic Shorthair/Tekir, British Shorthair, Scottish Fold & Maine Coon), every stat, walk/play goal, nutrition formula, litter/potty tracker, and vaccine schedule adapts automatically per pet.`,
        `Evet! Tek bir aile sürüsü altında birden fazla köpek VE kedi profili ekleyebilirsiniz. ${DOG_BREEDS.length} köpek ve ${CAT_BREEDS.length} kedi ırkıyla (Van Kedisi, Ankara Kedisi, Tekir, British Shorthair, Scottish Fold, Kangal dahil) tüm istatistikler, yürüyüş/oyun hedefleri, beslenme ve aşı takvimi her dostunuz için otomatik uyarlanır.`,
      ),
    },
    {
      q: pick(
        'How does the Native Apple Watch Companion App (watchOS) work?',
        'Yerel Apple Watch Uygulaması (watchOS) nasıl çalışıyor?',
      ),
      a: pick(
        'Our native SwiftUI watchOS target (PawPulseWatch) pairs directly with your iPhone via WatchConnectivity. Glance at live RPG Vitality Rings right on your wrist, start or finish a walk timer hands-free, log meals, water, potty, or litter cleanups in 1 tap, and see upcoming vaccine alerts without reaching for your pocket.',
        'Yerel SwiftUI watchOS uygulamamız (PawPulseWatch), WatchConnectivity üzerinden iPhone’unuzla anında senkronize olur. Bileğinizden canlı Canlılık Halkalarını görün, telefon çıkarmadan yürüyüş başlatın, tek dokunuşla mama/su/tuvalet/kum kaydedin ve yaklaşan aşı uyarılarını takip edin.',
      ),
    },
    {
      q: pick(
        'How does Vaccine & Preventive Date Tracking work?',
        'Aşı ve Parazit Tarih Takibi nasıl çalışıyor?',
      ),
      a: pick(
        'Every Dog preset (DHPP, Rabies, Bordetella, Lepto, Internal/External Parasite) and Cat preset (FVRCP, FeLV, Rabies, Parasite) tracks the exact administered date, auto-calculates the next booster date (which you can also customize), stores vet clinic & notes, and lets you add unlimited custom vaccines or vet checkups. Anything overdue or due within 14 days surfaces on Home & Apple Watch and exports straight into your Vet Care Passport.',
        'Tüm köpek (Karma, Kuduz, Bronşin, Parazit) ve kedi (Kedi Karma FVRCP, Lösemi FeLV, Kuduz, Parazit) aşıları için yapılan tarih kaydedilir, sonraki tekrar tarihi otomatik hesaplanır (ve düzenlenebilir), klinik/not eklenebilir ve sınırsız özel aşı/kontrol tarihi oluşturulabilir. Geciken veya 14 gün kalan tarihler Ana Ekranda ve Apple Watch’ta görünür.',
      ),
    },
    {
      q: pick(
        'How does PawPulse compute live stats & predictions with $0 cloud AI cost?',
        'PatiRitim hiçbir bulut yapay zekası kullanmadan canlı istatistikleri nasıl hesaplıyor?',
      ),
      a: pick(
        'Everything runs deterministically on your device in under 1 millisecond: species-aware RER × MER metabolic equations, breed energy & bladder curves, EMA personal calibration (0.72×–1.35×), litter freshness decay, and weighted vitality scoring—zero LLM servers, instant offline speed, and complete family privacy.',
        'Her şey cihazınızda 1 milisaniyenin altında deterministik matematikle çalışır: türe özel RER × MER metabolizma denklemleri, ırk enerji ve mesane eğrileri, EMA kişisel kalibrasyon, kum tazelik modeli ve ağırlıklı canlılık skoru—sıfır yapay zeka sunucusu, tam çevrimdışı hız ve gizlilik.',
      ),
    },
    {
      q: pick(
        'How do breeders, shelters, and vets use the Partner Card Studio?',
        'Üreticiler, barınaklar ve veterinerler Kart Stüdyosunu nasıl kullanıyor?',
      ),
      a: pick(
        'Completely free forever! Choose Dog or Cat, enter your kennel, cattery, shelter, or clinic details and referral code, and print A5 Welcome Cards with a real scannable SVG QR code gifting every adopting family 30 days free + a breed-specific first-72-hour care sheet.',
        'Sonsuza kadar ücretsiz! Köpek veya kedi seçin, kulübe/barınak/klinik adınızı ve özel kodunuzu girin; gerçek taranabilir SVG QR kodlu A5 Karşılama Kartlarını yazdırın. Her sahiplenen aileye 30 gün ücretsiz kullanım ve ilk 72 saat bakım rehberi hediye edin.',
      ),
    },
    {
      q: pick(
        'Is PawPulse a veterinary or medical diagnostic app?',
        'PatiRitim veterinerlik veya tıbbi teşhis uygulaması mıdır?',
      ),
      a: pick(
        'No. PawPulse provides educational daily routines, exercise gamification, and informational wellness tracking only and never replaces your licensed veterinarian. Always consult a vet for vaccine schedules, dosing, nutrition changes, or sudden illness.',
        'Hayır. PatiRitim yalnızca bilgilendirici bakım rutini, egzersiz takibi ve wellness rehberliği sunar; asla lisanslı bir veteriner hekimin yerini tutmaz. Aşı takvimi, beslenme değişikliği veya ani belirtilerde veterinerinize başvurun.',
      ),
    },
  ];

  return (
    <div>
      {/* =====================================================================
       * 1. HERO SECTION — All-in-One Dog & Cat Companion + Live Dual-Species Phone
       * =================================================================== */}
      <section className="relative overflow-hidden border-b border-pine/10 bg-editorial-dots">
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 md:pb-24 md:pt-14 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Editorial Pitch */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-pine/15 bg-paper px-3.5 py-1.5 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-terracotta animate-pulse" />
                <span className="text-[11px] font-bold uppercase tracking-widest text-pine">
                  {tc('web.hero.eyebrow')}
                </span>
              </div>

              <h1 className="font-serif text-4xl font-bold leading-[1.06] tracking-tight text-pine sm:text-5xl lg:text-[3.6rem]">
                {pick(
                  <>
                    The All-in-One Companion App for{' '}
                    <span className="italic text-terracotta">Every Dog &amp; Cat.</span>
                  </>,
                  <>
                    Her Köpek ve Kedi İçin{' '}
                    <span className="italic text-terracotta">Hepsi Bir Arada Bakım Dostu.</span>
                  </>,
                )}
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
                {tc('web.companion.heroSubtitle')}
              </p>

              {/* Feature Highlights Pill Strip */}
              <div className="flex flex-wrap gap-2 text-xs font-semibold text-pine">
                {[
                  { emoji: '📊', text: pick('Live RPG Pet Stats', 'Canlı Dost İstatistikleri') },
                  { emoji: '🦮', text: pick('Walk & Play Quests', 'Yürüyüş & Oyun Görevleri') },
                  { emoji: '🥣', text: pick('Nutrition & Hydration', 'Beslenme & Su Takibi') },
                  { emoji: '💉', text: pick('Vaccine Date Alerts', 'Aşı Tarih Takibi') },
                  { emoji: '⌚', text: pick('Apple Watch Sync', 'Apple Watch Uyumlu') },
                ].map((chip) => (
                  <span
                    key={chip.text}
                    className="inline-flex items-center gap-1.5 rounded-full border border-pine/10 bg-paper/90 px-3 py-1 shadow-sm"
                  >
                    <span>{chip.emoji}</span>
                    <span>{chip.text}</span>
                  </span>
                ))}
              </div>

              {/* Primary Action Row */}
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link to="/calculator" className="btn-terracotta">
                  <Calculator className="h-4 w-4" />
                  {tc('web.hero.ctaPrimary')}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/partners" className="btn-secondary">
                  <QrCode className="h-4 w-4 text-pine" />
                  {tc('web.hero.ctaSecondary')}
                </Link>
              </div>

              {/* App Store & Google Play Download Badges */}
              <div className="pt-1">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  {pick(
                    'Native iOS + Apple Watch (watchOS) • Cross-Platform Android & Web',
                    'Yerel iOS + Apple Watch (watchOS) • Android & Web',
                  )}
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStoreNotice(storeNotice === 'ios' ? null : 'ios')}
                    className="group flex items-center gap-3 rounded-2xl bg-pine px-4 py-2.5 text-left text-oatmeal shadow-tactile transition hover:bg-pine-deep"
                  >
                    <Smartphone className="h-6 w-6 text-amber-warm shrink-0" />
                    <div className="leading-tight">
                      <div className="text-[10px] uppercase tracking-wider text-sage">
                        {pick('iPhone + Apple Watch', 'iPhone + Apple Watch')}
                      </div>
                      <div className="text-sm font-bold">
                        {pick('App Store (iOS & watchOS)', 'App Store (iOS & watchOS)')}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStoreNotice(storeNotice === 'android' ? null : 'android')}
                    className="group flex items-center gap-3 rounded-2xl border border-pine/20 bg-paper px-4 py-2.5 text-left text-pine shadow-sm transition hover:border-pine/40 hover:bg-parchment/70"
                  >
                    <Smartphone className="h-6 w-6 text-terracotta shrink-0" />
                    <div className="leading-tight">
                      <div className="text-[10px] uppercase tracking-wider text-ink-subtle">
                        {pick('Get it on', 'Google Play’den')}
                      </div>
                      <div className="text-sm font-bold">
                        {pick('Google Play (Android)', 'Google Play (Android)')}
                      </div>
                    </div>
                  </button>
                </div>

                {storeNotice && (
                  <div className="mt-3 max-w-lg rounded-2xl border border-amber-warm/40 bg-amber-soft/80 px-4 py-3 text-xs text-pine flex items-center justify-between gap-3">
                    <span>
                      {storeNotice === 'ios'
                        ? pick(
                            'Native SwiftUI iOS + Dynamic Island + watchOS Companion (PawPulseWatch) is rolling out! Test the exact same @pawpulse/core companion engine in our live Blueprint Calculator.',
                            'Yerel SwiftUI iOS + Dinamik Ada + Apple Watch (PawPulseWatch) sürümü yayına hazırlanıyor! Birebir aynı @pawpulse/core motorunu hemen tarayıcıda deneyin.',
                          )
                        : pick(
                            'Android & Expo cross-platform release is rolling out alongside iOS! Generate your Dog or Cat Blueprint and 24-hour schedule right now.',
                            'Android sürümü iOS ile birlikte hazırlanıyor! Köpek veya kedi planınızı ve 24 saatlik programınızı şimdi oluşturun.',
                          )}
                    </span>
                    <Link
                      to="/calculator"
                      className="shrink-0 font-bold text-terracotta-deep underline"
                    >
                      {pick('Launch →', 'Başlat →')}
                    </Link>
                  </div>
                )}
              </div>

              {/* Editorial Proof Strip */}
              <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4">
                {[
                  {
                    value: `${BREEDS.length}`,
                    label: pick(
                      `${DOG_BREEDS.length} Dogs + ${CAT_BREEDS.length} Cats`,
                      `${DOG_BREEDS.length} Köpek + ${CAT_BREEDS.length} Kedi`,
                    ),
                  },
                  {
                    value: 'watchOS',
                    label: pick('Native Apple Watch', 'Apple Watch Eşlikçi'),
                  },
                  {
                    value: '0 AI',
                    label: pick('Cloud API Calls', 'Bulut AI Maliyeti'),
                  },
                  {
                    value: 'EN / TR',
                    label: pick('Native Bilingual', 'Tam Çift Dil'),
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-pine/10 bg-paper/90 px-3.5 py-3"
                  >
                    <div className="font-serif text-xl font-bold text-pine">{stat.value}</div>
                    <div className="text-[11px] font-medium text-ink-muted">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Interactive Live Dual-Species Phone + Watch */}
            <div className="lg:col-span-5">
              <HeroPhoneMockup />
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
       * 2. DUAL-SPECIES INTELLIGENCE — Built Specifically for Dogs AND Cats
       * =================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <span className="editorial-pill bg-terracotta-soft text-terracotta-deep">
              {pick('Dual-Species Deterministic Engine', 'Çift Tür Deterministik Motor')}
            </span>
            <h2 className="mt-4 font-serif text-3xl font-bold text-pine sm:text-4xl">
              {pick(
                'Not a Generic Tracker. Deeply Tailored for Dogs & Cats.',
                'Sıradan Bir Takipçi Değil. Köpekler ve Kediler İçin Özel Tasarlandı.',
              )}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink-muted">
              {pick(
                'Switch seamlessly between dogs and cats in one household pack. Every formula—from joint-safe puppy walks to feline wet-food moisture credit and litter freshness—adapts automatically.',
                'Tek bir aile sürüsünde hem köpekleriniz hem kedileriniz arasında geçiş yapın. Eklem dostu yürüyüşlerden kedi yaş mama nem dengesine ve kum tazeliğine kadar her denklem türe göre uyarlanır.',
              )}
            </p>
          </div>

          {/* Interactive Species Selector */}
          <div className="inline-flex self-start rounded-full border border-pine/15 bg-paper p-1 shadow-sm md:self-auto">
            <button
              type="button"
              onClick={() => setShowcaseSpecies('dog')}
              className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${
                showcaseSpecies === 'dog'
                  ? 'bg-pine text-oatmeal shadow-sm'
                  : 'text-ink-muted hover:text-pine'
              }`}
            >
              🐶 {pick(`Dogs (${DOG_BREEDS.length} Breeds)`, `Köpekler (${DOG_BREEDS.length} Irk)`)}
            </button>
            <button
              type="button"
              onClick={() => setShowcaseSpecies('cat')}
              className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${
                showcaseSpecies === 'cat'
                  ? 'bg-terracotta text-white shadow-sm'
                  : 'text-ink-muted hover:text-pine'
              }`}
            >
              🐱 {pick(`Cats (${CAT_BREEDS.length} Breeds)`, `Kediler (${CAT_BREEDS.length} Irk)`)}
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {speciesPillars.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`rounded-3xl border p-6 flex flex-col justify-between transition hover:-translate-y-0.5 ${item.accent}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-paper/80 shadow-sm">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-right">
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 font-serif text-xl font-bold text-ink">{item.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Highlight Banner for Turkish & Global Breeds */}
        <div className="mt-6 flex flex-col gap-3 rounded-3xl bg-pine p-5 sm:p-6 text-oatmeal sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-warm">
              {showcaseSpecies === 'cat'
                ? pick(
                    '26 Calibrated Cat Breeds — Including Turkish Van, Turkish Angora & Tekir',
                    '26 Kalibreli Kedi Irkı — Van Kedisi, Ankara Kedisi & Tekir Dahil',
                  )
                : pick(
                    '50 Calibrated Dog Breeds — Including Kangal, Golden, Frenchie & Rescue Mix',
                    '50 Kalibreli Köpek Irkı — Kangal, Golden, Frenchie & Melez Dahil',
                  )}
            </div>
            <p className="text-xs text-oatmeal/85">
              {pick(
                'Every breed ships with growth weight curves, exercise/play energy targets, coat care tips, and life-stage metabolic factors.',
                'Her ırk; büyüme kilo eğrileri, egzersiz/oyun enerji hedefleri, tüy bakımı ipuçları ve yaşam evresi metabolizma çarpanlarıyla gelir.',
              )}
            </p>
          </div>
          <Link
            to="/calculator"
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-amber-warm px-5 py-2.5 text-xs font-bold text-pine-deep transition hover:bg-oatmeal"
          >
            {pick('Explore Your Breed', 'Irkını Hesapla')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* =====================================================================
       * 3. FEATURE BENTO GRID — WatchOS, Quests, Nutrition/Vaccines, Pack & Audio
       * =================================================================== */}
      <section className="border-y border-pine/10 bg-parchment/55 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <span className="editorial-pill bg-sage text-pine">
                {pick('Complete Pet Care Ecosystem', 'Eksiksiz Evcil Hayvan Ekosistemi')}
              </span>
              <h2 className="mt-3 font-serif text-3xl font-bold text-pine sm:text-4xl">
                {pick(
                  'From Your Wrist to Your Living Room.',
                  'Bileğinizden Evinize Tek Bir Sakin Komuta Merkezi.',
                )}
              </h2>
            </div>
            <Link to="/report-card" className="btn-secondary self-start md:self-auto">
              <Award className="h-4 w-4 text-terracotta" />
              {pick('Try 9:16 Report Card Maker', '9:16 Karne Stüdyosunu Dene')}
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-12">
            {/* Bento 1: NATIVE APPLE WATCH COMPANION (watchOS) (Span 7) */}
            <div className="md:col-span-7 rounded-3xl bg-pine p-7 text-oatmeal shadow-editorial flex flex-col justify-between overflow-hidden relative">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-12 items-center">
                <div className="sm:col-span-7 space-y-3">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-pine-soft px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-warm">
                    <Watch className="h-3.5 w-3.5" />
                    {pick('Native Apple Watch (watchOS)', 'Yerel Apple Watch (watchOS)')}
                  </div>
                  <h3 className="font-serif text-2xl font-bold sm:text-3xl leading-tight">
                    {tc('web.companion.watchTitle')}
                  </h3>
                  <p className="text-sm leading-relaxed text-oatmeal/80">
                    {tc('web.companion.watchSubtitle')}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(
                      [
                        { id: 'stats', label: pick('Wrist Stats', 'Bilek İstatistik') },
                        { id: 'walk', label: pick('Walk Timer', 'Yürüyüş Sayacı') },
                        { id: 'log', label: pick('Quick Log', 'Hızlı Kayıt') },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setWatchTab(tab.id)}
                        className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                          watchTab === tab.id
                            ? 'bg-amber-warm text-pine-deep'
                            : 'bg-pine-soft text-sage hover:bg-oatmeal/15'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Interactive Apple Watch Hardware Mockup */}
                <div className="sm:col-span-5 flex justify-center">
                  <div className="relative w-[184px] rounded-[2.4rem] border-[5px] border-[#2C3430] bg-[#0B0F0D] p-3 shadow-phone ring-1 ring-white/15">
                    {/* Digital Crown visual */}
                    <div className="absolute -right-[9px] top-10 h-8 w-1.5 rounded-r bg-[#4A5550]" />
                    <div className="flex items-center justify-between text-[9px] font-bold text-sage/80 mb-2">
                      <span>🐾 {locale === 'tr' ? 'Tarçın' : 'Milo'}</span>
                      <span className="font-mono text-amber-warm">9:41</span>
                    </div>

                    {watchTab === 'stats' && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between rounded-2xl bg-white/5 px-2.5 py-2">
                          <div>
                            <div className="text-[9px] uppercase text-sage/70">
                              {pick('Vitality', 'Canlılık')}
                            </div>
                            <div className="font-mono text-xl font-bold text-amber-warm leading-none">
                              88%
                            </div>
                          </div>
                          <div className="text-right text-[10px] text-oatmeal">
                            <div>🦮 25/45m</div>
                            <div>💧 480ml</div>
                          </div>
                        </div>
                        <div className="rounded-xl bg-terracotta/25 border border-terracotta/40 px-2 py-1.5 text-[9.5px] font-semibold text-amber-warm">
                          💉 {pick('Rabies Booster • In 6d', 'Kuduz Aşısı • 6g kaldı')}
                        </div>
                      </div>
                    )}

                    {watchTab === 'walk' && (
                      <div className="space-y-2 text-center py-1">
                        <div className="text-[10px] font-bold text-sage uppercase">
                          {watchWalkRunning
                            ? pick('Walk Active', 'Yürüyüş Aktif')
                            : pick('Ready to Walk', 'Yürüyüşe Hazır')}
                        </div>
                        <div className="font-mono text-2xl font-bold text-amber-warm tabular-nums">
                          {watchWalkRunning ? '14:22' : '00:00'}
                        </div>
                        <div className="text-[10px] text-oatmeal/75">
                          {watchWalkRunning ? '1.1 km • 1,420 steps' : pick('Goal: 45m / 2.6 km', 'Hedef: 45dk / 2.6 km')}
                        </div>
                        <button
                          type="button"
                          onClick={() => setWatchWalkRunning((v) => !v)}
                          className={`w-full rounded-full py-1.5 text-[10.5px] font-bold transition ${
                            watchWalkRunning
                              ? 'bg-terracotta text-white'
                              : 'bg-amber-warm text-pine-deep'
                          }`}
                        >
                          {watchWalkRunning
                            ? pick('Finish & Sync', 'Bitir & Eşitle')
                            : pick('Start Walk', 'Yürüyüş Başlat')}
                        </button>
                      </div>
                    )}

                    {watchTab === 'log' && (
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { e: '💧', l: pick('Water', 'Su') },
                          { e: '🍖', l: pick('Meal', 'Mama') },
                          { e: '🐾', l: pick('Potty', 'Çiş') },
                          { e: '✨', l: pick('Litter', 'Kum') },
                        ].map((btn) => (
                          <div
                            key={btn.l}
                            className="rounded-xl bg-white/10 py-2 text-center text-[10px] font-bold text-oatmeal"
                          >
                            <div className="text-sm">{btn.e}</div>
                            <div>{btn.l}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-2.5 text-center text-[8.5px] font-semibold uppercase tracking-wider text-sage/60">
                      WatchConnectivity • Live
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bento 2: GAMIFIED WALK / PLAY GOALS & DAILY QUESTS (Span 5) */}
            <div className="md:col-span-5 editorial-card p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-soft px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-terracotta-deep">
                    <Trophy className="h-3.5 w-3.5" />
                    {pick('Daily Quests & XP', 'Günlük Görevler & XP')}
                  </span>
                  <span className="font-mono text-xs font-bold text-pine">+{totalDemoXp} XP</span>
                </div>
                <h3 className="mt-4 font-serif text-2xl font-bold text-pine">
                  {pick(
                    'Turn Daily Walks & Play Into Streaks You Want to Keep.',
                    'Günlük Yürüyüş ve Oyunları Keyifli Bir Seriye Dönüştürün.',
                  )}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {pick(
                    'Tap quests below to see how daily goals reward Companion XP, level up your Bond, and unlock 12 Dog & Cat badges.',
                    'Aşağıdaki görevlere dokunarak günlük hedeflerin nasıl XP, Bağ Seviyesi ve 12 özel rozet kazandırdığını deneyin.',
                  )}
                </p>
              </div>

              <div className="mt-5 space-y-2">
                {demoQuests.map((q) => {
                  const done = completedDemoQuests.includes(q.id);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => toggleDemoQuest(q.id)}
                      className={`w-full flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                        done
                          ? 'border-pine bg-sage/65 text-pine'
                          : 'border-pine/10 bg-oatmeal/75 text-ink hover:border-pine/30'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                            done ? 'bg-pine text-oatmeal' : 'border border-pine/30 bg-paper'
                          }`}
                        >
                          {done ? '✓' : ''}
                        </span>
                        <span className="truncate">
                          {q.emoji} {q.title}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-[10.5px] font-bold text-terracotta">
                        +{q.xp} XP
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bento 3: NUTRITION, HYDRATION & FULL VACCINE DATE TRACKER (Span 7) */}
            <div className="md:col-span-7 editorial-card p-7 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-sage-tint px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-pine">
                  <CalendarCheck2 className="h-3.5 w-3.5 text-terracotta" />
                  {pick('Nutrition, Hydration & Full Vaccine Dates', 'Beslenme, Su & Tam Aşı Tarihleri')}
                </div>
                <h3 className="mt-4 font-serif text-2xl font-bold text-pine">
                  {pick(
                    'Never Guess Portions or Miss a Vaccine Booster Date Again.',
                    'Ne Mama Porsiyonunu Tahmin Edin Ne de Aşı Tarihini Kaçırın.',
                  )}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {pick(
                    'Track exact administered dates, auto-computed next booster dates, custom vet checkups, monthly parasite cycles, RER×MER meal grams, and daily water ml—all exported in 1 tap to your Vet Care Passport.',
                    'Yapılan aşı tarihlerini, otomatik hesaplanan tekrar tarihlerini, özel veteriner kontrollerini, aylık parazit döngülerini, RER×MER mama gramajını ve günlük su miktarını tek yerden takip edin.',
                  )}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-oatmeal p-4 border border-pine/10 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-pine">💉 {pick('Vaccines', 'Aşı Tarihleri')}</span>
                    <span className="rounded-full bg-amber-soft px-2 py-0.5 text-[9.5px] font-bold text-amber-deep">
                      {pick('Due in 6d', '6g kaldı')}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-ink">
                    {pick('DHPP / FVRCP / Rabies', 'Karma / Kedi Karma / Kuduz')}
                  </div>
                  <p className="text-[10.5px] text-ink-muted">
                    {pick(
                      'Administered + next booster date + custom vet checkups.',
                      'Uygulama + sonraki tekrar tarihi + özel veteriner randevusu.',
                    )}
                  </p>
                </div>

                <div className="rounded-2xl bg-oatmeal p-4 border border-pine/10 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-pine">🥣 {pick('Nutrition', 'Beslenme')}</span>
                    <span className="font-mono text-[10px] font-bold text-terracotta">RER×MER</span>
                  </div>
                  <div className="text-[11px] font-semibold text-ink">
                    {pick('Dry, Wet & Mixed Grams', 'Kuru, Yaş & Karma Gramaj')}
                  </div>
                  <p className="text-[10.5px] text-ink-muted">
                    {pick(
                      'Live kcal logged vs remaining + 10% healthy treat budget.',
                      'Bugün alınan/kalan kcal + %10 sağlıklı ödül maması sınırı.',
                    )}
                  </p>
                </div>

                <div className="rounded-2xl bg-oatmeal p-4 border border-pine/10 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-pine">💧 {pick('Hydration', 'Su Dengesi')}</span>
                    <span className="font-mono text-[10px] font-bold text-pine">ml/kg</span>
                  </div>
                  <div className="text-[11px] font-semibold text-ink">
                    {pick('Daily Water ml Target', 'Günlük Su ml Hedefi')}
                  </div>
                  <p className="text-[10.5px] text-ink-muted">
                    {pick(
                      '1-tap bowl refills + automatic wet-food moisture credit for cats.',
                      'Tek dokunuşla su kaydı + kediler için yaş mama nem katkısı.',
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Bento 4: Built-In Acoustic Toolkit (Span 5) */}
            <div className="md:col-span-5 editorial-card p-7 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-deep">
                  <Volume2 className="h-3.5 w-3.5" />
                  {pick('On-Device Acoustic Toolkit', 'Cihaz İçi Ses Araçları')}
                </div>
                <h3 className="mt-4 font-serif text-2xl font-bold text-pine">
                  {pick(
                    'Clicker, Recall Chime & Soothing Pink Noise Built In.',
                    'Kliker, Kapı/Çağrı Zili ve Pembe Gürültü Dahili.',
                  )}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {pick(
                    'Mark training wins for dogs or cats in milliseconds, teach door/meal chimes, and calm crate or carrier stress with synthesized pink noise & heartbeat.',
                    'Hem köpek hem kedi eğitiminde başarıyı anında ödüllendirin, kapı/mama zili öğretin ve kafes/taşıma stresini pembe gürültüyle yatıştırın.',
                  )}
                </p>
              </div>

              <div className="mt-6 space-y-2.5">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playDemoClicker();
                      setClickerReps((c) => c + 1);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-pine px-4 py-2 text-xs font-bold text-oatmeal transition hover:bg-pine-deep active:scale-95"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-warm" />
                    {pick('Test Clicker', 'Klikeri Dene')}
                    {clickerReps > 0 && (
                      <span className="rounded-full bg-oatmeal/20 px-1.5 py-0.5 font-mono text-[10px]">
                        ×{clickerReps}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => playDemoPottyBell()}
                    className="inline-flex items-center gap-2 rounded-full border border-pine/20 bg-oatmeal px-4 py-2 text-xs font-bold text-pine transition hover:bg-sage/60 active:scale-95"
                  >
                    <Bell className="h-3.5 w-3.5 text-terracotta" />
                    {pick('Test Chime', 'Zili Dene')}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-ink-muted">
                  <span className="rounded-full bg-parchment px-2.5 py-1">
                    🌊 {pick('Pink Noise', 'Pembe Gürültü')}
                  </span>
                  <span className="rounded-full bg-parchment px-2.5 py-1">
                    💓 {pick('Heartbeat Pulse', 'Kalp Atışı')}
                  </span>
                  <span className="rounded-full bg-parchment px-2.5 py-1">
                    🦈 {pick('Landshark™ & Catnaps', 'Uyku & Enerji')}
                  </span>
                </div>
              </div>
            </div>

            {/* Bento 5: Family Pack Sync & Multi-Pet Handoff (Span 7) */}
            <div className="md:col-span-7 editorial-card p-7 flex flex-col justify-between">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-lg">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-sage px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-pine">
                    <Users className="h-3.5 w-3.5" />
                    {pick('Multi-Pet Family Pack Sync', 'Çoklu Dost & Aile Senkronizasyonu')}
                  </div>
                  <h3 className="mt-4 font-serif text-2xl font-bold text-pine">
                    {pick(
                      'End "Did You Feed the Cat?" & "Who Walked the Dog?"',
                      '"Kediye Mama Verdin mi?" & "Yürüyüşe Kim Çıktı?" Bitti.',
                    )}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {pick(
                      'Share a 6-character code with partners, family, or pet sitters. Every walk, meal, litter scoop, vaccine date, and "I’ve Got Her!" handoff syncs instantly.',
                      '6 haneli davet kodunu ailenizle veya bakıcınızla paylaşın. Her yürüyüş, öğün, kum temizliği, aşı tarihi ve devir anında senkronize olur.',
                    )}
                  </p>
                </div>

                <div className="rounded-2xl border border-dashed border-pine/30 bg-oatmeal px-4 py-2.5 text-center">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-ink-subtle">
                    {pick('Pack Code', 'Sürü Kodu')}
                  </div>
                  <div className="font-mono text-lg font-bold tracking-widest text-pine">PAW7K9</div>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-pine/10 bg-oatmeal/90 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-lg ${
                      handoffClaimed ? 'bg-pine text-oatmeal' : 'bg-terracotta-soft'
                    }`}
                  >
                    {handoffClaimed ? '🏃' : '🔔'}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-pine">
                      {handoffClaimed
                        ? pick(
                            'Alex is taking Milo for his evening walk',
                            'Ece şu an Tarçın ile akşam yürüyüşünde',
                          )
                        : pick(
                            'Evening walk & meal window open — who is on duty?',
                            'Akşam yürüyüşü & mama saati — görev kimde?',
                          )}
                    </div>
                    <div className="text-xs text-ink-muted">
                      {handoffClaimed
                        ? pick('Synced to iPhone + Apple Watch', 'iPhone + Apple Watch senkronize')
                        : pick(
                            'Tap to simulate instant household handoff',
                            'Anlık aile devrini test etmek için tıklayın',
                          )}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setHandoffClaimed((v) => !v)}
                  className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                    handoffClaimed
                      ? 'border border-pine/20 bg-paper text-pine hover:bg-parchment'
                      : 'bg-terracotta text-white hover:bg-terracotta-deep'
                  }`}
                >
                  {handoffClaimed ? pick('Release Handoff', 'Devri Bırak') : tc('handoff.claimCta')}
                </button>
              </div>
            </div>

            {/* Bento 6: Breeder & Shelter Partner Studio Spotlight (Span 5) */}
            <div className="md:col-span-5 rounded-3xl border border-amber-warm/35 bg-gradient-to-br from-amber-soft/75 via-paper to-sage-tint/70 p-7 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-pine border border-pine/10">
                  <Printer className="h-3.5 w-3.5 text-terracotta" />
                  {pick('Free for Breeders, Shelters & Vets', 'Üretici, Barınak & Veterinerlere Ücretsiz')}
                </div>
                <h3 className="mt-4 font-serif text-2xl font-bold text-pine">
                  {pick(
                    'Printable A5 Dog & Cat Welcome Card Studio',
                    'Yazdırılabilir A5 Köpek & Kedi Karşılama Kartı',
                  )}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {pick(
                    'Generate custom branded A5 cards for puppies or kittens with a real scannable QR code gifting adopting families 30 days free + a 72-hour care blueprint.',
                    'Köpek veya kedi sahiplenen her aileye 30 gün ücretsiz erişim ve ilk 72 saat bakım rehberi sunan QR kodlu A5 kartınızı 60 saniyede oluşturun.',
                  )}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-pine/15 bg-paper p-3.5 shadow-sm">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-terracotta">
                    {pick('Official Partner Card', 'Resmi Ortak Kartı')}
                  </div>
                  <div className="font-serif text-sm font-bold text-pine truncate">
                    {pick('Sunshine Goldens & Rescue', 'Pati Dostları Barınağı')}
                  </div>
                  <div className="mt-1 font-mono text-[11px] font-bold text-ink-muted">
                    CODE: SUNSHINE30
                  </div>
                </div>
                <div className="shrink-0 rounded-xl border border-pine/10 bg-white p-1">
                  <QrCodeSvg
                    value="https://pawpulse.app/welcome?code=SUNSHINE30"
                    size={54}
                    fgColor="#1E3A2F"
                    bgColor="#FFFFFF"
                  />
                </div>
              </div>

              <Link to="/partners" className="btn-primary mt-5 w-full">
                {pick('Open Free Card Studio', 'Ücretsiz Kart Stüdyosunu Aç')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
       * 4. TRANSPARENT PRICING SECTION
       * =================================================================== */}
      <section id="pricing" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="editorial-pill bg-sage text-pine">
            {pick('Honest, Pet-First Pricing', 'Şeffaf & Dost Odaklı Fiyatlandırma')}
          </span>
          <h2 className="mt-4 font-serif text-3xl font-bold text-pine sm:text-4xl">
            {pick(
              'One Subscription Covers Your Entire Pack—Dogs & Cats.',
              'Tek Paket Tüm Sürünüzü Kapsar—Hem Köpekler Hem Kediler.',
            )}
          </h2>
          <p className="mt-3 text-base text-ink-muted">
            {pick(
              'Zero ads, zero cloud AI fees, zero surprise bills. Start free forever or unlock Watch sync, multi-pet stats, and full health passports.',
              'Sıfır reklam, sıfır bulut AI ücreti. Sonsuza kadar ücretsiz başlayın veya Apple Watch, çoklu dost ve tam sağlık pasaportunu açın.',
            )}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Free Tier */}
          <div className="editorial-card p-7 flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-ink-subtle">
                {pick('Starter', 'Başlangıç')}
              </div>
              <h3 className="mt-2 font-serif text-2xl font-bold text-pine">
                {pick('Free Forever', 'Sonsuza Dek Ücretsiz')}
              </h3>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="font-serif text-4xl font-bold text-pine">$0</span>
                <span className="text-xs text-ink-muted">{pick('/ forever', '/ süresiz')}</span>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-ink-muted">
                {[
                  pick(
                    `${BREEDS.length} calibrated Dog & Cat breeds + 24h schedule`,
                    `${BREEDS.length} kalibreli Köpek & Kedi ırkı + 24 saatlik program`,
                  ),
                  pick(
                    '1-tap walk/play, meal, water, potty/litter & nap logs',
                    'Tek dokunuşla yürüyüş/oyun, mama, su, tuvalet/kum ve uyku kaydı',
                  ),
                  pick(
                    'Live Companion Vitality Score & Daily Quests',
                    'Canlı Dost Canlılık Skoru ve Günlük Görevler',
                  ),
                  pick(
                    '100% private on-device math, zero ads',
                    '%100 gizli cihaz içi matematik, sıfır reklam',
                  ),
                ].map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-pine" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link to="/calculator" className="btn-secondary mt-8 w-full">
              {pick('Try Free Companion Blueprint', 'Ücretsiz Planı Hesapla')}
            </Link>
          </div>

          {/* 3-Month Pass */}
          <div className="relative rounded-3xl border-2 border-terracotta bg-paper p-7 shadow-editorial flex flex-col justify-between">
            <span className="absolute -top-3.5 left-7 rounded-full bg-terracotta px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              {tc('paywall.planPuppy.badge')}
            </span>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-terracotta">
                {pick('Zero Renewal Stress', 'Yenileme Stresi Yok')}
              </div>
              <h3 className="mt-2 font-serif text-2xl font-bold text-pine">
                {tc('paywall.planPuppy.title')}
              </h3>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="font-serif text-4xl font-bold text-pine">$19.99</span>
                <span className="text-xs text-ink-muted">{tc('paywall.planPuppy.period')}</span>
              </div>
              <p className="mt-2 text-xs text-ink-muted">
                {pick(
                  'Ideal for the intense first 90 days with a new puppy or kitten.',
                  'Yeni sahiplenilen yavru köpek veya kediyle ilk 90 gün için ideal.',
                )}
              </p>
              <ul className="mt-6 space-y-3 text-sm text-ink">
                {[
                  tc('paywall.feature1'),
                  tc('paywall.feature2'),
                  tc('paywall.feature3'),
                  tc('paywall.feature4'),
                ].map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link to="/calculator" className="btn-terracotta mt-8 w-full">
              {pick('Preview Companion Plan', 'Planı İncele')}
            </Link>
          </div>

          {/* All-Stages Annual Pass */}
          <div className="relative rounded-3xl bg-pine p-7 text-oatmeal shadow-editorial flex flex-col justify-between">
            <span className="absolute -top-3.5 left-7 rounded-full bg-amber-warm px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-pine-deep">
              {tc('paywall.planAnnual.badge')}
            </span>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-warm">
                {pick('7-Day Free Trial Included', '7 Gün Ücretsiz Deneme Dahil')}
              </div>
              <h3 className="mt-2 font-serif text-2xl font-bold text-oatmeal">
                {tc('paywall.planAnnual.title')}
              </h3>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="font-serif text-4xl font-bold text-oatmeal">$39.99</span>
                <span className="text-xs text-sage">
                  {pick('/ year ($3.33/mo)', '/ yıl (ayda $3.33)')}
                </span>
              </div>
              <p className="mt-2 text-xs text-oatmeal/75">
                {pick(
                  'Includes unlimited Dogs & Cats, Apple Watch Companion, full Vaccine Date tracking & Vet Passport.',
                  'Sınırsız Köpek & Kedi, Apple Watch uygulaması, tam Aşı Tarih takibi ve Veteriner Pasaportu dahildir.',
                )}
              </p>
              <ul className="mt-6 space-y-3 text-sm text-oatmeal/90">
                {[
                  tc('paywall.feature1'),
                  tc('paywall.feature2'),
                  tc('paywall.feature3'),
                  tc('paywall.feature4'),
                  tc('paywall.feature5'),
                  pick(
                    'Native Apple Watch Companion (watchOS) + Unlimited Dogs & Cats',
                    'Yerel Apple Watch Uygulaması (watchOS) + Sınırsız Köpek & Kedi',
                  ),
                ].map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-warm" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link
              to="/calculator"
              className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-full bg-amber-warm px-6 py-3.5 text-sm font-bold text-pine-deep transition hover:bg-oatmeal"
            >
              {tc('paywall.ctaTrial')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Lifetime Breeder Partner Perks Strip */}
        <div className="mt-8 rounded-3xl border border-pine/15 bg-sage/45 p-6 sm:p-8 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-pine text-amber-warm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold text-pine">
                {pick(
                  'Lifetime Breeder, Shelter & Vet Partner Perks (Dogs & Cats)',
                  'Üretici, Barınak & Veterinerlere Ömür Boyu Ücretsiz Ortaklık',
                )}
              </h3>
              <p className="mt-1 max-w-2xl text-sm text-ink-muted">
                {pick(
                  'Ethical breeders, animal shelters, and vet clinics get free lifetime access to our A5 Welcome Card Studio—gifting every adopting dog or cat family 30 Days Free.',
                  'Etik üreticiler, hayvan barınakları ve veteriner klinikleri A5 Karşılama Kart Stüdyosunu ömür boyu ücretsiz kullanır—her aileye 30 gün ücretsiz erişim hediye eder.',
                )}
              </p>
            </div>
          </div>
          <Link to="/partners" className="btn-primary shrink-0">
            {pick('Create Partner Cards', 'Ortak Kartı Oluştur')}
          </Link>
        </div>

        <p className="mt-5 text-center text-xs text-ink-subtle max-w-3xl mx-auto">
          {tc('paywall.legalNote')}
        </p>
      </section>

      {/* =====================================================================
       * 5. FAQ ACCORDION
       * =================================================================== */}
      <section className="border-t border-pine/10 bg-paper/70 py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="editorial-pill bg-parchment text-pine">FAQ</span>
            <h2 className="mt-3 font-serif text-3xl font-bold text-pine sm:text-4xl">
              {pick('Frequently Asked Questions', 'Sıkça Sorulan Sorular')}
            </h2>
          </div>

          <div className="mt-10 divide-y divide-pine/10 rounded-3xl border border-pine/10 bg-paper shadow-card overflow-hidden">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition hover:bg-oatmeal/70"
                    aria-expanded={isOpen}
                  >
                    <span className="font-serif text-base font-bold text-pine sm:text-lg">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-ink-muted transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-terracotta' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm leading-relaxed text-ink-muted">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bottom Editorial CTA */}
          <div className="mt-12 rounded-3xl bg-pine p-8 text-center text-oatmeal shadow-editorial">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-warm">
              <Clock className="h-3.5 w-3.5" />
              {pick('Takes 15 Seconds — Zero Signup Required', '15 Saniye Sürer — Üyelik Gerekmez')}
            </div>
            <h3 className="mt-3 font-serif text-2xl font-bold sm:text-3xl">
              {pick(
                'Generate Your Dog or Cat’s Complete 24-Hour Companion Blueprint.',
                'Köpeğiniz veya Kediniz İçin 24 Saatlik Bakım Planını Şimdi Oluşturun.',
              )}
            </h3>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/calculator"
                className="inline-flex items-center gap-2 rounded-full bg-terracotta px-6 py-3.5 text-sm font-bold text-white shadow-tactile transition hover:bg-terracotta-deep"
              >
                <Calculator className="h-4 w-4" />
                {pick('Open Dog & Cat Blueprint Calculator', 'Köpek & Kedi Planlayıcıyı Aç')}
              </Link>
              <Link
                to="/report-card"
                className="inline-flex items-center gap-2 rounded-full border border-oatmeal/25 bg-pine-soft px-6 py-3.5 text-sm font-bold text-oatmeal transition hover:bg-oatmeal/15"
              >
                <HeartPulse className="h-4 w-4 text-amber-warm" />
                {pick('Make a 9:16 Pet Report Card', '9:16 Haftalık Karne Yap')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
