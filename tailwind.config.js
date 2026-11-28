export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brown: { 900: '#2B1810', 800: '#3E2723', 700: '#5D4037', 200: '#D7C4B7' },
        cream: { 50: '#FFFBF2', 100: '#FFF8E7', 200: '#F6EBCF' },
        tea: { 500: '#E07B27', 600: '#C4651A' },
        leaf: { 500: '#4C8C4A', 600: '#3B7239' },
      },
      fontFamily: { display: ['Georgia', 'Cambria', 'serif'] },
    },
  },
  plugins: [],
};
