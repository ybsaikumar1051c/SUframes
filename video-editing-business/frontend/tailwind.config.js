/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#050404', 900: '#0b0a08', 800: '#14120e', 700: '#1d1a15', 600: '#29251d', 500: '#3a3429' },
        // Gold (primary)
        brand: { 100: '#fbf3dc', 200: '#f7e7b4', 300: '#f0d68a', 400: '#e4bf5f', 500: '#d4a53c', 600: '#b8862a', 700: '#8f6620', 800: '#6b4b18' },
        // Champagne / bronze (secondary)
        accent: { 200: '#f8eedb', 300: '#f3e3c3', 400: '#e8c99a', 500: '#c9935a', 600: '#a8743f', 700: '#7d5530' },
        glow: '#e4bf5f',
        // Remap cool hues used in a few places to the premium palette
        violet: { 300: '#f0d68a', 400: '#e4bf5f', 500: '#d4a53c', 600: '#b8862a' },
        purple: { 300: '#f0d68a', 400: '#e4bf5f', 500: '#d4a53c', 600: '#b8862a' },
        indigo: { 300: '#f3e3c3', 400: '#e8c99a', 500: '#c9935a', 600: '#a8743f' },
        fuchsia: { 300: '#f3e3c3', 400: '#e8c99a', 500: '#c9935a', 600: '#a8743f' },
        pink: { 300: '#f3e3c3', 400: '#e8c99a', 500: '#c9935a', 600: '#a8743f' },
        blue: { 300: '#e5e4e2', 400: '#cfcdc8', 500: '#a9a6a0', 600: '#85827c' },   // platinum
        cyan: { 300: '#f1c9a5', 400: '#e0a878', 500: '#c47f4a', 600: '#9c5f33' },   // copper
      },
      fontFamily: {
        sans: ['Outfit', 'system-ui', 'sans-serif'],
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(212, 165, 60, 0.45)',
        'glow-lg': '0 0 80px -20px rgba(212, 165, 60, 0.55)',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #f7e7b4 0%, #e4bf5f 30%, #c9962f 60%, #f0d68a 100%)',
      },
      keyframes: {
        'gradient-x': { '0%,100%': { backgroundPosition: '0% 50%' }, '50%': { backgroundPosition: '100% 50%' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-12px)' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        'gradient-x': 'gradient-x 8s ease infinite',
        float: 'float 6s ease-in-out infinite',
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
}
