import type { storySamples } from "./story-samples";

export type Story = (typeof storySamples)[number];
export const looks = ["Bold", "Script", "Print"];

export function paintCover(canvas: HTMLCanvasElement, image: HTMLImageElement, story: Story, index: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const { width, height } = canvas;
  const number = String(index + 1).padStart(2, "0");
  const words = story.title.trim().split(/\s+/);
  const mid = Math.ceil(words.length / 2);
  const halves = [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
  const lines = words.length > 3 ? halves : words;

  const photo = (top: number, h: number, zoom: number) => {
    const scale = Math.max(width / image.naturalWidth, h / image.naturalHeight) * zoom;
    const w = image.naturalWidth * scale;
    const scaledHeight = image.naturalHeight * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, top, width, h);
    ctx.clip();
    ctx.drawImage(image, (width - w) * story.x / 100, top + (h - scaledHeight) / 2, w, scaledHeight);
    ctx.restore();
  };

  const text = (value: string, x: number, y: number, font: string, color: string, max = 940, align: CanvasTextAlign = "left") => {
    ctx.font = font;
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, max);
  };
  const shade = (from: number, to: number, light: string, dark: string) => {
    const gradient = ctx.createLinearGradient(0, from, 0, to);
    gradient.addColorStop(0, light);
    gradient.addColorStop(1, dark);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  };

  if (story.look === 0) {
    photo(0, height, 1.08);
    shade(800, 1860, "#150d1400", "#150d14ed");
    text(`SHORTS   /   ${number}`, 58, 263, "bold 35px monospace", "#fff");
    halves.filter(Boolean).forEach((line, i) => text(line, 58, 1390 + i * 154, "900 152px Arial", i === 0 ? "#fff7ed" : "#ffb48b", 955));
  } else if (story.look === 1) {
    photo(0, height, 1);
    shade(840, 1770, "#37001b00", "#34001edb");
    text("In focus", 62, 275, "italic 76px Georgia", "#ffddeb");
    ctx.save();
    ctx.translate(540, 1420);
    ctx.rotate(-0.095);
    lines.forEach((line, i) => text(line, 0, 130 - (lines.length - 1 - i) * 177, "italic 225px Georgia", "#ffbadf", 984, "center"));
    ctx.restore();
  } else {
    ctx.fillStyle = "#b61331";
    ctx.fillRect(0, 0, width, height);
    photo(655, 875, 1.01);
    text(halves[0].toUpperCase(), 52, 392, "900 200px Arial", "#ffebce", 960);
    text(halves[1].toUpperCase(), 50, 589, "900 223px Arial", "#ffebce", 974);
    text("FIELD NOTES", 52, 1580, "bold 39px monospace", "#fff3dc");
    text(`${number} / 03`, 1025, 1580, "bold 39px monospace", "#fff3dc", 400, "right");
  }
}
