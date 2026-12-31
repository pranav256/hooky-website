"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Crop, Download, Pause, Pencil, Play, Subtitles, X } from "lucide-react";
import { storySamples } from "@/lib/story-samples";
import { looks, paintCover, type Story } from "@/lib/cover";
import { SiteHeader } from "./site-shell";

const number = (i: number) => String(i + 1).padStart(2, "0");

function Cover({ story, index, image }: { story: Story; index: number; image?: HTMLImageElement | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const target = canvas.current;
    if (!target || !image) return;
    const frame = requestAnimationFrame(() => paintCover(target, image, story, index));
    return () => cancelAnimationFrame(frame);
  }, [story, index, image]);
  if (!image) return <span className="cover-placeholder">{image === null ? "Frame unavailable" : "Loading cover…"}</span>;
  return <canvas ref={canvas} width={1080} height={1920} role="img" aria-label={story.title || story.name} />;
}

export function CoverStories({ children }: { children: ReactNode }) {
  const [stories, setStories] = useState<Story[]>(() => [...storySamples]);
  const [images, setImages] = useState<(HTMLImageElement | null)[]>([]);
  const [view, setView] = useState("gallery");
  const [current, setCurrent] = useState(0);
  const [watching, setWatching] = useState(false);
  const [notice, setNotice] = useState("");
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const player = useRef<HTMLVideoElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const artwork = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const story = stories[current];
  const count = `${number(current)} / ${number(stories.length - 1)}`;

  useEffect(() => {
    const frames = storySamples.map((_, i) => {
      const image = new Image();
      const ready = (frame: HTMLImageElement | null) => setImages(previous => {
        const next = previous.slice();
        next[i] = frame;
        return next;
      });
      image.onload = () => ready(image);
      image.onerror = () => ready(null);
      image.src = `/stories/frame-${i + 1}.jpg`;
      return image;
    });
    return () => frames.forEach(image => { image.onload = image.onerror = null; });
  }, []);

  useEffect(() => {
    function navigate() {
      const target = location.hash.slice(1);
      setWatching(false);
      if (!["gallery", "studio", "phone", ""].includes(target)) return;
      setNotice("");
      setView(target || "gallery");
      if (target) requestAnimationFrame(() => {
        if (document.activeElement?.closest(".story-wrap")) return;
        window.scrollTo(0, 0);
        heading.current?.focus({ preventScroll: true });
      });
    }
    navigate();
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);

  function select(i: number) {
    setWatching(false);
    setPosition(0);
    setDuration(0);
    setNotice("");
    setCurrent((i + stories.length) % stories.length);
  }
  function edit(change: Partial<Story>) {
    setWatching(false);
    setNotice("");
    setStories(previous => previous.map((item, i) => i === current ? { ...item, ...change } : item));
  }
  function download() {
    const canvas = artwork.current?.querySelector("canvas");
    const image = images[current];
    if (!image || !canvas) return;
    setWatching(false);
    try {
      paintCover(canvas, image, story, current);
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `pivocut-cover-${number(current)}.png`;
      link.click();
      setNotice("Cover ready · 1080 × 1920 PNG");
    } catch {
      setNotice("Couldn’t create the PNG. Try another browser.");
    }
  }

  const cover = (index: number) => <Cover key={index} story={stories[index]} image={images[index]} index={index} />;
  const controls = <div className="properties">
    <div className="property">
      <label htmlFor="cover-title">Cover headline</label>
      <input type="text" id="cover-title" autoComplete="off" maxLength={38} value={story.title} onChange={e => edit({ title: e.target.value })} />
    </div>
    <fieldset className="property">
      <legend>Cover style</legend>
      <div className="looks">
        {looks.map((name, i) => <button key={name} aria-pressed={story.look === i} onClick={() => edit({ look: i })}>
          <b aria-hidden="true">Aa</b>{name}
        </button>)}
      </div>
    </fieldset>
    <div className="property">
      <label htmlFor="cover-crop">Framing</label>
      <input type="range" id="cover-crop" min="0" max="100" value={story.x} onChange={e => edit({ x: e.target.valueAsNumber })} />
      <div className="story-row"><span>Left</span><span>Right</span></div>
    </div>
    <button className="outlined" onClick={() => edit(storySamples[current])}>Reset cover</button>
  </div>;
  const save = <button className="primary" disabled={!images[current]} onClick={download}><Download />Save cover</button>;
  const watch = <button className="watch" onClick={() => { setNotice(""); setWatching(!watching); }}>
    {watching ? <><X />Cover</> : <><Play />Play clip</>}
  </button>;
  const status = <p className="notice" role="status">{notice}</p>;
  function showControls(field = "cover-title") {
    setWatching(false);
    if (view === "gallery") { location.hash = "studio"; return; }
    if (view === "phone") dialog.current?.showModal();
    requestAnimationFrame(() => document.getElementById(field)?.focus());
  }
  const mediaTools = <div className="media-tools" aria-label="Clip tools">
    <button aria-label="Edit cover headline" onClick={() => showControls()}><Pencil /></button>
    <button aria-label="Adjust cover framing" onClick={() => showControls("cover-crop")}><Crop /></button>
    <a href="/docs#subtitles" aria-label="Explore caption styles"><Subtitles /></a>
  </div>;
  const stamp = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
  const transport = <div className="transport">
    <input type="range" aria-label="Clip position" min="0" max={duration || 3} step="0.01" value={position}
      disabled={!watching || !duration} onChange={event => {
        const value = event.target.valueAsNumber;
        if (player.current) player.current.currentTime = value;
        setPosition(value);
      }} />
    <div className="transport-times"><span>{stamp(position)}</span><span>{stamp(duration || 3)}</span></div>
    <div className="transport-buttons">
      <button aria-label="Previous clip" onClick={() => select(current - 1)}><ArrowLeft /></button>
      <button className="play-toggle" aria-label={watching && playing ? "Pause clip" : "Play clip"} onClick={() => {
        if (!watching) { setWatching(true); return; }
        if (player.current?.paused) player.current.play().catch(() => setNotice("Playback unavailable."));
        else player.current?.pause();
      }}>{watching && playing ? <Pause /> : <Play />}</button>
      <button aria-label="Next clip" onClick={() => select(current + 1)}><ArrowRight /></button>
    </div>
    <div className="clip-rail" aria-label="Choose a clip">{stories.map((item, i) => <button key={item.name}
      aria-label={item.name} aria-pressed={current === i} onClick={() => select(i)}>
      <img src={`/stories/frame-${i + 1}.jpg`} alt="" width="54" height="72" /><span>{number(i)}</span>
    </button>)}</div>
  </div>;
  const preview = <div className="art" ref={artwork}
    onTouchStart={e => {
      if (view !== "phone" || watching || e.touches.length !== 1) return;
      swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }}
    onTouchCancel={() => { swipe.current = null; }}
    onTouchEnd={e => {
      const start = swipe.current;
      swipe.current = null;
      if (!start) return;
      const end = e.changedTouches[0];
      const distance = start.y - end.clientY;
      if (Math.abs(distance) > Math.max(45, Math.abs(start.x - end.clientX))) select(current + Math.sign(distance));
    }}>
    {cover(current)}
    {watching && <video ref={player} key={current} playsInline muted autoPlay loop aria-label={`Captioned clip: ${story.name}`}
      src={`/stories/clip-${current + 1}.mp4`} onLoadedMetadata={event => setDuration(event.currentTarget.duration)}
      onTimeUpdate={event => setPosition(event.currentTarget.currentTime)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onError={() => { setWatching(false); setNotice("Playback unavailable. You can still edit the cover."); }} />}
    {mediaTools}
    {view === "studio" && watch}
  </div>;

  return <>
    <SiteHeader view={view} />
    <main id="main-content">
      <div className={`stories ${view === "gallery" ? "" : "editing"}`} onKeyDown={event => {
        if (view === "gallery" || dialog.current?.open || event.altKey || event.ctrlKey || event.metaKey ||
          (event.target as HTMLElement).matches("input, video")) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          select(current + (event.key === "ArrowRight" ? 1 : -1));
        }
      }}>
        <div className="story-wrap" id={view}>
          {view === "gallery" ? <>
            <section className="opening">
              <div className="opening-copy"><div className="label">Your next clip is in there.</div>
                <h1 tabIndex={-1} ref={heading}>Find the moment.<br /><em>Make it yours.</em></h1>
                <p>Turn a long video into captioned shorts. Adjust the cut, framing and cover.</p>
                <div className="tools"><a className="primary" href="#install">Get Pivocut <ArrowUpRight /></a><a className="outlined" href="#studio">Try a clip <Play /></a></div>
                <span className="opening-note">Free and open source. Android + desktop.</span>
              </div>
              <div className="hero-review"><div className="review-top"><span>Clip preview</span><span role="status">{count}</span></div>{preview}{transport}{status}</div>
            </section>
            <div className="story-row collection-heading"><h2>One interview. Three cuts.</h2><span className="label">Choose a sample</span></div>
            <section className="covers" aria-label="Sample clips">
              {stories.map((item, i) => <a key={item.name} className="story-print" href="#studio" onClick={() => select(i)} aria-label={`Edit cover: ${item.name}`}>
                <span className="art">{cover(i)}<span className="badge"><ArrowUpRight /></span></span>
                <span className="under"><i>{number(i)}</i><strong>{item.name}</strong><span className="count">{looks[item.look]}</span></span>
              </a>)}
            </section>
            <div className="story-row end">
              <h2>Keep the moment. <em>Make the cut.</em></h2>
              <div className="tools"><a className="primary" href="#studio">Open Studio <ArrowRight /></a><a className="outlined" href="#phone">Try Android</a></div>
            </div>
          </> : view === "studio" ? <section className="work">
            <div className="story-row"><div><h1 tabIndex={-1} ref={heading}>Cover Studio</h1><small>Sample clips / 1080 × 1920</small></div>{save}</div>
            <div className="desk">
              <div className="choices"><div className="label">Your clips</div>
                {stories.map((item, i) => <button className="choice" key={item.name} aria-label={item.name} aria-pressed={i === current} onClick={() => select(i)}>
                  {cover(i)}<span><small>{number(i)}</small>{item.name}</span>
                </button>)}
              </div>
              <div className="mat"><div className="review-top"><span>Clip preview</span><span>{count}</span></div>{preview}{transport}{status}</div>
              <aside>{controls}<p className="help">Save cover downloads a PNG. The clip stays unchanged. Edits last until you reload.</p>
                <a className="story-link" href="/docs#subtitles">Explore caption styles <ArrowRight /></a>
              </aside>
            </div>
          </section> : <section className="phone">
            <aside><span className="label">Android demo</span><h1 tabIndex={-1} ref={heading}>Swipe to choose.</h1>
              <p>Swipe up on the cover for the next clip. Tap Edit cover to try a new headline or crop.</p>
              <p className="help">This browser demo saves a separate PNG. The published APK may have different tools.</p>
              <a className="story-link" href="#install">Get Pivocut for Android <ArrowRight /></a>
            </aside>
            <div className={`handset ${watching ? "playing" : ""}`}>
              {preview}<div className="floating"><span className="count">{count}</span>{watch}</div>{transport}
              <div className="phonebar"><button className="edit" onClick={() => { setWatching(false); dialog.current?.showModal(); }}><Pencil />Edit cover</button>{save}</div>
              {status}
            </div>
            <dialog ref={dialog} aria-labelledby="edit-heading">
              <div className="story-row"><h2 id="edit-heading">Edit cover</h2><button className="square" aria-label="Close" onClick={() => dialog.current?.close()}><X /></button></div>
              <div className="art">{cover(current)}</div>{controls}
              <button className="primary" onClick={() => dialog.current?.close()}>Done</button>
            </dialog>
          </section>}
          <div className="story-notes">
            <span>Sample interview footage with illustrative copy. <a href="/SOURCES.md">Credits</a></span>
            <a href="#workflow">How Pivocut works <ArrowRight /></a>
          </div>
        </div>
      </div>
      {children}
    </main>
  </>;
}
