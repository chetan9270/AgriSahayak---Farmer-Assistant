/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        agri: {
          50: "#f2f9f2",
          100: "#dff1df",
          200: "#c0e2c2",
          300: "#91cc96",
          400: "#5cad64",
          500: "#378f42",
          600: "#287332",
          700: "#225b2b",
          800: "#1e4925",
          900: "#1a3c20",
        },
        harvest: {
          50: "#fdf8ec",
          100: "#f9ecc8",
          500: "#d6921d",
          600: "#b87414",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
    },
  },
  plugins: [],
};
