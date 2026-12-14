const { readFileSync, writeFileSync, existsSync, mkdirSync } = require("node:fs");
const { resolve } = require("node:path");

const root = resolve(__dirname, "..");
const brand = JSON.parse(readFileSync(resolve(root, "public/brand.json"), "utf8"));
const roles = { paper: "bg", card: "panel", warm: "raised", ink: "text", muted: "muted", rule: "line", accent: "accent", onAccent: "on-accent", green: "success", error: "danger" };
const declarations = (palette) => Object.entries(roles).map(([key, name]) => `  --hooky-${name}: ${palette[key]};`).join("\n");
const css = `/* Generated from brand.json by scripts/brand-assets.cjs. */
:root {
  color-scheme: light;
${declarations(brand.light)}
  --hooky-deep: var(--hooky-bg);
  --hooky-secondary: var(--hooky-muted);
  --hooky-violet: var(--hooky-muted);
  --hooky-radius: .125rem;
  --hooky-sans: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --hooky-display: "Arial Black", "Arial", sans-serif;
  --hooky-mono: ui-monospace, Consolas, monospace;
  --hooky-shadow: 3px 4px 0 color-mix(in srgb, var(--hooky-text) 20%, transparent);
  --bg-deep: var(--hooky-deep); --bg-page: var(--hooky-bg);
  --card: var(--hooky-panel); --raised: var(--hooky-raised); --raised-hover: var(--hooky-raised);
  --hairline: var(--hooky-line); --hairline-hover: var(--hooky-text);
  --text-primary: var(--hooky-text); --text-secondary: var(--hooky-muted); --text-muted: var(--hooky-muted);
  --accent: var(--hooky-accent); --accent-dim: color-mix(in srgb, var(--hooky-accent) 8%, transparent);
  --danger: var(--hooky-danger); --font-sans: var(--hooky-sans); --font-mono: var(--hooky-mono);
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { color-scheme: dark;
${declarations(brand.dark)}
  }
}
:root[data-theme="dark"] { color-scheme: dark;
${declarations(brand.dark)}
}
.appearance-control { display: inline-flex; align-items: center; gap: .5rem; font: .75rem var(--hooky-mono); color: var(--hooky-muted); }
.appearance-control select { min-height: 44px; max-width: 7rem; padding: .5rem; border: 1px solid var(--hooky-line); border-radius: var(--hooky-radius); background: var(--hooky-panel); color: var(--hooky-text); cursor: pointer; }
`;
const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${brand.viewBox}" fill="currentColor"><path d="${brand.mark}"/></svg>\n`;
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><style>rect{fill:${brand.light.accent}}path{fill:${brand.light.onAccent}}@media(prefers-color-scheme:dark){rect{fill:${brand.dark.accent}}path{fill:${brand.dark.onAccent}}}</style><rect width="40" height="40" rx="5"/><path transform="translate(4 4)" d="${brand.mark}"/></svg>\n`;
const wordmark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 186 40"><path transform="scale(1.08)" d="${brand.mark}"/><path transform="translate(47 0)" d="${brand.lettering}${brand.stop}"/></svg>\n`;
for (const [file, content] of Object.entries({ "brand.css": css, "brand-mark.svg": mark, "brand-wordmark.svg": wordmark, "favicon.svg": favicon })) {
  writeFileSync(resolve(root, "public", file), content);
}
if (process.argv.includes("--android")) {
  const app = resolve(root, "../andorid-folder/app/src/main");
  if (!existsSync(app)) throw new Error("Android sibling not found");
  mkdirSync(resolve(app, "res/drawable"), { recursive: true });
  const fields = Object.keys(brand.light).map((name) => name[0].toUpperCase() + name.slice(1));
  const kotlin = `package dev.hooky.android.ui\n\nimport androidx.compose.ui.graphics.Color\n\n// Generated from hooky-website/public/brand.json.\ninternal data class AnalogPalette(\n${fields.map((field) => `    val ${field}: Color,`).join("\n")}\n)\n\n${["light", "dark"].map((mode) => `internal val ${mode === "light" ? "Light" : "Dark"}AnalogPalette = AnalogPalette(\n${Object.entries(brand[mode]).map(([key, value]) => `    ${key[0].toUpperCase() + key.slice(1)} = Color(0xFF${value.slice(1).toUpperCase()}),`).join("\n")}\n)`).join("\n\n")}\n`;
  writeFileSync(resolve(app, "java/dev/hooky/android/ui/AnalogPalette.kt"), kotlin);
  writeFileSync(resolve(app, "res/drawable/ic_hooky.xml"), `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="32dp" android:height="32dp" android:viewportWidth="32" android:viewportHeight="32"><path android:fillColor="#FFFFFFFF" android:pathData="${brand.mark}"/></vector>\n`);
  writeFileSync(resolve(app, "res/drawable/ic_hooky_wordmark.xml"), `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="186dp" android:height="40dp" android:viewportWidth="186" android:viewportHeight="40">
    <group android:scaleX="1.08" android:scaleY="1.08"><path android:fillColor="#FFFFFFFF" android:pathData="${brand.mark}"/></group>
    <group android:translateX="47"><path android:fillColor="#FFFFFFFF" android:pathData="${brand.lettering}${brand.stop}"/></group>
</vector>\n`);
  mkdirSync(resolve(app, "res/values"), { recursive: true });
  writeFileSync(resolve(app, "res/values/brand.xml"), `<resources><color name="hooky_launcher_background">${brand.light.accent}</color></resources>\n`);
  writeFileSync(resolve(app, "res/drawable/ic_hooky_launcher.xml"), `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="40" android:viewportHeight="40"><path android:fillColor="${brand.light.accent}" android:pathData="M0 0H40V40H0Z"/><group android:translateX="4" android:translateY="4"><path android:fillColor="${brand.light.onAccent}" android:pathData="${brand.mark}"/></group></vector>\n`);
}
console.log(`Generated ${brand.name} palettes and play mark` + (process.argv.includes("--android") ? " for web and Android" : " for web"));
