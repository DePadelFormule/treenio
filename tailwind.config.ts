import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Nivo Sparta huisstijl: rood / zwart / wit
        sparta: {
          DEFAULT: "#C8102E", // clubrood
          dark: "#8A0A1F", // donkerrood (hover/accent)
          black: "#111111",
        },
        // Luxe donkere basis voor de app-achtergrond en navigatie.
        navy: {
          DEFAULT: "#0e1526",
          900: "#0a0f1f", // diepste achtergrond (body)
          800: "#101a30", // nav-balk / zijbalk
          700: "#182645", // actief/hover binnen de nav
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
