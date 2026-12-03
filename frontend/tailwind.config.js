/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef6f1',
          100: '#d7ebdf',
          200: '#b0d6c1',
          300: '#80ba9c',
          400: '#4f9a78',
          500: '#2f7d5c',
          600: '#22634a',
          700: '#1b4f3b',
          800: '#163f30',
          900: '#123428',
          950: '#0a211a',
        },
        cream: {
          50: '#fbf9f3',
          100: '#f6f1e6',
          200: '#ece2cf',
          300: '#ded0b3',
        },
        ink: '#0f1d18',
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Bricolage Grotesque"', 'Manrope', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
