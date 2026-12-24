/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // Same colours as the dashboard.
      colors: {
        page: '#0f0f0f',
        surface: '#191919',
        raised: '#242424',
        ink: '#efefef',
        muted: '#9c9c9c',
        accent: '#6aa9ff',
        good: '#0aac23',
        warning: '#fbb315',
        critical: '#dc3c3d',
      },
    },
  },
};
