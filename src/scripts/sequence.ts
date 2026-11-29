/**
 * Scroll-driven keyframe sequence on <canvas>.
 *
 * Instead of a (low-res, heavy) video, each sequence is a handful of very high
 * resolution stills shot from the exact same camera. The canvas blends between
 * neighbouring stills in real time (cross-dissolve or a soft "build" sweep) and
 * adds a slow camera push, so the motion is smooth at any scroll speed while every
 * frame stays razor sharp. Total weight: a few hundred KB per set.
 *
 * Markup contract (see FrameStage.astro):
 *   <canvas data-seq='{"landscape":{"widths":[...],"frames":["/seq/x/d-1-{w}.webp",...]},
 *                      "portrait":{...}}'>
 */

export type SeqSet = { widths: number[]; frames: string[] };
export type SeqConfig = { landscape: SeqSet; portrait: SeqSet };

type Options = {
  mode?: "fade" | "sweep";
  /** extra zoom reached at progress 1 (0.08 = 8%) */
  push?: number;
  /** focal point of the push, 0..1 */
  focusX?: number;
  focusY?: number;
  /** portrait set is used when the canvas is taller than this aspect (w/h) */
  portraitBelow?: number;
  /** "cover" fills the canvas (scenes); "contain" shows the whole frame (objects) */
  fit?: "cover" | "contain";
  /** frames carry alpha (e.g. a rendered object over the page background) */
  transparent?: boolean;
};

const smooth = (t: number) => t * t * (3 - 2 * t);

export class FrameSequence {
  private ctx: CanvasRenderingContext2D;
  private buffer = document.createElement("canvas");
  private bctx = this.buffer.getContext("2d")!;
  private images: HTMLImageElement[] = [];
  private setKey: "landscape" | "portrait" | null = null;
  private progress = 0;
  private raf = 0;
  private ready = false;
  private rtl = document.documentElement.dir === "rtl";
  private opts: Required<Options>;
  onReady?: () => void;

  constructor(private canvas: HTMLCanvasElement, private config: SeqConfig, options: Options = {}) {
    this.opts = { mode: "fade", push: 0.06, focusX: 0.5, focusY: 0.45, portraitBelow: 0.9, fit: "cover", transparent: false, ...options };
    this.ctx = canvas.getContext("2d", { alpha: this.opts.transparent })!;
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
  }

  private pickSet() {
    const r = this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight);
    return r < this.opts.portraitBelow ? "portrait" : "landscape";
  }

  private pickWidth(set: SeqSet) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const need = this.canvas.clientWidth * dpr * 1.08; // headroom for the push
    return set.widths.find((w) => w >= need) ?? set.widths[set.widths.length - 1];
  }

  private resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(this.canvas.clientWidth * dpr);
    const h = Math.round(this.canvas.clientHeight * dpr);
    if (!w || !h) return;
    this.canvas.width = this.buffer.width = w;
    this.canvas.height = this.buffer.height = h;
    const key = this.pickSet();
    if (key !== this.setKey) this.load(key);
    else this.draw();
  }

  /**
   * Loading order for long sequences: first frame, last frame, then every 8th, 4th, 2nd, rest.
   * The whole motion is scrubbable after the coarse pass; detail fills in progressively.
   */
  private order(n: number) {
    const seen = new Set<number>();
    const out: number[] = [];
    const push = (i: number) => { if (i >= 0 && i < n && !seen.has(i)) { seen.add(i); out.push(i); } };
    push(0); push(n - 1);
    for (let step = 8; step >= 1; step /= 2) for (let i = 0; i < n; i += step) push(i);
    return out;
  }

  private load(key: "landscape" | "portrait") {
    this.setKey = key;
    this.ready = false;
    const set = this.config[key];
    const width = this.pickWidth(set);
    const n = set.frames.length;
    const imgs: HTMLImageElement[] = set.frames.map(() => new Image());
    this.images = imgs;
    this.loaded = new Array(n).fill(false);
    const loaded = this.loaded;
    const queue = this.order(n);
    const coarse = Math.min(n, 2 + Math.ceil(n / 8));
    let done = 0;
    let announced = false;

    const fetchOne = (i: number) => {
      const img = imgs[i];
      img.decoding = "async";
      img.src = set.frames[i].replace("{w}", String(width));
      return img.decode().catch(() => {}).then(() => {
        if (this.images !== imgs) return;
        loaded[i] = img.naturalWidth > 0;
        done++;
        if (i === 0 || this.near(i)) this.draw();
        if (!announced && done >= coarse) { announced = true; this.onReady?.(); }
        if (done === n) { this.ready = true; this.draw(); }
      });
    };
    // first frame alone (it is what the visitor sees), then 6 parallel lanes
    fetchOne(queue[0]).then(() => {
      let cursor = 1;
      const lane = (): Promise<void> => cursor < queue.length ? fetchOne(queue[cursor++]).then(lane) : Promise.resolve();
      for (let k = 0; k < 6; k++) lane();
    });
  }

  private loaded: boolean[] = [];

  /** is frame i next to the current position (worth an immediate redraw)? */
  private near(i: number) {
    const seg = this.progress * (this.images.length - 1);
    return Math.abs(i - seg) < 2;
  }

  isReady() { return this.ready; }

  set(p: number) {
    const v = Math.min(1, Math.max(0, p));
    if (Math.abs(v - this.progress) < 0.0005) return;
    this.progress = v;
    if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.draw(); });
  }

  /** draw image "cover"-fitted with the camera push applied */
  private paint(ctx: CanvasRenderingContext2D, img: HTMLImageElement) {
    if (!img.complete || !img.naturalWidth) return false;
    const cw = this.canvas.width, ch = this.canvas.height;
    const zoom = 1 + this.opts.push * this.progress;
    const fitScale = this.opts.fit === "contain"
      ? Math.min(cw / img.naturalWidth, ch / img.naturalHeight)
      : Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const scale = fitScale * zoom;
    const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
    const fx = this.opts.focusX, fy = this.opts.focusY;
    const dx = (cw - dw) * fx, dy = (ch - dh) * fy;
    ctx.drawImage(img, dx, dy, dw, dh);
    return true;
  }

  private draw() {
    const n = this.images.length;
    if (!n || !this.loaded[0]) return;
    const seg = this.progress * (n - 1);
    // nearest decoded frames around the position (dense sequences load progressively)
    let ia = Math.min(n - 1, Math.floor(seg));
    while (ia > 0 && !this.loaded[ia]) ia--;
    let ib = Math.min(n - 1, Math.max(ia + 1, Math.ceil(seg)));
    while (ib < n - 1 && !this.loaded[ib]) ib++;
    if (!this.loaded[ib]) ib = ia;
    const raw = ib === ia ? 0 : (seg - ia) / (ib - ia);
    // long sequences are true motion: blend linearly; short keyframe sets ease between stills
    const t = n > 12 ? Math.min(1, Math.max(0, raw)) : smooth(Math.min(1, Math.max(0, raw)));
    const a = this.images[ia], b = this.images[ib];

    if (this.opts.transparent) {
      // premultiplied linear blend: A*(1-t) + B*t, exact for frames with alpha
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = ib === ia ? 1 : 1 - t;
      this.paint(ctx, a);
      if (ib !== ia && t > 0.001) { ctx.globalAlpha = t; this.paint(ctx, b); }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      return;
    }

    if (!this.paint(this.ctx, a)) return;
    if (ib === ia || t <= 0.001) return;

    if (this.opts.mode === "fade") {
      this.ctx.globalAlpha = t;
      this.paint(this.ctx, b);
      this.ctx.globalAlpha = 1;
      return;
    }

    // "sweep": the next stage is revealed by a soft diagonal band moving across
    const { width: w, height: h } = this.buffer;
    const bc = this.bctx;
    bc.globalCompositeOperation = "source-over";
    bc.clearRect(0, 0, w, h);
    this.paint(bc, b);
    bc.globalCompositeOperation = "destination-in";
    const soft = 0.35;
    const pos = -soft + t * (1 + soft * 2); // band centre travels past both edges
    const x0 = this.rtl ? w : 0, x1 = this.rtl ? 0 : w;
    const g = bc.createLinearGradient(x0, h * 0.15, x1, h * 0.85);
    const s0 = Math.min(1, Math.max(0, pos - soft / 2));
    const s1 = Math.min(1, Math.max(0, pos + soft / 2));
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(s0, "rgba(0,0,0,1)");
    g.addColorStop(Math.max(s0, s1), "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    bc.fillStyle = g;
    bc.fillRect(0, 0, w, h);
    this.ctx.drawImage(this.buffer, 0, 0);
  }
}
