/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        gerdau: {
          navy: '#0B2545',
          blue: '#134074',
          accent: '#EAB308',
        },
      },
    },
  },
  plugins: [],
}
