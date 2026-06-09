import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        news: {
          bg: "#0a0f1c",
          card: "#111827",
          border: "#1f2937",
          accent: "#3b82f6",
          danger: "#ef4444",
        },
      },
    },
  },
  plugins: [],
};
export default config;
