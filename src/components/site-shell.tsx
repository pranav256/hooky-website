"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Code2, Menu, Moon, Sun, X } from "lucide-react";
import { ANDROID_REPO, REPO_URL } from "@/lib/constants";
import brand from "../../public/brand.json";
export function PivocutLogo() {
  const placement = brand.lockup.mark;
  return (
    <svg className="pivocut-logo" viewBox={brand.lockup.viewBox} role="img" aria-label={brand.wordmark}>
      <g transform={`translate(${placement.translateX} ${placement.translateY}) scale(${placement.scaleX} ${placement.scaleY})`}>
        <g fill="none" stroke="var(--pivocut-accent)" strokeWidth={brand.mark.strokeWidth} strokeLinecap={brand.mark.strokeLinecap as "round"} strokeLinejoin={brand.mark.strokeLinejoin as "round"}>
          {brand.mark.paths.map((path) => <path key={path} d={path} />)}
        </g>
      </g>
      {brand.lockup.lettering.map(({ path, role }) => <path key={path} d={path} fill={role === "ink" ? "var(--pivocut-text)" : "var(--pivocut-muted)"} />)}
    </svg>
  );
}
function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Pivocut home">
      <PivocutLogo />
    </Link>
  );
}

export function SiteHeader({ docs = false, view }: { docs?: boolean; view?: string }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  useEffect(() => {
    if (!open) return;
    document.querySelector<HTMLAnchorElement>("#site-navigation a")?.focus();
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        document.querySelector<HTMLButtonElement>(".mobile-menu")?.focus();
      }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open]);
  return (
    <header className={`site-header ${view && view !== "gallery" ? "editing" : ""}`}>
      <div className="header-inner">
        {docs ? <Brand /> : <a href="#gallery" className="brand" aria-label="Pivocut home" onClick={close}><PivocutLogo /></a>}
        {view && <nav className="story-tabs" aria-label="Pivocut demos">
          {[["gallery", "Gallery"], ["studio", "Studio"], ["phone", "Android"]].map(([id, label]) => (
            <a href={`#${id}`} key={id} onClick={close} aria-current={view === id ? "page" : undefined}>{label}</a>
          ))}
        </nav>}
        <nav
          id="site-navigation"
          className={`site-navigation ${open ? "is-open" : ""}`}
          aria-label="Main navigation"
        >
          <Link href="/#workflow" onClick={close}>
            How it works
          </Link>
          <Link href="/#capabilities" onClick={close}>
            Features
          </Link>
          <Link href="/docs#subtitles" onClick={close}>
            Captions
          </Link>
          <Link href="/#compare" onClick={close}>
            Why Pivocut
          </Link>
          <Link
            href="/docs"
            onClick={close}
            aria-current={docs ? "page" : undefined}
          >
            Documentation
          </Link>
          <a href={REPO_URL} target="_blank" rel="noreferrer" onClick={close}>
            GitHub <ArrowUpRight size={13} />
          </a>
        </nav>
        <div className="header-actions">
          <button className="appearance-control" type="button" data-appearance-toggle
            aria-label="Dark appearance" aria-pressed="true" title="Toggle light or dark appearance"
            ref={(control) => {
              control?.setAttribute("aria-pressed", String(document.documentElement.dataset.theme !== "light"));
            }}>
            <Sun className="appearance-light" size={18} />
            <Moon className="appearance-dark" size={18} />
          </button>
          <Link href="/#install" className="button button-accent button-small">
            Get Pivocut <ArrowUpRight size={16} />
          </Link>
          <button
            className="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-controls="site-navigation"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div>
          <Brand />
          <p>Open-source tools for making short videos.</p>
        </div>
        <nav aria-label="Footer navigation">
          <Link href="/">Home</Link>
          <Link href="/#workflow">How it works</Link>
          <Link href="/#capabilities">Features</Link>
          <Link href="/docs#subtitles">Captions</Link>
          <Link href="/#compare">Cost and privacy</Link>
          <a href={REPO_URL} target="_blank" rel="noreferrer">
            Engine source <Code2 size={14} />
          </a>
          <a href={ANDROID_REPO} target="_blank" rel="noreferrer">Android source <Code2 size={14} /></a>
          <Link href="/docs">Documentation</Link>
          <a href="https://artulo.vercel.app/" target="_blank" rel="noreferrer">
            Artulo <ArrowUpRight size={14} />
          </a>
          <a href={`${REPO_URL}/issues`} target="_blank" rel="noreferrer">
            Issues <ArrowUpRight size={14} />
          </a>
          <a
            href={`${REPO_URL}/blob/main/LICENSE`}
            target="_blank"
            rel="noreferrer"
          >
            Engine license
          </a>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>
          Made by{" "}
          <a
            href="https://pranav256.vercel.app"
            target="_blank"
            rel="noreferrer"
          >
            Pranav PK
          </a>{" "}
          (<a href="https://github.com/pranav256" target="_blank" rel="noreferrer">@pranav256</a>) &amp; the open-source community.
        </span>
        <a href="#top" className="back-top">
          Back to top ↑
        </a>
      </div>
    </footer>
  );
}
