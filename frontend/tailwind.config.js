/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  theme: {
    // We extend the theme to add all your custom variables from theme.css
    extend: {
      colors: {
        // These are your theme colors
        bg: "rgb(var(--bg) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        card: "rgb(var(--card) / <alpha-value>)",
        text: "rgb(var(--text) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        accent: "rgb(var(--accent) / <alpha-value>)",
        "accent-2": "rgb(var(--accent-2) / <alpha-value>)",
        border: "rgb(var(--border) / <alpha-value>)",
        highlight: "rgb(var(--highlight) / <alpha-value>)",
        "btn-text": "rgb(var(--btn-text) / <alpha-value>)",
        "logo-text-secondary":
          "rgb(var(--logo-text-secondary) / <alpha-value>)",
        "placeholder-text": "rgb(var(--placeholder-text) / <alpha-value>)",

        // Admin/Semantic colors
        "admin-accent": "rgb(var(--admin-accent) / <alpha-value>)",
        "admin-accent-2": "rgb(var(--admin-accent-2) / <alpha-value>)",
        "admin-btn-text": "rgb(var(--admin-btn-text) / <alpha-value>)",
        success: "rgb(var(--success) / <alpha-value>)",
        warning: "rgb(var(--warning) / <alpha-value>)",
        info: "rgb(var(--info) / <alpha-value>)",
        error: "rgb(var(--error) / <alpha-value>)",

        // Chart colors
        "chart-color-1": "rgb(var(--chart-color-1) / <alpha-value>)",
        "chart-color-2": "rgb(var(--chart-color-2) / <alpha-value>)",
        "chart-color-3": "rgb(var(--chart-color-3) / <alpha-value>)",
        "chart-color-4": "rgb(var(--chart-color-4) / <alpha-value>)",
        "chart-color-5": "rgb(var(--chart-color-5) / <alpha-value>)",
        "chart-grid": "rgb(var(--chart-grid) / <alpha-value>)",
      },
      fontFamily: {
        // Your theme fonts
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Playfair Display", "serif"],
      },
      boxShadow: {
        // Your theme shadow
        "luxury-lg": "var(--shadow-lg)",
      },
    },
  },
  plugins: [],
};
