import type { Config } from "tailwindcss";

// Chicken Hut brand — colours from the shop's own flyer.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        maroon: { DEFAULT: "#8A1C2B", deep: "#6A1420", soft: "#A8323F" },
        haldi: "#F2C12E",
        mirch: "#D9372D",
        cream: "#FBF3E6",
        blush: "#F7E3DD",
        page: "#F7F4EF",
        ink: "#2B1215",
        muted: "#7A6A66",
        fresh: "#1F7A45",
      },
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
        script: ["var(--font-script)", "cursive"],
      },
      transitionTimingFunction: { expo: "cubic-bezier(0.16, 1, 0.3, 1)" },
      keyframes: {
        marquee: { "0%": { transform: "translateX(0)" }, "100%": { transform: "translateX(-50%)" } },
      },
      animation: { marquee: "marquee 30s linear infinite" },
    },
  },
  plugins: [],
};
export default config;
