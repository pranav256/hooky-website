import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const website = process.env.WEBSITE_URL || "http://127.0.0.1:3000";
const studio = process.env.STUDIO_URL || "http://127.0.0.1:8000";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  permissions: ["clipboard-read", "clipboard-write"],
});
const page = await context.newPage();
// Analytics is supplied by Vercel in deployment; fixture hosts stay offline.
await page.route(`${website}/_vercel/insights/**`, (route) =>
  route.fulfill({ contentType: "application/javascript", body: "" }),
);
const errors = [];
await context.route("**/*", async (route) => {
  const url = new URL(route.request().url());
  if ([new URL(website).origin, new URL(studio).origin].includes(url.origin))
    return route.fallback();
  if (url.hostname === "www.youtube-nocookie.com")
    return route.fulfill({
      contentType: "text/html",
      body: "Fixture source player",
    });
  errors.push(`Unexpected external fixture request: ${url.origin}`);
  await route.abort();
});
page.on("response", (response) => {
  if (response.status() >= 400 && /\.(?:js|css)(?:\?|$)/.test(response.url()))
    errors.push(`Missing asset: ${response.status()} ${response.url()}`);
});
page.on("pageerror", (e) => errors.push(e.message));
const visible = async (selector) =>
  assert(
    await page.locator(selector).isVisible(),
    `${selector} should be visible`,
  );
const click = async (selector) => page.locator(selector).click();
const noOverflow = async (label) =>
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    `${label}: horizontal overflow`,
  );
const brand = JSON.parse(readFileSync(new URL("../public/brand.json", import.meta.url)));
const checkLogo = async (surface, width) => {
  if (![390, 1440].includes(width)) return;
  const appearance = page.getByRole("combobox", { name: "Appearance" });
  const saved = await appearance.inputValue();
  for (const mode of ["dark", "light"]) {
    await appearance.selectOption(mode);
    await page.waitForFunction((value) => document.documentElement.dataset.theme === value, mode);
    if (surface === "website") {
      const logo = page.locator(".site-header .pivocut-logo");
      assert.equal(await logo.locator("rect").count(), 0, "Wordmark has no backing");
      const colors = await logo.evaluate((svg) => [
        getComputedStyle(svg.querySelector("g[stroke]")).stroke,
        ...Array.from(svg.querySelectorAll(":scope > path"), (path) => getComputedStyle(path).fill),
      ]);
      const rgb = (hex) => `rgb(${[1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16)).join(", ")})`;
      assert.deepEqual(colors, [brand[mode].accent, brand[mode].ink, brand[mode].muted].map(rgb));
    } else {
      const background = await page.locator(".studio-logo").evaluate((logo) => getComputedStyle(logo).backgroundImage);
      assert(background.endsWith(`/brand-wordmark${mode === "light" ? "-light" : ""}.svg")`), `${mode} Studio logo uses the matching asset`);
    }
    await noOverflow(`${surface} logo ${mode} ${width}`);
    mkdirSync(".design-review", { recursive: true });
    await page.screenshot({ path: `.design-review/logo-${surface}-${mode}-${width}.png` });
  }
  await appearance.selectOption(saved);
};
const checkCovers = async (width) => {
  const cards = page.locator(".story-print");
  await page.waitForFunction(() => document.querySelectorAll(".covers canvas").length === 3);
  if ([390, 1440].includes(width)) {
    mkdirSync(".design-review", { recursive: true });
    await page.locator(".opening").screenshot({ path: `.design-review/immersive-home-${width}.png` });
  }
  assert.equal(await cards.count(), 3);
  assert.equal(await page.locator(".stories video").count(), 0);
  const scrubber = await page.getByRole("slider", { name: "Clip position" }).boundingBox();
  assert(scrubber && scrubber.height >= 44, "Clip seeking needs a 44px touch target");
  if (width === 768) {
    await cards.first().evaluate(link => link.addEventListener("click", () => {
      const request = window.requestAnimationFrame;
      const frames = [];
      window.requestAnimationFrame = callback => { frames.push(callback); return -frames.length; };
      window.resumeCoverFrames = () => {
        window.requestAnimationFrame = request;
        for (const frame of frames) frame(performance.now());
        delete window.resumeCoverFrames;
      };
    }, { once: true }));
  }
  await cards.first().click();
  const title = page.locator("#cover-title");
  if (width === 768) {
    await page.waitForFunction(() => !!document.querySelector("#cover-title"), null, { polling: 10 });
    await title.evaluate(input => { input.focus(); input.select(); });
    await page.evaluate(() => window.resumeCoverFrames());
    assert(await title.evaluate(input => input === document.activeElement &&
      input.selectionStart === 0 && input.selectionEnd === input.value.length),
      "Delayed cover navigation must preserve headline focus and selection");
  }
  const original = await title.inputValue();
  await title.fill("Beyond the horizon");
  await click('.looks button:has-text("Script")');
  await page.locator("#cover-crop").press("End");
  assert.equal(await page.locator("#cover-crop").inputValue(), "100");
  await noOverflow(`Cover Studio ${width}`);
  if ([390, 1440].includes(width)) await page.locator(".work").screenshot({ path: `.design-review/immersive-studio-demo-${width}.png` });
  if (width === 390) {
    for (let i = 0; i < 3; i++) {
      await page.locator(".choice").nth(i).click();
      await click(".watch");
      await page.waitForFunction(() => {
        const v = document.querySelector(".stories video");
        return v && !v.paused && v.currentTime > 0 && v.videoHeight > v.videoWidth;
      });
      assert.equal(await page.locator(".stories video").getAttribute("src"), `/stories/clip-${i + 1}.mp4`);
      await page.getByRole("button", { name: "Pause clip", exact: true }).click();
      assert(await page.locator(".stories video").evaluate(video => video.paused));
      await page.getByRole("slider", { name: "Clip position" }).press("End");
      assert(await page.locator(".stories video").evaluate(video => Math.abs(video.currentTime - video.duration) < .1));
      await click(".watch");
      assert.equal(await page.locator(".stories video").count(), 0);
    }
    await page.locator(".choice").first().click();
    const download = page.waitForEvent("download");
    await click(".work .primary");
    const file = await download;
    assert.equal(file.suggestedFilename(), "pivocut-cover-01.png");
    const bytes = readFileSync(await file.path());
    assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1080, 1920]);
    assert.equal(bytes.toString("base64"), await page.locator(".mat canvas").evaluate(canvas => canvas.toDataURL().split(",")[1]));
  }
  await click('.story-tabs a[href="#phone"]');
  await click(".phonebar .edit");
  assert.equal(await title.inputValue(), "Beyond the horizon");
  assert.match(await page.locator('.looks button[aria-pressed="true"]').innerText(), /Script/);
  await page.locator("#cover-crop").press("Home");
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "hidden" });
  await noOverflow(`Android demo ${width}`);
  if ([390, 1440].includes(width)) await page.locator(".phone").screenshot({ path: `.design-review/immersive-android-demo-${width}.png` });
  await page.locator(".handset .art").evaluate(surface => {
    for (const [type, clientY] of [["touchstart", 250], ["touchend", 100]]) {
      const touch = new Touch({ identifier: 1, target: surface, clientX: 80, clientY });
      surface.dispatchEvent(new TouchEvent(type, { bubbles: true, touches: type === "touchstart" ? [touch] : [], changedTouches: [touch] }));
    }
  });
  await page.locator(".floating .count", { hasText: "02 / 03" }).waitFor();
  await click('button[aria-label="Previous clip"]');
  await click('.story-tabs a[href="#studio"]');
  await page.locator(".work").waitFor();
  assert.equal(await page.locator("#cover-crop").inputValue(), "0");
  await click('.properties button:has-text("Reset cover")');
  assert.equal(await title.inputValue(), original);
  await click('.story-tabs a[href="#gallery"]');
  await cards.first().waitFor();
};
const checkResponsivePage = async () => {
  const viewport = page.viewportSize();
  for (const width of [320, 390, 800, 1101, 1440]) {
    await page.setViewportSize({ ...viewport, width });
    const clipped = await page.evaluate(async () => {
      document.documentElement.style.fontSize = "200%";
      await document.fonts.ready;
      const elements = document.querySelectorAll(
        "#top, .header-actions, a, button, select, h1, h2, h3, .demo-heading, .code-block, .flow-step",
      );
      return [...elements].filter((el) => {
        const box = el.getBoundingClientRect();
        if (!box.width || el.closest("details:not([open]), [hidden], .skip-link")) return false;
        return box.left < -1 || box.right > innerWidth + 1 ||
          (el.clientWidth && el.scrollWidth > el.clientWidth + 3);
      }).map((el) => el.className || el.tagName);
    });
    assert.deepEqual(clipped, [], `${page.url()} at ${width}px and 200% text: ${clipped}`);
  }
  await page.evaluate(() => document.documentElement.style.removeProperty("font-size"));
  await page.setViewportSize(viewport);
  const menu = page.locator(".mobile-menu");
  await menu.press("Enter");
  await page.waitForFunction(() => document.activeElement === document.querySelector(".site-navigation a"));
  await page.keyboard.press("Tab");
  assert(await page.locator(".site-navigation a").nth(1).evaluate((el) => el === document.activeElement));
  await page.keyboard.press("Escape");
  assert(await menu.evaluate((el) => el === document.activeElement && el.getAttribute("aria-expanded") === "false"));
};
const baseFixture = async (route) => {
  const request = route.request();
  const path = new URL(request.url()).pathname;
  const fixtures = {
    "/api/env": { raw: "", values: {} },
    "/api/doctor": { checks: [], gpu: "Fixture CPU" },
    "/api/channels": { channels: [] },
    "/api/outputs": { files: [] },
    "/api/jobs": { jobs: [{
      id: "batch-fixture", type: "batch", status: "interrupted", progress: 50,
      title: "Selected clips", url: "https://example.com/video",
      request: { clips: [{ title: "Finished" }, { title: "Needs retry" }, { title: "Pending" }] },
      result: { clips: [{ index: 0, status: "completed" }, { index: 1, status: "failed" }] },
    }] },
    "/api/projects": { projects: [] },
  };
  if (request.method() === "GET" && fixtures[path])
    await route.fulfill({ json: fixtures[path] });
  else {
    errors.push(`Unexpected fixture API: ${request.method()} ${path}`);
    await route.fulfill({
      status: 500,
      json: { detail: "Unexpected fixture request" },
    });
  }
};
await page.route(`${studio}/api/**`, baseFixture);
try {
  for (const asset of [
    ...[1, 2, 3].flatMap(i => [`stories/clip-${i}.mp4`, `stories/frame-${i}.jpg`]),
    "images/engine_studio.webp",
    "images/engine_settings.webp",
    "images/engine_radar.webp",
    "og-image.png",
  ]) {
    const response = await fetch(`${website}/${asset}`);
    assert.equal(response.status, 200, `${asset} should load`);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert(
      !bytes
        .subarray(0, 100)
        .toString()
        .startsWith("version https://git-lfs.github.com/spec/"),
      `${asset} must contain image bytes, not a Git LFS pointer`,
    );
  }
  for (const width of [390, 768, 1440, 1728]) {
    await page.setViewportSize({ width, height: 950 });
    const response = await page.goto(website, { waitUntil: "networkidle" });
    assert.equal(response.status(), 200);
    await checkCovers(width);
    await noOverflow(`Website ${width}`);
    const insets = await page.locator("#capabilities .feature-row").evaluateAll((rows) =>
      rows.map((row) => {
        const box = row.getBoundingClientRect();
        const items = [...row.children].map((item) => item.getBoundingClientRect());
        return Math.min(...items.flatMap((item) => [item.left - box.left, box.right - item.right]));
      }),
    );
    assert.equal(insets.length, 3);
    assert(insets.every((inset) => inset >= 15), `Feature card insets at ${width}px: ${insets}`);
    if (width === 390) {
      await visible(".frame-fit .demo-ambient");
      await visible(".demo-caption.caption-gold");
      for (const [label, style] of [
        ["Titanium / Gold", "gold"], ["Hormozi", "hormozi"], ["Clean", "clean"],
        ["Minimal", "minimal"], ["Emerald", "emerald"], ["Crimson", "crimson"],
        ["Yellow", "yellow"], ["Auto", "gold"],
      ]) {
        const button = page.locator(".demo-styles").getByRole("button", { name: label, exact: true });
        await button.press("Enter");
        assert.equal(await button.getAttribute("aria-pressed"), "true");
        await visible(`.demo-caption.caption-${style}`);
        assert.equal(await page.locator(".caption-title").count(), ["gold", "emerald"].includes(style) ? 1 : 0);
        assert.equal(await page.locator(".caption-word").textContent(), "Make");
      }
      const playback = page.locator(".caption-play");
      assert.equal(await playback.textContent(), "Play captions");
      await playback.press("Enter");
      await page.waitForFunction(() => document.querySelector(".caption-word")?.textContent === "something");
      await playback.press("Space");
      assert.equal(await playback.textContent(), "Play captions");
      await click('.caption-modes button:has-text("Export")');
      const exportWords = page.locator(".export-caption span");
      assert.deepEqual((await exportWords.allTextContents()).map(text => text.trim()), ["MAKE", "SOMETHING", "WORTH", "WATCHING"]);
      assert.deepEqual(await exportWords.evaluateAll(nodes => nodes.map(node => getComputedStyle(node).color)),
        ["rgb(229, 192, 123)", "rgb(255, 255, 255)", "rgb(255, 255, 255)", "rgb(255, 255, 255)"]);
      await playback.click();
      await page.waitForFunction(() => document.querySelector(".export-caption span")?.textContent === "THE");
      await click('.caption-modes button:has-text("Studio")');
      assert.equal(await playback.textContent(), "Play captions");
      await click('.demo-segmented button:has-text("Center crop")');
      await page.locator("#demo-crop").press("End");
      assert.equal(await page.locator(".frame-center img").evaluate((img) => getComputedStyle(img).objectPosition), "100% 50%");
    }
    await click(".moment-card:nth-of-type(2)");
    assert.equal(
      await page
        .locator(".moment-card:nth-of-type(2)")
        .getAttribute("aria-pressed"),
      "true",
    );
    if (width === 390) assert.equal(await page.locator("#demo-crop").inputValue(), "50");
    await click('.demo-style:has-text("Clean")');
    await visible(".demo-caption.caption-clean");
    await click('.demo-segmented button:has-text("Canvas")');
    await visible(".frame-fit");
    await click(".demo-heading button");
    await visible(".demo-notice");
    await click('button[aria-label="Dismiss export message"]');
    assert(!(await page.locator(".demo-notice").count()));
    await click('.demo-sidebar button:has-text("Channel radar")');
    await visible(".demo-alt");
    await click('.demo-alt button:has-text("Back to clip editor")');
    await visible(".demo-workbench");
    await page.locator("#demo-topic").fill("permission");
    await page.locator("#demo-topic").press("Enter");
    assert.equal(await page.locator(".moment-card").count(), 1);
    await page.locator("#demo-topic").fill("unlikely-sample-topic");
    await page.locator("#demo-topic").press("Enter");
    await visible(".demo-empty");
    assert(await page.locator(".demo-heading button").isDisabled());
    await click('.demo-empty button:has-text("Clear topic")');
    assert.equal(await page.locator(".moment-card").count(), 3);
    await page.locator("#demo-caption-search").fill("unlikely-caption");
    assert.equal(await page.locator(".demo-phrase").count(), 0);
    await click('.demo-caption-editor button:has-text("Clear search")');
    await page.locator("#demo-caption-search").fill("worth");
    await page.locator("#demo-phrase-0").fill("Edited while searching");
    assert(
      await page
        .locator("#demo-phrase-0")
        .evaluate((el) => el === document.activeElement),
    );
    await page.locator("#demo-caption-search").fill("");
    await page.locator("#demo-phrase-0").fill("A corrected sample caption");
    assert.equal(
      await page.locator(".caption-word").textContent(),
      "A",
    );
    await click(".demo-project summary");
    await page.locator("#demo-project-name").fill("");
    await click('.demo-project button:has-text("Save sample")');
    assert(
      (await page.locator(".demo-project-status").textContent()).includes(
        "Enter a project name",
      ),
    );
    await page.locator("#demo-project-name").fill(`Interview cut ${width}`);
    await page.locator("#demo-phrase-0").fill("");
    assert(await page.locator(".demo-heading button").isDisabled());
    await click('.demo-project button:has-text("Save sample")');
    assert(
      (await page.locator(".demo-project-status").textContent()).includes(
        "Correct empty caption",
      ),
    );
    await page.locator("#demo-phrase-0").fill("A corrected sample caption");
    await page.locator('.demo-project button:has-text("Save as new")').focus();
    await page.keyboard.press("Enter");
    assert(
      (await page.locator(".demo-project-status").textContent()).includes(
        "Saved",
      ),
    );
    await page.locator("#demo-phrase-0").fill("Unsaved edit");
    await click('.demo-style:has-text("Hormozi")');
    await click('.demo-segmented button:has-text("Center crop")');
    await click('.demo-crop button:has-text("Reset crop")');
    await click('.demo-project button:has-text("Open project")');
    await visible(".demo-project-list");
    await click(`button[aria-label="Open sample Interview cut ${width}"]`);
    assert.equal(
      await page.locator("#demo-phrase-0").inputValue(),
      "A corrected sample caption",
    );
    await visible(".demo-caption.caption-clean");
    await visible(".frame-fit");
    if (width === 390) {
      await click('.demo-segmented button:has-text("Center crop")');
      assert.equal(await page.locator("#demo-crop").inputValue(), "100");
      await click('.demo-crop button:has-text("Reset crop")');
      assert.equal(await page.locator("#demo-crop").inputValue(), "50");
    }
    await click('.demo-caption-editor button:has-text("Reset phrase 1")');
    assert.equal(
      await page.locator("#demo-phrase-0").inputValue(),
      "Make something worth watching",
    );
    await click('.os-tabs button:has-text("Windows")');
    assert(
      (await page.locator(".terminal-code pre").textContent()).includes(
        ".\\main.ps1",
      ),
    );
    await click('.os-tabs button:has-text("macOS")');
    assert(
      (await page.locator(".terminal-code pre").textContent()).includes(
        "./main.sh",
      ),
    );
    await click(".terminal-bottom button");
    assert(
      (
        await context.pages()[0].evaluate(() => navigator.clipboard.readText())
      ).includes("./main.sh"),
    );
    await click("#faq-question-1");
    await visible("#faq-answer-1");
    const faqOverflow = await page.locator(".faq-accordion").evaluate((faq) => {
      const transitions = faq.getAnimations({ subtree: true }).filter((item) => item.transitionProperty === "transform");
      for (const transition of transitions) {
        transition.pause();
        transition.currentTime = 8;
      }
      const overflow = [...faq.querySelectorAll("button")].filter((el) => el.scrollWidth > el.clientWidth);
      for (const transition of transitions) transition.finish();
      return overflow.map((el) => el.id);
    });
    assert.deepEqual(faqOverflow, [], "Rotating chevrons should stay inside their buttons");
    assert.equal(
      await page.locator("#faq-question-1").getAttribute("aria-expanded"),
      "true",
    );
    if (width === 390) {
      await checkResponsivePage();
      await click(".mobile-menu");
      await visible(".site-navigation");
      await click('.site-navigation a:has-text("How it works")');
      assert.equal(
        await page.locator(".mobile-menu").getAttribute("aria-expanded"),
        "false",
      );
    }
    await page.goto(`${website}/docs`, { waitUntil: "networkidle" });
    await noOverflow(`Docs ${width}`);
    await checkLogo("website", width);
    assert.deepEqual(await page.locator("#subtitles .style-card h3").allTextContents(),
      ["Titanium / Gold", "Hormozi", "Clean", "Minimal", "Emerald", "Crimson", "Yellow"]);
    if (width === 390) await checkResponsivePage();
    await page.getByRole("combobox", { name: "Appearance" }).selectOption("dark");
    await page.locator(".site-header .brand").click();
    await page.waitForURL(new URL("/", website).href);
    await page.waitForFunction(() => document.querySelector("[data-appearance]")?.value === "dark");
    assert.equal(await page.getByRole("combobox", { name: "Appearance" }).inputValue(), "dark");
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
    await page.getByRole("combobox", { name: "Appearance" }).selectOption("system");
    await page.goto(`${website}/docs`, { waitUntil: "networkidle" });
    await page.locator(".docs-search-input").fill("unlikely-section-name");
    await visible(".docs-search-empty");
    await page.goto(studio, { waitUntil: "networkidle" });
    await noOverflow(`Studio ${width}`);
    await click("#tab-settings");
    await checkLogo("studio", width);
    await click("#tab-studio");
    await click(".jobs-history summary");
    const batchRow = page.locator("#jobs-list li").filter({ hasText: "batch-fixture" });
    assert((await batchRow.textContent()).includes("1 of 3 clips recorded"));
    assert.equal(await batchRow.getByRole("button", { name: "Resume unfinished clips" }).count(), 1);
    for (const tab of ["settings", "radar", "gallery", "doctor", "studio"]) {
      await click(`#tab-${tab}`);
      await visible(`#view-${tab}`);
      await noOverflow(`Studio ${tab} ${width}`);
      if (width === 1440 && ["studio", "settings", "radar"].includes(tab)) {
        await page.setViewportSize({ width, height: 900 });
        await page.screenshot({ path: `.design-review/logo-doc-${tab}.png` });
        await page.setViewportSize({ width, height: 950 });
      }
      assert.equal(
        await page.locator(`#tab-${tab}`).getAttribute("aria-current"),
        "page",
      );
    }
    assert.equal(await page.locator("i[data-lucide]").count(), 0, "Studio icons should render");
    assert(await page.locator("#top-render-btn").isDisabled());
    await click("#analyze-btn");
    await visible("#studio-alert");
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(website, { waitUntil: "networkidle" });
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0, "Reduced motion should skip the intro");
  for (const width of [320, 390, 800, 951, 1101, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    const cards = await page.locator(".story-print").evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()));
    assert.equal(cards.length, 3);
    assert(cards[0].right <= cards[1].left);
    assert(cards[1].right <= cards[2].left);
    await noOverflow(`Gallery ${width}`);
  }
  assert.equal(await page.locator(".stories video").count(), 0, "Playback waits for a request with reduced motion");
  await page.locator("#demo-topic").fill("perspective");
  await page.locator("#demo-topic").press("Enter");
  assert.equal(
    await page.locator(".caption-title").textContent(),
    "A different kind of perspective",
  );
  const step = page.getByRole("button", { name: "Next caption", exact: true });
  await step.press("Enter");
  assert.equal(await page.locator(".caption-word").textContent(), "different");
  await click('.caption-modes button:has-text("Export")');
  await step.press("Enter");
  assert.equal(await page.locator(".export-caption span").nth(1).evaluate(word => getComputedStyle(word).color), "rgb(229, 192, 123)");
  await page.locator("#demo-phrase-1").fill("Corrected second phrase");
  assert.equal(await page.locator(".caption-modes button[aria-pressed=true]").textContent(), "Export");
  assert((await page.locator(".export-caption").textContent()).includes("CORRECTED"));
  assert(
    !(await page.locator(".stories").textContent()).includes(
      "Speaker tracking",
    ),
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  assert.equal(await page.locator(".stories video").count(), 0, "Motion preference changes must not start video");
  assert.equal(errors.length, 0, errors.join("\n"));
  console.log(
    "Passed: responsive website, docs, all five studio views, interactive tour, commands, navigation, media assets, and reduced-motion playback.",
  );
} catch (error) {
  mkdirSync(".design-review", { recursive: true });
  await page.screenshot({
    path: ".design-review/check-ui-failure.png",
    fullPage: true,
  });
  writeFileSync(
    ".design-review/check-ui-errors.json",
    JSON.stringify({ error: String(error), errors }, null, 2),
  );
  throw error;
} finally {
  await browser.close();
}
