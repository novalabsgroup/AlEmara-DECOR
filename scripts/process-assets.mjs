// Prepares source assets for the site.
// - Photos: resizes the 2k generations to web-friendly JPEG masters in src/assets/img
//   (Astro's <Picture> then emits AVIF/WebP srcsets at build time).
import sharp from "sharp";
import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const src = path.join(root, "assets-src");
const imgOut = path.join(root, "src", "assets", "img");
const pubOut = path.join(root, "public");
await mkdir(imgOut, { recursive: true });

// Logo files are NOT made here: see trace_logo.py -> render_logo_masks.mjs -> build_logo.py
// (exact vector trace of the original + original colours, written to public/brand).

// ---------- Photos ----------
const files = (await readdir(src)).filter((f) => f.endsWith(".png") && !f.startsWith("logo"));
for (const f of files) {
  const name = f.replace(/\.png$/, "");
  await sharp(path.join(src, f))
    .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(path.join(imgOut, `${name}.jpg`));
  console.log("photo", name);
}

// Open Graph image (1200x630) from the hero
await sharp(path.join(src, "hero.png")).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(pubOut, "og.jpg"));
console.log("done");
