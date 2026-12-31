# Pivocut website and browser checks

In the full Pivocut workspace, read [the shared guide](../AGENTS.md) once and use [the current handoff](../TODO.md#current-handoff) for planned work. If those files are absent in a standalone clone, follow the current request and the local checks below. Run commands here from this repo root. Protect unrelated edits.

- This repo owns the landing page, docs, demo and paired browser tests. Actual Studio jobs and editor code live in the engine's `pivocut/web/`. Follow [DESIGN.md](DESIGN.md) and use Eidova MCP for design work. Preserve the current default appearance, user choice, keyboard operation and accessible motion behavior.
- Check `src/app/`, `src/components/` and `src/lib/constants.ts` for relevant content and links. Verify APK links against the intended public artifact and version. Keep fixture media separate from user projects and preserve [asset provenance](public/SOURCES.md). When replacing samples, refresh playable clips, stills, social images and relevant documentation screenshots together.
- `public/brand.json` feeds `scripts/brand-assets.cjs`. `npm run sync:brand` writes website assets. Android generation requires `--android <existing app/src/main directory>`; check that explicit destination before running it. Keep the approved Cat P paths, rounded strokes and proportions. Match its colors to the saved application appearance and keep wordmarks transparent.
- When authorized shared assets change, run `npm run sync:studio -- ../Pivocut/pivocut/web/static` for the copied brand assets or `npm run build:studio-css -- ../Pivocut/pivocut/web/static` for the compiled CSS. These write into the engine. Review both diffs. A website build alone does not refresh those files.

## Run the applicable checks

Use the [locked setup](README.md) and [CI](.github/workflows/build.yml). Install dependencies with `npm ci` in a prepared checkout if needed. Finish the production build before the browser run. Do not rebuild a served `.next` tree.

```powershell
npm run lint
npm run typecheck
npm run test:tooling
npm run build
```

For Studio or browser behavior install Chromium once with `npx playwright install chromium` and prepare the sibling engine's locked Python environment. In this workspace run the isolated suite with the explicit Studio path.

```powershell
npm run check:browser-ci -- ../Pivocut/pivocut/web/static
```

The runner uses the engine's `.venv` or absolute `ENGINE_PYTHON`. It starts isolated loopback hosts. Check all five groups including workflow, feature and project recovery. Browser fixtures do not prove live AI or real MP4 export. Use the engine media tests for that export evidence. Record both full commit IDs for paired CI. Treat a skipped paired job as untested.
