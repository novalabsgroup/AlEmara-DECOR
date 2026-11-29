// Rasterises the traced logo masks (assets-src/logo/mask-*.svg) at 4x for the compositor.
import sharp from "sharp";
import path from "node:path";

const dir = path.resolve(import.meta.dirname, "..", "assets-src", "logo");
const SCALE = 4;
for (const name of ["mask-emblem", "mask-text", "mask-tagline"]) {
  await sharp(path.join(dir, `${name}.svg`), { density: 72 * SCALE })
    .extractChannel("alpha")
    .png()
    .toFile(path.join(dir, `${name}@4x.png`));
  console.log(name);
}
