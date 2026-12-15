"use client";

import { useEffect, useState } from "react";
import { Check, ChevronDown, Copy, Terminal } from "lucide-react";
import { INSTALL_COMMANDS } from "@/lib/constants";

export function HomeMotion() {
  useEffect(() => {
    const panel = document.querySelector<HTMLDetailsElement>(".preview-source-ticket");
    if (!panel) return;
    const pauseHiddenVideo = () => {
      if (!panel.open) panel.querySelector("video")?.pause();
    };
    panel.addEventListener("toggle", pauseHiddenVideo);
    return () => panel.removeEventListener("toggle", pauseHiddenVideo);
  }, []);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const observer = new IntersectionObserver((entries) => {
      for (const { target, intersectionRatio } of entries) {
        if (intersectionRatio < 0.18) continue;
        observer.unobserve(target);
        if (motion.matches && !target.matches(":focus-within")) {
          target.setAttribute("data-played", "");
        }
      }
    }, { threshold: 0.18 });

    const targets = document.querySelectorAll(".website [data-cut], .website main h2, .website .site-footer .brand");
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);
  return null;
}

export function InstallTerminal() {
  const [os, setOs] = useState<"unix" | "windows">("unix");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  useEffect(() => {
    if (/Win/i.test(navigator.userAgent)) setOs("windows");
  }, []);
  const commands = INSTALL_COMMANDS[os];
  const launcher = os === "unix" ? "./main.sh" : ".\\main.ps1";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(commands);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  };

  return (
    <div className="install-terminal" data-cut="install">
      <div className="terminal-bar">
        <span><Terminal size={16} /> Clone &amp; check dependencies</span>
        <span>01 / 03</span>
      </div>
      <div className="os-tabs" role="group" aria-label="Operating system">
        {(["unix", "windows"] as const).map((value) => (
          <button
            key={value}
            className={os === value ? "active" : ""}
            aria-pressed={os === value}
            onClick={() => {
              setOs(value);
              setCopyState("idle");
            }}
          >
            {value === "unix" ? "macOS / Linux" : "Windows"}
          </button>
        ))}
      </div>
      <div className="terminal-code">
        <pre key={os}>{commands}</pre>
      </div>
      <div className="terminal-bottom">
        <span>Run in {os === "unix" ? "Terminal" : "PowerShell"}.</span>
        <button onClick={copy} className="button button-outline button-small">
          {copyState === "copied" ? <Check size={15} /> : <Copy size={15} />}
          {copyState === "copied" ? "Copied" : "Copy commands"}
        </button>
      </div>
      <p className="copy-feedback" role="status">
        {copyState === "error"
          ? "Clipboard unavailable. Select and copy the commands above."
          : copyState === "copied"
            ? "Commands copied. Paste them into your terminal."
            : "The doctor command checks your environment."}
      </p>
      <div className="install-next">
        <span><b>02</b> Configure <code>{launcher} setup</code></span>
        <span><b>03</b> Launch <code>{launcher} web</code></span>
      </div>
    </div>
  );
}

const faqs = [
  {
    q: "Is Hooky really free?",
    a: "Hooky is free and open source. The desktop engine uses the MIT license. The Android app ships under GPLv3. There are no software subscriptions, watermarks or minute caps. Google’s API pricing and quotas apply when you use your Gemini key.",
  },
  {
    q: "What stays on my machine?",
    a: "Projects and exports stay on your device. Gemini receives transcript text for AI moment selection. Android also sends selected images and, when captions are missing, audio segments. YouTube downloads and optional publishing use external services.",
  },
  {
    q: "Do I need a powerful computer?",
    a: "You can edit directly on Android 6.0 or newer. The desktop engine runs on Windows, macOS and Linux with Python 3.10 or newer and FFmpeg. A GPU is optional. Processing time depends on hardware, source length and settings.",
  },
  {
    q: "Can I edit what the AI picks?",
    a: "Yes. Review suggested moments, adjust start and end times, search and correct caption phrases, choose framing and subtitle styles, then export a clip. If a topic finds no matches, try a broader topic or leave it empty.",
  },
  {
    q: "What does a saved project include?",
    a: "The source URL, topic, suggested moments, selected moment, timing, caption corrections, framing and subtitle choices. Projects survive Studio restarts and history cleanup. They do not back up media or sync to the cloud; the source must remain available to export.",
  },
  {
    q: "Is the studio on this page a real editor?",
    a: "It’s an interactive sample tour. Sample saves last only for this page visit. Install Hooky to open the real Studio at 127.0.0.1:8000 and work with your own videos.",
  },
];

export function FaqAccordion() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  return (
    <div className="faq-accordion">
      {faqs.map((faq, i) => (
        <div className={`faq-row ${openFaq === i ? "open" : ""}`} key={faq.q}>
          <h3>
            <button
              id={`faq-question-${i}`}
              aria-expanded={openFaq === i}
              aria-controls={`faq-answer-${i}`}
              onClick={() => setOpenFaq(openFaq === i ? null : i)}
            >
              <span>{faq.q}</span>
              <ChevronDown size={18} />
            </button>
          </h3>
          <div
            id={`faq-answer-${i}`}
            role="region"
            aria-labelledby={`faq-question-${i}`}
            hidden={openFaq !== i}
          >
            <p>{faq.a}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
