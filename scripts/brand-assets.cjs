const { readFileSync, writeFileSync, existsSync, mkdirSync } = require("node:fs");
const { resolve } = require("node:path");

const root = resolve(__dirname, "..");
const brand = JSON.parse(readFileSync(resolve(root, "public/brand.json"), "utf8"));
const roles = { paper: "bg", card: "panel", warm: "raised", ink: "text", muted: "muted", rule: "line", accent: "accent", onAccent: "on-accent", green: "success", error: "danger" };
const declarations = (palette) => Object.entries(roles).map(([key, name]) => `  --pivocut-${name}: ${palette[key]};`).join("\n");
const css = `/* Generated from brand.json by scripts/brand-assets.cjs. */
:root {
  color-scheme: dark;
${declarations(brand.dark)}
  --pivocut-deep: var(--pivocut-bg);
  --pivocut-secondary: var(--pivocut-muted);
  --pivocut-violet: var(--pivocut-muted);
  --pivocut-radius: 1rem;
  --pivocut-sans: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --pivocut-display: "Arial Black", "Arial", sans-serif;
  --pivocut-mono: ui-monospace, Consolas, monospace;
  --pivocut-shadow: 0 14px 44px rgb(15 6 12 / 12%);
  --bg-deep: var(--pivocut-deep); --bg-page: var(--pivocut-bg);
  --card: var(--pivocut-panel); --raised: var(--pivocut-raised); --raised-hover: var(--pivocut-raised);
  --hairline: var(--pivocut-line); --hairline-hover: var(--pivocut-text);
  --text-primary: var(--pivocut-text); --text-secondary: var(--pivocut-muted); --text-muted: var(--pivocut-muted);
  --accent: var(--pivocut-accent); --accent-dim: color-mix(in srgb, var(--pivocut-accent) 8%, transparent);
  --danger: var(--pivocut-danger); --font-sans: var(--pivocut-sans); --font-mono: var(--pivocut-mono);
}
:root[data-theme="light"] { color-scheme: light;
${declarations(brand.light)}
}
.appearance-control { display: inline-flex; align-items: center; gap: .5rem; font: .75rem var(--pivocut-mono); color: var(--pivocut-muted); }
.appearance-control select { min-height: 44px; max-width: 7rem; padding: .5rem; border: 1px solid var(--pivocut-line); border-radius: var(--pivocut-radius); background: var(--pivocut-panel); color: var(--pivocut-text); cursor: pointer; }
`;
const markGroup = (palette = brand.dark) => `<g fill="none" stroke="${palette.accent}" stroke-width="${brand.mark.strokeWidth}" stroke-linecap="${brand.mark.strokeLinecap}" stroke-linejoin="${brand.mark.strokeLinejoin}">${brand.mark.paths.map((path) => `<path d="${path}"/>`).join("")}</g>`;
const lockupContent = (palette) => {
  const { translateX, translateY, scaleX, scaleY } = brand.lockup.mark;
  return `<g transform="translate(${translateX} ${translateY}) scale(${scaleX} ${scaleY})">${markGroup(palette)}</g>${brand.lockup.lettering.map(({ path, role }) => `<path fill="${palette[role]}" d="${path}"/>`).join("")}`;
};
const mark = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${brand.viewBox}">${markGroup()}</svg>\n`;
const wordmark = (palette = brand.dark) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${brand.lockup.viewBox}">${lockupContent(palette)}</svg>\n`;
const favicon = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="15" fill="${brand.dark.paper}"/><g transform="translate(12 12)">${markGroup()}</g></svg>\n`;

function androidAssets() {
  const vector = (width, height, content, dpWidth = width, dpHeight = height) => `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="${dpWidth}dp" android:height="${dpHeight}dp" android:viewportWidth="${width}" android:viewportHeight="${height}">${content}</vector>\n`;
  const paths = (palette = brand.dark) => brand.mark.paths.map((path) => `<path android:fillColor="#00000000" android:strokeColor="${palette.accent}" android:strokeWidth="${brand.mark.strokeWidth}" android:strokeLineCap="${brand.mark.strokeLinecap}" android:strokeLineJoin="${brand.mark.strokeLinejoin}" android:pathData="${path}"/>`).join("");
  const [x, y, width, height] = brand.lockup.viewBox.split(" ").map(Number);
  const placement = brand.lockup.mark;
  const lockup = (palette) => `<group android:translateX="${-x}" android:translateY="${-y}"><group android:translateX="${placement.translateX}" android:translateY="${placement.translateY}" android:scaleX="${placement.scaleX}" android:scaleY="${placement.scaleY}">${paths(palette)}</group>${brand.lockup.lettering.map(({ path, role }) => `<path android:fillColor="${palette[role]}" android:pathData="${path}"/>`).join("")}</group>`;
  const fields = Object.keys(brand.light).map((name) => name[0].toUpperCase() + name.slice(1));
  const kotlin = `package dev.pivocut.android.ui\n\nimport androidx.compose.ui.graphics.Color\n\n// Generated from pivocut-website/public/brand.json.\ninternal data class AnalogPalette(\n${fields.map((field) => `    val ${field}: Color,`).join("\n")}\n)\n\n${["light", "dark"].map((mode) => `internal val ${mode === "light" ? "Light" : "Dark"}AnalogPalette = AnalogPalette(\n${Object.entries(brand[mode]).map(([key, value]) => `    ${key[0].toUpperCase() + key.slice(1)} = Color(0xFF${value.slice(1).toUpperCase()}),`).join("\n")}\n)`).join("\n\n")}\n`;
  return {
    "java/dev/pivocut/android/ui/AnalogPalette.kt": kotlin,
    "res/drawable/ic_pivocut.xml": vector(96, 96, paths(), 32, 32),
    "res/drawable/ic_pivocut_wordmark.xml": vector(width, height, lockup(brand.dark)),
    "res/drawable/ic_pivocut_wordmark_light.xml": vector(width, height, lockup(brand.light)),
    "res/drawable/ic_pivocut_launcher.xml": vector(108, 108, `<path android:fillColor="${brand.dark.paper}" android:pathData="M0 0H108V108H0Z"/><group android:translateX="18" android:translateY="18" android:scaleX="0.75" android:scaleY="0.75">${paths()}</group>`),
    "res/values/brand.xml": `<resources><color name="pivocut_launcher_background">${brand.dark.paper}</color></resources>\n`,
  };
}

async function generate() {
  const androidIndex = process.argv.indexOf("--android");
  const android = androidIndex === -1 ? null : process.argv[androidIndex + 1];
  if (androidIndex !== -1 && (!android || !existsSync(resolve(android, "AndroidManifest.xml")))) throw new Error("Usage: npm run sync:brand -- --android <existing app/src/main directory>");
  if (brand.lockup.lettering.length !== 2) throw new Error("The approved title and tagline must be outlined in brand.json");
  for (const [file, content] of Object.entries({ "brand.css": css, "brand-mark.svg": mark(), "brand-wordmark.svg": wordmark(), "brand-wordmark-light.svg": wordmark(brand.light), "favicon.svg": favicon() })) writeFileSync(resolve(root, "public", file), content);
  const sharp = require("sharp");
  await sharp(Buffer.from(favicon())).resize(180, 180).png().toFile(resolve(root, "public/apple-touch-icon.png"));
  // shortcut: repaint the captured social image logo region; recapture when its layout or sample changes.
  const social = readFileSync(resolve(root, "public/og-image.png"));
  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect x="60" y="92" width="680" height="108" fill="${brand.dark.paper}"/>${wordmark().replace("<svg ", '<svg x="64" y="112" width="216" height="72" ')}</svg>`;
  await sharp(social).composite([{ input: Buffer.from(overlay) }]).png().toFile(resolve(root, "public/og-image.png"));
  if (android) {
    for (const [file, content] of Object.entries(androidAssets())) {
      const output = resolve(android, file);
      mkdirSync(resolve(output, ".."), { recursive: true });
      writeFileSync(output, content);
    }
  }
  console.log(`Generated ${brand.name} palettes and Cat P assets${android ? " for web and Android" : " for web"}`);
}

if (require.main === module) generate().catch((error) => { console.error(error); process.exitCode = 1; });
module.exports = { androidAssets };
