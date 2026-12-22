/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        /* ── Premium Design Tokens ── */
        "primary":    "#4F46E5",   // Indigo
        "secondary":  "#06B6D4",   // Cyan
        "accent":     "#8B5CF6",   // Violet
        "background": "#FFFFFF",
        "surface":    "#FAFAFA",
        "border-subtle": "rgba(0, 0, 0, 0.04)",
        "glass-bg":   "rgba(255, 255, 255, 0.7)",
        "glass-border": "rgba(255, 255, 255, 0.6)",
        "neural-glow": "rgba(79, 70, 229, 0.15)",

        /* ── Keeping existing primary for compatibility ── */
        "primary-dark": "#3730A3",
      },
      backgroundImage: {
        "gradient-premium": "linear-gradient(135deg, #4F46E5 0%, #06B6D4 100%)",
        "gradient-ai": "linear-gradient(135deg, #8B5CF6 0%, #4F46E5 100%)",
        "mesh-premium": "radial-gradient(at 40% 20%, hsla(240,100%,85%,0.5) 0px, transparent 50%), radial-gradient(at 80% 0%, hsla(189,100%,85%,0.4) 0px, transparent 50%), radial-gradient(at 0% 50%, hsla(255,100%,90%,0.4) 0px, transparent 50%)",
      },
      boxShadow: {
        "premium-sm": "0 2px 4px rgba(0,0,0,0.02), 0 1px 0 rgba(0,0,0,0.02)",
        "premium-md": "0 4px 20px rgba(0,0,0,0.04), 0 0 0 1px rgba(0,0,0,0.02)",
        "premium-lg": "0 20px 40px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.02)",
        "glass": "0 8px 32px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.8)",
        "glass-lg": "0 32px 64px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.9)",
        "glow-primary": "0 0 20px rgba(79,70,229,0.3), 0 0 40px rgba(79,70,229,0.1)",
      },
      borderRadius: {
        "premium-sm": "8px",
        "premium-md": "16px",
        "premium-lg": "24px",
        "premium-xl": "32px",
        "spatial": "48px",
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
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Outfit", "Inter", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      transitionTimingFunction: {
        "premium": "cubic-bezier(0.65, 0, 0.35, 1)",
        "elastic": "cubic-bezier(0.68, -0.6, 0.32, 1.6)",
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
