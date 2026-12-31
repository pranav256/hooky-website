import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { checkStudioEditor } from "./check-studio-editor.mjs";

const studio = process.env.STUDIO_URL || "http://127.0.0.1:8000";
const artifacts = new URL("../.design-review/", import.meta.url);
await mkdir(artifacts, { recursive: true });
const browser = await chromium.launch({ headless: true });
const errors = [];
let currentPage;
const source = "https://www.youtube.com/watch?v=abcdefghijk";
const cues = [
  { start: 12.5, end: 17, text: "Maya explains what went wrong with our startup." },
  { start: 17, end: 24, text: "We built too many features before talking to customers." },
  { start: 24, end: 33, text: "One clear decision saves everyone time." },
];
const hook = { id: "topic_1", title: "Talk to customers first", category: "AI topic match",
  start: 12.5, end: 33, start_fmt: "0:13", end_fmt: "0:33", duration: "20.5s",
  hook_quote: cues[0].text, reason: "The speaker explains a startup mistake and its lesson.",
  cues, dialogue: cues.map(cue => ({ time: String(cue.start), text: cue.text })), words: ["Maya", "explains"] };
try {
  for (const width of [390, 768, 1440, 1728]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    currentPage = page;
    page.on("pageerror", error => errors.push(error.message));
    let jobs = [], starts = 0, exportPayload;
    let recoveryReply, recoveryError = "";
    function savedIndices(job) {
      const count = job.request?.clips?.length || job.result?.hooks?.length || 0;
      const saved = new Set(job.status === "completed" ? Array.from({length: count}, (_, index) => index)
        : Array.isArray(job.result?.clips) ? job.result.clips.filter(clip => clip.status === "completed").map(clip => clip.index)
        : Array.from({length: job.output_files?.length || 0}, (_, index) => index));
      for (const child of jobs.filter(child => child.request?.resume_of === job.id))
        for (const index of savedIndices(child)) saved.add(child.request.resume_indices[index]);
      return [...saved];
    }
    let releaseUpload;
    await context.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin === new URL(studio).origin) return route.fallback();
      if (url.hostname === "www.youtube-nocookie.com") return route.fulfill({ contentType: "text/html", body: "Source video fixture" });
      return route.abort();
    });
    await page.route("**/api/**", route => {
      const request = route.request(), path = new URL(request.url()).pathname;
      if (path === "/api/doctor") return route.fulfill({ json: { checks: [{ name: "FFmpeg", ok: true, required: true }], gpu: "Fixture CPU" } });
      if (path === "/api/env") return route.fulfill({ json: { values: {}, raw: "" } });
      if (path === "/api/outputs") return route.fulfill({ json: { files: [], folders: [], count: 0 } });
      if (path === "/api/channels") return route.fulfill({ json: { channels: [] } });
      if (path === "/api/jobs") return route.fulfill({ json: { jobs } });
      if (path === "/api/projects") return route.fulfill({ json: { projects: [] } });
      if (path === "/api/captions/export") return route.fallback();
      const recovery = path.match(/^\/api\/jobs\/([^/]+)\/recovery$/);
      if (recovery) return route.fulfill(recoveryError ? {status: 409, json: {detail: recoveryError}} : {json: recoveryReply || {
        completed_indices: savedIndices(jobs.find(job => job.id === recovery[1])), replace_indices: [], active: false,
      }});
      if (path === `/api/sources/${"a".repeat(32)}/video`) return route.fulfill({
        path: fileURLToPath(new URL("../public/stories/clip-1.mp4", import.meta.url)),
        contentType: "video/mp4",
      });
      if (path === "/api/sources") return new Promise(resolve => {
        releaseUpload = () => resolve(route.fulfill({ json: { url: "local:" + "a".repeat(32), title: "Uploaded sample", duration: 12, width: 640, height: 360 } }));
      });
      if (["/api/analyze/start", "/api/jobs/render_clip", "/api/jobs/batch", "/api/jobs/draft"].includes(path)) {
        const payload = request.postDataJSON();
        const type = path.includes("analyze") ? "analyze" : path.endsWith("batch") ? "batch" : path.endsWith("draft") ? "draft" : "render_clip";
        const job = { id: `${type}_${++starts}`, type, status: "running", progress: 0,
          created_at: Date.now()/1000, updated_at: Date.now()/1000, logs: [], request: payload,
          url: payload.url, title: payload.title || "", result: null };
        if (type === "analyze") job.result = { status: "success", video_title: "Lessons from a small team",
          topic: payload.topic, selection_mode: "ai", hooks: payload.topic === "quantum physics" ? [] : [hook],
          recommended_framing: "fit", recommended_style: "clean", source_duration: 40 };
        else exportPayload = payload;
        jobs.unshift(job);
        return route.fulfill({ json: { job_id: job.id, status: "started" } });
      }
      const status = path.match(/^\/api\/(?:jobs|analyze\/status)\/([^/]+)(\/cancel)?$/);
      if (status) {
        const job = jobs.find(job => job.id === status[1]);
        if (status[2]) job.status = "cancelled";
        else if (job.type === "analyze") { job.status = "completed"; job.progress = 100; }
        return route.fulfill({ json: job });
      }
      return route.fulfill({ status: 404, json: { detail: "Unexpected fixture route" } });
    });
    await page.goto(studio, { waitUntil: "networkidle" });
    assert(await page.locator("#draft-preview").isHidden());
    await page.locator("#source-url").fill(source);
    await page.getByLabel("Clip topic", { exact: false }).fill("startup mistakes");
    await page.locator("#clip-topic").press("Enter");
    await page.waitForFunction(() => !activeJobId && CURRENT_HOOKS.length === 1);
    assert.equal(jobs[0].request.topic, "startup mistakes");
    assert.match(await page.locator("#topic-results-summary").textContent(), /startup mistakes.*1 matches/);
    assert.equal(await page.locator(".caption-phrase textarea").count(), 3);
    assert(!String(await page.locator("#hooks-container").textContent()).includes("undefined%"));
    await page.getByLabel("Find a caption", { exact: true }).fill("customers");
    assert.equal(await page.locator(".caption-phrase textarea").count(), 1);
    await page.locator("#caption-search").fill("");
    const first = page.locator("#caption-0");
    await first.fill("Corrected Maya explains the startup mistake.");
    assert.match(await page.locator("#caption-edit-status").textContent(), /saved in this browser/);
    const downloadEvent = page.waitForEvent("download");
    await page.getByRole("button", { name: "Save SRT", exact: true }).click();
    const download = await downloadEvent;
    assert.equal(download.suggestedFilename(), "pivocut-captions.srt");
    const chunks = [];
    for await (const chunk of await download.createReadStream()) chunks.push(chunk);
    const subtitles = Buffer.concat(chunks).toString("utf8");
    assert.equal(subtitles, "1\r\n00:00:00,000 --> 00:00:04,500\r\nCorrected Maya explains the startup mistake.\r\n\r\n" +
      "2\r\n00:00:04,500 --> 00:00:11,500\r\nWe built too many features before talking to customers.\r\n\r\n" +
      "3\r\n00:00:11,500 --> 00:00:20,500\r\nOne clear decision saves everyone time.\r\n\r\n");
    assert.match(await page.locator("#caption-edit-status").textContent(), /download started/);
    await page.locator("#caption-editor").screenshot({path: fileURLToPath(new URL(`caption-srt-${width}.png`, artifacts))});
    await page.route("**/api/captions/export", route => route.fulfill({status: 400, json: {detail: "Caption source changed. Your edits are kept."}}));
    await page.locator("#caption-download").click();
    await page.waitForFunction(() => document.getElementById("caption-edit-status").textContent.includes("Caption source changed"));
    assert.equal(await first.inputValue(), "Corrected Maya explains the startup mistake.");
    await page.unroute("**/api/captions/export");
    await page.evaluate(() => loadJobs());
    assert.equal(await page.locator("#caption-0").inputValue(), "Corrected Maya explains the startup mistake.");
    await page.locator("#preview-tab-canvas").click();
    assert.match(await page.locator("#canvas-subtitle-preview").textContent(), /Corrected/);
    const captionContrast = await page.evaluate(() => {
      const luminance = (color) => color.match(/[\d.]+/g).slice(0, 3).map(Number)
        .map(value => value / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
        .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
      const results = [];
      for (const appearance of ["light", "dark"]) {
        document.documentElement.dataset.theme = appearance;
        for (const subtitle of ["clean", "gold", "emerald", "hormozi", "crimson", "minimal"]) {
          setSubtitleMode(subtitle);
          for (const word of document.querySelectorAll("#canvas-subtitle-preview > span")) {
            const style = getComputedStyle(word);
            const background = style.backgroundColor === "rgba(0, 0, 0, 0)" ? "rgb(0, 0, 0)" : style.backgroundColor;
            const [light, dark] = [luminance(style.color), luminance(background)].sort((a, b) => b - a);
            results.push({ appearance, subtitle, ratio: (light + .05) / (dark + .05) });
          }
        }
      }
      document.documentElement.dataset.theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      setSubtitleMode("clean");
      return results;
    });
    assert(captionContrast.every(result => result.ratio >= 4.5), JSON.stringify(captionContrast));
    await first.focus();
    await first.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.id), "caption-start-0");
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForFunction(() => CURRENT_HOOKS.length === 1 && !jobsLoading);
    assert.equal(await page.locator("#clip-topic").inputValue(), "startup mistakes");
    assert.equal(await page.locator("#caption-0").inputValue(), "Corrected Maya explains the startup mistake.");
    await page.locator("#caption-0").fill("Café 😊 你好");
    await page.locator("#caption-0").evaluate(field => { field.setSelectionRange(5, 5); field.dispatchEvent(new Event("select")); });
    await page.getByRole("button", { name: "Split caption 1 at cursor", exact: true }).click();
    assert.equal(await page.locator(".caption-phrase textarea").count(), 4);
    assert.equal(await page.locator("#caption-0").inputValue(), "Café");
    assert.equal(await page.locator("#caption-1").inputValue(), "😊 你好");
    assert.equal(await page.locator("#caption-end-0").inputValue(), "15");
    assert.equal(await page.locator("#caption-start-1").inputValue(), "15");
    assert.match(await page.locator("#caption-edit-status").textContent(), /estimated timing/);
    assert.equal(await page.evaluate(() => document.activeElement.id), "caption-0");
    await page.locator("#caption-editor").screenshot({ path: fileURLToPath(new URL(`caption-tools-${width}.png`, artifacts)) });
    await page.getByRole("button", { name: "Undo caption change", exact: true }).click();
    assert.equal(await page.locator(".caption-phrase textarea").count(), 3);
    assert.equal(await page.locator("#caption-0").inputValue(), "Café 😊 你好");
    await page.locator("#caption-0").evaluate(field => { field.setSelectionRange(5, 5); field.dispatchEvent(new Event("select")); });
    await page.locator("#caption-split-0").click();
    await page.locator("#caption-search").fill("Café");
    assert(await page.locator("#caption-merge-0").isDisabled());
    await page.locator("#caption-search").fill("");
    await page.locator("#caption-merge-0").click();
    assert.equal(await page.locator("#caption-0").inputValue(), "Café\n😊 你好");
    await page.locator("#caption-later").click();
    assert.equal(await page.locator("#caption-start-0").inputValue(), "12.6");
    assert.equal(await page.locator("#caption-end-2").inputValue(), "33.1");
    await page.locator("#caption-undo").click();
    assert.equal(await page.locator("#caption-start-0").inputValue(), "12.5");
    await page.locator("#caption-start-0").fill("12.75");
    await page.locator("#caption-end-0").fill("14.5");
    await page.locator("#caption-end-0").press("Tab");
    const trackDownload = page.waitForEvent("download");
    await page.locator("#caption-download").click();
    const trackFile = await trackDownload;
    const trackStream = await trackFile.createReadStream(), trackParts = [];
    for await (const part of trackStream) trackParts.push(part);
    assert.match(Buffer.concat(trackParts).toString("utf8"), /00:00:00,250 --> 00:00:02,000\r\nCafé\r\n😊 你好/);
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForFunction(() => CURRENT_HOOKS.length === 1 && !jobsLoading);
    assert.equal(await page.locator("#caption-0").inputValue(), "Café\n😊 你好");
    assert.equal(await page.locator("#caption-start-0").inputValue(), "12.75");
    await page.locator("#caption-end-0").fill("12");
    await page.locator("#caption-end-0").press("Tab");
    assert(await page.locator("#caption-download").isDisabled());
    assert.match(await page.locator("#caption-edit-status").textContent(), /End must be after start/);
    await page.locator("#caption-editor").screenshot({ path: fileURLToPath(new URL(`caption-invalid-${width}.png`, artifacts)) });
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForFunction(() => CURRENT_HOOKS.length === 1 && !jobsLoading);
    assert.equal(await page.locator("#caption-end-0").inputValue(), "12");
    assert(await page.locator("#caption-download").isDisabled());
    assert.equal(await page.locator("#caption-end-0").getAttribute("aria-invalid"), "true");
    await page.locator("#caption-end-0").fill("");
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForFunction(() => CURRENT_HOOKS.length === 1 && !jobsLoading);
    assert.equal(await page.locator("#caption-end-0").inputValue(), "");
    assert(await page.locator("#caption-download").isDisabled());
    await page.locator("#caption-end-0").fill("41");
    await page.locator("#caption-end-0").press("Tab");
    assert(await page.locator("#caption-download").isDisabled());
    await page.locator("#caption-reset").click();
    await page.locator("#caption-0").fill("");
    await page.locator("#caption-1").fill("Another edit");
    assert.match(await page.locator("#caption-edit-status").textContent(), /Enter caption text/);
    assert(await page.locator("#draft-render-btn").isDisabled());
    await page.locator("#top-render-btn").click();
    assert.equal(starts, 1);
    assert.match(await page.locator("#studio-alert").textContent(), /Correct caption text or timing/);
    await page.locator("#caption-reset").click();
    assert.equal(await page.locator("#caption-0").inputValue(), cues[0].text);
    assert(await page.locator("#studio-alert").isHidden());
    await page.locator("#caption-0").fill("Corrected <script> caption & quote.");
    assert.equal(await page.locator("#caption-editor script").count(), 0);
    await page.locator("#caption-0").fill("Maya explains why our startup failed.");
    await page.locator("#source-url").fill("https://example.com/changed");
    await page.locator("#caption-search").fill("Maya");
    assert(await page.locator("#caption-0").isDisabled());
    assert(await page.locator("#caption-reset").isDisabled());
    assert(await page.locator("#draft-render-btn").isDisabled());
    await page.locator("#source-url").fill(source);
    await page.locator("#caption-search").fill("");
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    await page.getByRole("button", { name: "Render 10-second draft", exact: true }).click();
    await page.waitForFunction(() => Boolean(activeJobId));
    jobs[0].status = "completed";
    jobs[0].result = { draft_url: "data:video/mp4;base64," };
    await page.waitForFunction(() => !activeJobId);
    assert(await page.locator("#draft-preview").isVisible());
    assert.match(await page.locator("#studio-alert").textContent(), /Draft preview ready/);
    await page.locator("#draft-preview").getByRole("button", { name: "Close preview" }).click();
    assert(await page.locator("#draft-preview").isHidden());

    await page.locator("#top-render-btn").click();
    await page.waitForFunction(() => Boolean(activeJobId));
    assert(await page.locator("#local-video-file").isDisabled());
    assert.equal(exportPayload.caption_edits[0].text, "Maya explains why our startup failed.");
    assert.equal(exportPayload.caption_edits[0].start, 12.5);
    await page.locator("#caption-search").fill("Maya");
    assert(await page.locator("#caption-0").isDisabled());
    assert(await page.locator("#caption-reset").isDisabled());
    await page.locator("#job-cancel-btn").click();
    await page.waitForFunction(() => !activeJobId);
    assert(await page.locator("#local-video-file").isEnabled());
    await page.locator("#clip-topic").fill("quantum physics");
    await page.locator("#analyze-btn").click();
    await page.waitForFunction(() => !activeJobId && currentAnalysisTopic === "quantum physics");
    assert.equal(await page.locator(".hook-select").count(), 0);
    assert.match(await page.locator("#hooks-container").textContent(), /No matching spoken moments/);
    assert(await page.locator("#top-render-btn").isDisabled());
    for (const legacy of [false, true]) {
      const hooks = [0, 1, 2].map(index => ({ ...hook, id: `rank_${index}`, title: `Rank ${index + 1}`, start: index * 30, end: index * 30 + 20 }));
      const failed = { id: `make_failed_${legacy}`, type: "make", status: "failed", progress: 75,
        created_at: Date.now()/1000, logs: [], target: source,
        request: { target: source, style: "gold", framing: "fit" },
        output_files: legacy ? ["first.mp4"] : ["first.mp4", "last.mp4"],
        result: { video_title: "Saved source", hooks, ...(legacy ? {} : { clips: [
          { index: 0, status: "completed" }, { index: 1, status: "failed" }, { index: 2, status: "completed" },
        ] }) } };
      jobs.unshift(failed);
      await page.evaluate(() => { switchTab("studio"); return loadJobs(); });
      const history = page.locator(".jobs-history");
      if (!await history.evaluate(element => element.open)) await history.locator("summary").click();
      const row = page.locator("#jobs-list li").filter({ hasText: failed.id });
      assert.match(await row.textContent(), legacy ? /1 of 3 clips recorded/ : /2 of 3 clips recorded/);
      await row.getByRole("button", { name: "Resume unfinished clips", exact: true }).click();
      await page.waitForFunction(() => Boolean(activeJobId));
      assert.deepEqual(exportPayload.clips.map(clip => clip.title), legacy ? ["Rank 2", "Rank 3"] : ["Rank 2"]);
      assert.equal(exportPayload.video_title, "Saved source");
      assert.equal(exportPayload.style, "gold");
      assert.equal(exportPayload.framing, "fit");
      assert.equal(exportPayload.resume_of, failed.id);
      assert.deepEqual(exportPayload.resume_indices, legacy ? [1, 2] : [1]);
      const recovery = jobs[0];
      recovery.status = legacy ? "failed" : "completed";
      recovery.output_files = ["recovered.mp4"];
      recovery.result = { clips: recovery.request.clips.map((clip, index) => ({
        index, status: index === 0 ? "completed" : "failed",
      })) };
      await page.waitForFunction(() => !activeJobId);
      await page.evaluate(() => loadJobs());
      if (legacy) {
        assert.match(await row.textContent(), /2 of 3 clips recorded/);
        const recoveryRow = page.locator("#jobs-list li").filter({ hasText: recovery.id });
        await recoveryRow.getByRole("button", { name: "Resume unfinished clips", exact: true }).click();
        await page.waitForFunction(() => Boolean(activeJobId));
        assert.deepEqual(exportPayload.clips.map(clip => clip.title), ["Rank 3"]);
        assert.equal(exportPayload.resume_of, recovery.id);
        assert.deepEqual(exportPayload.resume_indices, [1]);
        jobs[0].status = "completed";
        jobs[0].output_files = ["last-recovered.mp4"];
        jobs[0].result = { clips: [{ index: 0, status: "completed" }] };
        await page.waitForFunction(() => !activeJobId);
      }
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForFunction(() => !jobsLoading);
      if (!await history.evaluate(element => element.open)) await history.locator("summary").click();
      assert.match(await row.textContent(), /3 of 3 clips recorded/);
      assert.equal(await row.getByRole("button", { name: "Resume unfinished clips", exact: true }).count(), 0);
      const beforeRetry = starts;
      await page.evaluate(job => retryJob(job), failed);
      assert.equal(starts, beforeRetry, "Original history requeued clips already recovered by a descendant");
      if (legacy && [390, 1440].includes(width)) {
        await history.scrollIntoViewIfNeeded();
        await history.screenshot({ path: new URL(`studio-resume-${width}.png`, artifacts).pathname.replace(/^\/([A-Za-z]:)/, "$1") });
      }
    }
    const deleted = {id: "batch_deleted", type: "batch", status: "completed", logs: [],
      request: {url: source, style: "clean", framing: "center", clips: [
        {...hook, crop_x: 0.2, caption_edits: [{start: cues[0].start, end: cues[0].end, text: "Saved correction"}]},
      ]}, output_files: ["deleted.mp4"]};
    jobs.unshift(deleted);
    const history = page.locator(".jobs-history");
    await history.evaluate(element => { element.open = false; });
    await page.evaluate(() => loadJobs());
    await history.locator("summary").focus();
    await history.locator("summary").press("Enter");
    const deletedRow = page.locator("#jobs-list li").filter({hasText: deleted.id});
    const checkSaved = deletedRow.getByRole("button", {name: "Check saved clips", exact: true});
    await checkSaved.waitFor({state: "visible"});
    await checkSaved.focus();
    await page.evaluate(() => renderJobHistory());
    assert(await page.evaluate(() => document.querySelector('[data-job-id="batch_deleted"] button') === document.activeElement));
    const beforeCheck = starts;
    recoveryError = "Output storage unavailable. Reconnect it before retrying.";
    await checkSaved.press("Enter");
    await page.waitForFunction(() => document.getElementById("jobs-status").textContent.includes("Output storage unavailable"));
    assert.equal(starts, beforeCheck);
    recoveryError = "";
    recoveryReply = {completed_indices: [], replace_indices: [0], active: false};
    page.once("dialog", dialog => dialog.dismiss());
    await checkSaved.click();
    await page.waitForFunction(() => document.getElementById("jobs-status").textContent === "No clips were regenerated.");
    assert.equal(starts, beforeCheck);
    page.once("dialog", dialog => dialog.accept());
    await deletedRow.getByRole("button").click();
    await page.waitForFunction(() => Boolean(activeJobId));
    assert.deepEqual(exportPayload.resume_indices, [0]);
    assert.equal(exportPayload.replace_missing, true);
    assert.equal(exportPayload.clips[0].crop_x, 0.2);
    assert.equal(exportPayload.clips[0].caption_edits[0].text, "Saved correction");
    await page.locator("#job-cancel-btn").click();
    await page.waitForFunction(() => !activeJobId);
    recoveryReply = undefined;
    await page.evaluate(() => showJob({id: "batch_progress", type: "batch", status: "failed", progress: 95,
      result: {batch: {processed: 3, saved: 2, total: 3, current: 3, clip_progress: 100}}}));
    assert.match(await page.locator("#stepper-status-text").textContent(), /3\/3 processed.*2 saved.*current clip 100%/);
    assert.equal(await page.locator("#stepper-percent").textContent(), "95%");
    await page.locator("#local-video-file").setInputFiles({ name: "meeting.mp4", mimeType: "video/mp4", buffer: Buffer.from("upload fixture") });
    await page.waitForFunction(() => sourceUploading);
    assert(await page.locator("#analyze-btn").isDisabled());
    assert(await page.locator("#execute-make-btn").isDisabled());
    assert(await page.locator("#source-url").isDisabled());
    assert(await page.locator("#batch-render-btn").isDisabled());
    assert(await page.locator("#draft-render-btn").isDisabled());
    assert(await page.locator("#project-open").isDisabled());
    assert(await page.locator("#project-name").isDisabled());
    const uploadDeadline = Date.now() + 5000;
    while (!releaseUpload && Date.now() < uploadDeadline) await new Promise(resolve => setTimeout(resolve, 20));
    assert(releaseUpload);
    releaseUpload();
    await page.waitForFunction(() => !sourceUploading);
    assert(await page.locator("#source-url").isEnabled());
    assert.equal(await page.locator("#source-url").inputValue(), "local:" + "a".repeat(32));
    const player = page.locator("#local-source-preview");
    await player.evaluate(async video => { video.muted = true; await video.play(); });
    assert(await page.locator("#player-placeholder").isHidden());
    await page.locator("#preview-tab-canvas").click();
    assert(await player.evaluate(video => video.paused));
    await page.locator("#preview-tab-player").click();
    await player.evaluate(video => video.play());
    await page.locator("#tab-settings").click();
    assert(await player.evaluate(video => video.paused));
    await context.close();
    console.log(`Passed topic/caption workflow and Make resume at ${width}px`);
  }
  await checkStudioEditor(browser, studio, artifacts, errors);
  assert.deepEqual(errors, []);
} catch (error) {
  if (currentPage && !currentPage.isClosed())
    await currentPage.screenshot({ path: new URL("studio-features-failure.png", artifacts).pathname.replace(/^\/([A-Za-z]:)/, "$1"), fullPage: true }).catch(() => {});
  await writeFile(new URL("studio-features-errors.json", artifacts), JSON.stringify({ error: String(error), errors }, null, 2));
  throw error;
} finally {
  await browser.close();
}
