const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { runInNewContext } = require("node:vm");
const { spawnSync } = require("node:child_process");
const { test } = require("node:test");
const root = resolve(__dirname, "../public");

test("wordmarks match both UI palettes without a pale backing", () => {
  const brand = JSON.parse(readFileSync(resolve(root, "brand.json"), "utf8"));
  const android = require("./brand-assets.cjs").androidAssets();
  for (const mode of ["dark", "light"]) {
    const suffix = mode === "light" ? "-light" : "";
    const svg = readFileSync(resolve(root, `brand-wordmark${suffix}.svg`), "utf8");
    const xml = android[`res/drawable/ic_pivocut_wordmark${suffix.replace("-", "_")}.xml`];
    assert.doesNotMatch(svg, /<rect\b/, `${mode} wordmark must be transparent`);
    assert(svg.includes(`stroke="${brand[mode].accent}"`), `${mode} Cat P uses the UI accent`);
    for (const color of [brand[mode].ink, brand[mode].muted]) {
      assert(svg.includes(`fill="${color}"`), `${mode} SVG lettering uses ${color}`);
      assert(xml.includes(`android:fillColor="${color}"`), `${mode} Android lettering uses ${color}`);
    }
    assert(xml.includes(`android:strokeColor="${brand[mode].accent}"`));
    assert.equal((xml.match(/<path /g) || []).length, brand.mark.paths.length + brand.lockup.lettering.length, `${mode} Android wordmark has no backing path`);
  }
});

test("Pivocut uses the approved two-stroke Cat P and release coordinates", () => {
  const brand = JSON.parse(readFileSync(resolve(root, "brand.json"), "utf8"));
  assert.equal(brand.name, "Pivocut");
  assert.equal(brand.viewBox, "0 0 96 96");
  assert.deepEqual(brand.mark, {
    paths: ["M28 83V25h14V11l15 13 17-13v17c7 6 10 13 8 21-2 12-13 18-28 18H28", "M28 76C10 84 7 60 19 56"],
    strokeWidth: 6.8, strokeLinecap: "round", strokeLinejoin: "round",
  });
  const constants = readFileSync(resolve(root, "../src/lib/constants.ts"), "utf8");
  for (const value of ["https://pivocut.vercel.app", "https://github.com/pranav256/Pivocut", "https://github.com/pranav256/pivocut-android", "Hooky-${ANDROID_VERSION}.apk"]) assert(constants.includes(value), value);
});

test("appearance migrates legacy choices and prefers the new saved value", () => {
  for (const [stored, expected] of [[{ "hooky-appearance": "light" }, "light"], [{ "hooky-appearance": "system" }, "system"], [{ "hooky-appearance": "light", "pivocut-appearance": "invalid" }, "light"], [{ "hooky-appearance": "light", "pivocut-appearance": "dark" }, "dark"]]) {
    const document = { documentElement: { dataset: {} }, querySelectorAll: () => [], addEventListener() {} };
    runInNewContext(readFileSync(resolve(root, "appearance.js"), "utf8"), {
      document,
      window: { matchMedia: () => ({ matches: true, addEventListener() {} }), addEventListener() {} },
      localStorage: { getItem: (key) => stored[key] ?? null, setItem: (key, value) => { stored[key] = value; } },
    });
    assert.equal(document.documentElement.dataset.appearance, expected);
    assert.equal(stored["pivocut-appearance"], expected);
  }
});

test("Android generation requires an explicit existing app destination", () => {
  const result = spawnSync(process.execPath, [resolve(__dirname, "brand-assets.cjs"), "--android"], { encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /existing app\/src\/main directory/);
});

test("appearance starts dark, preserves explicit choice and follows system when selected", () => {
  for (const blocked of [false, true]) {
    const listeners = {}, media = { matches: true, addEventListener: (event, handler) => { listeners.media = handler; } };
    const control = { value: "system", matches: () => true };
    const document = { documentElement: { dataset: {} }, querySelectorAll: (selector) => selector === "[data-appearance]" ? [control] : [], addEventListener: (event, handler) => { listeners[event] = handler; } };
    const stored = {};
    runInNewContext(readFileSync(resolve(root, "appearance.js"), "utf8"), {
      document,
      window: { matchMedia: () => media, addEventListener: (event, handler) => { listeners[event] = handler; } },
      localStorage: { getItem: () => { if (blocked) throw new Error("disabled"); return "invalid"; }, setItem: (key, value) => { if (blocked) throw new Error("disabled"); stored[key] = value; } },
    });
    assert.equal(document.documentElement.dataset.theme, "dark");
    listeners.change({ target: Object.assign(control, { value: "light" }) });
    assert.equal(document.documentElement.dataset.theme, "light");
    assert.equal(document.documentElement.dataset.appearance, "light");
    media.matches = false;
    listeners.media();
    assert.equal(document.documentElement.dataset.theme, "light");
    listeners.storage({ key: "pivocut-appearance", newValue: "system" });
    assert.equal(document.documentElement.dataset.theme, "light");
    media.matches = true;
    listeners.media();
    assert.equal(document.documentElement.dataset.theme, "dark");
    listeners.storage({ key: "pivocut-appearance", newValue: null });
    media.matches = false;
    listeners.media();
    assert.equal(document.documentElement.dataset.theme, "dark");
    if (!blocked) assert.equal(stored["pivocut-appearance"], "light");
  }
});

test("appearance toggle follows the rendered mode and preserves select compatibility", () => {
  for (const blocked of [false, true]) {
    const listeners = {}, attributes = {}, stored = { "pivocut-appearance": "system" };
    const media = { matches: false, addEventListener: (event, handler) => { listeners.media = handler; } };
    const select = { value: "system", matches: () => true };
    const toggle = { setAttribute: (name, value) => { attributes[name] = value; } };
    const document = {
      documentElement: { dataset: {} },
      querySelectorAll: (selector) => selector === "[data-appearance]" ? [select] : [toggle],
      addEventListener: (event, handler) => { listeners[event] = handler; },
    };
    runInNewContext(readFileSync(resolve(root, "appearance.js"), "utf8"), {
      document,
      window: { matchMedia: () => media, addEventListener: (event, handler) => { listeners[event] = handler; } },
      localStorage: { getItem: (key) => stored[key] ?? null, setItem: (key, value) => { if (blocked) throw new Error("disabled"); stored[key] = value; } },
    });
    assert.equal(typeof listeners.click, "function");
    assert.equal(attributes["aria-pressed"], "false");
    listeners.DOMContentLoaded();
    const event = { target: { closest: (selector) => selector === "[data-appearance-toggle]" ? toggle : null } };
    listeners.click(event);
    assert.equal(document.documentElement.dataset.theme, "dark");
    assert.equal(select.value, "dark");
    assert.equal(attributes["aria-pressed"], "true");
    listeners.click({ target: { closest: () => null } });
    assert.equal(document.documentElement.dataset.theme, "dark");
    listeners.click(event);
    assert.equal(document.documentElement.dataset.theme, "light");
    assert.equal(select.value, "light");
    assert.equal(attributes["aria-pressed"], "false");
    assert.equal(stored["pivocut-appearance"], blocked ? "system" : "light");
    listeners.change({ target: Object.assign(select, { value: "dark" }) });
    assert.equal(attributes["aria-pressed"], "true");
  }
});

test("brand mark geometry and readable foregrounds share one source", () => {
  const brand = JSON.parse(readFileSync(resolve(root, "brand.json"), "utf8"));
  for (const file of ["brand-mark.svg", "favicon.svg", "brand-wordmark.svg"]) {
    const svg = readFileSync(resolve(root, file), "utf8");
    for (const path of brand.mark.paths) assert(svg.includes(path));
    for (const attribute of [`stroke="${brand.dark.accent}"`, 'stroke-width="6.8"', 'stroke-linecap="round"', 'stroke-linejoin="round"']) assert(svg.includes(attribute), `${file} ${attribute}`);
  }
  const wordmark = readFileSync(resolve(root, "brand-wordmark.svg"), "utf8");
  assert.equal(brand.lockup.lettering.length, 2);
  for (const { path, role } of brand.lockup.lettering) { assert(wordmark.includes(path)); assert(wordmark.includes(brand.dark[role])); }
  assert(!wordmark.includes("<text"));
  const android = require("./brand-assets.cjs").androidAssets();
  assert(android["java/dev/pivocut/android/ui/AnalogPalette.kt"].startsWith("package dev.pivocut.android.ui"));
  for (const name of ["ic_pivocut.xml", "ic_pivocut_wordmark.xml", "ic_pivocut_launcher.xml"]) {
    const xml = android[`res/drawable/${name}`];
    for (const path of brand.mark.paths) assert(xml.includes(path));
    for (const attribute of [`android:strokeColor="${brand.dark.accent}"`, 'android:strokeWidth="6.8"', 'android:strokeLineCap="round"', 'android:strokeLineJoin="round"']) assert(xml.includes(attribute), `${name} ${attribute}`);
  }
  const luminance = (hex) => {
    const rgb = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255).map((value) => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
    return rgb.reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
  };
  for (const mode of ["light", "dark"]) {
    const palette = brand[mode];
    for (const [foreground, background] of [["ink", "paper"], ["muted", "card"], ["accent", "warm"], ["onAccent", "accent"], ["error", "card"]]) {
      const [light, dark] = [luminance(palette[foreground]), luminance(palette[background])].sort((a, b) => b - a);
      assert((light + .05) / (dark + .05) >= 4.5, `${mode} ${foreground}/${background}`);
    }
  }
});
