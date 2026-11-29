"""
Builds the web logo files from the original artwork, pixel-faithful:

- colour: the original pixels, with the white paper un-mixed out of anti-aliased edges,
  extended outward (so edges never pick up white), lightly de-noised (JPEG blocks) and upscaled 4x
- shape:  the traced vector masks (render_logo_masks.mjs), so edges are razor sharp at any size

Outputs go to public/brand/.  Run after trace_logo.py and render_logo_masks.mjs:
    python -I scripts/build_logo.py
"""
import pathlib

import cv2
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "assets-src" / "logo-original.png"
LOGO = ROOT / "assets-src" / "logo"
OUT = ROOT / "public" / "brand"
OUT.mkdir(parents=True, exist_ok=True)
S = 4

rgb = cv2.cvtColor(cv2.imread(str(SRC)), cv2.COLOR_BGR2RGB).astype(np.float32)
H, W = rgb.shape[:2]
a = (255.0 - rgb.min(axis=2)) / 255.0

# 1) un-mix white: true ink colour where the pixel is partly covered
ink = rgb.copy()
m = a > 0.05
ink[m] = (rgb[m] - 255.0 * (1.0 - a[m, None])) / a[m, None]
ink = np.clip(ink, 0, 255)

# 2) keep only confidently-covered pixels, rebuild the rest from neighbours (no white halos)
# (only pixels well inside each shape are trusted: edge pixels carry JPEG ringing that
#  un-mixes into a dark rim; erode by one pixel and rebuild everything else from the interior)
solid = cv2.erode((a > 0.9).astype(np.uint8), np.ones((3, 3), np.uint8))
ink8 = rgb.astype(np.uint8)
holes = (1 - solid).astype(np.uint8)
filled = cv2.inpaint(cv2.cvtColor(ink8, cv2.COLOR_RGB2BGR), holes, 7, cv2.INPAINT_TELEA)
filled = cv2.cvtColor(filled, cv2.COLOR_BGR2RGB)

# 3) remove JPEG blocking inside the smooth gradients, keep hue boundaries
clean = cv2.medianBlur(filled, 5)  # kills the dotted JPEG specks inside the thin bars
clean = cv2.bilateralFilter(clean, 7, 18, 5)

# 4) upscale the colour field (also kept as the texture of the Blender model)
color4 = cv2.resize(clean, (W * S, H * S), interpolation=cv2.INTER_CUBIC)
cv2.imwrite(str(LOGO / "color-field.png"), cv2.cvtColor(color4, cv2.COLOR_RGB2BGR))


def load_mask(name):
    m = cv2.imread(str(LOGO / f"{name}@4x.png"), cv2.IMREAD_GRAYSCALE)
    return m[: H * S, : W * S]


emblem_a = load_mask("mask-emblem")
text_a = load_mask("mask-text")
tag_a = load_mask("mask-tagline")


def rgba(color, alpha):
    out = np.dstack([color, alpha]).astype(np.uint8)
    return cv2.cvtColor(out, cv2.COLOR_RGBA2BGRA)


def crop_box(alpha, pad):
    ys, xs = np.nonzero(alpha > 8)
    return max(0, xs.min() - pad), max(0, ys.min() - pad), min(alpha.shape[1], xs.max() + pad + 1), min(alpha.shape[0], ys.max() + pad + 1)


def save(img, name, widths):
    for w in widths:
        h = round(img.shape[0] * w / img.shape[1])
        r = cv2.resize(img, (w, h), interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(OUT / f"{name}-{w}.png"), r, [cv2.IMWRITE_PNG_COMPRESSION, 9])
        cv2.imwrite(str(OUT / f"{name}-{w}.webp"), r, [cv2.IMWRITE_WEBP_QUALITY, 100])
    print(name, img.shape[1], "x", img.shape[0])


# Emblem in its exact original colours
x0, y0, x1, y1 = crop_box(emblem_a, 8)
emblem = rgba(color4, emblem_a)[y0:y1, x0:x1]
save(emblem, "emblem", [96, 192, 512, 1024])

# Wordmark + tagline are flat-coloured type in the original: measure each ink colour
# (white un-mixed from the anti-aliased pixels) and fill the glyphs with it.
def ink_colour(y0, y1):
    band_a, band = a[y0:y1], ink[y0:y1]
    sel = (band_a > 0.5) & (band_a < 0.995)
    return np.median(band[sel], axis=0)


# The wordmark core pixels are fully covered, so their raw colour is the true ink (#172b3f).
# The tagline strokes are thinner than a pixel in the source (max ~63% coverage) and JPEG-smeared,
# so un-mixing overshoots to near-black teal; use the teal that reads the same at display size.
text_rgb = np.array([0x17, 0x2B, 0x3F], np.float32)
tag_rgb = np.array([0x24, 0x62, 0x6F], np.float32)
print("wordmark colour #%02x%02x%02x" % tuple(int(v) for v in text_rgb),
      "tagline colour #%02x%02x%02x" % tuple(int(v) for v in tag_rgb))
words_color = np.empty_like(color4)
words_color[:] = text_rgb
words_color[574 * S:] = tag_rgb

# Wordmark + tagline in the original colours (for light backgrounds) ...
words_a = np.maximum(text_a, tag_a)
x0, y0, x1, y1 = crop_box(words_a, 6)
save(rgba(words_color, words_a)[y0:y1, x0:x1], "wordmark-navy", [600, 1200])
# ... and the same glyphs in off-white for the dark site
light = np.full_like(color4, (237, 243, 250))
save(rgba(light, words_a)[y0:y1, x0:x1], "wordmark-light", [600, 1200])
# wordmark line alone (header), light
tx0, ty0, tx1, ty1 = crop_box(text_a, 4)
save(rgba(light, text_a)[ty0:ty1, tx0:tx1], "wordtext-light", [400, 800])

# Full stacked logo (original colours) for OG / documents
full_a = np.maximum(emblem_a, words_a)
full_color = np.where((words_a > 0)[..., None] & (emblem_a == 0)[..., None], words_color, color4)
x0, y0, x1, y1 = crop_box(full_a, 16)
save(rgba(full_color, full_a)[y0:y1, x0:x1], "logo-full", [600, 1200])

# Icons: emblem centred on white (exactly how the brand appears on paper)
def icon(size, bg=(255, 255, 255)):
    canvas = np.zeros((size, size, 4), np.uint8)
    canvas[..., :3] = bg[::-1]
    canvas[..., 3] = 255
    inner = int(size * 0.84)
    e = cv2.resize(emblem, (inner, round(emblem.shape[0] * inner / emblem.shape[1])), interpolation=cv2.INTER_AREA)
    oy, ox = (size - e.shape[0]) // 2, (size - inner) // 2
    al = e[..., 3:4] / 255.0
    canvas[oy:oy + e.shape[0], ox:ox + inner, :3] = (e[..., :3] * al + canvas[oy:oy + e.shape[0], ox:ox + inner, :3] * (1 - al)).astype(np.uint8)
    return canvas


cv2.imwrite(str(ROOT / "public" / "apple-touch-icon.png"), icon(180))
cv2.imwrite(str(ROOT / "public" / "icon-512.png"), icon(512))
fav = cv2.resize(emblem, (64, round(emblem.shape[0] * 64 / emblem.shape[1])), interpolation=cv2.INTER_AREA)
cv2.imwrite(str(ROOT / "public" / "favicon.png"), fav)
print("done")
