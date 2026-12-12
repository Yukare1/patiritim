import React, { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowRight, Calculator, Check, Copy, Gift } from 'lucide-react';
import { LocaleProvider, useLocale } from './context/LocaleContext';
import { Layout } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { CalculatorPage } from './pages/CalculatorPage';
import { PartnersPage } from './pages/PartnersPage';
import { ReportCardPage } from './pages/ReportCardPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { SupportPage } from './pages/SupportPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
};

/**
 * Friendly QR-Code Landing Page for families scanning a Breeder / Shelter A5 Welcome Card
 * at `/welcome?code=SUNSHINE30&partner=sunshine-golden-retrievers`.
 */
const WelcomePartnerLanding: React.FC = () => {
  const { brandName, tc, pick } = useLocale();
  const [params] = useSearchParams();
  const [copied, setCopied] = useState(false);

  const code = (params.get('code') || 'PAW30').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14);
  const partnerSlug = params.get('partner') || '';
  const partnerLabel = partnerSlug
    ? partnerSlug
        .split('-')
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
    : pick('Your Breeder or Shelter Partner', 'Üretici veya Barınak Ortağınız');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="editorial-card p-8 sm:p-10 text-center space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-terracotta-soft text-terracotta">
          <Gift className="h-8 w-8" />
        </div>
        <div>
          <span className="editorial-pill bg-sage text-pine">
            {pick('Partner Gift Unlocked', 'Ortak Hediyesi Hazır')}
          </span>
          <h1 className="mt-3 font-serif text-3xl font-bold text-pine sm:text-4xl">
            {pick('30 Days Free Companion Pass', '30 Gün Ücretsiz Dost Paketi')}
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            {pick(
              `Courtesy of ${partnerLabel}. Enter this code inside the ${brandName} app under Settings → Partner Code.`,
              `${partnerLabel} hediyesidir. Bu kodu ${brandName} uygulamasında Ayarlar → Ortak Kodu bölümüne girin.`,
            )}
          </p>
        </div>

        <div className="mx-auto max-w-xs rounded-2xl border-2 border-dashed border-pine/25 bg-oatmeal p-4">
          <div className="text-[10px] font-bold uppercase tracking-widest text-ink-subtle">
            {pick('Your Partner Gift Code', 'Ortak Hediye Kodunuz')}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tracking-widest text-pine">{code}</div>
          <button
            type="button"
            onClick={handleCopy}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-pine px-4 py-1.5 text-xs font-bold text-oatmeal hover:bg-pine-deep"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-amber-warm" />
                {tc('common.copied')}
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                {pick('Copy Gift Code', 'Kodu Kopyala')}
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link to="/calculator" className="btn-terracotta">
            <Calculator className="h-4 w-4" />
            {pick('Build Your Dog & Cat Companion Blueprint', 'Köpek & Kedi Günlük Planını Oluştur')}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <LocaleProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Layout>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/calculator" element={<CalculatorPage />} />
            <Route path="/partners" element={<PartnersPage />} />
            <Route path="/report-card" element={<ReportCardPage />} />
            <Route path="/welcome" element={<WelcomePartnerLanding />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/support" element={<SupportPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </LocaleProvider>
  );
};

export default App;
