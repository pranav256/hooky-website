import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  Crop,
  Film,
  FolderOpen,
  HardDrive,
  Radio,
  Search,
  SlidersHorizontal,
  Subtitles,
  Terminal,
} from "lucide-react";
import { SiteFooter } from "@/components/site-shell";
import { CoverStories } from "@/components/cover-stories";
import { FaqAccordion, InstallTerminal } from "@/components/home-controls";
import { StudioDemo } from "@/components/studio-demo";
import { ANDROID_APK, ANDROID_RELEASE, ANDROID_VERSION, REPO_URL } from "@/lib/constants";
import "./home.css";
import "./stories.css";

const features = [
  {
    icon: Search,
    title: "Find a moment by topic.",
    body: "Ask for a subject or leave the topic blank. Review the suggested moments against the transcript before you export.",
    detail: "Topic-guided clipping",
    href: "/docs#topic-clipping",
  },
  {
    icon: Subtitles,
    title: "Get the words right.",
    body: "Search caption phrases, correct a name or a line, and preview the changes. Your corrections carry through to the exported clip.",
    detail: "Searchable, editable captions",
    href: "/docs#caption-editing",
  },
  {
    icon: FolderOpen,
    title: "Pick up where you left off.",
    body: "Save a named project with its source, moments, timing, captions and styling. Reopen it after a Studio restart.",
    detail: "Named local projects",
    href: "/docs#named-projects",
  },
];
const steps = [
  {
    n: "01",
    title: "Choose your footage.",
    body: "Open a local video or paste a YouTube link in the desktop Studio. Use footage you have permission to edit.",
    example: "Local file or YouTube URL",
    icon: Film,
  },
  {
    n: "02",
    title: "Choose the part that matters.",
    body: "Use your Gemini key for suggestions. Read the transcript and adjust where the clip starts and ends.",
    example: "04:12 → 04:46 / 34 seconds",
    icon: Search,
  },
  {
    n: "03",
    title: "Finish it in your style.",
    body: "Correct captions, choose center crop or fit, and render a vertical MP4 on your machine.",
    example: "9:16 / MP4 / No watermark",
    icon: Crop,
  },
];
export default function Home() {
  return (
    <div id="top" className="website">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <CoverStories>
        <section id="capabilities" className="section features-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Inside Pivocut</p>
              <h2>Make the <em>final cut.</em></h2>
            </div>
            <p>
              Pivocut is an open-source video clipper. Install Studio to work with your own footage, or download the standalone Android app.
            </p>
          </div>
          <div className="feature-list">
            {features.map(({ icon: Icon, title, body, detail, href }) => (
              <article className="feature-row" key={title}>
                <div className="feature-label">
                  <Icon size={22} />
                  <span>{detail}</span>
                </div>
                <div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
                <Link
                  href={href}
                  aria-label={`Read about ${detail.toLowerCase()}`}
                >
                  <ArrowUpRight size={22} />
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section id="workflow" className="section workflow-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">From source to short</p>
              <h2>Your first <em>short.</em></h2>
            </div>
            <Link className="text-action" href="/docs#quickstart">
              Read the quickstart <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="workflow-grid">
            {steps.map(({ n, title, body, example, icon: Icon }) => (
              <article className="workflow-step" key={n}>
                <div className="step-top">
                  <span>{n}</span>
                  <Icon size={22} />
                </div>
                <h3>{title}</h3>
                <p>{body}</p>
                <span className="step-example">{example}</span>
              </article>
            ))}
          </div>
        </section>

        <section id="cockpit" className="section studio-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Studio / Interactive tour</p>
              <h2>Try the <em>captions.</em></h2>
            </div>
            <p>
              Try a sample script and compare caption styles. Changes stay in this tab until you reload. Install Studio to render a video.
            </p>
          </div>
          <StudioDemo />
          <div className="studio-details">
            <span>
              <Crop size={16} /> Auto, fit &amp; crop
            </span>
            <span>
              <Subtitles size={16} /> Caption presets
            </span>
            <span>
              <FolderOpen size={16} /> Saved projects
            </span>
            <Link href="/docs#web-studio">
              Read the Studio guide <ArrowUpRight size={15} />
            </Link>
          </div>
        </section>

        <section className="toolkit-section">
          <div className="section toolkit-inner">
            <div>
              <p className="eyebrow">Desktop tools</p>
              <h2>Working in <em>batches?</em></h2>
            </div>
            <div className="toolkit-grid">
              <article>
                <Radio size={22} />
                <h3>Channel radar</h3>
                <p>
                  Keep a local list of YouTube channels and discover videos to
                  run through the pipeline.
                </p>
              </article>
              <article>
                <Terminal size={22} />
                <h3>A scriptable CLI</h3>
                <p>
                  Process a list of local files or split a longer video into numbered parts from your terminal.
                </p>
              </article>
              <article>
                <SlidersHorizontal size={22} />
                <h3>Practical controls</h3>
                <p>
                  Choose model and render settings, check dependencies, review
                  output, and cancel or retry jobs.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section id="compare" className="section ownership-section">
          <div className="ownership-copy">
            <p className="eyebrow">Cost and privacy</p>
            <h2>What stays <em>local?</em></h2>
            <p>
              Desktop Studio transcribes and renders on your machine. Projects stay on disk. Android can send selected images and audio segments to Gemini as well as captions.
            </p>
            <a
              href={REPO_URL}
              className="text-action"
              target="_blank"
              rel="noreferrer"
            >
              Explore the engine on GitHub <ArrowUpRight size={16} />
            </a>
          </div>
          <div className="ownership-proof">
            <span className="eyebrow">Software price</span>
            <div className="price-display">
              $0<span> / open source</span>
            </div>
            <ul>
              <li>
                <Check size={16} /> No software minute limits
              </li>
              <li>
                <Check size={16} /> No watermark on exported clips
              </li>
              <li>
                <HardDrive size={16} /> CPU rendering supported; GPU optional
              </li>
            </ul>
            <p className="api-note">
              AI moment selection sends transcript text to Gemini using your
              key. Google’s pricing and quotas apply.
            </p>
          </div>
        </section>

        <section id="install" className="section install-section">
          <div className="install-intro">
            <p className="eyebrow">Get started</p>
            <h2>Get <em>Pivocut.</em></h2>
            <a className="button button-accent" href={ANDROID_APK}>
              Download Android APK <ArrowDown size={16} />
            </a>
            <div className="android-details">
              Android 6.0+ · <a href={ANDROID_RELEASE}>v{ANDROID_VERSION} release notes</a>
            </div>
            <div className="install-requirements">
              <strong>On Windows, macOS or Linux</strong>
              <p>
                Git · Python 3.10+ · FFmpeg
                <br />
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                >
                  A Gemini API key <ArrowUpRight size={13} />
                </a>{" "}
                for AI selection
              </p>
            </div>
            <Link className="text-action" href="/docs#quickstart">
              Full setup instructions <ArrowUpRight size={16} />
            </Link>
          </div>
          <InstallTerminal />
        </section>

        <section className="section faq-section">
          <div className="faq-heading">
            <p className="eyebrow">Before you install</p>
            <h2>Common <em>questions.</em></h2>
            <p>
              More questions?{" "}
              <a href={`${REPO_URL}/issues`} target="_blank" rel="noreferrer">
                Ask on GitHub <ArrowUpRight size={13} />
              </a>
            </p>
          </div>
          <FaqAccordion />
        </section>
        <section className="closing-section">
          <div>
            <p className="eyebrow">For your own footage</p>
            <h2>Ready to <em>edit?</em></h2>
          </div>
          <a className="button button-accent" href="#install">
            Get Pivocut <ArrowUpRight size={18} />
          </a>
        </section>
      </CoverStories>
      <SiteFooter />
    </div>
  );
}
