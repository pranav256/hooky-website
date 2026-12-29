const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { runInNewContext } = require("node:vm");
const { test } = require("node:test");
const root = resolve(__dirname, "../public");

test("appearance starts dark, preserves explicit choice and follows system when selected", () => {
  for (const blocked of [false, true]) {
    const listeners = {}, media = { matches: true, addEventListener: (event, handler) => { listeners.media = handler; } };
    const control = { value: "system", matches: () => true };
    const document = { documentElement: { dataset: {} }, querySelectorAll: () => [control], addEventListener: (event, handler) => { listeners[event] = handler; } };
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
    listeners.storage({ key: "hooky-appearance", newValue: "system" });
    assert.equal(document.documentElement.dataset.theme, "light");
    media.matches = true;
    listeners.media();
    assert.equal(document.documentElement.dataset.theme, "dark");
    listeners.storage({ key: "hooky-appearance", newValue: null });
    media.matches = false;
    listeners.media();
    assert.equal(document.documentElement.dataset.theme, "dark");
    if (!blocked) assert.equal(stored["hooky-appearance"], "light");
  }
});

test("brand mark geometry and readable foregrounds share one source", () => {
  const brand = JSON.parse(readFileSync(resolve(root, "brand.json"), "utf8"));
  for (const file of ["brand-mark.svg", "favicon.svg"]) assert(readFileSync(resolve(root, file), "utf8").includes(brand.mark));
  const wordmark = readFileSync(resolve(root, "brand-wordmark.svg"), "utf8");
  for (const path of [brand.mark, brand.lettering, brand.stop]) assert(wordmark.includes(path));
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
