# Hooky design

Hooky turns long videos into captioned shorts. The owner chose the Immersive mockup on December 29, 2026 and requested it across Android, Studio and the website.

Use a large portrait preview, floating circular tools, a thin scrubber, peach playback controls and a thumbnail strip. Put the clip ahead of supporting controls. On wide screens, place editing fields beside the preview. On compact screens, keep tools close to the video and move longer forms into the available space. Preserve visible save feedback, errors, keyboard access and the return path.

The default palette uses plum black `#150d14`, warm white `#fff7ed` and peach `#ffb48b`. Keep saved Light, Dark and System preferences. Use bold, closely spaced sans-serif headings, restrained monospace labels and rounded controls. Captions and exported cover colors are independent of the application appearance.

`public/brand.json` defines both palettes and the logo geometry. `npm run sync:brand` generates website assets. `npm run sync:studio -- ../Hooky/hooky/web/static` copies the assets into Studio. `npm run build:studio-css -- ../Hooky/hooky/web/static` rebuilds Studio's utility CSS. The optional `--android` flag writes the Android palette and logo resources. Review each destination after generation.

The website opens with the portrait preview and an installation path, followed by three sample cuts. Gallery, Studio and Android demos share per-clip headline, style and horizontal cover position. Saving a cover downloads a 1080 × 1920 PNG. Caption examples are illustrative. Load video only after an explicit play action and honor reduced motion. Preserve the complete installation and CLI documentation.

Use the licensed interview samples listed in `public/SOURCES.md`. Do not reintroduce the rejected ocean footage. Screenshots should come from the current application with isolated sample data.
