const { resolveStudioDir } = require("./scripts/studio-assets.cjs");
const studioDir = resolveStudioDir().replaceAll("\\", "/");
module.exports = {
  content: [`${studioDir}/index.html`, `${studioDir}/studio.js`],
  theme: {
    extend: {
      colors: {
        white: "var(--pivocut-text)",
        black: "#000000",
        paper: "var(--pivocut-bg)",
        panel: "var(--pivocut-panel)",
        cream: "var(--pivocut-raised)",
        ink: "var(--pivocut-text)",
        acid: "var(--pivocut-accent)",
        muted: "var(--pivocut-muted)",
        line: "var(--pivocut-line)",
        slate: {
          200: "var(--pivocut-text)",
          300: "var(--pivocut-secondary)",
          400: "var(--pivocut-secondary)",
          500: "var(--pivocut-muted)",
          600: "var(--pivocut-muted)",
        },
      },
      fontFamily: {
        sans: ["system-ui", "sans-serif"],
        mono: ["ui-monospace", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
};
