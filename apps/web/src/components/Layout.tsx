import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { NON_MEDICAL_DISCLAIMER_EN, NON_MEDICAL_DISCLAIMER_TR } from '@pawpulse/core';
import { Award, Calculator, Globe, Menu, QrCode, ShieldCheck, X } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { BrandMark } from './BrandMark';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { locale, setLocale, brandName, tc, pick } = useLocale();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    {
      to: '/calculator',
      label: pick('Companion Calculator', 'Dost Planı Hesaplayıcı'),
      icon: Calculator,
    },
    {
      to: '/partners',
      label: pick('Partner Card Studio', 'Üretici & Barınak Stüdyosu'),
      icon: QrCode,
    },
    {
      to: '/report-card',
      label: pick('9:16 Report Card', '9:16 Karne Stüdyosu'),
      icon: Award,
    },
    {
      to: '/support',
      label: pick('Support', 'Destek'),
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-oatmeal text-ink">
      {/* Top Sticky Editorial Navigation */}
      <header className="no-print sticky top-0 z-40 border-b border-pine/10 bg-oatmeal/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 group focus:outline-none"
          >
            <BrandMark className="h-9 w-9 transition-transform duration-200 group-hover:scale-105" />
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-serif text-xl font-bold tracking-tight text-pine">
                  {brandName}
                </span>
                <span className="hidden sm:inline-block rounded-full bg-sage px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-pine">
                  {pick('Dogs & Cats', 'Köpek & Kedi')}
                </span>
              </div>
              <p className="hidden md:block text-[11px] text-ink-subtle">
                {pick('Stats, Walks, Nutrition, Vaccines & Apple Watch', 'İstatistik, Yürüyüş, Beslenme, Aşı & Apple Watch')}
              </p>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary Navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-pine text-oatmeal shadow-sm'
                      : 'text-ink-muted hover:bg-parchment hover:text-pine'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right Controls: EN / TR Pill Switcher + CTA + Mobile Trigger */}
          <div className="flex items-center gap-2.5">
            {/* Tactile Bilingual EN / TR Switcher */}
            <div
              role="group"
              aria-label={pick('Language Switcher', 'Dil Seçici')}
              className="inline-flex items-center rounded-full border border-pine/15 bg-paper p-0.5 shadow-sm"
            >
              <Globe className="ml-2 mr-1 h-3.5 w-3.5 text-ink-subtle hidden sm:block" />
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                  locale === 'en'
                    ? 'bg-pine text-oatmeal'
                    : 'text-ink-muted hover:text-pine'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale('tr')}
                className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                  locale === 'tr'
                    ? 'bg-terracotta text-white'
                    : 'text-ink-muted hover:text-pine'
                }`}
              >
                TR
              </button>
            </div>

            {location.pathname !== '/calculator' && (
              <Link
                to="/calculator"
                className="hidden sm:inline-flex items-center rounded-full bg-terracotta px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-terracotta-deep"
              >
                {pick('Free Calculator', 'Ücretsiz Hesapla')}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex lg:hidden items-center justify-center rounded-full border border-pine/15 bg-paper p-2 text-pine"
              aria-label={pick('Toggle navigation menu', 'Menüyü aç/kapat')}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-pine/10 bg-paper px-4 pb-5 pt-3 shadow-editorial">
            <div className="flex flex-col gap-1.5">
              <NavLink
                to="/"
                end
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-2xl px-4 py-3 text-sm font-semibold ${
                    isActive ? 'bg-pine text-oatmeal' : 'text-ink hover:bg-oatmeal'
                  }`
                }
              >
                {pick('Home', 'Ana Sayfa')}
              </NavLink>
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold ${
                        isActive ? 'bg-pine text-oatmeal' : 'text-ink hover:bg-oatmeal'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Editorial Deep Pine Footer */}
      <footer className="no-print mt-20 border-t border-pine/15 bg-pine text-oatmeal">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-5 space-y-4">
              <div className="flex items-center gap-3">
                <BrandMark className="h-10 w-10" inverted />
                <div>
                  <div className="font-serif text-2xl font-bold text-oatmeal">{brandName}</div>
                  <div className="text-xs text-sage">
                    {pick('PawPulse (EN) • PatiRitim (TR)', 'PatiRitim (TR) • PawPulse (EN)')}
                  </div>
                </div>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-oatmeal/80">
                {tc('web.hero.subtitle')}
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border border-sage/25 bg-pine-deep px-3.5 py-1.5 text-xs font-semibold text-sage">
                <span className="h-2 w-2 rounded-full bg-amber-warm" />
                {pick(
                  '100% On-Device Deterministic Math • Zero AI Cloud Tracking',
                  '%100 Cihaz İçi Deterministik Matematik • Sıfır Yapay Zeka Takibi',
                )}
              </div>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="font-sans text-xs font-bold uppercase tracking-widest text-amber-warm">
                {pick('Free Web Tools', 'Ücretsiz Web Araçları')}
              </h3>
              <ul className="space-y-2.5 text-sm text-oatmeal/85">
                <li>
                  <Link to="/calculator" className="hover:text-amber-warm transition">
                    {pick('Dog & Cat Companion Blueprint', 'Köpek & Kedi Dost Planı Hesaplayıcı')}
                  </Link>
                </li>
                <li>
                  <Link to="/partners" className="hover:text-amber-warm transition">
                    {pick('Breeder & Shelter Card Studio', 'Üretici & Barınak Kart Stüdyosu')}
                  </Link>
                </li>
                <li>
                  <Link to="/report-card" className="hover:text-amber-warm transition">
                    {pick('9:16 Pet Report Card Maker', '9:16 Haftalık Karne Oluşturucu')}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3">
              <h3 className="font-sans text-xs font-bold uppercase tracking-widest text-amber-warm">
                {pick('App Store & Legal', 'Uygulama & Yasal')}
              </h3>
              <ul className="space-y-2.5 text-sm text-oatmeal/85">
                <li>
                  <Link to="/privacy" className="hover:text-amber-warm transition">
                    {tc('web.legal.privacy')}
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-amber-warm transition">
                    {tc('web.legal.terms')}
                  </Link>
                </li>
                <li>
                  <Link to="/support" className="hover:text-amber-warm transition">
                    {tc('web.legal.support')}
                  </Link>
                </li>
                <li className="pt-1 text-xs text-oatmeal/70">
                  {pick('Contact:', 'İletişim:')}{' '}
                  <a
                    href="mailto:support@pawpulse.app"
                    className="underline decoration-amber-warm/60 hover:text-amber-warm"
                  >
                    support@pawpulse.app
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-oatmeal/15 pt-6 text-xs leading-relaxed text-oatmeal/65 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <p className="max-w-3xl">
              {locale === 'tr' ? NON_MEDICAL_DISCLAIMER_TR : NON_MEDICAL_DISCLAIMER_EN}
            </p>
            <p className="shrink-0 text-oatmeal/75">
              © {new Date().getFullYear()} {brandName}. {pick('All rights reserved.', 'Tüm hakları saklıdır.')}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
