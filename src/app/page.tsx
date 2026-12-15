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
import { SiteFooter, SiteHeader } from "@/components/site-shell";
import { HeroPreview } from "@/components/hero-preview";
import { FaqAccordion, HomeMotion, InstallTerminal } from "@/components/home-controls";
import { StudioDemo } from "@/components/studio-demo";
import { ANDROID_APK, ANDROID_RELEASE, ANDROID_VERSION, REPO_URL } from "@/lib/constants";
import "./home.css";
import "./motion.css";

const features = [
  {
    icon: Search,
    title: "Find the bit. Skip the waffle.",
    body: "Let Hooky find the moments automatically, or add an optional topic. Review the suggestions before you export.",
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
    title: "Bring the long version.",
    body: "Paste a YouTube URL in Studio. The CLI also accepts local video files.",
    example: "An interview, a podcast, a deep dive",
    icon: Film,
  },
  {
    n: "02",
    title: "Choose the part that matters.",
    body: "Detect hooks with an optional topic. Read the transcript, choose a moment and adjust the cut.",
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
      <SiteHeader />
      <HomeMotion />
      <main id="main-content">
        <section className="hero-section">
          <div className="hero-inner">
            <div className="hero-copy">
              <p className="eyebrow">
                Open-source video clipper
              </p>
              <h1>
                <span>LONG</span>{" "}
                <span>STORY.</span>{" "}
                <span>SHORT.</span>
              </h1>
              <p className="hero-description">
                Turn long videos into captioned shorts. Hooky finds the moments.
                You make the final cut.
              </p>
              <div className="hero-buttons">
                <a className="button button-accent" href="#install">
                  Find the good stuff <ArrowUpRight size={18} />
                </a>
                <a className="button button-outline" href="#cockpit">
                  Try the sample Studio <ArrowDown size={16} />
                </a>
              </div>
              <p className="hero-footnote">
                <Check size={15} /> Free software · No watermark
                <a href={ANDROID_APK}>Download Android APK <ArrowDown size={14} /></a>
              </p>
            </div>
            <div className="hero-screening" data-cut="screening">
              <span className="cut-club-stamp">THIS BIT. RIGHT HERE.</span>
              <HeroPreview />
              <div className="cut-club-ticket">
                <span>Keep the story.</span>
                <strong>Lose <br />the waffle.</strong>
                <span>Auto picks. Your call.</span>
              </div>
            </div>
          </div>
          <div className="hero-rail" data-cut="rail">
            <span>More replay.</span><span>Less ramble.</span>
            <span>No watermark.</span><span>All you.</span>
          </div>
        </section>

        <section id="capabilities" className="section features-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Inside Hooky</p>
              <h2>
                A few seconds.
                <br />
                A whole lot to say.
              </h2>
            </div>
            <p>
              AI helps you find a starting point. Studio gives you the controls
              to finish it.
            </p>
          </div>
          <div className="feature-list">
            {features.map(({ icon: Icon, title, body, detail, href }) => (
              <article className="feature-row" key={title} data-cut="feature">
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
              <h2>Big video.<br />Small commitment.</h2>
            </div>
            <Link className="text-action" href="/docs#quickstart">
              Read the quickstart <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="workflow-grid">
            {steps.map(({ n, title, body, example, icon: Icon }) => (
              <article className="workflow-step" key={n} data-cut="step">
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
              <p className="eyebrow">The local Studio</p>
              <h2>THIS IS<br />THE BIT.</h2>
            </div>
            <p>
              Pick a moment and edit its captions. Compare Studio and Export
              previews, then save and reopen your sample project.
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
              <p className="eyebrow">The rest of your toolkit</p>
              <h2>More than a single cut.</h2>
            </div>
            <div className="toolkit-grid" data-cut="tools">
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
                  Process local files, run the parts pipeline, and schedule jobs
                  from your terminal.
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
            <p className="eyebrow">Own your workflow</p>
            <h2>
              Your machine.
              <br />
              Your creative toolkit.
            </h2>
            <p>
              Local transcription and rendering. Projects saved on disk. Source
              code you can inspect and change.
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
          <div className="ownership-proof" data-cut="price">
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
            <h2>Make your first cut.</h2>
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
            <h2>A few useful answers.</h2>
            <p>
              More questions?{" "}
              <a href={`${REPO_URL}/issues`} target="_blank" rel="noreferrer">
                Ask on GitHub <ArrowUpRight size={13} />
              </a>
            </p>
          </div>
          <FaqAccordion />
        </section>
        <section className="closing-section" data-cut="closing">
          <div>
            <p className="eyebrow">Your next short starts here</p>
            <h2>Good bits.<br />Big energy.</h2>
          </div>
          <a className="button button-accent" href="#install">
            Get Hooky <ArrowUpRight size={18} />
          </a>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
