"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowDownToLine,
  Check,
  Crop,
  Film,
  Folder,
  FolderOpen,
  Radio,
  Save,
  Search,
  Settings2,
  Subtitles,
  X,
} from "lucide-react";
import Link from "next/link";
import { captionTrack, presetIds, presets, studioWordMs, type Preset } from "@/lib/captions";
import { HookyLogo } from "./site-shell";

const moments = [
  {
    title: "Make something worth watching",
    quote: "The best work starts when you stop waiting for permission.",
    time: "04:12",
    duration: "34s",
  },
  {
    title: "Get out of your own way",
    quote: "You don’t have to have it all figured out to begin.",
    time: "12:38",
    duration: "42s",
  },
  {
    title: "A different kind of perspective",
    quote: "Sometimes the next step is simply looking up.",
    time: "21:05",
    duration: "28s",
  },
];
const framingModes = [
  { id: "auto", label: "Auto" },
  { id: "fit", label: "Canvas fit" },
  { id: "center", label: "Center crop" },
] as const;
const captionStyles = ["auto", ...presetIds] as const;
type CaptionStyle = "auto" | Preset;
const captionLabel = (id: CaptionStyle) =>
  id === "auto" ? "Auto" : presets[id].label;

type SampleProject = {
  id: number;
  name: string;
  selected: number;
  style: CaptionStyle;
  frame: (typeof framingModes)[number]["id"];
  crop: Record<number, number>;
  topic: string;
  edits: Record<string, string>;
};
const starter: SampleProject = {
  id: 0,
  name: "Creative Mind · first cut",
  selected: 0,
  style: "auto",
  frame: "auto",
  crop: {},
  topic: "",
  edits: {},
};
const topicMatches = (topic: string) =>
  moments
    .map((m, i) => ({ m, i }))
    .filter(({ m }) =>
      topic
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
        .every((word) => `${m.title} ${m.quote}`.toLowerCase().includes(word)),
    );

function CaptionCanvas({ title, track, style, phrase, frame, studio, setStudio, children }: {
  title: string;
  track: ReturnType<typeof captionTrack>;
  style: Preset;
  phrase: number;
  frame: "fit" | "center";
  studio: boolean;
  setStudio: (studio: boolean) => void;
  children: ReactNode;
}) {
  const { words, lines, duration } = track;
  const preset = presets[style];
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);
  const first = Math.max(0, words.findIndex(word => word.phrase === phrase));
  const start = (inStudio: boolean) => inStudio ? first * studioWordMs : Math.floor((words[first]?.start ?? 0) * 100) * 10;
  const [position, setPosition] = useState(() => start(studio));
  const length = studio ? words.length * studioWordMs : duration;
  const time = Math.floor(position / 10);
  const line = !studio && lines.find(item => item.start <= time && time < item.end);
  const word = words[Math.floor(position / studioWordMs)];

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduced(motion.matches);
      if (motion.matches || document.hidden) setPlaying(false);
    };
    sync();
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  useEffect(() => {
    if (!playing || !length) return;
    let previous = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = studio ? studioWordMs : now - previous;
      previous = now;
      setPosition(value => (value + elapsed) % length);
    }, studio ? studioWordMs : 20);
    return () => window.clearInterval(timer);
  }, [playing, studio, length]);

  const selectMode = (next: boolean) => {
    setPlaying(false);
    setStudio(next);
    setPosition(start(next));
  };
  const advance = () => {
    if (!reduced) setPlaying(!playing);
    else if (studio) setPosition((position + studioWordMs) % length);
    else {
      const next = words.find(item => Math.floor(item.start * 100) > time);
      setPosition(Math.floor((next ?? words[0]).start * 100) * 10);
    }
  };
  return (
    <>
      <div className="demo-segmented caption-modes" role="group" aria-label="Caption preview">
        <button aria-pressed={studio} onClick={() => selectMode(true)}>Studio</button>
        <button aria-pressed={!studio} onClick={() => selectMode(false)}>Export</button>
      </div>
      <div className={`demo-preview frame-${frame}`}>
        {children}
        {studio && word && (
          <div className={`demo-caption caption-${style}`}>
            {(style === "gold" || style === "emerald") && <span className="caption-title">{title}</span>}
            <span className="caption-word">{word.raw}</span>
          </div>
        )}
        {!studio && line && (
          <div className="export-caption" style={{
            bottom: `${preset.margin / 19.2}%`,
            fontFamily: `${preset.font}, ${style === "emerald" ? "monospace" : "sans-serif"}`,
            fontSize: `${line.size / 10.8}cqw`,
            fontWeight: preset.bold ? 700 : 400,
            color: preset.base,
            WebkitTextStroke: `${2 * preset.outline / 10.8}cqw ${preset.edge}`,
            textShadow: preset.shadow ? `0 ${preset.shadow / 10.8}cqw #000` : "none",
            opacity: playing ? Math.min(1, line.fadeIn ? (time - line.start) / line.fadeIn : 1,
              line.fadeOut ? (line.end - time) / line.fadeOut : 1) : 1,
          }}>
            {line.rows.map((row, i) => (
              <div key={i}>
                {row.map((item, j) => (
                  <span key={j} style={{ color: Math.floor(item.start * 100) <= time ? preset.highlight : preset.base }}>
                    {j > 0 && " "}{preset.upper ? item.text.toUpperCase() : item.text}
                  </span>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
      <button className="caption-play button button-outline button-small" disabled={!words.length} onClick={advance}>
        {reduced ? "Next caption" : playing ? "Pause captions" : "Play captions"}
      </button>
      <p className="demo-preview-note">
        {studio ? "Studio shows one word at a time." : "Export highlights each word using sample timing."}
      </p>
    </>
  );
}

export function StudioDemo() {
  const [draft, setDraft] = useState(starter);
  const [studioPreview, setStudioPreview] = useState(true);
  const { id: projectId, name, selected, style, frame, topic, edits } = draft;
  const previewFrame = frame === "auto" ? "fit" : frame;
  const previewStyle = style === "auto" ? "gold" : style;
  const crop = draft.crop[selected] ?? 50;
  const updateDraft = (changes: Partial<SampleProject>) =>
    setDraft((current) => ({ ...current, ...changes }));
  const setCrop = (value: number) => {
    const positions = { ...draft.crop };
    if (value === 50) delete positions[selected];
    else positions[selected] = value;
    updateDraft({ crop: positions });
  };
  const [active, setActive] = useState("studio"),
    [notice, setNotice] = useState(false);
  const [topicInput, setTopicInput] = useState("");
  const [captionQuery, setCaptionQuery] = useState(""),
    [previewPhrase, setPreviewPhrase] = useState(0),
    [focusedPhrase, setFocusedPhrase] = useState<number | null>(null);
  const [projects, setProjects] = useState<SampleProject[]>([starter]);
  const [projectMessage, setProjectMessage] = useState("");
  const matches = topicMatches(topic),
    moment = moments[selected];
  const phrases = useMemo(() => [moment.title, moment.quote].map((original, i) => {
    const key = `${selected}-${i}`;
    return { original, key, text: edits[key] ?? original, i };
  }), [moment, selected, edits]);
  const track = useMemo(() => captionTrack(phrases, previewStyle), [phrases, previewStyle]);
  const searchWords = captionQuery.toLowerCase().match(/\S+/g) ?? [];
  const visiblePhrases = phrases.filter(({ i, text }) =>
    i === focusedPhrase || searchWords.every(word => text.toLowerCase().includes(word)),
  );
  const invalidCaption = Object.values(edits).some((text) => !text.trim());
  const current = projects.find((p) => p.id === projectId);
  const snapshot = { ...draft, name: name.trim() };
  const changed = JSON.stringify(current) !== JSON.stringify(snapshot);
  const saveProject = (asNew: boolean) => {
    if (!snapshot.name) {
      setProjectMessage("Enter a project name before saving.");
      return;
    }
    if (invalidCaption) {
      setProjectMessage("Correct empty caption phrases before saving.");
      return;
    }
    const project = { ...snapshot, id: asNew ? projects.length : projectId };
    setProjects(
      asNew
        ? [...projects, project]
        : projects.map((p) => (p.id === project.id ? project : p)),
    );
    setDraft(project);
    setProjectMessage(`Saved “${project.name}” for this page visit.`);
  };
  const openProject = (project: SampleProject) => {
    setDraft(project);
    setTopicInput(project.topic);
    setCaptionQuery("");
    setPreviewPhrase(0);
    setActive("studio");
    setNotice(false);
    setProjectMessage(`Opened “${project.name}”.`);
  };
  return (
    <div className="studio-demo">
      <div className="demo-titlebar" data-cut="studio">
        <div className="demo-brand">
          <HookyLogo /> <span>Studio</span>
        </div>
        <span className="demo-version">Interactive sample tour</span>
      </div>
      <div className="demo-shell">
        <aside className="demo-sidebar" aria-label="Sample Studio navigation">
          {[
            { id: "studio", label: "Clip editor", icon: Film },
            { id: "projects", label: "Projects", icon: FolderOpen },
            { id: "radar", label: "Channel radar", icon: Radio },
            { id: "gallery", label: "Your clips", icon: Folder },
            { id: "settings", label: "Settings", icon: Settings2 },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={active === id ? "active" : ""}
              aria-pressed={active === id}
              onClick={() => {
                setActive(id);
                setNotice(false);
              }}
            >
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ))}
          <p className="demo-sidebar-note">
            Sample data.
            <br />
            No engine connected.
          </p>
        </aside>
        <div className="demo-main">
          {active === "studio" ? (
            <>
              <div className="demo-heading">
                <div>
                  <span className="eyebrow">Creative Mind / Episode 024</span>
                  <h3>Choose your cut.</h3>
                </div>
                <button
                  className="button button-accent button-small"
                  disabled={!matches.length || invalidCaption}
                  onClick={() => setNotice(true)}
                >
                  <ArrowDownToLine size={15} />
                  Export clip
                </button>
              </div>
              <div className="demo-source">
                <Film size={15} />
                <span>Sample YouTube interview</span>
                <span>32:18</span>
              </div>
              <form
                className="demo-topic"
                onSubmit={(event) => {
                  event.preventDefault();
                  const next = topicInput.trim();
                  const found = topicMatches(next);
                  updateDraft({
                    topic: next,
                    selected:
                      found.length && !found.some(({ i }) => i === selected)
                        ? found[0].i
                        : selected,
                  });
                  setCaptionQuery("");
                  setPreviewPhrase(0);
                  setNotice(false);
                }}
              >
                <div>
                  <label htmlFor="demo-topic">
                    Clip topic <span>(optional)</span>
                  </label>
                  <input
                    id="demo-topic"
                    value={topicInput}
                    maxLength={120}
                    onChange={(event) => setTopicInput(event.target.value)}
                    placeholder="Try “permission” or “perspective”"
                  />
                </div>
                <button
                  className="button button-outline button-small"
                  type="submit"
                >
                  <Search size={15} />
                  Detect sample hooks
                </button>
                <p>
                  Tour uses word matching. The installed engine uses Gemini with
                  a labeled word-match fallback.
                </p>
              </form>
              <div className="demo-workbench">
                <div className="demo-moments">
                  <div className="demo-panel-title">
                    Suggested moments <span>{matches.length}</span>
                  </div>
                  {matches.map(({ m, i }) => (
                    <button
                      key={m.title}
                      className={`moment-card ${selected === i ? "selected" : ""}`}
                      aria-pressed={selected === i}
                      onClick={() => {
                        updateDraft({ selected: i });
                        setCaptionQuery("");
                        setPreviewPhrase(0);
                        setNotice(false);
                      }}
                    >
                      <span className="moment-info">
                        <strong>{m.title}</strong>
                        <span>
                          {m.time} · {m.duration}
                        </span>
                      </span>
                      {selected === i && <Check size={15} />}
                    </button>
                  ))}
                  {!matches.length && (
                    <div className="demo-empty" role="status">
                      <strong>No sample moments match.</strong>
                      <p>Try a broader topic or clear it.</p>
                      <button
                        className="text-action"
                        onClick={() => {
                          updateDraft({ topic: "" });
                          setTopicInput("");
                        }}
                      >
                        Clear topic
                      </button>
                    </div>
                  )}
                  <p className="score-note">
                    Illustrative suggestions. AI scores in the real Studio do
                    not predict views.
                  </p>
                </div>
                <div className="demo-preview-area">
                  <div className="demo-panel-title">
                    Caption canvas <span>Sample 9:16</span>
                  </div>
                  {matches.length ? (
                    <CaptionCanvas
                      key={JSON.stringify([selected, style, previewPhrase, ...phrases.map(p => p.text)])}
                      title={moment.title}
                      style={previewStyle}
                      frame={previewFrame}
                      studio={studioPreview}
                      setStudio={setStudioPreview}
                      track={track}
                      phrase={previewPhrase}
                    >
                      {previewFrame === "fit" && (
                        <img className="demo-ambient" src="/images/portrait.jpg" alt="" loading="lazy" />
                      )}
                      <img
                        src="/images/portrait.jpg"
                        alt="Illustrative interview portrait"
                        width="1000"
                        height="667"
                        style={previewFrame === "center" ? { objectPosition: `${crop}% center` } : undefined}
                        loading="lazy"
                      />
                      <span className="demo-preview-tag">
                        <Crop size={12} />
                        {frame === "auto" && "Auto · "}
                        {previewFrame === "center" ? "Center crop" : "Canvas fit"}
                      </span>
                    </CaptionCanvas>
                  ) : (
                    <div className="demo-preview-empty">
                      Choose a matching moment to preview.
                    </div>
                  )}
                </div>
                <div className="demo-inspector">
                  <div className="demo-panel-title">Framing &amp; captions</div>
                  <div className="demo-field-label">Framing</div>
                  <div
                    className="demo-segmented"
                    role="group"
                    aria-label="Sample framing"
                  >
                    {framingModes.map(({ id, label }) => (
                      <button
                        key={id}
                        aria-pressed={frame === id}
                        onClick={() => updateDraft({ frame: id })}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {previewFrame === "center" && matches.length > 0 && (
                    <div className="demo-crop">
                      <label htmlFor="demo-crop">Horizontal crop · {crop}%</label>
                      <button className="text-action" onClick={() => setCrop(50)}>
                        Reset crop
                      </button>
                      <input
                        id="demo-crop"
                        type="range"
                        min="0"
                        max="100"
                        value={crop}
                        aria-valuetext={`${crop}%`}
                        onChange={(event) => setCrop(event.target.valueAsNumber)}
                      />
                    </div>
                  )}
                  <div className="demo-field-label">
                    <Subtitles size={14} />
                    Caption style
                  </div>
                  <div className="demo-styles" role="group" aria-label="Sample caption style">
                    {captionStyles.map((id) => (
                      <button
                        key={id}
                        className="demo-style"
                        aria-pressed={style === id}
                        onClick={() => updateDraft({ style: id })}
                      >
                        <span className={`style-sample caption-${id}`} aria-hidden="true">
                          {id === "auto" ? <Settings2 size={16} /> : "Aa"}
                        </span>
                        <span>{captionLabel(id)}</span>
                        {style === id && <Check size={14} aria-hidden="true" />}
                      </button>
                    ))}
                  </div>
                  <div className="demo-output-spec">
                    <strong>Vertical MP4</strong>
                    <span>
                      9:16 · {style === "auto" ? "Auto (Titanium / Gold)" : captionLabel(style)} · No watermark
                    </span>
                  </div>
                </div>
              </div>
              {matches.length > 0 && (
                <div className="demo-caption-editor">
                  <div className="demo-panel-title">
                    Correct the captions{" "}
                    <span>
                      {moment.time} · {moment.duration}
                    </span>
                  </div>
                  <label htmlFor="demo-caption-search">
                    Search caption phrases
                  </label>
                  <input
                    id="demo-caption-search"
                    type="search"
                    value={captionQuery}
                    onChange={(event) => setCaptionQuery(event.target.value)}
                    placeholder="Search this moment’s words"
                  />
                  {visiblePhrases.map(({ key, text, original, i }) => (
                    <div className="demo-phrase" key={key}>
                      <label htmlFor={`demo-phrase-${i}`}>
                        Caption phrase {i + 1}
                      </label>
                      <textarea
                        id={`demo-phrase-${i}`}
                        rows={2}
                        value={text}
                        maxLength={180}
                        onFocus={() => {
                          setPreviewPhrase(i);
                          setFocusedPhrase(i);
                        }}
                        onBlur={() => setFocusedPhrase(null)}
                        onChange={(event) =>
                          updateDraft({
                            edits: { ...edits, [key]: event.target.value },
                          })
                        }
                      />
                      {!text.trim() && (
                        <p role="status">
                          Enter caption text or reset this phrase.
                        </p>
                      )}
                      {text !== original && (
                        <button
                          className="text-action"
                          onClick={() => {
                            const next = { ...edits };
                            delete next[key];
                            setPreviewPhrase(i);
                            updateDraft({ edits: next });
                          }}
                        >
                          Reset phrase {i + 1}
                        </button>
                      )}
                    </div>
                  ))}
                  {!visiblePhrases.length && (
                    <p role="status">
                      No caption phrases match.{" "}
                      <button
                        className="text-action"
                        onClick={() => setCaptionQuery("")}
                      >
                        Clear search
                      </button>
                    </p>
                  )}
                </div>
              )}
              <details className="demo-project">
                <summary>Save or open a sample project</summary>
                <div className="demo-project-body">
                  <div>
                    <label htmlFor="demo-project-name">Project name</label>
                    <input
                      id="demo-project-name"
                      value={name}
                      maxLength={120}
                      aria-describedby="demo-project-help"
                      onChange={(event) => {
                        updateDraft({ name: event.target.value });
                        setProjectMessage("");
                      }}
                    />
                  </div>
                  <div className="demo-project-actions">
                    <button
                      className="button button-outline button-small"
                      onClick={() => saveProject(false)}
                    >
                      <Save size={15} />
                      Save sample
                    </button>
                    <button
                      className="button button-outline button-small"
                      onClick={() => saveProject(true)}
                    >
                      Save as new
                    </button>
                    <button
                      className="button button-quiet button-small"
                      onClick={() => setActive("projects")}
                    >
                      <FolderOpen size={15} />
                      Open project
                    </button>
                  </div>
                  <p id="demo-project-help">
                    Sample saves last for this page visit. Installed Hooky saves
                    projects to your disk.
                  </p>
                  <p className="demo-project-status" role="status">
                    {changed
                      ? "Unsaved sample changes."
                      : "Sample matches saved project."}{" "}
                    {projectMessage}
                  </p>
                </div>
              </details>
            </>
          ) : active === "projects" ? (
            <div className="demo-project-list">
              <p className="eyebrow">Sample projects</p>
              <h3>Continue a cut.</h3>
              <p>
                Open a saved sample to restore its topic, moment, caption edits
                and style. Saves reset when this page reloads.
              </p>
              {projects.map((project) => (
                <div className="demo-project-card" key={project.id}>
                  <FolderOpen size={22} />
                  <div>
                    <strong>{project.name}</strong>
                    <span>
                      {moments[project.selected].time} · {captionLabel(project.style)}{" "}
                      captions
                    </span>
                  </div>
                  <button
                    className="button button-outline button-small"
                    onClick={() => openProject(project)}
                    aria-label={`Open sample ${project.name}`}
                  >
                    Open sample
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="demo-alt">
              <p className="eyebrow">Inside the installed app</p>
              <h3>
                {active === "radar"
                  ? "Keep your sources close."
                  : active === "gallery"
                    ? "Your clips, ready to review."
                    : "Set your creative defaults."}
              </h3>
              <p>
                {active === "radar"
                  ? "Save a YouTube channel list and discover source videos to run through the local pipeline."
                  : active === "gallery"
                    ? "Preview rendered MP4 files, download a clip and find your output on disk."
                    : "Choose your AI model, subtitle presets, framing and render settings in the local app."}
              </p>
              <Link href="/docs#web-studio" className="text-action">
                Read the Studio guide →
              </Link>
              <button
                className="button button-outline"
                onClick={() => setActive("studio")}
              >
                Back to clip editor
              </button>
            </div>
          )}
          {notice && (
            <div className="demo-notice" role="status">
              <div>
                <strong>This is a sample tour.</strong>
                <p>
                  Install Hooky to analyze your footage and export a real clip.
                </p>
                <Link href="#install" className="text-action">
                  Get Hooky →
                </Link>
              </div>
              <button
                aria-label="Dismiss export message"
                onClick={() => setNotice(false)}
              >
                <X size={20} />
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="demo-statusbar">
        <span>Sample tour</span>
        <span>Install Hooky to work with your footage.</span>
      </div>
    </div>
  );
}
