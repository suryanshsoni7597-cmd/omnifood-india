/** @type {import('tailwindcss').Config} */
// Omnifood palette (green #22c55e on deep navy), exposed as CSS variables
// (see src/index.css) so every utility adapts to dark (default) and light mode.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: v('brand-50'),   // soft tint background
          100: v('brand-100'), // tint border
          300: v('brand-300'),
          400: v('brand-400'), // accent text / icons
          500: v('brand-500'), // #22c55e primary
          600: v('brand-600'), // #16a34a hover
        },
        // Foreground colour: near-white in dark mode, navy in light mode.
        ink: v('ink'),
        surface: v('surface'),
        // Slate is remapped so muted text stays readable in both themes.
        slate: {
          200: v('slate-200'),
          300: v('slate-300'),
          400: v('slate-400'),
          500: v('slate-500'),
          600: v('slate-600'),
        },
        dark: {
          800: '#1e293b',
          900: '#0f172a',
          950: '#080e1a',
        },
      },
      fontFamily: {
        display: ['Poppins', 'system-ui', 'sans-serif'],
        body: ['Poppins', 'system-ui', 'sans-serif'],
        sans: ['Poppins', 'system-ui', 'sans-serif'],
      },
      borderColor: {
        DEFAULT: 'var(--border-card)',
      },
      keyframes: {
        floatY: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        spinSlow: { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        float: 'floatY 4s ease-in-out infinite',
        'float-slow': 'floatY 5s ease-in-out 0.8s infinite',
        'spin-slow': 'spinSlow 40s linear infinite',
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
};
