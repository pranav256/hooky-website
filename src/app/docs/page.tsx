"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/site-shell";
import { ANDROID_APK, ANDROID_RELEASE, ANDROID_REPO, ANDROID_VERSION, INSTALL_COMMANDS } from "@/lib/constants";
import { presetIds, presets } from "@/lib/captions";

function CommandCard({
  command,
  tag,
  children,
}: {
  command: string;
  tag: string;
  children: ReactNode;
}) {
  return (
    <div className="cli-command-card">
      <div className="cli-header">
        <code>{command}</code>
        <span className="cli-tag">{tag}</span>
      </div>
      <p>{children}</p>
    </div>
  );
}

function ConfigRow({ name, value, children }: { name: ReactNode; value?: string; children: ReactNode }) {
  return (
    <tr>
      <td>{typeof name === "string" ? <code>{name}</code> : name}</td>
      <td>{value ? <code>{value}</code> : "—"}</td>
      <td>{children}</td>
    </tr>
  );
}

const SECTIONS = [
  { id: "quickstart", label: "Quickstart & Setup" },
  { id: "pipeline", label: "The Autonomous Pipeline" },
  { id: "web-studio", label: "Web Studio Manual" },
  { id: "topic-clipping", label: "Topic clipping" },
  { id: "caption-editing", label: "Caption corrections" },
  { id: "named-projects", label: "Named projects" },
  { id: "cli", label: "CLI Reference" },
  { id: "config", label: "Config & Environment" },
  { id: "subtitles", label: "Subtitles & Styling" },
  { id: "faq", label: "FAQ & Troubleshooting" },
];

function DocsSidebar() {
  const [activeSection, setActiveSection] = useState("quickstart");
  const [searchQuery, setSearchQuery] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const [searchText, setSearchText] = useState<string[]>([]);

  useEffect(() => {
    const elements = SECTIONS.map(({ id }) => document.getElementById(id));
    setSearchText(SECTIONS.map(({ id, label }, i) =>
      `${id} ${label} ${elements[i]?.textContent || ""}`.toLowerCase(),
    ));
    let frame = 0;
    const updateSection = () => {
      frame = 0;
      const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      for (let i = elements.length - 1; i >= 0; i--) {
        const section = elements[i];
        if (!section) continue;
        const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
        if (section.getBoundingClientRect().top <= padding + margin + 1) {
          setActiveSection(section.id);
          return;
        }
      }
      setActiveSection("quickstart");
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(updateSection);
    };
    const onHashChange = () => {
      const id = window.location.hash.slice(1);
      if (SECTIONS.some((section) => section.id === id)) setActiveSection(id);
      else onScroll();
    };
    onHashChange();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const searchWords = searchQuery.toLowerCase().match(/\S+/g) ?? [];
  const filteredSections = searchWords.length
    ? SECTIONS.filter((_, i) => searchWords.every(word => searchText[i]?.includes(word)))
    : SECTIONS;

  return (
    <aside className="docs-sidebar">
      <div className="docs-search-box">
        <input
          ref={searchInput}
          type="search"
          aria-label="Search documentation"
          aria-controls="docs-section-links"
          placeholder="Search docs"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="docs-search-input"
        />
        {searchWords.length > 0 && (
          <div className="docs-search-feedback">
            <span role="status">
              {filteredSections.length} matching{" "}
              {filteredSections.length === 1 ? "section" : "sections"}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                searchInput.current?.focus();
              }}
            >
              Clear search
            </button>
          </div>
        )}
      </div>

      <nav
        id="docs-section-links"
        className="docs-nav-list"
        aria-label="Documentation sections"
      >
        <span className="docs-nav-category">DOCUMENTATION</span>
        <div className="docs-section-links">
          {filteredSections.length === 0 && (
            <p className="docs-search-empty">
              No sections found. Try “setup” or “captions”.
            </p>
          )}
          {filteredSections.map((sec) => (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              onClick={() => setActiveSection(sec.id)}
              aria-current={
                activeSection === sec.id ? "location" : undefined
              }
              className={`docs-sidebar-link ${activeSection === sec.id ? "active" : ""}`}
            >
              {sec.label}
            </a>
          ))}
        </div>
      </nav>

      <div className="docs-sidebar-footer">
        <p className="docs-meta-text">Pivocut Engine 1.0.0</p>
        <p className="docs-meta-sub">MIT Licensed · Open Source</p>
      </div>
    </aside>
  );
}

export default function DocsPage() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current);
  }, []);

  async function handleCopy(platform: keyof typeof INSTALL_COMMANDS) {
    try {
      await navigator.clipboard.writeText(INSTALL_COMMANDS[platform]);
      setCopiedKey(platform);
    } catch {
      setCopiedKey("clipboard-error");
    }
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopiedKey(null), 2500);
  }

  return (
    <div id="top" className="site-shell docs-page">
      <a className="skip-link" href="#docs-content">Skip to documentation</a>
      <SiteHeader docs />
      <div className="docs-container">
        <DocsSidebar />
        <main id="docs-content" className="docs-main" tabIndex={-1}>
          {copiedKey === "clipboard-error" && (
            <p role="status" className="doc-callout">
              Clipboard unavailable. Select and copy the command text.
            </p>
          )}
          <section id="quickstart" className="docs-section">
            <div className="docs-header">
              <span className="docs-tag">Getting started</span>
              <h1>
                Make your <span className="serif-word">first cut.</span>
              </h1>
              <p className="docs-lede">
                To cut your own video, install the Android app or run Studio on
                your computer. On desktop, Whisper transcribes speech locally
                and FFmpeg renders your clip. AI selection sends transcript text
                to Gemini using your key.
              </p>
            </div>

            <div className="doc-callout tip" id="covers">
              <strong>Try a cover in your browser</strong>
              <p>
                Choose a sample in the <Link href="/#gallery">gallery</Link>. Change the headline,
                select Bold, Script or Print and drag Framing to move the picture.
                Save cover downloads a separate 1080 × 1920 PNG. Play clip shows the original captioned MP4.
              </p>
              <p>
                In the <Link href="/#phone">Android demo</Link>, swipe up on a cover or use Next clip,
                then choose Edit cover. The two demos share edits until you reload.
              </p>
              <p>
                In the updated desktop Studio, open Your clips and choose Edit cover on a finished video.
                Pick a frame, change the headline or crop, then download the cover. The original video stays intact.
                Check the release notes for tools available in the published APK.
              </p>
            </div>
            <div className="doc-callout tip" id="android">
              <strong>Android 6.0 or newer</strong>
              <p>
                <a href={ANDROID_APK}>Download Android APK</a> (v{ANDROID_VERSION}) and open the file to install Pivocut.
                If prompted, allow installs from your browser or file manager. Add your Gemini key in Settings for AI selection.
              </p>
              <p>
                The app sends Gemini caption text, selected images and, when captions are missing, audio segments. The full video stays on your device.
              </p>
              <p>
                <a href={ANDROID_RELEASE}>Release notes and SHA-256</a> · <a href={ANDROID_REPO}>Android source code</a>
              </p>
            </div>

            <div className="doc-callout tip">
              <strong>Automated desktop setup</strong>
              <p>
                The <code>main.sh</code> and <code>main.ps1</code> launchers
                manage Python dependencies and check prerequisites. Run{" "}
                <code>doctor</code> first and follow any instructions for your
                operating system, then use <code>setup</code> to configure
                Pivocut.
              </p>
            </div>

            <h2>1. Installation</h2>
            <p>
              Clone the repository and launch the all-in-one runner for your
              operating system:
            </p>

            {(["unix", "windows"] as const).map((platform) => (
              <div className="code-block" key={platform}>
                <div className="code-header">
                  <span>
                    {platform === "unix"
                      ? "macOS / Linux"
                      : "Windows (PowerShell)"}
                  </span>
                  <button onClick={() => handleCopy(platform)}>
                    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={copiedKey === platform ? 3 : 2.2}>
                      {copiedKey === platform ? <path d="M20 6L9 17l-5-5" /> : <>
                        <rect x="9" y="9" width="13" height="13" rx="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </>}
                    </svg>
                    {copiedKey === platform ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre tabIndex={0} aria-label={`${platform === "unix" ? "macOS and Linux" : "Windows"} installation commands`}>
                  <code>{INSTALL_COMMANDS[platform]}</code>
                </pre>
              </div>
            ))}

            <h2>2. Check your system and API key</h2>
            <p>
              Doctor checks local dependencies without calling Gemini. Fix
              missing dependencies, then save <code>GEMINI_API_KEY</code> with{" "}
              <code>./main.sh setup</code> or <code>.\main.ps1 setup</code>. A
              missing key does not block Doctor.
            </p>
            <h2>3. Analyze and export your first clip</h2>
            <p>
              Open Studio with <code>./main.sh web</code> or{" "}
              <code>.\main.ps1 web</code>. Paste a YouTube URL and choose Detect
              hooks. Select a moment, edit timing, then Export clip. Retrieve
              the MP4 in Output Gallery or <code>output/</code>.
            </p>
            <h2>What the launcher prepares</h2>
            <ol className="docs-steps-list">
              <li>
                <strong>FFmpeg Check:</strong> Auto-installs FFmpeg &amp;
                FFprobe using Homebrew (macOS), apt/dnf/pacman (Linux), or
                winget (Windows).
              </li>
              <li>
                <strong>Package Manager:</strong> Installs <code>uv</code> (the
                ultra-fast Python package installer) if not present.
              </li>
              <li>
                <strong>Virtual Environment:</strong> Creates <code>.venv</code>{" "}
                and installs the project dependencies.
              </li>
              <li>
                <strong>Configuration:</strong> Auto-generates your local{" "}
                <code>.env</code> file from <code>.env.example</code>.
              </li>
              <li>
                <strong>Web Studio Launch:</strong> Boots the Web Studio at{" "}
                <code>http://127.0.0.1:8000</code> and pops open your default
                web browser!
              </li>
            </ol>
          </section>

          <section id="pipeline" className="docs-section">
            <div className="docs-header">
              <span className="docs-tag">ARCHITECTURE</span>
              <h2 className="docs-section-title">The Autonomous Pipeline</h2>
              <p className="docs-lede">
                Follow a source from discovery and transcript analysis to
                selected moments, captions, and vertical exports.
              </p>
            </div>

            <div className="pipeline-flow-diagram">
              <div className="flow-step">
                <span className="flow-number">01</span>
                <h4>Discovery / Radar</h4>
                <p>
                  Scans <code>channels.txt</code> or accepts raw URLs in{" "}
                  <code>links.txt</code>.
                </p>
              </div>
              <div className="flow-arrow">→</div>
              <div className="flow-step">
                <span className="flow-number">02</span>
                <h4>Gemini AI</h4>
                <p>
                  Transcript analysis and moment scoring to help you select
                  clips.
                </p>
              </div>
              <div className="flow-arrow">→</div>
              <div className="flow-step">
                <span className="flow-number">03</span>
                <h4>Whisper Sync</h4>
                <p>
                  Word-level timing from source captions and local Whisper
                  transcription.
                </p>
              </div>
              <div className="flow-arrow">→</div>
              <div className="flow-step">
                <span className="flow-number">04</span>
                <h4>9:16 Framing</h4>
                <p>
                  Choose automatic framing, a blurred fit canvas, or a centered
                  crop.
                </p>
              </div>
              <div className="flow-arrow">→</div>
              <div className="flow-step">
                <span className="flow-number">05</span>
                <h4>Caption Burn</h4>
                <p>
                  Hormozi kinetic pop subtitles rendered via vector ASS stream.
                </p>
              </div>
              <div className="flow-arrow">→</div>
              <div className="flow-step">
                <span className="flow-number">06</span>
                <h4>Atomic Export</h4>
                <p>
                  Validated FFmpeg output is published after encoding. Studio
                  jobs interrupted by a restart can be retried explicitly.
                </p>
              </div>
            </div>

            <h2>Where your footage goes</h2>
            <div className="docs-grid-two">
              <div className="docs-card">
                <h3>Desktop processing</h3>
                <p>
                  Studio keeps your video on your computer and sends transcript
                  text to Gemini for AI selection. Downloading a link contacts the
                  source site. If you publish a clip, the platform receives it.
                </p>
              </div>
              <div className="docs-card">
                <h3>Software and API costs</h3>
                <p>
                  The desktop engine is free software under the MIT license, with no software
                  minute caps or watermarks. Processing speed depends on your
                  hardware. AI selection uses your Gemini API key, so
                  Google&apos;s API pricing and quotas apply.
                </p>
              </div>
            </div>
          </section>

          <section id="web-studio" className="docs-section">
            <div className="docs-header">
              <span className="docs-tag">USER INTERFACE</span>
              <h2 className="docs-section-title">Desktop Studio</h2>
              <p className="docs-lede">
                Use the local Studio to find moments by topic, adjust timing,
                correct captions, choose framing and save named projects. You
                review the cut before exporting an MP4.
              </p>
            </div>

            <h2>Launching the Studio</h2>
            <p>
              Run the launcher without arguments or specify the <code>web</code>{" "}
              command:
            </p>
            <div className="code-block">
              <pre tabIndex={0} aria-label="Launch Studio command">
                <code>./main.sh web</code>
              </pre>
            </div>

            <div className="docs-image-card">
              <img
                src="/images/engine_studio.webp"
                alt="Pivocut Studio with a portrait canvas, clip timing and illustrative captions"
                width={1440}
                height={1000}
                loading="lazy"
              />
              <div className="docs-image-meta">
                <span>Desktop Studio with sample data</span>
                <span style={{ color: "var(--accent)" }}>
                  http://127.0.0.1:8000
                </span>
              </div>
            </div>

            <h2>Core Web Studio Features</h2>
            <ul className="docs-feature-list">
              <li>
                <strong>Topic-guided detection:</strong> Enter an optional clip
                topic before Detect hooks. Review matching moments and any
                fallback notice.{" "}
                <a href="#topic-clipping">Read the topic guide.</a>
              </li>
              <li>
                <strong>Caption editing</strong> lets you search phrases, correct text,
                split or merge captions and adjust their timing. Reset captions
                to restore the source.{" "}
                <a href="#caption-editing">Read the caption guide.</a>
              </li>
              <li>
                <strong>Named projects:</strong> Save your source, moments,
                timing, corrections and styling to disk. Reopen a project after
                restarting Studio.{" "}
                <a href="#named-projects">Read the project guide.</a>
              </li>
              <li>
                <strong>Source and style previews:</strong> Toggle between
                source playback and a sample caption canvas. The canvas previews
                subtitle styling; the exported MP4 shows the actual framing and
                timing.
              </li>
              <li>
                <strong>Intelligent Framing Selector:</strong>
                <ul>
                  <li>
                    <code>Auto</code>: Uses the source analysis recommendation.
                    Choose Fit to preserve multiple speakers or slides.
                  </li>
                  <li>
                    <code>Fit (Gaussian Blur)</code>: Fits the full 16:9 video
                    in the center while generating a dynamic blurred background.
                  </li>
                  <li>
                    <code>Center Crop (9:16)</code>: Directly crops the middle
                    region and renders a vertical 9:16 clip. This is a fixed
                    center crop; it does not track a moving speaker.
                  </li>
                </ul>
              </li>
              <li>
                <strong>Subtitle styles:</strong> Auto uses the suggested style
                and falls back to Titanium. The command line calls it Gold and
                accepts both names. See <a href="#subtitles">all seven styles</a>,
                including the Yellow preset available in the renderer.
              </li>
              <li>
                <strong>Editable timing:</strong> Enter start and end seconds,
                or nudge either boundary by 0.5 seconds. Export uses your edited
                range.
              </li>
              <li>
                <strong>Settings Manager:</strong> View and edit your{" "}
                <code>.env</code> file with automatic credential masking (
                <code>••••••••</code>) for Instagram passwords and API keys.
              </li>
              <li>
                <strong>Output Gallery:</strong> Instant in-browser playback for
                all rendered MP4 clips with one-click file download.
              </li>
            </ul>

            <div className="docs-grid-two docs-screenshots">
              <div className="docs-image-card" style={{ margin: 0 }}>
                <img
                  src="/images/engine_settings.webp"
                  alt="Pivocut Settings Editor"
                  width={1440}
                  height={1000}
                  loading="lazy"
                />
                <div className="docs-image-meta">
                  <span>Environment Configuration (.env)</span>
                </div>
              </div>
              <div className="docs-image-card" style={{ margin: 0 }}>
                <img
                  src="/images/engine_radar.webp"
                  alt="Pivocut Channel Radar Monitor"
                  width={1440}
                  height={1000}
                  loading="lazy"
                />
                <div className="docs-image-meta">
                  <span>Channel Radar (channels.txt)</span>
                </div>
              </div>
            </div>

            <div className="doc-callout security">
              <strong>Local security and token authentication</strong>
              <p>
                Web Studio binds strictly to loopback (<code>127.0.0.1</code>),
                creates a secure local access token and reuses it across
                launches, and validates local hosts and origins to
                protect against malicious web scripts or DNS rebinding.
              </p>
            </div>
          </section>

          <section id="topic-clipping" className="docs-section">
            <div className="docs-header">
              <span className="docs-tag">Find a moment</span>
              <h2 className="docs-section-title">Topic-guided clipping</h2>
              <p className="docs-lede">
                Give hook detection a subject to look for across the transcript,
                such as “pricing mistakes” or “getting started”.
              </p>
            </div>
            <ol className="docs-feature-list">
              <li>Open a local file or paste a YouTube URL in Studio.</li>
              <li>
                Enter an optional <strong>Clip topic</strong>, then choose{" "}
                <strong>Detect hooks</strong>. Leave it empty for general moment
                selection.
              </li>
              <li>
                Review the suggested moments, read their dialogue and adjust the
                start/end times.
              </li>
            </ol>
            <p>
              The number of suggestions depends on the transcript and your topic.
              The scores help you review the results. They don’t predict views.
            </p>
            <div className="doc-callout">
              <strong>No matches or unavailable AI</strong>
              <p>
                If Gemini cannot complete selection, Studio labels a
                word-matching fallback. If no moments match, broaden the topic
                or clear it and try again. An empty result is not a finished
                clip.
              </p>
            </div>
            <p>
              The topic guides <strong>Detect hooks</strong>; it does not
              silently change the separate parts pipeline or channel workflow.
              Source preparation may reuse a recent cache, but rendering time
              still depends on your source, hardware and settings.
            </p>
          </section>

          <section id="caption-editing" className="docs-section">
            <div className="docs-header">
              <span className="docs-tag">Refine the words</span>
              <h2 className="docs-section-title">
                Edit caption text and timing
              </h2>
              <p className="docs-lede">
                Fix a name, spelling or phrase before it is burned into the
                exported clip.
              </p>
            </div>
            <ol className="docs-feature-list">
              <li>Select a moment and open its caption phrases.</li>
              <li>
                Search for the words you want to correct. Search filters the
                phrases; it does not delete them.
              </li>
              <li>
                Edit the phrase text. Preview the caption style and use
                <strong> Reset</strong> to restore the original when needed.
              </li>
              <li>
                Place the cursor inside a phrase and choose <strong>Split at cursor</strong>.
                Check the estimated timing. Use <strong>Merge with next</strong> to join
                adjacent phrases after clearing the caption search.
              </li>
              <li>
                Set each caption&apos;s start and end in source seconds, or shift all
                captions by 0.1 seconds. Times must stay inside the source video.
                Captions outside the selected clip are excluded from exports.
              </li>
              <li>
                <strong>Undo caption change</strong> reverses the last split, merge or
                shift. Typing another text or timing edit clears that undo step.
                Inspect a rendered draft before exporting the final MP4.
              </li>
              <li>
                Use <strong>Save SRT</strong> in Studio or the Android caption
                editor to keep a separate subtitle file. Captions are trimmed
                to your cut and timed from zero. Gaps, Unicode and multiple
                lines are preserved. Styling stays in the MP4.
              </li>
            </ol>
            <p>
              The original source cues remain unchanged. Corrections belong to
              your Studio work and can be saved in a named project. Source
              playback and the caption styling canvas are separate previews.
              The canvas advances one word every 380 milliseconds. With reduced
              motion enabled, use <strong>Next caption</strong> to step through
              the words. Check the MP4 for your clip’s final framing and timing.
            </p>
            <div className="doc-callout">
              <strong>If the source or selection changed</strong>
              <p>
                Studio rejects outdated caption edits instead of applying them
                to different source cues. Reopen the current moment and review
                its phrases before making corrections again.
              </p>
            </div>
          </section>

          <section id="named-projects" className="docs-section">
            <div className="docs-header">
              <span className="docs-tag">Continue your work</span>
              <h2 className="docs-section-title">Named local projects</h2>
              <p className="docs-lede">
                Save a cut deliberately, give it a name, and reopen it next time
                you use Studio.
              </p>
            </div>
            <ul className="docs-feature-list">
              <li>
                <strong>Save project:</strong> Saves the current project,
                including later changes.
              </li>
              <li>
                <strong>Save as new:</strong> Creates a separate snapshot for a
                different cut or styling variation.
              </li>
              <li>
                <strong>Open project:</strong> Restores the source URL, topic,
                all suggested moments, selected moment, timing, caption
                corrections, framing and subtitle choices.
              </li>
            </ul>
            <p>
              Projects use versioned JSON files in{" "}
              <code>STATE_DIR/web_projects</code>, separate from job history and
              temporary source caches. They survive Studio restarts and history
              cleanup. Keep this directory if you move your Pivocut state to
              another machine.
            </p>
            <div className="doc-callout">
              <strong>A project is an editing snapshot</strong>
              <p>
                It does not back up source media or copy projects to the cloud.
                The source must still be available when you export. Browser
                draft recovery helps with an interrupted tab; use Save project
                for a deliberate disk save.
              </p>
            </div>
            <p>
              If another tab saved a newer project revision, Studio blocks an
              outdated overwrite. Open the latest saved project before
              continuing, or use Save as new to preserve your separate changes.
            </p>
          </section>

          <section id="cli" className="docs-section">
            <div className="docs-header">
              <span className="docs-tag">TERMINAL REFERENCE</span>
              <h2 className="docs-section-title">CLI Command Reference</h2>
              <p className="docs-lede">
                Every feature in Pivocut can be scripted headlessly or scheduled
                via cron / Task Scheduler.
              </p>
            </div>

            <CommandCard command="./main.sh web" tag="PORTAL">
              Launches the FastAPI Web Studio server, generates session
              credentials, and opens your default browser at{" "}
              <code>http://127.0.0.1:8000</code>.
            </CommandCard>

            <CommandCard command="./main.sh make" tag="AUTOMATION">
              Autonomous batch clipping engine. Reads handles from{" "}
              <code>channels.txt</code> and links from <code>links.txt</code>,
              extracts top viral moments, downloads source media, burns
              subtitles, and outputs finished 9:16 clips to{" "}
              <code>output/</code>.
            </CommandCard>

            <CommandCard command="./main.sh doctor" tag="DIAGNOSTICS">
              Checks FFmpeg/FFprobe and local Python dependencies without a
              live API call. <code>./main.sh doctor live</code> explicitly
              tests your Gemini key and model availability.
            </CommandCard>

            <CommandCard command="./main.sh channels" tag="RADAR">
              Shows active entries in <code>channels.txt</code>. Use{" "}
              <code>./main.sh make</code> to discover videos and process the
              source queue.
            </CommandCard>

            <CommandCard command="./main.sh parts [URL or file.mp4]" tag="SERIES">
              Splits long interviews or stories into a serialized &quot;Part
              1, Part 2, Part 3...&quot; series, using sentence and scene
              boundaries to avoid cutting speakers mid-sentence.
            </CommandCard>

            <CommandCard command="./main.sh queue" tag="PUBLISHER">
              Shows the local Instagram publishing queue. Publishing is a
              separate, explicit <code>./main.sh post</code> command.
            </CommandCard>
          </section>

          <section id="config" className="docs-section">
            <div className="docs-header">
              <span className="docs-tag">CONFIGURATION</span>
              <h2 className="docs-section-title">Config &amp; Environment</h2>
              <p className="docs-lede">
                Customize Pivocut&apos;s AI models, FFmpeg quality profiles,
                subtitle typography, and Instagram safe posting windows.
              </p>
            </div>

            <h2>
              <code>.env</code> Configuration Keys
            </h2>
            <div className="docs-table-wrap">
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Variable</th>
                    <th>Default</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  <ConfigRow name="GEMINI_API_KEY">
                    Google Gemini API key from Google AI Studio. Pricing and quotas depend on your project.
                  </ConfigRow>
                  <ConfigRow name="GEMINI_MODEL" value="gemini-3.8-flash">
                    Primary Gemini model for transcript reasoning and viral
                    scoring.
                  </ConfigRow>
                  <ConfigRow name="GEMINI_MODEL_FALLBACKS" value="gemini-3.1-flash-lite,gemini-flash-latest">
                    Automatic fallback chain if rate limits or quota caps are
                    hit.
                  </ConfigRow>
                  <ConfigRow name="QUALITY" value="highest">
                    Source download profile: <code>highest</code> uses up to
                    1440p for long videos and 2160p for short videos;{" "}
                    <code>high</code> uses 1080p and 1440p. Exports remain
                    1080×1920.
                  </ConfigRow>
                  <ConfigRow name="WHISPER_MODEL" value="tiny">
                    Whisper model size: <code>tiny</code>, <code>base</code>,
                    or <code>small</code>.
                  </ConfigRow>
                  <ConfigRow name="WHISPER_COMPUTE" value="int8">
                    CPU quantization mode. Memory and speed depend on the
                    model and source duration.
                  </ConfigRow>
                  <ConfigRow name="SUB_STYLE" value="hormozi">
                    Common presets: <code>hormozi</code>, <code>clean</code>,
                    and <code>yellow</code>. Run <code>./main.sh styles</code>
                    to list all supported presets and aliases.
                  </ConfigRow>
                  <ConfigRow name="SUB_FONT" value="Preset font">
                    Font family for burned ASS subtitles.
                  </ConfigRow>
                  <ConfigRow name="PARTS_BACKGROUND" value="blur">
                    Background for 9:16 portrait fit: <code>blur</code>{" "}
                    (Gaussian) or <code>plain</code>.
                  </ConfigRow>
                  <ConfigRow name={<><code>IG_USERNAME</code> / <code>IG_PASSWORD</code></>}>
                    Optional Instagram credentials for autonomous Reels
                    publishing.
                  </ConfigRow>
                  <ConfigRow name="QUEUE_MIN_GAP_MINUTES" value="60">
                    Minimum randomized cooldown interval between social
                    uploads.
                  </ConfigRow>
                </tbody>
              </table>
            </div>

            <h2>
              <code>channels.txt</code> Radar Syntax
            </h2>
            <p>
              Add YouTube channel handles to monitor and auto-clip top
              performers:
            </p>
            <div className="code-block">
              <pre tabIndex={0} aria-label="Channel configuration example">
                <code>{`# Syntax: @handle | limit=N | min_views=N | scan=N
@hubermanlab | limit=3 | min_views=250000 | scan=20
https://www.youtube.com/@TheDiaryOfACEO | limit=2 | min_views=500000
@lexfridman | limit=1`}</code>
              </pre>
            </div>

            <h2>
              <code>links.txt</code> Direct Ingestion Syntax
            </h2>
            <p>
              Target specific YouTube URLs or local video files with inline
              overrides:
            </p>
            <div className="code-block">
              <pre tabIndex={0} aria-label="Video links configuration example">
                <code>{`# Syntax: URL_OR_PATH | clips=N | min=S max=S | style=STYLE
https://www.youtube.com/watch?v=dQw4w9WgXcQ | clips=auto | style=hormozi
D:/Videos/Podcast_Episode_42.mp4 | clips=5 | min=20 max=55 | style=yellow`}</code>
              </pre>
            </div>
          </section>

          <section id="subtitles" className="docs-section">
            <div className="docs-header">
              <span className="docs-tag">ANIMATION &amp; CAPTIONS</span>
              <h2 className="docs-section-title">Subtitles &amp; Styling</h2>
              <p className="docs-lede">
                Studio shows the active word, with the clip title above it for
                Titanium and Emerald. The exported video highlights each word
                as it starts and keeps earlier words highlighted until the line
                changes. Compare both views in the <Link href="/#cockpit">sample editor</Link>.
              </p>
            </div>

            <div className="docs-grid-three">
              {presetIds.map(id => {
                const preset = presets[id];
                return (
                  <div className="style-card" key={id}>
                    <h3>{preset.label}</h3>
                    <p>{preset.font} · Up to {preset.limit} words per group</p>
                    <div className="style-preview" style={{
                      color: preset.base,
                      fontFamily: `${preset.font}, ${id === "emerald" ? "monospace" : "sans-serif"}`,
                      fontWeight: preset.bold ? 700 : 400,
                      textTransform: preset.upper ? "uppercase" : "none",
                    }}>
                      <span style={{ color: preset.highlight }}>Find the</span> moment
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section id="faq" className="docs-section">
            <div className="docs-header">
              <span className="docs-tag">SUPPORT</span>
              <h2 className="docs-section-title">FAQ &amp; Troubleshooting</h2>
              <p className="docs-lede">
                Answers to common questions regarding hardware, quotas, and
                troubleshooting.
              </p>
            </div>

            <div className="faq-list">
              <div className="faq-item">
                <h3>Do I need an NVIDIA GPU to run Pivocut?</h3>
                <p>
                  <strong>No.</strong> Local transcription uses Whisper on the
                  CPU with <code>int8</code> by default. Rendering uses FFmpeg
                  CPU encoding. Processing speed and memory use depend on your
                  machine, source duration, and model size.
                </p>
              </div>

              <div className="faq-item">
                <h3>How much does the Google Gemini API cost?</h3>
                <p>
                  Pivocut uses your Gemini API key for transcript analysis.
                  Available models, free allowances, pricing, and quotas depend
                  on your Google project. Check Google AI Studio before running
                  analysis; Pivocut does not guarantee free API usage.
                </p>
              </div>

              <div className="faq-item">
                <h3>How does publishing handle retries?</h3>
                <p>
                  Pivocut incorporates human-like jitter intervals (60–120 minutes
                  between posts), configurable posting hour windows (e.g. 5 PM
                  to midnight), and atomic upload locks. It marks posts with an
                  uncertain outcome state rather than immediately retrying,
                  reducing accidental double-posts. Publishing still follows
                  Instagram&apos;s rules and cannot guarantee account safety.
                </p>
              </div>

              <div className="faq-item">
                <h3>What should I do if FFmpeg is missing?</h3>
                <p>
                  Run <code>./main.sh doctor</code> (or{" "}
                  <code>.\main.ps1 doctor</code>). The launcher will detect that
                  FFmpeg is missing and offer to install it automatically via
                  your system package manager.
                </p>
              </div>
            </div>
          </section>
        </main>
      </div>

      <SiteFooter />
    </div>
  );
}
