import React from 'react';

interface BrandMarkProps {
  className?: string;
  inverted?: boolean;
}

/**
 * Custom Warm Editorial PawPulse / PatiRitim geometric SVG emblem:
 * Soft rounded pine seal with a stylized paw + subtle heartbeat rhythm arc.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  className = 'h-9 w-9',
  inverted = false,
}) => {
  const bg = inverted ? '#FAF6F0' : '#1E3A2F';
  const main = inverted ? '#1E3A2F' : '#FAF6F0';
  const accent = '#E05A3F';

  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="44" height="44" rx="13" fill={bg} />
      {/* Three upper toe beans */}
      <ellipse cx="14.5" cy="15.5" rx="3.1" ry="3.8" transform="rotate(-14 14.5 15.5)" fill={main} />
      <ellipse cx="22" cy="12.6" rx="3.2" ry="4" fill={accent} />
      <ellipse cx="29.5" cy="15.5" rx="3.1" ry="3.8" transform="rotate(14 29.5 15.5)" fill={main} />
      {/* Main pad silhouette with subtle pulse notch */}
      <path
        d="M12.8 26.2C12.8 21.8 16.9 18.6 22 18.6C27.1 18.6 31.2 21.8 31.2 26.2C31.2 29.9 28.1 32.4 24.4 31.8C22.9 31.5 21.1 31.5 19.6 31.8C15.9 32.4 12.8 29.9 12.8 26.2Z"
        fill={main}
      />
      {/* Rhythm pulse wave carved inside the pad */}
      <path
        d="M15.8 26.1H18.9L20.6 22.9L23.2 28.8L25.1 25.1H28.3"
        stroke={bg}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
