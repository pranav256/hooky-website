import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { resolve } from "node:path";
import studioPaths from "./studio-assets.cjs";

const fields = new Map(), storage = new Map();
const field = id => {
  if (!fields.has(id)) fields.set(id, { value: "", textContent: "", hidden: false, dataset: {},
    classList: { add() {}, remove() {}, toggle() {} },
    style: { setProperty(key, value) { this[key] = value; } }, setAttribute() {},
    getBoundingClientRect: () => ({ height: 0 }) });
  return fields.get(id);
};
const context = vm.createContext({
  URL, URLSearchParams, AbortSignal, Headers, console,
  window: { __PIVOCUT_TOKEN__: "PLACEHOLDER", location: { search: "" }, fetch() {}, addEventListener() {} },
  document: { addEventListener() {}, getElementById: id => ["creative-editor", "creative-preview-layers"].includes(id) ? null : field(id),
    querySelector: selector => selector === ".canvas-captions" ? field("captions") : null, querySelectorAll: () => [] },
  localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
  sessionStorage: { getItem: () => null },
  IntersectionObserver: class { observe() {} },
});
const engine = studioPaths.resolveStudioDir(process.argv[2]);
for (const name of ["caption-tools.js", "editor.js", "creative-editor.js", "studio.js", "projects.js"])
  vm.runInContext(readFileSync(resolve(engine, name), "utf8"), context, { filename: name });
const run = source => vm.runInContext(source, context);
const json = source => JSON.parse(run(`JSON.stringify(${source})`));

assert(run("validOverlayText('😀'.repeat(120))"));
assert(!run("validOverlayText('😀'.repeat(121))"));
assert(run("validOverlayText('one\\tline\\nnext\\rline')"));
for (let code = 0; code <= 159; code++) {
  if ((code < 32 || code >= 127) && ![9, 10, 13].includes(code))
    assert(!run(`validOverlayText(String.fromCharCode(${code}))`), `control U+${code.toString(16)}`);
}
assert.equal(run("editorValues(EFFECT_FIELDS, {zoom: 3}).zoom"), 3);
assert.equal(run("editorValues(EFFECT_FIELDS, {zoom: 3.1}).zoom"), 1);
assert.equal(run("editorValues(EFFECT_FIELDS, {text_overlay: '😀'.repeat(121)}).text_overlay"), "");
assert.equal(run("editorValues(SUBTITLE_FIELDS, {font_size: 24}).font_size"), 24);
assert.equal(run("editorValues(SUBTITLE_FIELDS, {margin_x: 0.26}).margin_x"), 0.08);
assert.equal(run("editorValues(SUBTITLE_FIELDS, {margin_y: 0.35}).margin_y"), 0.35);
assert.equal(run("editorValues(EFFECT_FIELDS, {overlays:[{kind: 'text', text: 'Keep me', start:0,end:1}]}).overlays?.[0].text"), "Keep me", "timed layers survive editor normalization");
for (const [style, font_size, bold, text_color, outline_color, outline_width, margin] of [
  ["hormozi", 68, true, "#FFD93D", "#000000", 7, 520],
  ["clean", 46, false, "#FFFFFF", "#101010", 3, 560],
  ["yellow", 54, true, "#FFE500", "#000000", 4, 520],
  ["gold", 62, true, "#E5C07B", "#000000", 5, 520],
  ["titanium", 62, true, "#E5C07B", "#000000", 5, 520],
  ["minimal", 50, false, "#F0F0F0", "#151515", 2, 540],
  ["emerald", 58, true, "#34D399", "#000000", 5, 520],
  ["crimson", 64, true, "#F43F5E", "#000000", 6, 520],
]) {
  assert.deepEqual(json(`previewSubtitleLayout({style:'${style}'})`), {
    font_size, bold, text_color, outline_color, outline_width, background_color: "#000000",
    background_opacity: 0, position: "bottom", margin_x: 80 / 1080, margin_y: margin / 1920,
  }, `${style} matches the engine phrase preset`);
}
assert.equal(run("hookEditorFields({}).effects"), null);
assert.equal(run("hookEditorFields({effects:null}).effects"), null);
assert.equal(run("hookEditorFields({effects:{}}).effects.zoom"), 1);
assert.deepEqual(json("restoreEditorDrafts({'effect-zoom':'4','layout-font-size':'200',ignored:'x','effect-brightness':42})"),
  { "effect-zoom": "4", "layout-font-size": "200" });

run(`
  const originalPersistStudio = persistStudio;
  updateJobControls = renderJobHistory = renderHooksList = updateSelectedHookDetails = updateOnboarding =
    updateProjectControls = invalidateDraftPreview = () => {};
  sourceForHooks = 'local:' + 'a'.repeat(32);
  document.getElementById('source-url').value = sourceForHooks;
  currentSourceDuration = 12; selectedAnalysisId = 'analysis_1'; selectedHookId = 'one';
  CURRENT_HOOKS = [
    { id: 'one', title: 'Original', start: 1.25, end: 9.5, cues: [{start:1.25,end:2.5,text:'First phrase'}], export_selected: true },
    { id: 'two', title: 'Second', start: 4, end: 10, cues: [] },
  ];
  const firstHook = selectedHook();
  recordEditorChange(firstHook, 'title'); firstHook.title = 'First edit';
  recordEditorChange(firstHook, 'title'); firstHook.title = 'Final edit';
`);
assert.equal(run("historyFor(firstHook).undo.length"), 1, "continuous typing forms one undo entry");
run("selectedHookId = 'two'; recordEditorChange(selectedHook()); selectedHook().title = 'Second edit'; selectedHookId = 'one';");
run("undoEditor();");
assert.equal(run("firstHook.title"), "Original");
assert.equal(run("CURRENT_HOOKS[1].title"), "Second edit");
assert(run("firstHook.export_selected"), "undo preserves export selection");
run("undoEditor(true);");
assert.equal(run("firstHook.title"), "Final edit");
assert(!Object.hasOwn(json("editorSnapshot(firstHook)"), "export_selected"));

run("firstHook.start = 4; firstHook.effects = { segments: [{ start: 1, end: 3 }] }; updateCaptionControls();");
assert.equal(field("caption-download").disabled, false, "a retained original cut has captions outside the trim");
run("firstHook.start = 1.25; firstHook.effects.segments[0].source = 'local:' + 'b'.repeat(32); updateCaptionControls();");
assert.equal(field("caption-download").disabled, true, "external cuts do not inherit original captions");
run("delete firstHook.effects; updateCaptionControls();");
assert.equal(field("caption-download").disabled, false, "the original trim has captions");

run(`
  firstHook.subtitle_layout = editorValues(SUBTITLE_FIELDS, {font_size: 72, text_color: '#ABCDEF'});
  firstHook.effects = editorValues(EFFECT_FIELDS, {zoom: 1.5, text_overlay: '😀'.repeat(120)});
  firstHook.editor_drafts = {'effect-contrast': '3'};
  originalPersistStudio();
  apiJson = async () => ({jobs:[{id:'analysis_1', status:'completed', url:sourceForHooks,
    result:{source_duration:12, hooks:[{id:'one',title:'Fetched original',start:1.25,end:9.5,cues:[]}]}}]});
`);
const historyLength = run("historyFor(firstHook).undo.length");
await run("loadJobs()");
assert(run("selectedHook() === firstHook"), "job refresh must preserve hook identity and undo history");
assert.equal(run("historyFor(selectedHook()).undo.length"), historyLength);
assert.equal(run("selectedHook().editor_drafts['effect-contrast']"), "3");
assert.equal(run("jobs[0].result.hooks[0].title"), "Fetched original", "job metadata still refreshes");

const clip = json("selectedClipPayload(firstHook)");
assert.equal(clip.start, 1.25);
assert.equal(clip.subtitle_layout.font_size, 72);
assert.equal(clip.subtitle_layout.text_color, "#ABCDEF");
assert.equal(clip.effects.zoom, 1.5);
assert.equal(Array.from(clip.effects.text_overlay).length, 120);
assert(!Object.hasOwn(clip, "editor_drafts"), "invalid UI drafts stay out of export JSON");
assert.equal(json("projectPayload()").studio.hooks[0].effects.zoom, 1.5);
run(`
  CURRENT_HOOKS = []; restoreStudio();
  hydrateAnalysis({id:'analysis_1',url:sourceForHooks,result:{source_duration:12,
    hooks:[{id:'one',title:'Fetched original',start:1.25,end:9.5,cues:[]}] }},true);
`);
assert.equal(run("selectedHook().title"), "Final edit");
assert.equal(run("selectedHook().effects.zoom"), 1.5);
assert.equal(run("selectedHook().subtitle_layout.font_size"), 72);
assert.equal(run("selectedHook().editor_drafts['effect-contrast']"), "3");
assert.match(run("editorValidationError(selectedHook())"), /labeled limits/);
assert.equal(run("fadeAt(1, 8, 2, 2)"), 0.5);
assert.equal(run("fadeAt(7, 8, 2, 2)"), 0.5);
assert.equal(run("fadeAt(2, 4, 4, 4)"), 0.25, "overlapping fades multiply");
assert.equal(run("fadeAt(2, 4, 5, 5)"), 0.25, "fade durations stop at clip duration like export");
assert.equal(run("fadeAt(-1, 4, 4, 4)"), 0);
assert.equal(run("fadeAt(5, 4, 4, 4)"), 0);
assert(run("validTiming(1.234, 9.876, 12)"));
assert(!run("validTiming(1, 12.001, 12)"));

run(`
  const originalUpdateTimelineClock = updateTimelineClock;
  editorChanged = updateTimelineClock = () => {};
  CURRENT_HOOKS = [{id:'preview',title:'Preview',start:0,end:4,style:'hormozi'}]; selectedHookId = 'preview';
  editEditorField('subtitle_layout', 'font_size', {id:'layout-font-size',type:'number',value:'70',
    checkValidity:()=>true,setAttribute() {}});
`);
assert.equal(run("selectedHook().subtitle_layout.text_color"), "#FFD93D", "first edit preserves preset color");
assert.equal(run("selectedHook().subtitle_layout.margin_y"), 520 / 1920);
assert.equal(run("selectedHook().subtitle_layout.background_opacity"), 0);
for (const title of ["😀".repeat(100), "a".repeat(99) + "😀x"]) {
  field("clip-title").value = title;
  run("editClipTitle(document.getElementById('clip-title'))");
  const expected = Array.from(title).slice(0, 100).join("");
  assert.equal(run("selectedHook().title"), expected);
  assert.equal(field("clip-title").value, expected);
}
for (const style of ["yellow", "titanium"]) {
  run(`
    activeSubtitleMode = '${style}'; selectedHook().style = '${style}'; selectedHook().title = '😀'.repeat(100);
    originalPersistStudio(); CURRENT_HOOKS = []; restoreStudio();
  `);
  assert.equal(run("activeSubtitleMode"), style, "global preset recovery");
  run(`hydrateAnalysis({id:'analysis_1',url:sourceForHooks,result:{source_duration:12,
    hooks:[{id:'preview',title:'Fetched title',start:0,end:4,cues:[]}] }},true)`);
  assert.equal(run("selectedHook().style"), style, "per-hook preset recovery");
  assert.equal(run("selectedHook().title"), "😀".repeat(100), "accepted Unicode title survives recovery");
}
run(`
  window._restoredTiming = [];
  hydrateAnalysis({id:'analysis_1',url:sourceForHooks,result:{source_duration:12,
    hooks:[{id:'preview',title:'😀'.repeat(101),start:0,end:4,cues:[]}] }});
`);
assert.equal(run("selectedHook().title"), "😀".repeat(100), "fetched titles fit the saved-project limit");

run(`
  selectedHook().style = 'gold'; selectedHook().subtitle_layout = null;
  selectedHook().effects = {video_fade_in:4,video_fade_out:4,text_overlay:'Persistent text'};
  previewSourceTime = 2; currentPreviewMode = 'canvas';
  document.getElementById('preview-canvas-container').clientWidth = 270;
  document.getElementById('local-source-canvas').muted = true;
  applyEditorPreview();
`);
assert.equal(field("local-source-canvas").style.opacity, 0.25);
assert.equal(Number(field("captions").style.opacity), 1, "video fade leaves captions opaque");
assert.equal(Number(field("canvas-text-overlay").style.opacity), 1, "video fade leaves overlay opaque");
assert.equal(field("local-source-canvas").muted, true, "preview updates respect mute state");
assert.match(field("canvas-subtitle-preview").style.fontFamily, /Montserrat/);
assert.equal(field("canvas-subtitle-preview").style.textTransform, "uppercase");
assert.notEqual(field("canvas-subtitle-preview").style.textShadow, "none");
assert.equal(field("canvas-text-overlay").style.fontSize, "15px");
assert.equal(field("canvas-text-overlay").style.webkitTextStroke, "1.25px #000000");
assert.match(field("canvas-text-overlay").style.fontFamily, /Arial/);
for (const [position, top, bottom, transform] of [
  ["middle", "50%", "auto", "translateY(-50%)"], ["bottom", "auto", "12%", "none"], ["top", "12%", "auto", "none"],
]) {
  run(`selectedHook().effects.text_position = '${position}'; applyEditorPreview()`);
  const {style} = field("canvas-text-overlay");
  assert.deepEqual([style.left, style.right, style.top, style.bottom, style.transform], ["8%", "8%", top, bottom, transform]);
}
run("selectedHook().subtitle_layout = previewSubtitleLayout(selectedHook()); applyEditorPreview()");
assert.equal(field("canvas-subtitle-preview").style.textTransform, "none");
assert.equal(field("canvas-subtitle-preview").style.textShadow, "none", "custom layout matches export shadow and case");

const canvas = field("preview-canvas-container");
canvas.classList.toggle = (name, hidden) => { if (name === "hidden") canvas.hidden = hidden; };
Object.defineProperty(canvas, "clientWidth", { get: () => canvas.hidden ? 0 : 270 });
for (const id of ["local-source-canvas", "local-source-preview"]) field(id).pause = () => {};
for (const id of ["canvas-video-frame", "youtube-embed-frame"]) field(id).hasAttribute = () => false;
run(`
  scheduleCaptionPreview = () => {};
  updateTimelineClock = originalUpdateTimelineClock;
  switchPreviewMode("player");
  applyEditorPreview();
  switchPreviewMode("canvas");
`);
assert.equal(parseFloat(field("canvas-subtitle-preview").style.fontSize), 62 / 4,
  "returning to the canvas sizes captions after the canvas becomes visible");

for (const mode of ["canvas", "player"]) {
  const video = field(mode === "canvas" ? "local-source-canvas" : "local-source-preview");
  Object.assign(video, {muted:true,paused:true,hasAttribute:()=>true,play:async()=>{}});
  run(`currentPreviewMode = '${mode}'`);
  await run("togglePreviewPlayback()");
  assert.equal(video.muted, mode === "player", "explicit canvas playback enables source audio; player keeps native mute");
}
run("let retryPayload; switchTab = () => {}; startJob = async (type, url, payload) => { retryPayload = payload; }");
for (const effects of [undefined, null, {}, {zoom:1.25}]) {
  context.retryFixture = {id:"legacy",type:"render_clip",url:run("sourceForHooks"),start:0,end:4,...(effects === undefined ? {} : {effects})};
  await run("retryJob(retryFixture)");
  assert.deepEqual(json("retryPayload.effects"), effects ?? null, "retry preserves legacy or explicit effect values");
}
console.log("PASS Studio editor state, preview parity, Unicode validation, history, recovery and payload checks");
