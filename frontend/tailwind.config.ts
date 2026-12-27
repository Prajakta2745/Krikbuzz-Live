import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Midnight Stadium × Golden Scoreboard primary system
        stadium: {
          bg: "#101D32",
          secondary: "#172B45",
          card: "#213D59",
          elevated: "#274767",
          border: "#2E4E6E",
        },
        gold: {
          DEFAULT: "#F5B942",
          soft: "#F7C866",
          dim: "rgba(245, 185, 66, 0.16)",
        },
        mint: {
          DEFAULT: "#63D7C0",
          soft: "#7FE2CE",
          dim: "rgba(99, 215, 192, 0.14)",
        },
        cricket: {
          text: "#F4F5F7",
          muted: "#AABBD0",
          success: "#39C98A",
          error: "#F05D6D",
        },
        // Backwards-compatible aliases mapped harmoniously to the new palette
        neon: {
          green: "#39C98A",
          red: "#F05D6D",
          purple: "#63D7C0",
          text: "#F4F5F7",
          muted: "#AABBD0",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-rajdhani)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        "gold-glow": "0 0 24px -6px rgba(245, 185, 66, 0.45)",
        "mint-glow": "0 0 24px -6px rgba(99, 215, 192, 0.4)",
        "neon-green": "0 0 22px -6px rgba(57, 201, 138, 0.4)",
        "neon-red": "0 0 22px -6px rgba(240, 93, 109, 0.45)",
        "neon-purple": "0 0 24px -6px rgba(99, 215, 192, 0.42)",
        glass: "0 16px 42px -14px rgba(5, 12, 24, 0.65)",
      },
      keyframes: {
        "pulse-ring": {
          "0%": { transform: "scale(0.85)", opacity: "0.9" },
          "70%": { transform: "scale(1.8)", opacity: "0" },
          "100%": { transform: "scale(1.8)", opacity: "0" },
        },
      },
      animation: {
        "pulse-ring": "pulse-ring 1.7s cubic-bezier(0.215, 0.61, 0.355, 1) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
