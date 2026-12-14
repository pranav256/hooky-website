# Hooky website

## Product

Hooky is an open-source video clipper with a local Studio and optional Gemini moment selection. Cut Club gives its website, desktop Studio and Android app a royal-blue and lime identity: oversized heavy sans headings, tilted video tickets, solid graphic rules and an editing wall. The phone editor keeps its video preview above focused Clip, Captions and Framing controls. Preserve automatic moment selection and make the final edit the creator's choice.

## Existing system

`public/brand.json` defines both palettes, the slanted H with its play cutout and the custom lowercase lettering. `HookyLogo` renders the full signature in the shared header, footer and sample Studio. Run `npm run sync:brand` for the standalone mark and favicon. Check the touch icon, social image and documentation captures when the mark changes. The optional `--android` generator flag and `npm run sync:studio` write into sibling projects. `npm run build:studio-css` rebuilds Studio's utility CSS.

Use heavy system sans display type, readable sans body text, mono metadata, 2px corners and existing controls. Dark appearance uses royal-blue surfaces and lime actions. Light appearance uses pale paper and blue ink. Appearance offers System, Light and Dark, saved locally. Keep media captions readable independently of the interface palette.

## Feature boundaries

The homepage, sample tour, documentation and metadata must describe the same supported features. The sample tour has no connection to the local engine and saves samples only for the current page visit. Preserve header/footer destinations and the full CLI/configuration reference.

Use actual screenshots and sample media to explain capabilities. See `public/SOURCES.md` for asset and design attribution.
