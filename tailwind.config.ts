import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        desk: "#3b2515",
        paper: "#F4F1EA",
        chassis: "#E3DAC3",
        chassisDark: "#C7BC9F",
        chassisEdge: "#9E9275",
      },
      fontFamily: {
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "Liberation Mono",
          "Courier New",
          "monospace",
        ],
        hand: ["var(--font-caveat)", "Caveat", "cursive"],
        vt: ["var(--font-vt323)", "VT323", "ui-monospace", "monospace"],
      },
      keyframes: {
        fadeIn: {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        paperLift: {
          from: { opacity: "0", transform: "translateY(28px) scale(0.84) rotate(-6deg)" },
          to: { opacity: "1", transform: "translateY(0) scale(1) rotate(0deg)" },
        },
      },
      animation: {
        fadeIn: "fadeIn 220ms ease-out forwards",
        paperLift: "paperLift 420ms cubic-bezier(0.22, 1.15, 0.36, 1) forwards",
      },
    },
  },
  plugins: [],
};

export default config;
