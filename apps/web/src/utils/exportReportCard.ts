import type { Locale, WeeklyReportCard } from '@pawpulse/core';

export type StoryThemeId = 'pine' | 'terracotta' | 'oatmeal' | 'midnight';

export interface StoryTheme {
  id: StoryThemeId;
  labelEN: string;
  labelTR: string;
  bgTop: string;
  bgBottom: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentText: string;
  pillBg: string;
  pillText: string;
}

export const STORY_THEMES: Record<StoryThemeId, StoryTheme> = {
  pine: {
    id: 'pine',
    labelEN: 'Deep Forest Pine',
    labelTR: 'Orman Çamı',
    bgTop: '#1E3A2F',
    bgBottom: '#11231C',
    cardBg: 'rgba(255, 253, 249, 0.09)',
    cardBorder: 'rgba(220, 231, 223, 0.22)',
    textPrimary: '#FAF6F0',
    textSecondary: '#C8DACF',
    accent: '#F2A93B',
    accentText: '#142820',
    pillBg: 'rgba(242, 169, 59, 0.18)',
    pillText: '#F7C978',
  },
  terracotta: {
    id: 'terracotta',
    labelEN: 'Terracotta Sunset',
    labelTR: 'Terakota Gün Batımı',
    bgTop: '#D9563B',
    bgBottom: '#8C2F1E',
    cardBg: 'rgba(255, 253, 249, 0.13)',
    cardBorder: 'rgba(255, 253, 249, 0.26)',
    textPrimary: '#FFFDF9',
    textSecondary: '#FDE6DF',
    accent: '#F2A93B',
    accentText: '#2A140C',
    pillBg: 'rgba(255, 253, 249, 0.2)',
    pillText: '#FFFDF9',
  },
  oatmeal: {
    id: 'oatmeal',
    labelEN: 'Warm Editorial Paper',
    labelTR: 'Sıcak Editoryal Kağıt',
    bgTop: '#FAF6F0',
    bgBottom: '#EFE5D6',
    cardBg: '#FFFDF9',
    cardBorder: 'rgba(30, 58, 47, 0.14)',
    textPrimary: '#1E3A2F',
    textSecondary: '#525B55',
    accent: '#E05A3F',
    accentText: '#FFFFFF',
    pillBg: '#DCE7DF',
    pillText: '#1E3A2F',
  },
  midnight: {
    id: 'midnight',
    labelEN: 'Midnight Companion',
    labelTR: 'Gece Teması',
    bgTop: '#171C1B',
    bgBottom: '#0D100F',
    cardBg: 'rgba(255, 255, 255, 0.07)',
    cardBorder: 'rgba(242, 169, 59, 0.28)',
    textPrimary: '#FAF6F0',
    textSecondary: '#B5C0B9',
    accent: '#E05A3F',
    accentText: '#FFFFFF',
    pillBg: 'rgba(224, 90, 63, 0.22)',
    pillText: '#FF9E8A',
  },
};

export interface ExportReportPayload {
  report: WeeklyReportCard;
  avatarEmoji: string;
  locale: Locale;
  theme: StoryTheme;
  currency: 'USD' | 'TRY';
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function buildReportKpis(payload: ExportReportPayload) {
  const { report, locale, currency } = payload;
  const isCat = report.species === 'cat';
  const savedValue =
    currency === 'TRY'
      ? `₺${report.carpetInsuranceSavedTry.toLocaleString('tr-TR')}`
      : `$${report.carpetInsuranceSavedUsd.toLocaleString('en-US')}`;

  if (isCat) {
    return [
      {
        label: locale === 'tr' ? 'CANLILIK SKORU' : 'VITALITY SCORE',
        value: `${report.averageVitalityScore}/100`,
        emoji: '⚡',
      },
      {
        label: locale === 'tr' ? 'HAFTALIK OYUN' : 'WEEKLY PLAY',
        value: `${report.totalActivityMinutes}m`,
        emoji: '🪶',
      },
      {
        label: locale === 'tr' ? 'KUM TEMİZLİĞİ' : 'LITTER SCOOPS',
        value: `${report.litterCleans}×`,
        emoji: '✨',
      },
      {
        label: locale === 'tr' ? 'ÖĞÜN & SU KAYDI' : 'MEALS & WATER',
        value: `${report.mealsLogged + report.waterLogsCount}`,
        emoji: '💧',
      },
    ];
  }

  return [
    {
      label: locale === 'tr' ? 'CANLILIK SKORU' : 'VITALITY SCORE',
      value: `${report.averageVitalityScore}/100`,
      emoji: '⚡',
    },
    {
      label: locale === 'tr' ? 'HAFTALIK YÜRÜYÜŞ' : 'WEEKLY WALKS',
      value: `${report.totalActivityMinutes}m`,
      emoji: '🦮',
    },
    {
      label: locale === 'tr' ? 'TEMİZ HALI SERİSİ' : 'CLEAN STREAK',
      value:
        locale === 'tr'
          ? `${report.cleanCarpetStreakDays} Gün`
          : `${report.cleanCarpetStreakDays} Days`,
      emoji: '🔥',
    },
    {
      label: locale === 'tr' ? 'HALI TASARRUFU' : 'CARPET SAVED',
      value: savedValue,
      emoji: '🛡️',
    },
  ];
}

/**
 * Pure HTML5 Canvas 1080×1920 (exact 9:16 TikTok / Instagram Story) PNG exporter.
 */
export function exportReportCardPng(payload: ExportReportPayload): void {
  const { report, avatarEmoji, locale, theme } = payload;
  const W = 1080;
  const H = 1920;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isCat = report.species === 'cat';
  const brand = locale === 'tr' ? 'PatiRitim' : 'PawPulse';
  const breedName = locale === 'tr' ? report.breedNameTR : report.breedNameEN;
  const rankName = locale === 'tr' ? report.rankBadge.nameTR : report.rankBadge.nameEN;
  const headline = locale === 'tr' ? report.headlineTR : report.headlineEN;
  const funFact = locale === 'tr' ? report.funFactTR : report.funFactEN;

  const grad = ctx.createLinearGradient(0, 0, W * 0.4, H);
  grad.addColorStop(0, theme.bgTop);
  grad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.arc(920, 260, 280, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(140, 1650, 320, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 56);
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 3;
  ctx.stroke();

  const topPillText = isCat
    ? locale === 'tr'
      ? 'HAFTALIK KEDİ KARNESİ'
      : 'WEEKLY CAT REPORT CARD'
    : locale === 'tr'
      ? 'HAFTALIK KÖPEK KARNESİ'
      : 'WEEKLY DOG REPORT CARD';
  ctx.font = '700 28px "Plus Jakarta Sans", -apple-system, sans-serif';
  const pillWidth = ctx.measureText(topPillText).width + 72;
  drawRoundedRect(ctx, (W - pillWidth) / 2, 118, pillWidth, 64, 32);
  ctx.fillStyle = theme.pillBg;
  ctx.fill();
  ctx.fillStyle = theme.pillText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(topPillText, W / 2, 150);

  ctx.beginPath();
  ctx.arc(W / 2, 310, 88, 0, Math.PI * 2);
  ctx.fillStyle = theme.cardBg;
  ctx.fill();
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.font = '88px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(avatarEmoji, W / 2, 316);

  ctx.font = '700 76px Fraunces, Georgia, serif';
  ctx.fillStyle = theme.textPrimary;
  ctx.fillText(report.petName, W / 2, 464);

  ctx.font = '600 32px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = theme.textSecondary;
  const subText =
    locale === 'tr'
      ? `${breedName} • ${report.ageInWeeks} Haftalık • Seviye ${report.companionLevel}`
      : `${breedName} • ${report.ageInWeeks} Weeks • Level ${report.companionLevel}`;
  ctx.fillText(subText, W / 2, 528);

  drawRoundedRect(ctx, 96, 594, W - 192, 236, 42);
  ctx.fillStyle = theme.cardBg;
  ctx.fill();
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(236, 712, 82, 0, Math.PI * 2);
  ctx.fillStyle = theme.accent;
  ctx.fill();
  ctx.font = '700 84px Fraunces, Georgia, serif';
  ctx.fillStyle = theme.accentText;
  ctx.textAlign = 'center';
  ctx.fillText(report.grade, 236, 718);

  ctx.textAlign = 'left';
  ctx.font = '700 24px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = theme.textSecondary;
  ctx.fillText(
    locale === 'tr' ? 'HAFTALIK DERECE & DOST RÜTBESİ' : 'WEEKLY GRADE & COMPANION RANK',
    360,
    662,
  );
  ctx.font = '700 46px Fraunces, Georgia, serif';
  ctx.fillStyle = theme.textPrimary;
  ctx.fillText(`${report.rankBadge.emoji} ${rankName}`, 360, 722);

  ctx.font = '600 26px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = theme.textSecondary;
  const secondLine = isCat
    ? locale === 'tr'
      ? `${report.totalActivityMinutes} dk oyun • ${report.litterCleans}× kum temizliği`
      : `${report.totalActivityMinutes}m play • ${report.litterCleans}× fresh litter`
    : locale === 'tr'
      ? `%${report.sniperAccuracyPercent} İsabet • ${report.totalWalkKm} km yürüyüş`
      : `${report.sniperAccuracyPercent}% Accuracy • ${report.totalWalkKm} km walked`;
  ctx.fillText(secondLine, 360, 778);

  const kpis = buildReportKpis(payload);
  const cardW = 426;
  const cardH = 228;
  const gap = 36;
  const startX = 96;
  const startY = 876;

  kpis.forEach((kpi, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = startX + col * (cardW + gap);
    const y = startY + row * (cardH + gap);

    drawRoundedRect(ctx, x, y, cardW, cardH, 36);
    ctx.fillStyle = theme.cardBg;
    ctx.fill();
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '700 22px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = theme.textSecondary;
    ctx.fillText(`${kpi.emoji}  ${kpi.label}`, x + 36, y + 62);

    ctx.font = '700 66px Fraunces, Georgia, serif';
    ctx.fillStyle = theme.textPrimary;
    ctx.fillText(kpi.value, x + 36, y + 150);
  });

  drawRoundedRect(ctx, 96, 1396, W - 192, 260, 40);
  ctx.fillStyle = theme.cardBg;
  ctx.fill();
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '700 36px Fraunces, Georgia, serif';
  ctx.fillStyle = theme.textPrimary;
  const headlineLines = wrapTextLines(ctx, `"${headline}"`, W - 280).slice(0, 2);
  headlineLines.forEach((line, i) => {
    ctx.fillText(line, W / 2, 1468 + i * 48);
  });

  ctx.font = '500 27px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = theme.textSecondary;
  const factLines = wrapTextLines(ctx, funFact, W - 280).slice(0, 2);
  factLines.forEach((line, i) => {
    ctx.fillText(line, W / 2, 1574 + i * 38);
  });

  ctx.textAlign = 'center';
  ctx.font = '700 34px Fraunces, Georgia, serif';
  ctx.fillStyle = theme.textPrimary;
  ctx.fillText(`🐾  ${brand}`, W / 2, 1756);

  ctx.font = '600 24px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = theme.textSecondary;
  const watermarkSub =
    locale === 'tr'
      ? 'Köpek & Kedi Bakım Dostu • pawpulse.app'
      : 'Dog & Cat Companion App • pawpulse.app';
  ctx.fillText(watermarkSub, W / 2, 1806);

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  const slug = report.petName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'pet';
  link.download = `${slug}-companion-report-card-9x16.png`;
  link.href = dataUrl;
  link.click();
}

/**
 * Pure 1080×1920 Vector SVG exporter.
 */
export function exportReportCardSvg(payload: ExportReportPayload): void {
  const { report, avatarEmoji, locale, theme } = payload;
  const isCat = report.species === 'cat';
  const brand = locale === 'tr' ? 'PatiRitim' : 'PawPulse';
  const breedName = locale === 'tr' ? report.breedNameTR : report.breedNameEN;
  const rankName = locale === 'tr' ? report.rankBadge.nameTR : report.rankBadge.nameEN;
  const headline = locale === 'tr' ? report.headlineTR : report.headlineEN;
  const kpis = buildReportKpis(payload);

  const topPill = isCat
    ? locale === 'tr'
      ? 'HAFTALIK KEDİ KARNESİ'
      : 'WEEKLY CAT REPORT CARD'
    : locale === 'tr'
      ? 'HAFTALIK KÖPEK KARNESİ'
      : 'WEEKLY DOG REPORT CARD';
  const sub =
    locale === 'tr'
      ? `${breedName} • ${report.ageInWeeks} Haftalık • Seviye ${report.companionLevel}`
      : `${breedName} • ${report.ageInWeeks} Weeks • Level ${report.companionLevel}`;

  const kpiSvg = kpis
    .map((kpi, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 96 + col * 462;
      const y = 876 + row * 264;
      return `
  <rect x="${x}" y="${y}" width="426" height="228" rx="36" fill="${theme.cardBg}" stroke="${theme.cardBorder}" stroke-width="2.5" />
  <text x="${x + 36}" y="${y + 66}" font-family="Plus Jakarta Sans, sans-serif" font-size="22" font-weight="700" fill="${theme.textSecondary}">${escapeXml(`${kpi.emoji} ${kpi.label}`)}</text>
  <text x="${x + 36}" y="${y + 156}" font-family="Fraunces, Georgia, serif" font-size="64" font-weight="700" fill="${theme.textPrimary}">${escapeXml(kpi.value)}</text>`;
    })
    .join('');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="${theme.bgTop}" />
      <stop offset="100%" stop-color="${theme.bgBottom}" />
    </linearGradient>
  </defs>
  <rect width="1080" height="1920" fill="url(#bg)" />
  <rect x="48" y="48" width="984" height="1824" rx="56" fill="none" stroke="${theme.cardBorder}" stroke-width="3" />
  <rect x="270" y="118" width="540" height="64" rx="32" fill="${theme.pillBg}" />
  <text x="540" y="159" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="26" font-weight="700" fill="${theme.pillText}">${escapeXml(topPill)}</text>

  <circle cx="540" cy="310" r="88" fill="${theme.cardBg}" stroke="${theme.cardBorder}" stroke-width="4" />
  <text x="540" y="340" text-anchor="middle" font-size="84">${escapeXml(avatarEmoji)}</text>

  <text x="540" y="476" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-size="76" font-weight="700" fill="${theme.textPrimary}">${escapeXml(report.petName)}</text>
  <text x="540" y="534" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="32" font-weight="600" fill="${theme.textSecondary}">${escapeXml(sub)}</text>

  <rect x="96" y="594" width="888" height="236" rx="42" fill="${theme.cardBg}" stroke="${theme.cardBorder}" stroke-width="2.5" />
  <circle cx="236" cy="712" r="82" fill="${theme.accent}" />
  <text x="236" y="738" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-size="82" font-weight="700" fill="${theme.accentText}">${escapeXml(report.grade)}</text>
  <text x="360" y="668" font-family="Plus Jakarta Sans, sans-serif" font-size="24" font-weight="700" fill="${theme.textSecondary}">${locale === 'tr' ? 'HAFTALIK DERECE &amp; RÜTBE' : 'WEEKLY GRADE &amp; COMPANION RANK'}</text>
  <text x="360" y="732" font-family="Fraunces, Georgia, serif" font-size="44" font-weight="700" fill="${theme.textPrimary}">${escapeXml(`${report.rankBadge.emoji} ${rankName}`)}</text>
  <text x="360" y="784" font-family="Plus Jakarta Sans, sans-serif" font-size="26" font-weight="600" fill="${theme.textSecondary}">${report.averageVitalityScore}/100 ${locale === 'tr' ? 'Canlılık Skoru' : 'Vitality Score'}</text>
  ${kpiSvg}

  <rect x="96" y="1410" width="888" height="210" rx="40" fill="${theme.cardBg}" stroke="${theme.cardBorder}" stroke-width="2.5" />
  <text x="540" y="1526" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-size="36" font-weight="700" fill="${theme.textPrimary}">${escapeXml(`"${headline}"`)}</text>

  <text x="540" y="1750" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-size="34" font-weight="700" fill="${theme.textPrimary}">🐾 ${escapeXml(brand)}</text>
  <text x="540" y="1800" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="24" font-weight="600" fill="${theme.textSecondary}">Dog &amp; Cat Companion • pawpulse.app</text>
</svg>`;

  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = report.petName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'pet';
  a.download = `${slug}-companion-report-card-9x16.svg`;
  a.href = url;
  a.click();
  URL.revokeObjectURL(url);
}
