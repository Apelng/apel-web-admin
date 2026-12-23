/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        // Apel green — used sparingly: focus rings, links, "live" states, selection.
        // Primary actions are ink (slate-900) to keep the UI calm and minimal.
        brand: {
          50:  '#EEF9F4',
          100: '#D5F0E4',
          200: '#AEE2CB',
          300: '#7BCFAE',
          400: '#43B88C',
          500: '#1AA37A',
          600: '#0E956B',
          700: '#0B7A58',
          800: '#0A6048',
          900: '#084D3A',
        },
      },
      letterSpacing: {
        tightest: '-0.03em',
      },
      keyframes: {
        'slide-up': { from: { opacity: '0', transform: 'translateY(6px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        'fade-in':  { from: { opacity: '0' },                                to: { opacity: '1' } },
        'scale-in': { from: { opacity: '0', transform: 'scale(0.97)' },      to: { opacity: '1', transform: 'scale(1)' } },
        'slide-in-left': { from: { transform: 'translateX(-100%)' },         to: { transform: 'translateX(0)' } },
      },
      animation: {
        'slide-up':      'slide-up 0.18s ease-out',
        'fade-in':       'fade-in 0.15s ease-out',
        'scale-in':      'scale-in 0.18s ease-out',
        'slide-in-left': 'slide-in-left 0.2s ease-out',
      },
      boxShadow: {
        card:  '0 1px 2px 0 rgb(15 23 42 / 0.04)',
        hover: '0 4px 16px -4px rgb(15 23 42 / 0.10)',
        modal: '0 24px 64px -16px rgb(15 23 42 / 0.30)',
      },
    },
  },
  plugins: [],
}
