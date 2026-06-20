/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brandBg: "#070510",
        brandCard: "rgba(13, 10, 24, 0.55)",
        brandBorder: "rgba(124, 58, 237, 0.15)",
        purpleNeon: "#9333ea",
        indigoNeon: "#4f46e5",
        cyanNeon: "#06b6d4",
        textMuted: "#9ca3af"
      },
      boxShadow: {
        glow: "0 0 15px rgba(124, 58, 237, 0.4)",
        glowCyan: "0 0 15px rgba(6, 182, 212, 0.4)"
      }
    },
  },
  plugins: [],
}
