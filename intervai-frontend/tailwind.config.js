/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        /* ── Premium Design Tokens ── */
        "primary":    "#315A7D",   // Restrained cobalt
        "secondary":  "#64748B",   // Slate
        "accent":     "#315A7D",   // Cobalt
        "background": "#F5F7FA",
        "surface":    "#FFFFFF",
        "border-subtle": "rgba(15, 23, 42, 0.09)",
        "glass-bg":   "#FFFFFF",
        "glass-border": "rgba(15, 23, 42, 0.09)",
        "neural-glow": "rgba(49, 90, 125, 0.08)",

        /* ── Keeping existing primary for compatibility ── */
        "primary-dark": "#24445F",
      },
      backgroundImage: {
        "gradient-premium": "linear-gradient(135deg, #315A7D 0%, #315A7D 100%)",
        "gradient-ai": "linear-gradient(135deg, #315A7D 0%, #315A7D 100%)",
        "mesh-premium": "linear-gradient(135deg, #172A3B 0%, #203B53 100%)",
      },
      boxShadow: {
        "premium-sm": "0 1px 2px rgba(15,23,42,0.04)",
        "premium-md": "0 4px 16px rgba(15,23,42,0.05)",
        "premium-lg": "0 8px 24px rgba(15,23,42,0.06)",
        "glass": "0 1px 2px rgba(15,23,42,0.04)",
        "glass-lg": "0 8px 24px rgba(15,23,42,0.06)",
        "glow-primary": "0 1px 2px rgba(15,23,42,0.04)",
      },
      borderRadius: {
        "premium-sm": "8px",
        "premium-md": "16px",
        "premium-lg": "24px",
        "premium-xl": "32px",
        "spatial": "20px",
      },
      spacing: {
        "unit": "4px",
        "stack-sm": "8px",
        "stack-md": "16px",
        "stack-lg": "32px",
        "gutter": "24px",
        "section-gap": "128px",
      },
      fontFamily: {
        sans: ["IBM Plex Sans", "Inter", "system-ui", "sans-serif"],
        display: ["IBM Plex Sans", "Inter", "sans-serif"],
        mono: ["IBM Plex Mono", "JetBrains Mono", "monospace"],
      },
      transitionTimingFunction: {
        "premium": "cubic-bezier(0.22, 1, 0.36, 1)",
        "elastic": "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      transitionDuration: {
        "premium": "300ms",
      },
      animation: {
        "float": "float 6s ease-in-out infinite",
        "pulse-soft": "pulse-soft 3s ease-in-out infinite",
        "orb-rotate": "orb-rotate 20s linear infinite",
        "neural-pulse": "neural-pulse 4s ease-in-out infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: 1, transform: "scale(1)" },
          "50%": { opacity: 0.8, transform: "scale(0.98)" },
        },
        "orb-rotate": {
          from: { transform: "rotate(0deg)" },
          to: { transform: "rotate(360deg)" },
        },
        "neural-pulse": {
          "0%, 100%": { transform: "scale(1)", opacity: 0.3 },
          "50%": { transform: "scale(1.1)", opacity: 0.5 },
        },
      },
      backdropBlur: {
        xs: "2px",
        spatial: "20px",
      },
    },
  },
  plugins: [],
};
