import React, { useMemo } from 'react';
import QRCode from 'qrcode';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  className?: string;
  title?: string;
}

/**
 * Generates clean, 100% scannable ISO/IEC 18004 SVG QR path data completely
 * offline in the browser using `qrcode` — ZERO external image API calls.
 */
export function buildQrSvgMarkup(
  value: string,
  fgColor = '#1E3A2F',
  bgColor = '#FFFFFF',
  size = 240,
): string {
  const safeValue = value.trim() || 'https://pawpulse.app';
  const qr = QRCode.create(safeValue, { errorCorrectionLevel: 'M' });
  const count = qr.modules.size;
  const margin = 3;
  const viewBoxSize = count + margin * 2;

  const pathParts: string[] = [];
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.modules.get(row, col)) {
        const x = col + margin;
        const y = row + margin;
        pathParts.push(`M${x},${y}h1v1h-1z`);
      }
    }
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${viewBoxSize} ${viewBoxSize}" shape-rendering="crispEdges">`,
    `<rect width="${viewBoxSize}" height="${viewBoxSize}" fill="${bgColor}" />`,
    `<path d="${pathParts.join('')}" fill="${fgColor}" />`,
    `</svg>`,
  ].join('');
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({
  value,
  size = 148,
  fgColor = '#1E3A2F',
  bgColor = '#FFFDF9',
  className,
  title = 'Scannable QR Code',
}) => {
  const { viewBoxSize, pathData } = useMemo(() => {
    const safeValue = value.trim() || 'https://pawpulse.app';
    const qr = QRCode.create(safeValue, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const margin = 3;
    const parts: string[] = [];

    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.modules.get(row, col)) {
          parts.push(`M${col + margin},${row + margin}h1v1h-1z`);
        }
      }
    }

    return {
      viewBoxSize: count + margin * 2,
      pathData: parts.join(''),
    };
  }, [value]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={title}
      className={className}
    >
      <title>{title}</title>
      <rect width={viewBoxSize} height={viewBoxSize} fill={bgColor} />
      <path d={pathData} fill={fgColor} />
    </svg>
  );
};
