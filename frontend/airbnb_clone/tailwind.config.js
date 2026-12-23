/** @type {import('tailwindcss').Config} */

const withMT = require("@material-tailwind/react/utils/withMT");
 
module.exports = withMT({
  content: ["./index.html", "./src/**/*.{vue,js,ts,jsx,tsx}"],
  theme: {
    // Tonos más oscuros que los de Material Tailwind: los originales no llegan a 4,5:1 sobre blanco (WCAG AA).
    colors: {
      "blue-gray": { 400: "#546e7a", 500: "#546e7a" },
      gray: { 500: "#6e6e6e" },
      red: { 500: "#d32f2f" },
      pink: { 500: "#d81b60" },
      green: { 500: "#2e7d32" },
    },
    extend: {},
  },
  plugins: [],
});