/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#0f5132',
          lightgreen: '#198754',
          rust: '#c0653a',
          cream: '#fdf8f3',
        },
      },
    },
  },
  plugins: [],
};