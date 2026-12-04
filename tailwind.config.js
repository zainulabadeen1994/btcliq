/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'] },
      colors: { up: '#22c55e', down: '#ef4444', accent: '#fbbf24' },
      boxShadow: {
        glow: '0 0 24px rgba(251,191,36,0.12)',
        'glow-green': '0 0 20px rgba(34,197,94,0.15)',
        'glow-red': '0 0 20px rgba(239,68,68,0.15)',
      },
    },
  },
  plugins: [],
};
