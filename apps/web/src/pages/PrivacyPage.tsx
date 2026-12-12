import React from 'react';
import { Link } from 'react-router-dom';
import { NON_MEDICAL_DISCLAIMER_EN, NON_MEDICAL_DISCLAIMER_TR } from '@pawpulse/core';
import { Database, Lock, Mail, ShieldCheck, Trash2 } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export const PrivacyPage: React.FC = () => {
  const { locale, brandName, pick } = useLocale();

  const highlights = [
    {
      icon: Lock,
      title: pick('Local-First On-Device Math', 'Önce Cihaz İçi Hesaplama'),
      desc: pick(
        'All SweetSpot™ potty countdowns, Landshark™ nap calculations, and EMA calibrations run 100% locally on your device—zero AI cloud APIs.',
        'Tüm SweetSpot™ tuvalet sayaçları, uyku hesapları ve EMA kalibrasyonları %100 cihazınızda çalışır—sıfır yapay zeka bulut çağrısı.',
      ),
    },
    {
      icon: ShieldCheck,
      title: pick('Zero Ad SDKs or Data Selling', 'Sıfır Reklam SDK’sı & Veri Satışı'),
      desc: pick(
        'No IDFA tracking, no Facebook Pixel, no third-party ad brokers, and we never sell or rent your personal or pet information.',
        'IDFA takibi yok, üçüncü parti reklam ağları yok; kişisel veya evcil hayvan verilerinizi asla satmayız ya da kiralamayız.',
      ),
    },
    {
      icon: Database,
      title: pick('Optional Encrypted Pack Sync', 'İsteğe Bağlı Şifreli Sürü Senkronu'),
      desc: pick(
        'Cloud sync only activates if you join or create a 6-character Household Pack Code—protected by TLS encryption and strict Row Level Security.',
        'Bulut senkronizasyonu yalnızca 6 haneli Aile Sürü Kodu oluşturduğunuzda aktif olur; TLS ve Satır Düzeyinde Güvenlik (RLS) ile korunur.',
      ),
    },
    {
      icon: Trash2,
      title: pick('Full Export & 1-Request Deletion', 'Tam Dışa Aktarım & Silme Hakkı'),
      desc: pick(
        'Export all your logs in open JSON format inside the app anytime, or request permanent deletion of optional synced data via email.',
        'Uygulama içinden tüm kayıtlarınızı JSON olarak dışa aktarabilir veya senkronize verilerinizin kalıcı silinmesini talep edebilirsiniz.',
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <span className="editorial-pill bg-sage text-pine">
          {pick('App Store & Google Play Privacy Policy', 'App Store & Google Play Gizlilik Politikası')}
        </span>
        <h1 className="font-serif text-3xl font-bold text-pine sm:text-5xl">
          {pick('Privacy Policy', 'Gizlilik Politikası')}
        </h1>
        <p className="text-sm text-ink-muted">
          {pick(
            `Effective Date: December 6, 2026  •  Applies to ${brandName} iOS, Android, Widgets, and Web Portal`,
            `Yürürlük Tarihi: 6 Aralık 2026  •  ${brandName} iOS, Android, Widget ve Web Portalı için geçerlidir`,
          )}
        </p>
      </div>

      {/* Plain-English Privacy Promise Grid */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {highlights.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="editorial-card p-5 flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-pine text-amber-warm">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-serif text-base font-bold text-pine">{item.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full Policy Body */}
      <article className="mt-10 editorial-card p-7 sm:p-10 space-y-8 text-sm leading-relaxed text-ink-muted">
        <section className="space-y-2.5">
          <h2 className="font-serif text-xl font-bold text-pine">
            1. {pick('Information Stored Locally on Your Device', 'Cihazınızda Yerel Olarak Saklanan Bilgiler')}
          </h2>
          <p>
            {pick(
              `${brandName} is architected local-first. Puppy profiles (name, breed, birth date, weight), potty/nap/meal/water logs, vaccine notes, and your personalized SweetSpot™ calibration multiplier are stored locally on your device. You can use core features and our entire web portal without creating an account.`,
              `${brandName} yerel öncelikli (local-first) mimariyle tasarlanmıştır. Yavru profilleri (ad, ırk, doğum tarihi, kilo), tuvalet/uyku/mama/su kayıtları, aşı notları ve kişisel SweetSpot™ kalibrasyon çarpanınız doğrudan cihazınızda saklanır. Hesap açmadan temel özellikleri ve web araçlarını kullanabilirsiniz.`,
            )}
          </p>
          <p>
            {pick(
              'Our web tools (Live SweetSpot™ Calculator, Breeder Welcome Card Studio, and 9:16 Report Card Maker) execute 100% inside your browser. Inputs you enter in the Card Studio or Report Card Maker are never uploaded to our servers.',
              'Web araçlarımız (Canlı Hesaplayıcı, Üretici Kart Stüdyosu ve 9:16 Karne Oluşturucu) %100 tarayıcınızda çalışır. Girdiğiniz bilgiler sunucularımıza gönderilmez.',
            )}
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-serif text-xl font-bold text-pine">
            2. {pick('Optional Cloud Sync (Household Pack Sync & iCloud/Supabase)', 'İsteğe Bağlı Bulut Senkronizasyonu (Aile Sürü Senkronu)')}
          </h2>
          <p>
            {pick(
              'If you opt into Household Pack Sync using a 6-character invite code, your household’s puppy profile, care event timestamps, handoff claims, weight entries, vaccine dates, and member display nicknames are synced via encrypted TLS connections using Supabase PostgreSQL with Row Level Security (RLS) policies restricting access strictly to members of your household.',
              '6 haneli davet koduyla Aile Sürü Senkronizasyonunu isteğe bağlı olarak etkinleştirirseniz; yavru profiliniz, bakım kayıtları, devir bildirimleri, kilo ve aşı tarihleri yalnızca ailenizin erişebildiği Satır Düzeyinde Güvenlik (RLS) politikalarına sahip şifreli Supabase veritabanında senkronize edilir.',
            )}
          </p>
          <p>
            {pick(
              'If you redeem a Breeder or Shelter Partner Code, we record only an anonymous attribution event linking the partner code to the subscription tier so partner shelters can receive their per-subscriber donation.',
              'Bir Üretici veya Barınak Ortak Kodu kullandığınızda, yalnızca barınak bağışlarının doğru hesaplanması amacıyla anonim bir yönlendirme kaydı tutulur.',
            )}
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-serif text-xl font-bold text-pine">
            3. {pick('Subscriptions & Billing Providers', 'Abonelikler ve Ödeme Sağlayıcıları')}
          </h2>
          <p>
            {pick(
              'All in-app purchases (3-Month Puppy Pass and All-Stages Annual Pass) are processed exclusively by Apple App Store or Google Play Store, with subscription entitlement validation via RevenueCat using an anonymous app user identifier. We never receive or store your payment card number, billing address, or bank details.',
              'Tüm uygulama içi satın alımlar (3 Aylık Yavru Paketi ve Yıllık Tüm Dönemler Paketi) münhasıran Apple App Store veya Google Play Store tarafından işlenir; abonelik doğrulaması anonim kullanıcı kimliğiyle RevenueCat üzerinden yapılır. Kart veya banka bilgilerinizi asla görmeyiz ve saklamayız.',
            )}
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-serif text-xl font-bold text-pine">
            4. {pick('Zero AI Cloud Processing & Privacy-Safe Diagnostics', 'Sıfır Yapay Zeka Bulut İşleme & Gizlilik Dostu Tanılama')}
          </h2>
          <p>
            {pick(
              `${brandName} does not transmit your pet data, photos, or household notes to third-party large language models (LLMs) or external AI APIs. Aggregate app reliability metrics (crash reports and anonymous feature counts) contain no personally identifiable information and never track you across other companies’ apps or websites.`,
              `${brandName}; evcil hayvan verilerinizi, fotoğraflarınızı veya notlarınızı üçüncü parti yapay zeka (LLM) servislerine göndermez. Toplu kararlılık ölçümleri (çökme raporları gibi) kişisel kimlik bilgisi içermez ve sizi diğer uygulamalarda takip etmez.`,
            )}
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-serif text-xl font-bold text-pine">
            5. {pick('Data Retention, Export & Deletion Rights (GDPR / CCPA / KVKK)', 'Veri Saklama, Dışa Aktarım ve Silme Hakları (KVKK / GDPR / CCPA)')}
          </h2>
          <p>
            {pick(
              'You remain in complete control of your data. Deleting the app removes all local-only data immediately. If you enabled Household Pack Sync, you may export your complete record in JSON format from Settings, leave a household, or email support@pawpulse.app with your 6-character Pack Code to request permanent server deletion (completed within 7 business days).',
              'Verilerinizin tam kontrolü sizdedir. Uygulamayı sildiğinizde tüm yerel veriler anında silinir. Aile Senkronizasyonu kullandıysanız Ayarlar’dan JSON dışa aktarımı yapabilir veya 6 haneli Sürü Kodunuzla support@pawpulse.app adresine yazarak sunucu kayıtlarınızın kalıcı olarak silinmesini (en geç 7 iş günü içinde) talep edebilirsiniz.',
            )}
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-serif text-xl font-bold text-pine">
            6. {pick('Children’s Privacy & Non-Medical Scope', 'Çocukların Gizliliği ve Tıbbi Olmayan Kapsam')}
          </h2>
          <p>
            {pick(
              `${brandName} is intended for general audiences and pet caregivers aged 13 and older and does not knowingly collect personal information from children under 13.`,
              `${brandName} 13 yaş ve üzeri evcil hayvan sahipleri için tasarlanmıştır ve 13 yaş altındaki çocuklardan bilerek kişisel veri toplamaz.`,
            )}
          </p>
          <div className="rounded-2xl border border-amber-warm/40 bg-amber-soft/65 p-4 text-xs font-medium text-pine">
            {locale === 'tr' ? NON_MEDICAL_DISCLAIMER_TR : NON_MEDICAL_DISCLAIMER_EN}
          </div>
        </section>

        <section className="space-y-2.5 border-t border-pine/10 pt-6">
          <h2 className="font-serif text-xl font-bold text-pine">
            7. {pick('Contact Us', 'İletişim')}
          </h2>
          <p>
            {pick(
              'For any privacy questions, GDPR/CCPA/KVKK requests, or data deletion inquiries, please contact our privacy team:',
              'Gizlilik soruları, KVKK/GDPR talepleri veya veri silme başvuruları için bizimle iletişime geçebilirsiniz:',
            )}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <a
              href="mailto:support@pawpulse.app"
              className="inline-flex items-center gap-2 font-semibold text-pine underline decoration-terracotta"
            >
              <Mail className="h-4 w-4 text-terracotta" />
              support@pawpulse.app
            </a>
            <Link to="/terms" className="text-xs font-bold text-terracotta-deep hover:underline">
              {pick('Read Terms of Service →', 'Kullanım Koşullarını Oku →')}
            </Link>
          </div>
        </section>
      </article>
    </div>
  );
};
