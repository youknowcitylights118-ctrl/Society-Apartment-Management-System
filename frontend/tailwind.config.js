/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#FFF5F4',
          100: '#FFE8E5',
          200: '#FFD4CF',
          300: '#FFC4BC',
          400: '#FFBDAD',
          500: '#FFB5AB',
          600: '#E89A90',
          700: '#D48278',
          800: '#B86B62',
          900: '#8B4F48',
        },
      },
    },
  },
  plugins: [],
};
