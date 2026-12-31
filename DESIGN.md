# Pivocut design

Pivocut turns long videos into captioned shorts. The owner chose the Immersive mockup on December 29, 2026 and requested it across Android, Studio and the website.

Use a large portrait preview, floating circular tools, a thin scrubber, peach playback controls and a thumbnail strip. Put the clip ahead of supporting controls. On wide screens, place editing fields beside the preview. On compact screens, keep tools close to the video and move longer forms into the available space. Preserve visible save feedback, errors, keyboard access and the return path.

The default palette uses plum black `#150d14`, warm white `#fff7ed` and peach `#ffb48b`. Keep saved Light, Dark and System preferences. Use bold, closely spaced sans-serif headings, restrained monospace labels and rounded controls. Captions and exported cover colors are independent of the application appearance.

`public/brand.json` defines both application palettes, the Cat P strokes and the outlined wordmark. The logo uses the active palette's accent, text and muted colors on a transparent background. Follow the saved application appearance for every logo. The fitted lockup uses viewBox `6 15 165 56` without changing its paths or transforms. Original selection SVGs are preserved in `public/pivocut.svg` and `public/pivocut_short.svg`.

`npm run sync:brand` generates website assets. `npm run sync:studio -- ../Pivocut/pivocut/web/static` copies the assets into Studio. `npm run build:studio-css -- ../Pivocut/pivocut/web/static` rebuilds Studio's utility CSS. The optional `--android <existing app/src/main directory>` argument writes the Android palette and logo resources to that explicit destination. Review each destination after generation.

The website opens with the portrait preview and an installation path, followed by three sample cuts. Gallery, Studio and Android demos share per-clip headline, style and horizontal cover position. Saving a cover downloads a 1080 × 1920 PNG. Caption examples are illustrative. Load video only after an explicit play action and honor reduced motion. Preserve the complete installation and CLI documentation.

Use the licensed interview samples listed in `public/SOURCES.md`. Do not reintroduce the rejected ocean footage. Screenshots should come from the current application with isolated sample data.
