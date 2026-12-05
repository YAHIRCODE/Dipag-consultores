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
        // Paleta categórica de gráficas, validada para daltonismo; el orden importa.
        // Panel.tsx usa los mismos valores en el SVG del pastel.
        chart: { 1: '#257de0', 2: '#f47230', 3: '#00b894', 4: '#f2a600', 5: '#ee7fac', otros: '#94a3b8' },
      },
      boxShadow: {
        card: '0 1px 2px rgb(15 23 42 / 0.05), 0 1px 3px rgb(15 23 42 / 0.04)',
        pop: '0 20px 40px -12px rgb(15 23 42 / 0.25)',
      },
      transitionDuration: { 150: '150ms' },
      transitionTimingFunction: {
        // ease-out fuerte para respuestas de la interfaz y curva de panel lateral
        'out-strong': 'cubic-bezier(0.23, 1, 0.32, 1)',
        drawer: 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' } },
        'dialog-in': { from: { opacity: '0', transform: 'scale(0.97)' } },
        'toast-in': { from: { opacity: '0', transform: 'translateY(8px)' } },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out',
        'dialog-in': 'dialog-in 200ms cubic-bezier(0.23, 1, 0.32, 1)',
        'toast-in': 'toast-in 300ms cubic-bezier(0.23, 1, 0.32, 1)',
      },
    },
  },
  plugins: [],
};
