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
        stadium: {
          bg: "#0F172A",
          secondary: "#111827",
          card: "#1E293B",
          border: "#334155",
        },
        neon: {
          green: "#22C55E",
          red: "#EF4444",
          purple: "#8B5CF6",
          text: "#F8FAFC",
          muted: "#94A3B8",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-rajdhani)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        "neon-green": "0 0 24px -4px rgba(34, 197, 94, 0.4)",
        "neon-red": "0 0 24px -4px rgba(239, 68, 68, 0.45)",
        "neon-purple": "0 0 28px -4px rgba(139, 92, 246, 0.5)",
        glass: "0 12px 40px -12px rgba(2, 6, 23, 0.75)",
      },
      keyframes: {
        "pulse-ring": {
          "0%": { transform: "scale(0.85)", opacity: "0.9" },
          "70%": { transform: "scale(1.8)", opacity: "0" },
          "100%": { transform: "scale(1.8)", opacity: "0" },
        },
      },
      animation: {
        "pulse-ring": "pulse-ring 1.6s cubic-bezier(0.215, 0.61, 0.355, 1) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
