// Pivocut's default 1080 × 1920 ASS settings, in RGB. Studio calls gold Titanium.
const montserrat = { font: "Montserrat", bold: true, base: "#ffffff", edge: "#000000", margin: 520, shadow: 1 };
export const presets = {
  gold: { ...montserrat, label: "Titanium / Gold", size: 62, highlight: "#e5c07b", outline: 5, limit: 4, upper: true },
  hormozi: { ...montserrat, label: "Hormozi", size: 68, highlight: "#ffd93d", outline: 7, limit: 3, upper: true, shadow: 0 },
  clean: { ...montserrat, label: "Clean", font: "Arial", size: 46, bold: false, highlight: "#ffd250", edge: "#101010", outline: 3, margin: 560, limit: 6, upper: false },
  minimal: { ...montserrat, label: "Minimal", font: "Georgia", size: 50, bold: false, highlight: "#e5c07b", base: "#f0f0f0", edge: "#151515", outline: 2, margin: 540, limit: 5, upper: false },
  emerald: { ...montserrat, label: "Emerald", font: "Consolas", size: 58, highlight: "#34d399", base: "#f0e8e2", outline: 5, limit: 4, upper: true },
  crimson: { ...montserrat, label: "Crimson", size: 64, highlight: "#f43f5e", outline: 6, limit: 3, upper: true },
  yellow: { ...montserrat, label: "Yellow", size: 54, highlight: "#ffe500", outline: 4, limit: 4, upper: false },
};

export type Preset = keyof typeof presets;
export const presetIds = Object.keys(presets) as Preset[];
