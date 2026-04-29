import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f3f6ff',
          100: '#e7edff',
          500: '#4f7cff',
          600: '#3865f2',
          700: '#2d4fcc'
        }
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(79, 124, 255, 0.35), 0 8px 24px rgba(0, 0, 0, 0.3)'
      }
    }
  },
  plugins: []
};

export default config;


