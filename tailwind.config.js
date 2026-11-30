/** @type {import('tailwindcss').Config} */
// Layout concept: "the desk". Cool grey desk surface, white paper sheets on it,
// one highlighter colour that marks what the hiring software matched.
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // neutrals biased slightly toward blue-grey (office paper, toner)
        ink: {
          50: "#f6f7f8",
          100: "#e2e5e8",
          200: "#cdd1d6",
          300: "#a9aeb6",
          400: "#7a808a",
          500: "#5b616b",
          600: "#424851",
          700: "#2b2f35",
          800: "#1f2227",
          900: "#141619",
        },
        paper: { DEFAULT: "#eceeea", 2: "#e3e6e1" }, // the desk
        sheet: "#ffffff",
        marker: { DEFAULT: "#ffe45c", soft: "#fff3a8", deep: "#e9c400" }, // highlighter
        ok: { DEFAULT: "#2f7d4f", soft: "#e3f1e8" },
        miss: { DEFAULT: "#b4412f", soft: "#f7e6e2" },
        // brand orange: logo and focus only
        accent: { DEFAULT: "#f97316", 50: "#fff7ed", 100: "#ffedd5", 200: "#fed7aa", 300: "#fdba74", 500: "#f97316", 600: "#ea580c", 700: "#c2410c" },
      },
      fontFamily: {
        display: ["Archivo", "IBM Plex Sans", "Arial", "sans-serif"],
        sans: ["IBM Plex Sans", "Arial", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
        cv: ["Arial", "Helvetica", "sans-serif"],
      },
      boxShadow: {
        sheet: "0 1px 0 rgba(20,22,25,0.04), 0 1px 3px rgba(20,22,25,0.06), 0 18px 40px -24px rgba(20,22,25,0.28)",
        card: "0 1px 2px rgba(20,22,25,0.05)",
        lift: "0 1px 0 rgba(20,22,25,0.04), 0 10px 30px -18px rgba(20,22,25,0.35)",
      },
      keyframes: {
        "fade-up": { "0%": { opacity: "0.001", transform: "translateY(8px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        swipe: { "0%": { backgroundSize: "0% 100%" }, "100%": { backgroundSize: "100% 100%" } },
      },
      animation: {
        "fade-up": "fade-up 400ms ease-out both",
        swipe: "swipe 700ms cubic-bezier(.6,.1,.2,1) both",
      },
    },
  },
  plugins: [],
};
