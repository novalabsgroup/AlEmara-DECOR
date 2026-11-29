// Converts the Blender renders (assets-src/logo3d/f_####.png, transparent) into
// public/seq/logo3d/d-<n>-<width>.webp (with alpha). Run after scripts/blender/logo3d.py.
import sharp from "sharp";
import { mkdirSync, readdirSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const src = path.join(root, "assets-src", "logo3d");
const out = path.join(root, "public", "seq", "logo3d");
mkdirSync(out, { recursive: true });
const WIDTHS = [560, 900];

const files = readdirSync(src).filter((f) => /^f_\d{4}\.png$/.test(f)).sort();
const total = Object.fromEntries(WIDTHS.map((w) => [w, 0]));
for (let i = 0; i < files.length; i++) {
  for (const w of WIDTHS) {
    const info = await sharp(path.join(src, files[i]))
      .resize({ width: w })
      .webp({ quality: 82, alphaQuality: 90, effort: 5 })
      .toFile(path.join(out, `d-${i + 1}-${w}.webp`));
    total[w] += info.size;
  }
}
console.log(`${files.length} frames`);
for (const w of WIDTHS) console.log(`  ${w}px: ${(total[w] / 1024 / 1024).toFixed(2)} MB`);
