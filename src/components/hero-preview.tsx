import { Film, Subtitles } from "lucide-react";

export function HeroPreview() {
  return (
    <figure
      className="hero-preview"
      aria-label="Playable sample source video and Hooky export"
    >
      <div className="preview-bar">
        <span>
          <Film size={15} /> Pexels interview sample
        </span>
        <span>9 seconds · Silent footage</span>
      </div>
      <div className="preview-workspace">
        <div className="preview-video-export">
          <video src="/videos/hooky-interview-export.mp4" poster="/images/export-poster.webp" controls muted playsInline preload="none" aria-label="The same interview rendered as a captioned vertical clip by Hooky's video renderer" />
          <span className="preview-format"><Subtitles size={12} /> Hooky export · 9:16</span>
        </div>
        <div className="trim-strip" aria-hidden="true">
          <span className="trim-range" />
        </div>
        <details className="preview-source-ticket">
          <summary>Compare the original footage</summary>
          <div className="preview-video-source">
            <video src="/videos/hooky-interview-source.mp4" poster="/images/source-poster.webp" controls muted playsInline preload="none" aria-label="Original landscape interview footage" />
          </div>
        </details>
      </div>
      <figcaption>
        Rendered by Hooky. The caption illustrates styling on silent footage.
      </figcaption>
    </figure>
  );
}
