// Converts the keyframe PNGs in assets-src/seq into responsive WebP frames:
//   public/seq/<name>/{d|m}-<n>-<width>.webp
// Run: node scripts/process-seq.mjs
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const src = path.join(root, "assets-src");
const out = path.join(root, "public", "seq");

const D_WIDTHS = [1280, 1920, 2688];
const M_WIDTHS = [720, 1080, 1440];

const transformFrames = ["before.png", "seq/tr-d2.png", "seq/tr-d3.png", "seq/tr-d4.png", "hero.png"];

// name -> set -> { files (in order), aspect (w/h) of the output; omitted = keep source aspect }
const sets = {
  hero: {
    d: { files: ["seq/hero-d1.png", "seq/hero-d2.png", "seq/hero-d3.png", "seq/hero-d4.png"] },
    m: { files: ["seq/hero-m1.png", "seq/hero-m2.png", "seq/hero-m3.png", "seq/hero-m4.png"] },
  },
  transform: {
    d: { files: transformFrames },
    // phones: square centre crop of the same (perfectly registered) desktop frames
    m: { files: transformFrames, aspect: 1 },
  },
};

for (const [name, groups] of Object.entries(sets)) {
  const dir = path.join(out, name);
  await mkdir(dir, { recursive: true });
  for (const [set, { files, aspect }] of Object.entries(groups)) {
    const widths = set === "d" ? D_WIDTHS : M_WIDTHS;
    // All frames of a set share the size of the first one (keeps the blend registered)
    const first = await sharp(path.join(src, files[0])).metadata();
    const ratio = aspect ?? first.width / first.height;
    for (let i = 0; i < files.length; i++) {
      const file = path.join(src, files[i]);
      for (const w of widths) {
        const h = Math.round(w / ratio);
        await sharp(file)
          .resize(w, h, { fit: "cover", position: "centre" })
          .webp({ quality: w > 2000 ? 80 : 82, effort: 5, smartSubsample: true })
          .toFile(path.join(dir, `${set}-${i + 1}-${w}.webp`));
      }
      console.log(name, set, i + 1);
    }
  }
}
console.log("done");
