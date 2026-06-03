import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        parchment: {
          DEFAULT: '#F5E6D3',
          dark: '#E8D5B7',
          darker: '#D4B896',
        },
        gold: {
          DEFAULT: '#D4AF37',
          dark: '#B8960C',
          light: '#E8C84A',
        },
        brown: {
          DEFAULT: '#3D2B1F',
          mid: '#5C3A1E',
          light: '#7A4F2E',
        },
        crimson: {
          DEFAULT: '#8B1A1A',
          dark: '#6B1010',
          light: '#A52020',
        },
      },
      fontFamily: {
        display: ['"Cinzel Decorative"', '"Cinzel"', 'serif'],
        body: ['"Cinzel"', 'Georgia', 'serif'],
        sans: ['system-ui', 'sans-serif'],
      },
      boxShadow: {
        parchment: '0 4px 6px -1px rgba(61,43,31,0.2), 0 2px 4px -2px rgba(61,43,31,0.1)',
        gold: '0 0 0 2px #D4AF37, 0 4px 12px rgba(212,175,55,0.3)',
      },
      backgroundImage: {
        'parchment-texture': "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='400' height='400' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E\")",
      },
      animation: {
        'roll-shake': 'rollShake 0.5s ease-in-out',
        'bounce-in': 'bounceIn 0.4s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'pulse-gold': 'pulseGold 2s ease-in-out infinite',
      },
      keyframes: {
        rollShake: {
          '0%, 100%': { transform: 'rotate(0deg) scale(1)' },
          '25%': { transform: 'rotate(-10deg) scale(1.1)' },
          '75%': { transform: 'rotate(10deg) scale(1.1)' },
        },
        bounceIn: {
          '0%': { transform: 'scale(0.3)', opacity: '0' },
          '50%': { transform: 'scale(1.1)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        pulseGold: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(212,175,55,0.4)' },
          '50%': { boxShadow: '0 0 0 8px rgba(212,175,55,0)' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
