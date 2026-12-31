// Pivocut's default 1080 × 1920 ASS settings, in RGB. Studio calls gold Titanium.
const montserrat = { font: "Montserrat", bold: true, base: "#ffffff", edge: "#000000", margin: 520, shadow: 1 };
export const presets = {
  gold: { ...montserrat, label: "Titanium / Gold", size: 62, highlight: "#e5c07b", outline: 5, limit: 4, upper: true },
  hormozi: { ...montserrat, label: "Hormozi", size: 68, highlight: "#ffd93d", outline: 7, limit: 3, upper: true, shadow: 0 },
  clean: { ...montserrat, label: "Clean", font: "Arial", size: 46, bold: false, highlight: "#ffd250", edge: "#101010", outline: 3, margin: 560, limit: 6, upper: false },
  minimal: { ...montserrat, label: "Minimal", font: "Georgia", size: 50, bold: false, highlight: "#e5c07b", base: "#f0f0f0", edge: "#151515", outline: 2, margin: 540, limit: 5, upper: false },
  emerald: { ...montserrat, label: "Emerald", font: "Consolas", size: 58, highlight: "#34d399", base: "#f0e8e2", outline: 5, limit: 4, upper: true },
  crimson: { ...montserrat, label: "Crimson", size: 64, highlight: "#f43f5e", outline: 6, limit: 3, upper: true },
  yellow: { ...montserrat, label: "Yellow", size: 54, highlight: "#ffe500", outline: 4, limit: 4, upper: false },
};

export type Preset = keyof typeof presets;
export const presetIds = Object.keys(presets) as Preset[];
export const studioWordMs = 380;

type Word = { raw: string; text: string; start: number; end: number; phrase: number };
const length = (text: string) => Array.from(text).length;
const centiseconds = (seconds: number) => Math.floor(seconds * 100);

export function captionTrack(phrases: { original: string; text: string }[], style: Preset) {
  const preset = presets[style];
  const words: Word[] = [];
  let duration = 0;
  for (const [index, phrase] of phrases.entries()) {
    // The sample has no audio. Keep its cue boundaries fixed when the user edits the words.
    const start = duration / 1000;
    duration += (phrase.original.match(/\S+/g)?.length ?? 0) * studioWordMs;
    const tokens = phrase.text.match(/\S+/g) ?? [];
    const weights = tokens.map(token => Math.max(1, length(token.replace(/^[.,!?;:()[\]{}"']+|[.,!?;:()[\]{}"']+$/gu, ""))));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let cursor = start;
    tokens.forEach((raw, i) => {
      const next = i === tokens.length - 1 ? duration / 1000 : cursor + (duration / 1000 - start) * weights[i] / total;
      const safe = raw.replace(/\\/g, "＼").replace(/{/g, "(").replace(/}/g, ")");
      const text = safe.replace(/^["'“”‘’.!?…,;:\u2014()[\]-]+|["'“”‘’.!?…,;:\u2014()[\]-]+$/gu, "") || safe;
      const onset = Number(cursor.toFixed(3));
      words.push({ raw, text, start: onset, end: Math.min(Number(next.toFixed(3)), onset + 1.5), phrase: index });
      cursor = next;
    });
  }

  // Match _group_lines and _split_rows in pivocut/core/subtitles.py before applying casing.
  const groups: Word[][] = [];
  for (const word of words) {
    const group = groups[groups.length - 1];
    const prev = group?.[group.length - 1];
    if (!prev || word.start - prev.end > 0.7 || word.start - group[0].start > 4.2 ||
        (group.length >= preset.limit && centiseconds(word.start) !== centiseconds(prev.start))) {
      groups.push([word]);
    } else group.push(word);
  }
  const safeWidth = 1080 * 0.82;
  const maxChars = Math.floor(safeWidth / (preset.size * (preset.bold ? 0.64 : 0.54)));
  const lines = groups.map((group, i) => {
    const rows: Word[][] = [[]];
    let width = 0, widest = 0;
    for (const word of group) {
      const row = rows[rows.length - 1];
      if (width && (width + 1 + length(word.text) > maxChars || row.length >= preset.limit)) {
        rows.push([]);
        width = 0;
      }
      rows[rows.length - 1].push(word);
      width += length(word.text) + (width ? 1 : 0);
      widest = Math.max(widest, width);
    }
    const estimated = widest * preset.size * (preset.bold ? 0.62 : 0.52) + 2 * preset.outline;
    const last = group[group.length - 1];
    const previous = groups[i - 1];
    const next = groups[i + 1]?.[0].start;
    return {
      start: centiseconds(group[0].start),
      end: centiseconds(Math.min(last.end + 0.3, next ?? duration / 1000)),
      fadeIn: style !== "hormozi" && (!previous || group[0].start - previous[previous.length - 1].end > 0.25) ? 6 : 0,
      fadeOut: style !== "hormozi" && (next === undefined || next - last.end > 0.25) ? 6 : 0,
      size: estimated > safeWidth ? Math.max(32, Math.floor(preset.size * safeWidth / estimated)) : preset.size,
      rows,
    };
  }).filter(line => line.end > line.start);
  return { words, lines, duration };
}
