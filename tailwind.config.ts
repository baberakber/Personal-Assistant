import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "system-ui", "sans-serif"],
      },
      colors: {
        app: {
          background: "var(--background)",
          foreground: "var(--foreground)",
          card: "var(--card)",
          border: "var(--border)",
          muted: "var(--muted)",
          primary: "var(--primary)",
        },
      },
      borderRadius: {
        app: "var(--radius)",
        "app-sm": "var(--radius-sm)",
      },
      boxShadow: {
        app: "var(--shadow)",
        "app-sm": "var(--shadow-sm)",
        "app-md": "var(--shadow-md)",
        "app-lg": "var(--shadow-lg)",
      },
      transitionDuration: {
        app: "150ms",
      },
    },
  },
  plugins: [],
};
export default config;
