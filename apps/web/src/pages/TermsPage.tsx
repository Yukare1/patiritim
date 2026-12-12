import React from 'react';
import { Link } from 'react-router-dom';
import { NON_MEDICAL_DISCLAIMER_EN, NON_MEDICAL_DISCLAIMER_TR } from '@pawpulse/core';
import { AlertTriangle, FileText, Mail } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export const TermsPage: React.FC = () => {
  const { locale, brandName, pick } = useLocale();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <span className="editorial-pill bg-parchment text-pine">
          <FileText className="h-3.5 w-3.5" />
          {pick('Legal Agreement', 'Yasal Sözleşme')}
        </span>
        <h1 className="font-serif text-3xl font-bold text-pine sm:text-5xl">
          {pick('Terms of Service', 'Kullanım Koşulları')}
        </h1>
        <p className="text-sm text-ink-muted">
          {pick(
            `Last Updated: December 6, 2026  •  ${brandName} Mobile Apps & Web Services`,
            `Son Güncelleme: 6 Aralık 2026  •  ${brandName} Mobil Uygulamaları ve Web Hizmetleri`,
          )}
        </p>
      </div>

      {/* Prominent Non-Medical Disclaimer Callout */}
      <div className="mt-8 rounded-3xl border-2 border-terracotta/30 bg-terracotta-soft/55 p-6 flex items-start gap-4">
        <AlertTriangle className="h-6 w-6 shrink-0 text-terracotta mt-0.5" />
        <div>
          <h2 className="font-serif text-lg font-bold text-pine">
            {pick(
              'Important Non-Medical & Non-Veterinary Wellness Notice',
              'Önemli Tıbbi ve Veterinerlik Kapsamı Dışı Bilgilendirme',
            )}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink">
            {locale === 'tr' ? NON_MEDICAL_DISCLAIMER_TR : NON_MEDICAL_DISCLAIMER_EN}
          </p>
        </div>
      </div>

      <article className="mt-8 editorial-card p-7 sm:p-10 space-y-8 text-sm leading-relaxed text-ink-muted">
        <section className="space-y-2.5">
          <h2 className="font-serif text-xl font-bold text-pine">
            1. {pick('Acceptance of Terms', 'Koşulların Kabulü')}
          </h2>
          <p>
            {pick(
              `By downloading, accessing, or using the ${brandName} mobile application (iOS or Android), Lock Screen widgets, or web tools at pawpulse.app, you agree to these Terms of Service and our Privacy Policy. If you do not agree, please discontinue use.`,
              `${brandName} mobil uygulamasını (iOS veya Android), Kilit Ekranı widget’larını veya pawpulse.app web araçlarını indirerek, erişerek veya kullanarak bu Kullanım Koşullarını ve Gizlilik Politikamızı kabul etmiş olursunuz.`,
            )}
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-serif text-xl font-bold text-pine">
            2. {pick('Informational Routine Guidance Only', 'Yalnızca Bilgilendirici Rutin Rehberliği')}
          </h2>
          <p>
            {pick(
              'All potty prediction countdowns, Landshark™ nap estimates, 24-hour schedules, growth percentile charts, daily calorie/gram calculations, and vaccine timeline reminders are deterministic informational tools based on general canine breed averages. Every dog is an individual. Never delay veterinary care or override your licensed veterinarian’s advice based on app estimates.',
              'Tüm tuvalet tahmin sayaçları, uyku penceresi önerileri, 24 saatlik programlar, kilo büyüme bantları, kalori/gram hesaplamaları ve aşı takvimi hatırlatmaları genel köpek ırk ortalamalarına dayanan deterministik bilgilendirme araçlarıdır. Her köpek bireyseldir; veteriner bakımını asla ertelemeyin.',
            )}
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-serif text-xl font-bold text-pine">
            3. {pick('Subscriptions, Free Trials & Auto-Renewal', 'Abonelikler, Ücretsiz Deneme ve Otomatik Yenileme')}
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              {pick(
                'Plans Offered: Free Starter ($0), 3-Month Puppy Pass ($19.99 per 3-month term), and All-Stages Annual Pass ($39.99/year with an introductory 7-day free trial for eligible new subscribers). Local store pricing may vary by country and currency.',
                'Sunulan Planlar: Ücretsiz Başlangıç ($0), 3 Aylık Yavru Paketi ($19.99 / 3 aylık dönem) ve Yıllık Tüm Dönemler Paketi ($39.99/yıl, uygun yeni kullanıcılar için 7 gün ücretsiz deneme). Yerel mağaza fiyatları ülkeye ve para birimine göre değişiklik gösterebilir.',
              )}
            </li>
            <li>
              {pick(
                'Billing & Renewal: Payment is charged to your Apple ID or Google Play account upon confirmation of purchase (or at the end of a free trial). Auto-renewing subscriptions renew automatically unless canceled at least 24 hours before the end of the current billing period.',
                'Faturalandırma ve Yenileme: Ödeme, satın alma onayında (veya ücretsiz deneme bitiminde) Apple ID veya Google Play hesabınızdan tahsil edilir. Otomatik yenilenen abonelikler, dönem bitiminden en az 24 saat önce iptal edilmedikçe yenilenir.',
              )}
            </li>
            <li>
              {pick(
                'Cancellation & Refunds: You can manage or cancel your subscription anytime in your Apple App Store or Google Play account settings. Refunds are governed by Apple’s and Google’s respective store refund policies.',
                'İptal ve İadeler: Aboneliğinizi dilediğiniz zaman Apple App Store veya Google Play hesap ayarlarından yönetebilir veya iptal edebilirsiniz. İade talepleri ilgili uygulama mağazasının politikalarına tabidir.',
              )}
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-serif text-xl font-bold text-pine">
            4. {pick('Breeder, Shelter & Trainer Partner Studio License', 'Üretici, Barınak ve Eğitmen Kart Stüdyosu Lisansı')}
          </h2>
          <p>
            {pick(
              `We grant ethical dog breeders, registered animal shelters, rescue organizations, veterinarians, and certified dog trainers a free, revocable, non-exclusive license to generate, print, and distribute A5 Puppy Welcome Cards using our Partner Studio for puppy adoption folders. You agree to represent your organization truthfully and not misuse partner referral codes for spam or misleading claims.`,
              `Etik üreticilere, hayvan barınaklarına, kurtarma derneklerine, veterinerlere ve eğitmenlere; Ortak Stüdyomuzla oluşturulan A5 Yavru Karşılama Kartlarını yavru teslim dosyalarında ücretsiz basıp dağıtma lisansı tanıyoruz. Kurum bilgilerinizi doğru beyan etmeyi ve davet kodlarını spam amaçlı kullanmamayı kabul edersiniz.`,
            )}
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-serif text-xl font-bold text-pine">
            5. {pick('Household Pack Sync & User Responsibility', 'Aile Sürü Senkronizasyonu ve Kullanıcı Sorumluluğu')}
          </h2>
          <p>
            {pick(
              'You are responsible for keeping your 6-character Pack Invite Code confidential and sharing it only with household members or pet caregivers you trust. Anyone holding an active Pack Code can view and add care events for that household.',
              '6 haneli Sürü Davet Kodunuzun gizliliğinden ve yalnızca güvendiğiniz aile bireyleri veya bakıcılarla paylaşılmasından siz sorumlusunuz.',
            )}
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-serif text-xl font-bold text-pine">
            6. {pick('Intellectual Property & Limitation of Liability', 'Fikri Mülkiyet ve Sorumluluk Sınırı')}
          </h2>
          <p>
            {pick(
              `All ${brandName} trademarks, SweetSpot™ and Landshark™ naming, software code, breed datasets, and editorial designs are owned by ${brandName}. The service is provided "as is" without warranties of any kind. To the maximum extent permitted by applicable law, ${brandName} is not liable for indirect, incidental, or consequential damages (including property/carpet damage or veterinary expenses) arising from use of the app.`,
              `Tüm ${brandName} markaları, SweetSpot™ ve Landshark™ adlandırmaları, yazılım kodları ve tasarımlar ${brandName}’e aittir. Hizmet "olduğu gibi" sunulur; geçerli yasaların izin verdiği azami ölçüde dolaylı veya arızi zararlardan (halı/eşya hasarı veya veteriner masrafları dahil) sorumluluk kabul edilmez.`,
            )}
          </p>
        </section>

        <section className="space-y-2.5 border-t border-pine/10 pt-6">
          <h2 className="font-serif text-xl font-bold text-pine">
            7. {pick('Contact & Updates', 'İletişim ve Güncellemeler')}
          </h2>
          <p>
            {pick(
              'We may update these Terms periodically to reflect new features or legal requirements. Continued use after updates constitutes acceptance. Questions? Reach us anytime:',
              'Yeni özellikler veya yasal gereklilikler doğrultusunda bu Koşulları güncelleyebiliriz. Sorularınız için bize ulaşın:',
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
            <Link to="/privacy" className="text-xs font-bold text-terracotta-deep hover:underline">
              {pick('Read Privacy Policy →', 'Gizlilik Politikasını Oku →')}
            </Link>
          </div>
        </section>
      </article>
    </div>
  );
};
