import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

export async function checkStudioEditor(browser, studio, artifacts, errors) {
  const source = "local:" + "a".repeat(32), projectId = "c".repeat(32);
  const soundtrack = "local:" + "b".repeat(32);
  const duration = 3.208333;
  const layout = { font_size: 72, bold: false, text_color: "#fff4cc", outline_color: "#120918",
    outline_width: 4, background_color: "#241329", background_opacity: 0.3, position: "top", margin_x: 0.1, margin_y: 0.15 };
  const effects = { zoom: 1.5, brightness: 0.2, contrast: 1.2, saturation: 0.8, video_fade_in: 0.4,
    video_fade_out: 1, audio_volume: 0.75, audio_fade_in: 0.5, audio_fade_out: 0.8,
    text_overlay: "A useful edit\nfrom this clip", text_position: "middle" };
  const hooks = [
    { id: "one", title: "First clip", start: 1.25, end: 3, export_selected: true,
      cues: [{ start: 1.25, end: 1.6, text: "First phrase" }, { start: 1.9, end: 2.15, text: "Second phrase" },
        { start: 2.4, end: 2.8, text: "Last phrase" }] },
    { id: "two", title: "Second clip", start: 1.8, end: 3.05, cues: [{ start: 2, end: 2.2, text: "Other clip" }] },
  ];
  for (const width of [390, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    let jobs = [], savedProject, saves = 0, sequence = 0;
    const requests = [];
    page.on("pageerror", error => errors.push(`editor ${width}: ${error.message}`));
    await context.route("**/*", route => new URL(route.request().url()).origin === new URL(studio).origin
      ? route.fallback() : route.abort());
    await page.route("**/api/**", route => {
      const request = route.request(), path = new URL(request.url()).pathname;
      if (path === "/api/doctor") return route.fulfill({ json: { checks: [{ name: "FFmpeg", ok: true, required: true }] } });
      if (path === "/api/env") return route.fulfill({ json: { values: {}, raw: "" } });
      if (path === "/api/outputs") return route.fulfill({ json: { files: [], folders: [], count: 0 } });
      if (path === "/api/channels") return route.fulfill({ json: { channels: [] } });
      if (path === "/api/jobs") return route.fulfill({ json: { jobs } });
      if (path === "/api/sources" && new URL(request.url()).searchParams.get("kind") === "audio")
        return route.fulfill({ json: { url: soundtrack, kind: "audio", duration } });
      if ([source, soundtrack].some(ref => path === "/api/sources/" + ref.slice(6) + "/video") || /^\/api\/jobs\/[^/]+\/draft$/.test(path))
        return route.fulfill({ path: fileURLToPath(new URL("../public/stories/clip-1.mp4", import.meta.url)), contentType: "video/mp4", headers: { "Accept-Ranges": "bytes" } });
      if (path === "/api/projects" || path === `/api/projects/${projectId}`) {
        if (["POST", "PUT"].includes(request.method())) {
          saves++; savedProject = { ...request.postDataJSON(), id: projectId, revision: saves };
          return route.fulfill({ json: savedProject });
        }
        return route.fulfill({ json: path.endsWith(projectId) ? savedProject : { projects: savedProject ? [savedProject] : [] } });
      }
      if (["/api/analyze/start", "/api/jobs/render_clip", "/api/jobs/draft", "/api/jobs/batch"].includes(path)) {
        const payload = request.postDataJSON(), type = path.includes("analyze") ? "analyze" : path.split("/").at(-1);
        const job = { id: `${type}_${++sequence}`, type, status: "running", progress: 0, url: payload.url,
          request: payload, created_at: Date.now() / 1000, updated_at: Date.now() / 1000, logs: [] };
        if (type === "analyze") job.result = { hooks: structuredClone(hooks), source_duration: duration, source_width: 640,
          source_height: 360, video_title: "Editor fixture", recommended_framing: "fit", recommended_style: "clean" };
        else requests.push({ type, payload });
        jobs.unshift(job);
        return route.fulfill({ json: { job_id: job.id, status: "started" } });
      }
      const status = path.match(/^\/api\/(?:jobs|analyze\/status)\/([^/]+)$/);
      if (status) {
        const job = jobs.find(item => item.id === status[1]);
        if (job) { job.status = "completed"; job.progress = 100; return route.fulfill({ json: job }); }
      }
      return route.fulfill({ status: 404, json: { detail: "Unexpected editor fixture route: " + path } });
    });
    const input = async (id, value) => {
      const control = page.locator("#" + id);
      await control.fill(String(value));
      await control.press("Tab");
    };
    const ready = () => page.waitForFunction(() => CURRENT_HOOKS.length === 2 && !studioBusy() && !jobLoopRunning);
    const clip = () => page.evaluate(() => selectedClipPayload(selectedHook()));
    try {
      await page.goto(studio, { waitUntil: "networkidle" });
      await page.locator("#source-url").fill(source);
      await page.locator("#analyze-btn").click();
      await ready();
      await page.locator("#preview-tab-canvas").click();
      await page.waitForFunction(() => document.getElementById("local-source-canvas").readyState >= 1);
      assert.equal((await clip()).effects, null, "untouched clips retain legacy effect identity");
      assert.equal(await page.locator(".timeline-caption").count(), 3);
      await input("seek-seconds", 1.5);
      await page.waitForFunction(() => Math.abs(document.getElementById("local-source-canvas").currentTime - 1.5) < 0.025);
      assert.equal(await page.locator("#canvas-subtitle-preview").textContent(), "First phrase");
      await input("seek-seconds", 1.75);
      await page.waitForFunction(() => document.getElementById("timeline-time").textContent === "1.750s");
      assert.equal(await page.locator("#canvas-subtitle-preview").textContent(), "", "caption gaps stay empty");
      assert.equal(await page.locator(".timeline-caption.active").count(), 0);
      const playhead = await page.locator("#timeline-playhead").evaluate(node => parseFloat(node.style.left));
      assert(Math.abs(playhead - 1.75 / duration * 100) < 0.001, "playhead uses full-source seconds");
      await page.locator("#timeline-seek").focus();
      await page.locator("#timeline-seek").press("ArrowRight");
      assert.equal(Number(await page.locator("#timeline-seek").inputValue()), 1.751);
      await page.locator(".timeline-caption").nth(1).press("Enter");
      await page.waitForFunction(() => previewSourceTime === 1.9);
      await page.locator("#timeline-trim-start").focus();
      await page.locator("#timeline-trim-start").press("ArrowRight");
      assert.equal((await clip()).start, 1.251);
      await page.locator("#editor-undo").click();
      assert.equal((await clip()).start, 1.25);

      await input("clip-title", "😀".repeat(101));
      assert.equal(await page.locator("#clip-title").inputValue(), "😀".repeat(100));
      await page.locator("#editor-undo").click();
      assert.equal(await page.locator("#clip-title").inputValue(), "First clip");
      await input("clip-title", "Edited first");
      await page.evaluate(() => loadJobs());
      await page.locator("#editor-undo").click();
      assert.equal(await page.locator("#clip-title").inputValue(), "First clip");
      await page.locator("#editor-redo").click();
      await input("clip-title", "Keyboard title");
      await page.locator("#clip-title").press("ControlOrMeta+z");
      assert.equal(await page.locator("#clip-title").inputValue(), "Edited first");
      await page.locator("#clip-title").press("ControlOrMeta+Shift+z");
      assert.equal(await page.locator("#clip-title").inputValue(), "Keyboard title");
      await input("timing-start", 1.234);
      await input("timing-end", 2.987);
      assert.equal((await clip()).start, 1.234);
      assert.equal((await clip()).end, 2.987);
      await input("timing-start", 3.1);
      assert.match(await page.locator("#timing-error").textContent(), /End must follow start/);
      await page.locator("#top-render-btn").click();
      assert.equal(requests.length, 0, "invalid trim cannot reach export");
      await input("timing-start", 1.234);
      await input("timing-end", 3.209);
      assert.match(await page.locator("#timing-error").textContent(), /source duration/);
      await input("timing-end", 2.987);
      await input("caption-0", "Edited first phrase");
      await page.locator("#editor-undo").click();
      assert.equal(await page.locator("#caption-0").inputValue(), "First phrase");
      await page.locator("#editor-redo").click();
      await input("caption-start-0", 1.3);
      assert.equal((await clip()).caption_track.cues[0].start, 1.3);

      await page.locator("#subtitle-layout-panel > summary").click();
      assert.equal(await page.locator("#layout-font-size").inputValue(), "46");
      assert(await page.locator("#layout-margin-x").evaluate(field => field.checkValidity()), "exact preset horizontal margin stays valid");
      assert(await page.locator("#layout-margin-y").evaluate(field => field.checkValidity()), "exact preset vertical margin stays valid");
      await input("layout-font-size", 47);
      assert.deepEqual((await clip()).subtitle_layout, { font_size:47, bold:false, text_color:"#FFFFFF",
        outline_color:"#101010", outline_width:3, background_color:"#000000", background_opacity:0,
        position:"bottom", margin_x:80 / 1080, margin_y:560 / 1920 }, "first layout edit preserves the engine preset");
      await page.locator("#editor-undo").click();
      assert.equal((await clip()).subtitle_layout, null);
      for (const [key, value] of Object.entries(layout)) {
        const control = page.locator("#layout-" + key.replaceAll("_", "-"));
        if (typeof value === "boolean") await control.uncheck();
        else if (key.endsWith("color")) await control.evaluate((field, color) => { field.value = color; field.dispatchEvent(new Event("input", { bubbles: true })); }, value);
        else if (key === "position") await control.selectOption(value);
        else await input("layout-" + key.replaceAll("_", "-"), value);
      }
      assert.deepEqual((await clip()).subtitle_layout, layout);
      await page.locator("#subtitle-layout-name").fill("Warm captions");
      await page.getByRole("button", { name: "Save layout", exact: true }).click();
      await page.locator("#layout-reset").click();
      assert.equal((await clip()).subtitle_layout, null);
      await page.locator("#sub-mode-gold").click();
      assert.equal((await clip()).style, "gold");
      await page.locator("#editor-undo").click();
      assert.equal((await clip()).style, "clean");
      await page.locator("#saved-subtitle-layout").selectOption("0");
      await page.getByRole("button", { name: "Apply layout", exact: true }).click();
      assert.deepEqual((await clip()).subtitle_layout, layout);
      await page.locator("#editor-undo").click();
      assert.equal((await clip()).subtitle_layout, null);
      await page.locator("#editor-redo").click();
      await page.locator("#effects-panel > summary").click();
      for (const [key, value] of Object.entries(effects)) {
        if (key === "text_position") await page.locator("#effect-text-position").selectOption(value);
        else await input("effect-" + key.replaceAll("_", "-"), value);
      }
      assert.deepEqual((await clip()).effects, effects);
      await page.locator("#reset-effects").click();
      assert.equal((await clip()).effects.zoom, 1);
      assert.equal((await clip()).effects.text_overlay, "");
      await page.locator("#editor-undo").click();
      assert.deepEqual((await clip()).effects, effects);
      await page.locator(".hook-select").nth(1).click();
      await input("effect-zoom", 1.25);
      await page.locator(".hook-select").first().click();
      assert.deepEqual((await clip()).effects, effects, "other hook edits stay isolated");
      await page.locator("#editor-redo").click();
      assert.equal((await clip()).effects.zoom, 1);
      await page.locator("#editor-undo").click();
      assert.deepEqual((await clip()).effects, effects);
      const fadeTime = (await clip()).start + 0.2;
      await input("seek-seconds", fadeTime);
      await page.waitForFunction(seconds => Math.abs(previewSourceTime - seconds) < 0.025, fadeTime);
      const preview = await page.locator("#local-source-canvas").evaluate(video => {
        video.muted = true; applyEditorPreview();
        const overlay = document.getElementById("canvas-text-overlay"), caption = document.getElementById("canvas-subtitle-preview");
        const scale = document.getElementById("preview-canvas-container").clientWidth / 1080;
        return { transform:video.style.transform, filter:video.style.filter, opacity:Number(video.style.opacity), muted:video.muted,
          captionsOpacity:Number(document.querySelector(".canvas-captions").style.opacity), overlayOpacity:Number(overlay.style.opacity),
          overlayMargins:[overlay.style.left, overlay.style.right, overlay.style.top, overlay.style.bottom],
          overlayFont:parseFloat(overlay.style.fontSize) / scale, overlayOutline:parseFloat(overlay.style.webkitTextStrokeWidth) / scale,
          captionCase:caption.style.textTransform, captionShadow:caption.style.textShadow };
      });
      assert.equal(preview.transform, "scale(1.5)");
      assert.match(preview.filter, /contrast\(1.2\)/);
      assert(Math.abs(preview.opacity - 0.5) < 0.07, "seek applies video fade at source-relative time");
      assert.equal(preview.muted, true);
      assert.equal(preview.captionsOpacity, 1);
      assert.equal(preview.overlayOpacity, 1);
      assert.deepEqual(preview.overlayMargins, ["8%", "8%", "50%", "auto"]);
      assert(Math.abs(preview.overlayFont - 60) < 0.01);
      assert(Math.abs(preview.overlayOutline - 5) < 0.01);
      assert.equal(preview.captionCase, "none");
      assert.equal(preview.captionShadow, "none");
      assert.equal(await page.locator("#canvas-text-overlay").textContent(), effects.text_overlay);
      const captionColors = await page.locator("#canvas-subtitle-preview").evaluate(node => [node.style.color, node.style.backgroundColor]);
      await page.evaluate(() => document.documentElement.dataset.theme = "light");
      assert.deepEqual(await page.locator("#canvas-subtitle-preview").evaluate(node => [node.style.color, node.style.backgroundColor]), captionColors);
      await page.evaluate(() => document.documentElement.dataset.theme = "dark");

      await input("effect-text-overlay", "😀".repeat(120));
      assert.equal(await page.locator("#effect-text-overlay").getAttribute("aria-invalid"), "false");
      await input("effect-text-overlay", "😀".repeat(121));
      assert.equal(await page.locator("#effect-text-overlay").getAttribute("aria-invalid"), "true");
      assert(await page.locator("#draft-render-btn").isDisabled());
      await input("project-name", "Editor project");
      await page.locator("#project-save").click();
      assert.equal(saves, 0, "invalid effect drafts cannot be saved to a named project");
      await page.reload({ waitUntil: "networkidle" });
      await ready();
      await page.locator("#effects-panel > summary").click();
      assert.equal(await page.locator("#effect-text-overlay").inputValue(), "😀".repeat(121));
      assert.equal(await page.locator("#effect-text-overlay").getAttribute("aria-invalid"), "true");
      await input("effect-text-overlay", "Bad\u0085control");
      assert.equal(await page.locator("#effect-text-overlay").getAttribute("aria-invalid"), "true");
      await input("effect-text-overlay", "Allowed\ttab\nline");
      assert.equal(await page.locator("#effect-text-overlay").getAttribute("aria-invalid"), "false");
      await input("effect-text-overlay", effects.text_overlay);
      await page.locator("#project-save").click();
      await page.waitForFunction(() => Boolean(currentProject) && !projectLoading);
      assert.equal(saves, 1);
      assert.deepEqual(savedProject.studio.hooks[0].subtitle_layout, layout);
      assert.deepEqual(savedProject.studio.hooks[0].effects, effects);
      assert.equal(savedProject.studio.hooks[0].title, "Keyboard title");
      await input("clip-title", "Unsaved temporary title");
      await page.locator("#project-list").selectOption(projectId);
      page.once("dialog", dialog => dialog.accept());
      await page.locator("#project-open").click();
      await ready();
      assert.equal(await page.locator("#clip-title").inputValue(), "Keyboard title");
      assert.deepEqual((await clip()).effects, effects);
      assert.deepEqual((await clip()).subtitle_layout, layout);
      assert.equal((await clip()).caption_track.cues[0].text, "Edited first phrase");
      assert.equal((await clip()).caption_track.cues[0].start, 1.3);
      assert(await page.locator("#editor-undo").isDisabled(), "reopening a saved project starts its own history");

      const expected = await clip();
      for (const [id, type] of [["draft-render-btn", "draft"], ["top-render-btn", "render_clip"]]) {
        await page.locator("#" + id).click();
        await page.waitForFunction(() => !activeJobId && !jobStarting && !jobLoopRunning);
        assert.equal(requests.at(-1).type, type);
        for (const key of ["start", "end", "title", "style", "subtitle_layout", "effects", "caption_track"])
          assert.deepEqual(requests.at(-1).payload[key], expected[key], `${type} payload ${key}`);
      }
      await page.locator('[data-batch-hook="two"]').check();
      await page.locator("#batch-render-btn").click();
      await page.waitForFunction(() => !activeJobId && !jobStarting && !jobLoopRunning);
      assert.equal(requests.at(-1).type, "batch");
      assert.equal(requests.at(-1).payload.clips.length, 2);
      assert.deepEqual(requests.at(-1).payload.clips[0].effects, effects);
      assert.deepEqual(requests.at(-1).payload.clips[0].subtitle_layout, layout);
      assert.equal(requests.at(-1).payload.clips[1].effects.zoom, 1.25);
      await page.locator("#preview-tab-player").click();
      assert.match(await page.locator("#editor-preview-note").textContent(), /original video/);
      await page.locator("#preview-tab-canvas").click();
      await input("seek-seconds", 1.5);
      assert(await page.locator("#seek-seconds").evaluate(node => { node.focus(); return document.activeElement === node; }));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}px page overflow`);
      const geometry = await page.locator("#preview-canvas-container").boundingBox();
      assert(Math.abs(geometry.width / geometry.height - 9 / 16) < 0.01, "portrait edit canvas");
      if (width === 1280) {
        const screen = await page.locator(".editor-screen").boundingBox(), inspector = await page.locator(".editor-inspector").boundingBox();
        assert(inspector.x > screen.x + screen.width - 1, "wide editor keeps controls beside the portrait");
      }
      await page.locator(".club-video-wall").screenshot({ path: fileURLToPath(new URL(`studio-editor-${width}.png`, artifacts)) });
      await input("caption-0", "A longer first line\nShort");
      const fragments = await page.locator("#canvas-subtitle-preview").evaluate(node =>
        Array.from(node.getClientRects(), rect => rect.width));
      assert(fragments.length === 2 && fragments[0] > fragments[1],
        "unequal caption lines keep separate background fragments");
      const multiline = "W\n".repeat(59) + "W";
      await input("effect-text-overlay", multiline);
      await input("caption-0", multiline);
      await page.locator("#subtitle-layout-panel > summary").click();
      await input("layout-font-size", 100);
      await input("layout-margin-y", 0.35);
      const overflows = [];
      for (const position of ["top", "middle", "bottom"]) {
        await page.locator("#effect-text-position").selectOption(position);
        await page.locator("#layout-position").selectOption(position);
        for (const [selector, margin] of [["#canvas-text-overlay", 0.12], ["#canvas-subtitle-preview", 0.35]]) {
          const bounds = await page.locator(selector).boundingBox();
          const canvas = await page.locator("#preview-canvas-container").boundingBox();
          if (bounds.y < canvas.y + canvas.height * margin - 1 ||
            bounds.y + bounds.height > canvas.y + canvas.height * (1 - margin) + 1)
            overflows.push({ selector, position, bounds, canvas });
        }
        await page.locator("#preview-canvas-container").screenshot({
          path: fileURLToPath(new URL(`studio-editor-multiline-${position}-${width}.png`, artifacts)) });
      }
      assert.deepEqual(overflows, [], `${width}px multiline previews must fit their safe areas`);
      assert.equal((await clip()).effects.text_overlay, multiline, "fitting keeps the saved overlay");
      assert.equal((await clip()).subtitle_layout.font_size, 100, "fitting keeps the saved caption font size");
      assert.equal((await clip()).caption_track.cues[0].text, multiline, "fitting keeps the saved caption text");
      await input("effect-text-overlay", effects.text_overlay);
      await input("caption-0", "Edited first phrase");
      assert(await page.locator("#canvas-text-overlay").evaluate(node => Math.abs(parseFloat(node.style.fontSize) -
        document.getElementById("preview-canvas-container").clientWidth / 18) < 0.001),
      "short overlay restores its requested font size");
      assert(await page.locator("#canvas-subtitle-preview").evaluate(node => Math.abs(parseFloat(node.style.fontSize) -
        document.getElementById("preview-canvas-container").clientWidth * 100 / 1080) < 0.001),
      "short caption restores its requested font size");

      await input("caption-0", "Cool moments");
      await page.locator(".caption-word-editor > summary").first().click();
      await page.locator(".caption-word-editor").first().getByRole("button", { name: "Enter word timings" }).click();
      await page.locator(".caption-word-editor > summary").first().click();
      const cueBounds = await page.evaluate(() => { const cue = editedCaptionCues(selectedHook())[0]; return [cue.start, cue.end]; });
      const midpoint = Math.round((cueBounds[0] + cueBounds[1]) * 500) / 1000;
      for (const [word, start, end] of [[1, cueBounds[0], midpoint], [2, midpoint, cueBounds[1]]]) {
        await page.getByRole("spinbutton", { name: "Caption 1 word " + word + " start", exact: true }).fill(String(start));
        await page.getByRole("spinbutton", { name: "Caption 1 word " + word + " end", exact: true }).fill(String(end));
      }
      assert.equal(await page.locator('.caption-word-row [aria-invalid="true"]').count(), 0);
      await input("caption-0", "Replacement text");
      assert.equal(await page.locator(".caption-word-row").count(), 0, "changing text removes obsolete word controls");
      await page.locator("#editor-undo").click();
      await page.locator(".caption-word-editor > summary").first().click();
      await page.locator(".caption-word-row").first().getByRole("button", { name: "Emphasize", exact: true }).click();
      await input("seek-seconds", midpoint + .01);
      assert.equal(await page.locator("#canvas-subtitle-preview > span > span").first().evaluate(node => node.style.color), "rgb(255, 217, 61)", "default emphasis color");
      await input("layout-emphasis-words", "x".repeat(501));
      assert.match(await page.locator("#editor-field-error").textContent(), /500/);
      assert(await page.locator("#draft-render-btn").isDisabled());
      const emphasis = "moments " + "a".repeat(492);
      await input("layout-emphasis-words", emphasis);
      await page.locator("#layout-highlight-words").check();
      await page.locator("#layout-animation").selectOption("pop");
      await input("seek-seconds", cueBounds[0] + .02);
      assert.equal((await clip()).caption_track.cues[0].words[0].word, "Cool");
      assert.equal(await page.locator("#canvas-subtitle-preview > span > span").first().evaluate(node => node.style.color), "rgb(255, 217, 61)");
      assert.match(await page.locator(".canvas-caption-text").evaluate(node => node.style.transform), /scale\(1(?:, 1)?\)/, "reduced-motion preview keeps caption motion still");
      await page.locator("#creative-overlays > summary").click();
      await page.locator("#creative-overlays").getByRole("button", { name: "Add layer", exact: true }).click();
      await page.locator("#creative-overlays-0-kind").selectOption("sticker");
      await input("creative-overlays-0-text", "heart");
      await input("creative-overlays-0-start", 0);
      await input("creative-overlays-0-end", .3);
      assert.equal(await page.locator("#creative-preview-overlays svg").count(), 1, "timed sticker paints inside its interval");
      await input("seek-seconds", (await clip()).end - .01);
      assert.equal(await page.locator("#creative-preview-overlays svg").count(), 0, "timed sticker leaves outside its interval");
      await page.locator("#creative-keyframes > summary").click();
      await input("seek-seconds", (await clip()).start);
      await page.locator("#creative-keyframes").getByRole("button", { name: "Add keyframe", exact: true }).click();
      await input("seek-seconds", (await clip()).start + .5);
      await page.locator("#creative-keyframes").getByRole("button", { name: "Add keyframe", exact: true }).click();
      await input("creative-keyframes-1-zoom", 1.8);
      await input("seek-seconds", (await clip()).start + .25);
      assert.match(await page.locator("#local-source-canvas").evaluate(node => node.style.transform), /scale\(1\.65/);
      await page.locator("#creative-segments > summary").click();
      await page.locator("#creative-segments").getByRole("button", { name: "Add cut", exact: true }).click();
      await page.locator("#creative-segments").getByRole("button", { name: "Add cut", exact: true }).click();
      await input("creative-segments-1-start", 2.4);
      await input("creative-segments-1-end", 2.8);
      await page.locator("#effect-transition").selectOption("fade");
      await page.locator("#creative-tracks > summary").click();
      await page.locator("#creative-tracks").getByRole("button", { name: "Add track", exact: true }).click();
      await input("creative-tracks-0-start", 0);
      await input("creative-tracks-0-end", .3);
      const creative = await clip();
      assert.equal(creative.effects.overlays[0].text, "heart");
      assert.equal(creative.effects.keyframes.length, 2);
      assert.equal(creative.effects.segments.length, 2);
      assert.equal(creative.effects.tracks.length, 1);
      await page.evaluate(() => seekComposition(.1));
      assert.equal(await page.locator("#composition-base-video").evaluate(node => node.hidden), false);
      assert.equal(await page.locator("#creative-preview-tracks video").count(), 1);
      await page.locator("#editor-undo").click();
      assert.notEqual((await clip()).effects.tracks[0].end, .3, "timed track edits are undoable");
      await page.locator("#editor-redo").click();
      assert.equal((await clip()).effects.tracks[0].end, .3);
      const trackFile = page.locator('#creative-tracks input[type="file"]');
      assert.doesNotMatch(await trackFile.getAttribute("accept"), /audio|\.mp3/);
      await page.locator("#creative-tracks-0-kind").selectOption("audio");
      assert.match(await trackFile.getAttribute("accept"), /\.mp3/);
      assert.match(await trackFile.getAttribute("accept"), /\.mp4/);
      await trackFile.setInputFiles({ name: "interview.mp4", mimeType: "video/mp4", buffer: Buffer.from("fixture") });
      await page.waitForFunction(() => !sourceUploading);
      assert.equal((await clip()).effects.tracks[0].source, soundtrack);
      await page.evaluate(() => seekComposition(.1));
      assert.equal(await page.locator("#creative-preview-tracks audio").count(), 1);
      await page.locator("#project-save").click();
      await page.waitForFunction(() => !projectLoading);
      assert.deepEqual(savedProject.studio.hooks[0].effects, (await clip()).effects);
      assert.deepEqual(savedProject.studio.hooks[0].caption_track.cues[0].words, creative.caption_track.cues[0].words);
      const creativeExpected = await clip();
      await page.reload({ waitUntil: "networkidle" });
      await ready();
      assert.deepEqual((await clip()).effects, creativeExpected.effects, "layers, motion, cuts and tracks reopen");
      assert.equal((await clip()).subtitle_layout.emphasis_words, emphasis, "long emphasis list reopens");
      assert.deepEqual((await clip()).caption_track.cues[0].words, creativeExpected.caption_track.cues[0].words, "real word timing reopens");
      await page.locator("#draft-render-btn").click();
      await page.waitForFunction(() => !activeJobId && !jobStarting && !jobLoopRunning);
      assert.deepEqual(requests.at(-1).payload.effects, creativeExpected.effects, "creative effects reach draft export");
      assert.deepEqual(requests.at(-1).payload.caption_track, creativeExpected.caption_track, "word timing reaches draft export");
      await page.locator(".club-video-wall").screenshot({ path: fileURLToPath(new URL("studio-editor-creative-" + width + ".png", artifacts)) });
    } catch (error) {
      console.error("Editor failure state", JSON.stringify(await page.evaluate(() => ({
        mode: currentPreviewMode, time: previewSourceTime, sourceChanged: sourceChanged(), busy: studioBusy(),
        seek: (() => { const field = document.getElementById("seek-seconds"); return { value: field.value, min: field.min, max: field.max, valid: field.checkValidity(), message: field.validationMessage }; })(),
        videos: ["local-source-preview", "local-source-canvas"].map(id => { const video = document.getElementById(id); return { id, currentTime: video.currentTime, duration: video.duration, readyState: video.readyState, paused: video.paused, seeking: video.seeking, error: video.error?.message, seekable: Array.from({ length: video.seekable.length }, (_, i) => [video.seekable.start(i), video.seekable.end(i)]) }; }),
      })).catch(() => ({}))));
      await page.screenshot({ path: fileURLToPath(new URL(`studio-editor-failure-${width}.png`, artifacts)), fullPage: true }).catch(() => {});
      throw error;
    } finally { await context.close(); }
  }
}
