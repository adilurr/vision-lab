/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      // Theme tokens backed by CSS variables so light/dark mode switches cleanly.
      colors: {
        lab: {
          bg: "var(--lab-bg)",
          surface: "var(--lab-surface)",
          "surface-solid": "var(--lab-surface-solid)",
          border: "var(--lab-border)",
          text: "var(--lab-text)",
          muted: "var(--lab-muted)",
          cyan: "var(--lab-cyan)",
          "cyan-dim": "var(--lab-cyan-dim)",
          violet: "var(--lab-violet)",
          "violet-dim": "var(--lab-violet-dim)",
          success: "var(--lab-success)",
          danger: "var(--lab-danger)",
        },
      },
      // Space Grotesk for UI copy; JetBrains Mono for metrics, labels, and tags.
      fontFamily: {
        sans: ['"Space Grotesk"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      spacing: {
        panel: "1.25rem",
        section: "1.75rem",
        workbench: "72rem",
      },
      borderRadius: {
        panel: "1rem",
        control: "0.625rem",
        badge: "0.375rem",
      },
      boxShadow: {
        glass: "var(--lab-shadow)",
        "cyan-glow": "0 0 24px -6px rgba(34, 211, 238, 0.45)",
      },
    },
  },
  plugins: [],
};
