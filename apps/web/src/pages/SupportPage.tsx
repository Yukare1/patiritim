import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  Copy,
  HelpCircle,
  KeyRound,
  Mail,
  MessageSquare,
  QrCode,
  RefreshCw,
  Send,
  Smartphone,
  Users,
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

type SupportCategory = 'billing' | 'sync' | 'partner' | 'bug' | 'privacy';

export const SupportPage: React.FC = () => {
  const { locale, brandName, tc, pick } = useLocale();

  const [category, setCategory] = useState<SupportCategory>('billing');
  const [email, setEmail] = useState('');
  const [platform, setPlatform] = useState<'iOS' | 'Android' | 'Web'>('iOS');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copiedTicket, setCopiedTicket] = useState(false);
  const [openGuide, setOpenGuide] = useState<number | null>(0);

  const quickGuides = [
    {
      icon: RefreshCw,
      title: pick('Restore Purchase or Cancel Subscription', 'Satın Alımı Geri Yükle veya Abonelik İptal Et'),
      body: pick(
        'Open Settings inside the app and tap "Restore Purchases" to sync your Apple ID or Google Play entitlement instantly. To manage or cancel auto-renewal, open iOS Settings → Apple ID → Subscriptions (or Google Play → Payments & Subscriptions).',
        'Uygulama içi Ayarlar bölümünden "Satın Alımları Geri Yükle" seçeneğine dokunun. Otomatik yenilemeyi yönetmek veya iptal etmek için iOS Ayarlar → Apple Kimliği → Abonelikler (veya Google Play → Abonelikler) menüsünü kullanın.',
      ),
    },
    {
      icon: Users,
      title: pick('Connect Family Members via 6-Char Pack Code', '6 Haneli Sürü Koduyla Aile Üyelerini Bağla'),
      body: pick(
        'In the Pack tab, copy your 6-character code (e.g. PAW7K9) and send it to your partner or dog walker. They open the Pack tab, paste the code, and tap Join Pack—syncing live potty timers and "I’ve Got Her!" handoffs.',
        'Sürü sekmesindeki 6 haneli davet kodunuzu (ör. PAW7K9) kopyalayıp eşinize veya bakıcınıza gönderin. Kodu girip "Sürüye Katıl" dediklerinde tüm tuvalet sayaçları ve devirler canlı senkronize olur.',
      ),
    },
    {
      icon: KeyRound,
      title: pick('Redeem a Breeder or Shelter 30-Day Gift Code', 'Üretici veya Barınak 30 Günlük Hediye Kodunu Kullan'),
      body: pick(
        'Scan the QR code printed on your A5 Welcome Card, or open Settings → Breeder or Shelter Partner Code inside the app and enter your code (e.g. SUNSHINE30) to apply your 30-day complimentary Puppy Pass perk.',
        'A5 Karşılama Kartındaki QR kodu okutun veya uygulama içinde Ayarlar → Üretici / Barınak Ortak Kodu alanına kodunuzu (ör. SUNSHINE30) girin.',
      ),
    },
    {
      icon: Smartphone,
      title: pick('Enable Lock Screen Live Activity & Dynamic Island (iOS)', 'Kilit Ekranı Canlı Etkinlik & Dinamik Ada Kurulumu (iOS)'),
      body: pick(
        'Requires iOS 16.2 or newer. Ensure iOS Settings → PawPulse → Live Activities is toggled ON and Notifications are allowed so Golden Window countdowns appear automatically on your Lock Screen.',
        'iOS 16.2 ve üzeri gerektirir. Altın Pencere sayaçlarının kilit ekranında görünmesi için iOS Ayarlar → PatiRitim → Canlı Etkinlikler ve Bildirimler izinlerinin açık olduğundan emin olun.',
      ),
    },
  ];

  const categoryLabels: Record<SupportCategory, string> = {
    billing: pick('Billing & Subscriptions', 'Fatura & Abonelikler'),
    sync: pick('Household Pack Sync', 'Aile Sürü Senkronu'),
    partner: pick('Breeder / Shelter Partnership', 'Üretici / Barınak Ortaklığı'),
    bug: pick('Bug Report / Feature Idea', 'Hata Bildirimi / Öneri'),
    privacy: pick('Privacy / Data Deletion Request', 'Gizlilik / Veri Silme Talebi'),
  };

  const formattedTicket = [
    `[${brandName} Support Ticket]`,
    `Topic: ${categoryLabels[category]}`,
    `Platform: ${platform}`,
    `Language: ${locale.toUpperCase()}`,
    `Reply-To: ${email.trim() || '(not provided)'}`,
    ``,
    message.trim(),
  ].join('\n');

  const mailtoHref = `mailto:support@pawpulse.app?subject=${encodeURIComponent(
    `[${brandName}] ${categoryLabels[category]} (${platform})`,
  )}&body=${encodeURIComponent(formattedTicket)}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  const handleCopyTicket = async () => {
    try {
      await navigator.clipboard.writeText(formattedTicket);
      setCopiedTicket(true);
      window.setTimeout(() => setCopiedTicket(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="max-w-3xl">
        <span className="editorial-pill bg-sage text-pine">
          <HelpCircle className="h-3.5 w-3.5" />
          {pick('Real Human Founder Support', 'Gerçek İnsan Kurucu Desteği')}
        </span>
        <h1 className="mt-3 font-serif text-3xl font-bold text-pine sm:text-5xl">
          {pick('Support & Help Center', 'Destek & Yardım Merkezi')}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted">
          {pick(
            'Stuck with a 3 AM potty routine, restoring a purchase, or setting up breeder welcome cards? We reply directly within 24–48 hours.',
            'Gece tuvalet rutini, abonelik geri yükleme veya üretici karşılama kartlarıyla ilgili desteğe mi ihtiyacınız var? 24–48 saat içinde doğrudan yanıtlıyoruz.',
          )}
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN: Quick Troubleshooting Guides + Direct Links */}
        <div className="lg:col-span-6 space-y-6">
          <div className="editorial-card overflow-hidden divide-y divide-pine/10">
            <div className="bg-parchment/60 px-6 py-4">
              <h2 className="font-serif text-xl font-bold text-pine">
                {pick('Quick Setup & Troubleshooting', 'Hızlı Kurulum & Çözüm Rehberi')}
              </h2>
            </div>
            {quickGuides.map((guide, idx) => {
              const Icon = guide.icon;
              const isOpen = openGuide === idx;
              return (
                <div key={guide.title}>
                  <button
                    type="button"
                    onClick={() => setOpenGuide(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-3 px-6 py-4 text-left transition hover:bg-oatmeal/75"
                    aria-expanded={isOpen}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0 text-terracotta" />
                      <span className="font-semibold text-sm text-pine">{guide.title}</span>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 pl-14 text-xs leading-relaxed text-ink-muted">
                      {guide.body}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Direct Contact & Breeder Card Callout */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="editorial-card p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-terracotta">
                <Mail className="h-4 w-4" />
                {pick('Direct Email', 'Doğrudan E-posta')}
              </div>
              <a
                href="mailto:support@pawpulse.app"
                className="block font-mono text-sm font-bold text-pine hover:underline"
              >
                support@pawpulse.app
              </a>
              <p className="text-xs text-ink-muted">
                {pick('Typical reply: 24–48 hours (EN & TR)', 'Ortalama yanıt: 24–48 saat (TR & EN)')}
              </p>
            </div>

            <Link
              to="/partners"
              className="editorial-card p-5 space-y-2 transition hover:-translate-y-0.5"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-pine">
                <QrCode className="h-4 w-4 text-terracotta" />
                {pick('Breeders & Shelters', 'Üreticiler & Barınaklar')}
              </div>
              <div className="font-serif text-base font-bold text-pine">
                {pick('Open Free Card Studio →', 'Ücretsiz Kart Stüdyosu →')}
              </div>
              <p className="text-xs text-ink-muted">
                {pick('Instant A5 cards + custom QR codes', 'Anında A5 kartlar + özel QR kodları')}
              </p>
            </Link>
          </div>
        </div>

        {/* RIGHT COLUMN: Support Ticket Composer */}
        <div className="lg:col-span-6">
          <div className="editorial-card p-6 sm:p-7">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-terracotta" />
              <h2 className="font-serif text-2xl font-bold text-pine">
                {pick('Send a Support Request', 'Destek Talebi Gönderin')}
              </h2>
            </div>
            <p className="mt-1.5 text-xs text-ink-muted">
              {pick(
                'Fill out the details below to launch a pre-formatted email ticket or copy it directly for your mail client.',
                'Aşağıdaki formu doldurarak hazır destek e-postanızı tek tıkla açabilir veya metni kopyalayabilirsiniz.',
              )}
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="support-topic"
                    className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
                  >
                    {pick('Topic', 'Konu')}
                  </label>
                  <select
                    id="support-topic"
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value as SupportCategory);
                      setSubmitted(false);
                    }}
                    className="input-editorial"
                  >
                    {(Object.keys(categoryLabels) as SupportCategory[]).map((key) => (
                      <option key={key} value={key}>
                        {categoryLabels[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="support-platform"
                    className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
                  >
                    {pick('Platform', 'Platform')}
                  </label>
                  <select
                    id="support-platform"
                    value={platform}
                    onChange={(e) => {
                      setPlatform(e.target.value as 'iOS' | 'Android' | 'Web');
                      setSubmitted(false);
                    }}
                    className="input-editorial"
                  >
                    <option value="iOS">iOS (iPhone / iPad)</option>
                    <option value="Android">Android</option>
                    <option value="Web">Web Portal (pawpulse.app)</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="support-email"
                  className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
                >
                  {pick('Your Email Address', 'E-posta Adresiniz')}
                </label>
                <input
                  id="support-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setSubmitted(false);
                  }}
                  placeholder="you@example.com"
                  className="input-editorial"
                />
              </div>

              <div>
                <label
                  htmlFor="support-message"
                  className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
                >
                  {pick('How can we help?', 'Size nasıl yardımcı olabiliriz?')}
                </label>
                <textarea
                  id="support-message"
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    setSubmitted(false);
                  }}
                  placeholder={pick(
                    'Include your puppy’s breed/age, Pack Code (if applicable), or any issue you ran into...',
                    'Yavrunuzun ırkını/yaşını, varsa Sürü Kodunuzu veya karşılaştığınız durumu kısaca yazın...',
                  )}
                  className="input-editorial resize-y"
                />
              </div>

              <button type="submit" className="btn-primary w-full">
                <Send className="h-4 w-4" />
                {pick('Prepare Support Ticket', 'Destek Talebini Hazırla')}
              </button>
            </form>

            {submitted && (
              <div className="mt-5 rounded-2xl border border-pine/20 bg-sage-tint p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-pine">
                  <Check className="h-4 w-4 text-terracotta" />
                  {pick(
                    'Your formatted support ticket is ready to send!',
                    'Destek talebiniz gönderime hazır!',
                  )}
                </div>
                <pre className="max-h-36 overflow-auto rounded-xl bg-paper p-3 font-mono text-[11px] text-ink whitespace-pre-wrap border border-pine/10">
                  {formattedTicket}
                </pre>
                <div className="flex flex-wrap gap-2">
                  <a href={mailtoHref} className="btn-terracotta py-2.5 text-xs">
                    <Mail className="h-3.5 w-3.5" />
                    {pick('Open in Mail App', 'E-posta Uygulamasında Aç')}
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyTicket}
                    className="btn-secondary py-2.5 text-xs"
                  >
                    {copiedTicket ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-pine" />
                        {tc('common.copied')}
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        {pick('Copy Ticket Text', 'Metni Kopyala')}
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
