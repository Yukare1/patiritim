/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        oatmeal: '#FAF6F0',
        parchment: '#F2EBE0',
        paper: '#FFFDF9',
        pine: {
          DEFAULT: '#1E3A2F',
          deep: '#142820',
          soft: '#2B4F40',
        },
        terracotta: {
          DEFAULT: '#E05A3F',
          deep: '#C3442A',
          soft: '#FCE8E3',
        },
        amber: {
          warm: '#F2A93B',
          deep: '#B87816',
          soft: '#FDF3DF',
        },
        sage: {
          DEFAULT: '#DCE7DF',
          deep: '#A5C0AE',
          tint: '#EDF3EE',
        },
        ink: {
          DEFAULT: '#1B1F1D',
          muted: '#525B55',
          subtle: '#7B847E',
        },
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', '"Times New Roman"', 'serif'],
        sans: [
          '"Plus Jakarta Sans"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        editorial:
          '0 1px 0 rgba(30, 58, 47, 0.08), 0 12px 32px -12px rgba(30, 58, 47, 0.14)',
        tactile: '0 2px 0 rgba(30, 58, 47, 0.14), 0 8px 20px -6px rgba(30, 58, 47, 0.12)',
        card: '0 1px 2px rgba(27, 31, 29, 0.05), 0 8px 24px -10px rgba(30, 58, 47, 0.1)',
        phone:
          '0 30px 70px -18px rgba(20, 40, 32, 0.42), 0 8px 24px -8px rgba(20, 40, 32, 0.2)',
      },
      borderRadius: {
        '2.5xl': '1.25rem',
        '4xl': '2rem',
      },
      keyframes: {
        pulseSoft: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.78', transform: 'scale(1.03)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        'pulse-soft': 'pulseSoft 2.8s ease-in-out infinite',
        'float-slow': 'floatSlow 5.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
