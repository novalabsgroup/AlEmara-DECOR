// Re-sets the small tagline "For Decoration and finishing" in Cinzel (a Trajan-style face whose
// lower case are small caps, like the original logo) fitted exactly to the original tagline's
// position, cap height and width. The source tagline is only ~11px tall, too small to trace.
// Output: assets-src/logo/mask-tagline.svg + @4x.png (replaces the traced tagline mask)
import opentype from "opentype.js";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const dir = path.join(root, "assets-src", "logo");
const WEIGHT = process.argv[2] || "600";
const fontFile = path.join(root, "node_modules", "@fontsource", "cinzel", "files", `cinzel-latin-${WEIGHT}-normal.woff`);
const font = opentype.parse(fs.readFileSync(fontFile).buffer);

// Letter positions measured from the original artwork (600x617 px space): the ink columns of
// the tagline band split into exactly 25 runs = the 25 letters. Each glyph is centred on its run.
const RUNS = [[102,109],[114,127],[132,143],[156,170],[175,182],[186,197],[202,215],[221,231],[234,245],[248,257],[263,265],[271,285],[290,301],[314,325],[329,341],[348,360],[374,380],[386,389],[396,408],[415,417],[423,430],[436,448],[455,458],[464,476],[481,494]];
const LETTERS = "ForDecorationandfinishing".split("");
const W = 600, H = 617;
const baseline = 592.0, capTop = 576.5; // tallest letters (F, D)
const capH = (font.tables.os2.sCapHeight || 0.7 * font.unitsPerEm) / font.unitsPerEm;
const size = (baseline - capTop) / capH;
const scale = size / font.unitsPerEm;

let d = "";
let widthErr = 0;
LETTERS.forEach((ch, i) => {
  const g = font.charToGlyph(ch);
  const bb = g.getBoundingBox();
  const inkW = (bb.x2 - bb.x1) * scale;
  const [x0, x1] = RUNS[i];
  const centre = (x0 + x1 + 1) / 2;
  const x = centre - (bb.x1 * scale + inkW / 2);
  d += g.getPath(x, baseline, size).toPathData(3);
  widthErr += Math.abs(inkW - (x1 - x0 + 1));
});
console.log("mean letter width error", (widthErr / LETTERS.length).toFixed(2), "px");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><path fill="#000" d="${d}"/></svg>`;
fs.writeFileSync(path.join(dir, "mask-tagline.svg"), svg);
await sharp(Buffer.from(svg), { density: 72 * 4 }).extractChannel("alpha").png().toFile(path.join(dir, "mask-tagline@4x.png"));
console.log(`weight ${WEIGHT}, size ${size.toFixed(2)}px`);
