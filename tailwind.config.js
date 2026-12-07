/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        eon: {
          lime: '#8CC80A',
          blue: '#28A0DC',
          darkgreen: '#047650',
        },
      },
    },
  },
  plugins: [],
};
