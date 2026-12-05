/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        canvas: '#F4F6FA',
        brand: { DEFAULT: '#0B1B33', accent: '#1D4ED8' },
      },
      boxShadow: {
        card: '0 1px 2px rgb(15 23 42 / 0.05), 0 1px 3px rgb(15 23 42 / 0.04)',
        pop: '0 20px 40px -12px rgb(15 23 42 / 0.25)',
      },
      transitionDuration: { 150: '150ms' },
    },
  },
  plugins: [],
};
