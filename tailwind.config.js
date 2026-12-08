/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#0b0b0c',
          800: '#17171a',
          700: '#26262b',
          600: '#3a3a41',
        },
        bone: {
          DEFAULT: '#f6f4ef',
          50: '#fbfaf7',
          100: '#f6f4ef',
          200: '#ebe8e0',
          300: '#dcd8cc',
        },
        brass: {
          DEFAULT: '#b4894a',
          600: '#9a7339',
          100: '#f1e6d3',
        },
      },
      fontFamily: {
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        rise: { '0%': { opacity: 0, transform: 'translateY(8px)' }, '100%': { opacity: 1, transform: 'none' } },
      },
      animation: { rise: 'rise .35s ease-out both' },
    },
  },
  plugins: [],
}
