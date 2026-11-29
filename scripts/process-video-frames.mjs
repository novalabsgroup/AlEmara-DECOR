// Extracts an evenly spaced frame sequence from a generated video and writes responsive WebP frames:
//   public/seq/<name>/{d|m}-<n>-<width>.webp
// Usage: node scripts/process-video-frames.mjs <video> <name> <d|m> <count> <w1,w2,...> [quality]
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import sharp from "sharp";

const [video, name, set, countArg, widthsArg, qArg] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, "..");
const count = Number(countArg);
const widths = widthsArg.split(",").map(Number);
const quality = Number(qArg || 74);

const probe = execFileSync("ffprobe", ["-v", "error", "-count_frames", "-select_streams", "v:0",
  "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", video]).toString().trim();
const total = Number(probe);
// evenly spaced indices, always including the first and the last frame
const picks = Array.from({ length: count }, (_, i) => Math.round((i * (total - 1)) / (count - 1)));

const tmp = path.join(os.tmpdir(), `frames-${name}-${set}-${Date.now()}`);
mkdirSync(tmp, { recursive: true });
const expr = picks.map((p) => `eq(n\\,${p})`).join("+");
execFileSync("ffmpeg", ["-v", "error", "-i", video, "-vf", `select='${expr}'`, "-fps_mode", "passthrough", path.join(tmp, "f-%04d.png")]);
const files = readdirSync(tmp).filter((f) => f.endsWith(".png")).sort();
if (files.length !== count) throw new Error(`expected ${count} frames, got ${files.length}`);

const out = path.join(root, "public", "seq", name);
mkdirSync(out, { recursive: true });
// remove old frames of this set
for (const f of readdirSync(out)) if (f.startsWith(`${set}-`)) rmSync(path.join(out, f));

let bytes = Object.fromEntries(widths.map((w) => [w, 0]));
for (let i = 0; i < files.length; i++) {
  const src = path.join(tmp, files[i]);
  for (const w of widths) {
    const info = await sharp(src)
      .resize({ width: w })
      .webp({ quality, effort: 5, smartSubsample: true })
      .toFile(path.join(out, `${set}-${i + 1}-${w}.webp`));
    bytes[w] += info.size;
  }
}
rmSync(tmp, { recursive: true, force: true });
console.log(`${name}/${set}: ${count} frames of ${total}`);
for (const w of widths) console.log(`  ${w}px: ${(bytes[w] / 1024 / 1024).toFixed(2)} MB total`);
