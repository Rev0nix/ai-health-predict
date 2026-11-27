/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          900: "#0B1F3A",
          800: "#0F2942",
          700: "#163A5F",
          600: "#1E4B78",
        },
        ice: {
          50: "#F6FAFD",
          100: "#EBF4FA",
          200: "#D6E8F5",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 3px rgba(15, 41, 66, 0.05), 0 8px 24px -8px rgba(15, 41, 66, 0.08)",
      },
    },
  },
  plugins: [],
};
