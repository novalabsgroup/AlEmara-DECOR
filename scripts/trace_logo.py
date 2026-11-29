"""
Traces the AlEmara logo (assets-src/logo-original.png) into exact vector outlines.

- Ink coverage is computed per pixel (distance from white), upscaled 4x and traced
  with potrace, so the curves follow the anti-aliased edges with sub-pixel accuracy.
- Every connected shape (each crescent, each column bar, each letter) becomes its own path,
  tagged as ring / column / text. The JSON feeds both the web logo and the Blender model.

Run:  python -I scripts/trace_logo.py
"""
import json
import pathlib

import cv2
import numpy as np
import potrace

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "assets-src" / "logo-original.png"
OUT = ROOT / "assets-src" / "logo"
OUT.mkdir(exist_ok=True)
SCALE = 4

img = cv2.cvtColor(cv2.imread(str(SRC), cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB).astype(np.float32)
H, W = img.shape[:2]
ink = (255.0 - img.min(axis=2)) / 255.0  # 0 = white paper, 1 = full ink

big = cv2.resize(ink, (W * SCALE, H * SCALE), interpolation=cv2.INTER_CUBIC)
TEXT_Y = int(0.83 * H * SCALE)
TAG_Y = int(0.915 * H * SCALE)  # the small tagline under the wordmark
# Emblem + wordmark: light smoothing to iron out jpeg noise; tagline: thin strokes, keep them
smooth = cv2.GaussianBlur(big, (0, 0), 1.2)
mask = (smooth > 0.5).astype(np.uint8)
mask[TAG_Y:] = (big[TAG_Y:] > 0.4).astype(np.uint8)

n, labels, stats, cents = cv2.connectedComponentsWithStats(mask, connectivity=8)


def fit_circle(pts):
    """Least-squares (Kasa) circle fit, refined by dropping outliers twice."""
    p = pts.astype(np.float64)
    for _ in range(3):
        A = np.c_[2 * p[:, 0], 2 * p[:, 1], np.ones(len(p))]
        b = (p ** 2).sum(1)
        cx, cy, c = np.linalg.lstsq(A, b, rcond=None)[0]
        r = np.sqrt(c + cx * cx + cy * cy)
        res = np.abs(np.hypot(p[:, 0] - cx, p[:, 1] - cy) - r)
        keep = res < max(2.0, 2.5 * np.median(res))
        p = p[keep]
    return cx, cy, r


def split_flutes(comp):
    """The column flutes touch the outer crescent. The crescent lies outside a circle (its
    inner edge); everything of this shape inside that circle belongs to the flutes."""
    cnts, _ = cv2.findContours(comp.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    pts = max(cnts, key=len)[:, 0, :]
    hull = cv2.convexHull(pts)[:, 0, :]
    ox, oy, orad = fit_circle(hull)
    d_out = np.hypot(pts[:, 0] - ox, pts[:, 1] - oy)
    fx0, fx1, fy0 = 210 * SCALE, 400 * SCALE, 280 * SCALE  # flute zone (original px)
    inner = pts[(d_out < orad - 6 * SCALE)
                & ~((pts[:, 0] > fx0) & (pts[:, 0] < fx1) & (pts[:, 1] > fy0))]
    ix, iy, irad = fit_circle(inner)
    yy, xx = np.mgrid[0:comp.shape[0], 0:comp.shape[1]]
    inside = np.hypot(xx - ix, yy - iy) < irad
    flutes = comp & inside
    ring = comp & ~inside
    print(f"  crescent outer circle c=({ox/SCALE:.1f},{oy/SCALE:.1f}) r={orad/SCALE:.1f}; "
          f"inner c=({ix/SCALE:.1f},{iy/SCALE:.1f}) r={irad/SCALE:.1f}")
    return ring, flutes


def fmt(v):
    return f"{v / SCALE:.3f}".rstrip("0").rstrip(".")


def trace(component_mask):
    # potracer treats dark (low) values as ink, so the shape must be 0 and the paper 1
    bm = potrace.Bitmap(~component_mask.astype(bool))
    plist = bm.trace(turdsize=4, turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY,
                     alphamax=1.0, opticurve=True, opttolerance=0.2)
    parts = []
    for curve in plist:
        s = curve.start_point
        d = [f"M{fmt(s.x)} {fmt(s.y)}"]
        for seg in curve.segments:
            if seg.is_corner:
                d.append(f"L{fmt(seg.c.x)} {fmt(seg.c.y)}L{fmt(seg.end_point.x)} {fmt(seg.end_point.y)}")
            else:
                d.append(f"C{fmt(seg.c1.x)} {fmt(seg.c1.y)} {fmt(seg.c2.x)} {fmt(seg.c2.y)} "
                         f"{fmt(seg.end_point.x)} {fmt(seg.end_point.y)}")
        d.append("Z")
        parts.append("".join(d))
    return "".join(parts)


shapes = []


def add(comp, group):
    ys, xs = np.nonzero(comp)
    x, y = xs.min(), ys.min()
    w, h = xs.max() - x + 1, ys.max() - y + 1
    small = cv2.resize(comp.astype(np.uint8), (W, H), interpolation=cv2.INTER_AREA) > 0
    solid = small & (ink > 0.9)
    col = img[solid].mean(axis=0) if solid.any() else img[small].mean(axis=0)
    shapes.append({
        "group": group,
        "bbox": [round(x / SCALE, 2), round(y / SCALE, 2), round(w / SCALE, 2), round(h / SCALE, 2)],
        "color": "#%02x%02x%02x" % tuple(int(c) for c in col),
        "d": trace(comp),
    })


for i in range(1, n):
    x, y, w, h, area = stats[i]
    is_tag = y >= TAG_Y
    if area < (6 if is_tag else 60) * SCALE:  # specks / jpeg noise
        continue
    comp = labels == i
    bx, by, bw, bh = x / SCALE, y / SCALE, w / SCALE, h / SCALE
    if y >= TAG_Y:
        add(comp, "tagline")
    elif y >= TEXT_Y:
        add(comp, "text")
    elif 190 <= bx and bx + bw <= 420 and by >= 160 and bh < 330:
        add(comp, "column")
    elif bh > 450:  # the outer crescent, which the flutes are fused into
        ring, flutes = split_flutes(comp)
        add(ring, "ring")
        nf, flab = cv2.connectedComponents(flutes.astype(np.uint8), connectivity=8)
        for j in range(1, nf):
            f = flab == j
            if f.sum() > 200 * SCALE:
                add(f, "flute")
    else:
        add(comp, "ring")

shapes.sort(key=lambda s: (s["group"], s["bbox"][1], s["bbox"][0]))
(OUT / "logo-shapes.json").write_text(json.dumps({"width": W, "height": H, "shapes": shapes}, indent=1))


def svg(groups, fill=None, view=None):
    vb = view or (0, 0, W, H)
    paths = "".join(
        f'<path fill="{fill or s["color"]}" fill-rule="evenodd" d="{s["d"]}"/>'
        for s in shapes if s["group"] in groups)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb[0]} {vb[1]} {vb[2]} {vb[3]}" '
            f'width="{vb[2]}" height="{vb[3]}">{paths}</svg>')


# masks (black) for the web compositor, plus a flat-colour preview
EMBLEM = {"ring", "column", "flute"}
(OUT / "mask-full.svg").write_text(svg(EMBLEM | {"text", "tagline"}, fill="#000"))
(OUT / "mask-emblem.svg").write_text(svg(EMBLEM, fill="#000"))
(OUT / "mask-text.svg").write_text(svg({"text"}, fill="#000"))
(OUT / "mask-tagline.svg").write_text(svg({"tagline"}, fill="#000"))
(OUT / "preview-flat.svg").write_text(svg(EMBLEM | {"text", "tagline"}))

for g in ("ring", "column", "flute", "text", "tagline"):
    items = [s for s in shapes if s["group"] == g]
    print(g, len(items), [s["bbox"] for s in items][:12])
