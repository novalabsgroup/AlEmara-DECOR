/**
 * Site-wide motion: Lenis smooth scroll + GSAP ScrollTrigger choreography.
 * Every effect is skipped under prefers-reduced-motion (content stays fully visible).
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { FrameSequence, type SeqConfig } from "./sequence";

function makeSequence(scope: Element | null): FrameSequence | null {
  const canvas = scope?.querySelector<HTMLCanvasElement>("canvas[data-seq]");
  if (!canvas) return null;
  const config = JSON.parse(canvas.dataset.seq!) as SeqConfig;
  const options = JSON.parse(canvas.dataset.seqOptions || "{}");
  const seq = new FrameSequence(canvas, config, options);
  seq.onReady = () => canvas.classList.add("is-live");
  return seq;
}

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const rtl = root.dir === "rtl";
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* ---------------- Header: solid on scroll, hide on scroll-down ---------------- */
const header = document.querySelector<HTMLElement>("[data-header]");
let lenis: Lenis | null = null;

function onScroll(y: number, dir: number) {
  if (!header) return;
  header.classList.toggle("is-scrolled", y > 24);
  const menuOpen = !document.querySelector("[data-menu]")?.hasAttribute("hidden");
  header.classList.toggle("is-hidden", !menuOpen && dir > 0 && y > window.innerHeight * 0.9);
}

if (!reduce) {
  lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.95 });
  lenis.on("scroll", (e: Lenis) => {
    ScrollTrigger.update();
    onScroll(e.scroll, e.direction);
  });
  gsap.ticker.add((time) => lenis!.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
} else {
  let lastY = window.scrollY;
  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: () => {
      const y = window.scrollY;
      onScroll(y, y > lastY ? 1 : -1);
      lastY = y;
    },
  });
}
onScroll(window.scrollY, 0);

/* ---------------- Anchor links (route through Lenis) ---------------- */
document.addEventListener("click", (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute("href")!;
  if (id.length < 2) return;
  const target = document.querySelector<HTMLElement>(id);
  if (!target) return;
  e.preventDefault();
  closeMenu();
  if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
  else target.scrollIntoView();
  history.replaceState(null, "", id);
});

/* ---------------- Language links keep the current section ---------------- */
document.querySelectorAll<HTMLAnchorElement>("[data-lang-link]").forEach((a) => {
  a.addEventListener("click", () => {
    try { localStorage.setItem("lang", a.getAttribute("hreflang") || a.lang); } catch {}
    if (location.hash) a.href = a.href.split("#")[0] + location.hash;
  });
});
// Close language dropdown on outside click / Escape
const langMenu = document.querySelector<HTMLDetailsElement>("[data-lang-menu]");
document.addEventListener("click", (e) => {
  if (langMenu?.open && !langMenu.contains(e.target as Node)) langMenu.open = false;
});

/* ---------------- Mobile menu ---------------- */
const menu = document.querySelector<HTMLElement>("[data-menu]");
const openBtn = document.querySelector<HTMLButtonElement>("[data-menu-open]");
const closeBtn = document.querySelector<HTMLButtonElement>("[data-menu-close]");
function openMenu() {
  if (!menu) return;
  menu.hidden = false;
  openBtn?.setAttribute("aria-expanded", "true");
  lenis?.stop();
  document.body.style.overflow = "hidden";
  closeBtn?.focus();
}
function closeMenu() {
  if (!menu || menu.hidden) return;
  menu.hidden = true;
  openBtn?.setAttribute("aria-expanded", "false");
  lenis?.start();
  document.body.style.overflow = "";
  openBtn?.focus({ preventScroll: true });
}
openBtn?.addEventListener("click", openMenu);
closeBtn?.addEventListener("click", closeMenu);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeMenu();
    if (langMenu) langMenu.open = false;
  }
});

/* ---------------- Reveal on enter ---------------- */
if (!reduce) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
  );
  document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
}

/* ---------------- Hero: the lights of the hall switch on ---------------- */
const hero = document.querySelector<HTMLElement>("[data-hero]");
const heroSeq = makeSequence(hero);
if (hero && heroSeq) {
  const meter = hero.querySelector<HTMLElement>("[data-hero-meter]");
  const INTRO = 0.08;   // first glow of light plays by itself on load
  const LIGHTS = 0.8;   // share of the pinned scroll that drives the lights; the rest reveals the copy
  const state = { intro: 0, scroll: 0 };
  const apply = () => {
    const lights = Math.min(1, state.scroll / LIGHTS);
    const p = Math.max(state.intro * INTRO, lights);
    heroSeq.set(p);
    if (meter) meter.style.transform = `scaleX(${p})`;
  };

  if (reduce) {
    heroSeq.set(1);
    if (meter) meter.style.transform = "scaleX(1)";
  } else {
    const startIntro = () => gsap.to(state, { intro: 1, duration: 1.8, ease: "power2.inOut", delay: 0.3, onUpdate: apply });
    if (heroSeq.isReady()) startIntro();
    else {
      const prev = heroSeq.onReady;
      heroSeq.onReady = () => { prev?.(); startIntro(); };
    }

    // The copy arrives only at the end, over the fully lit hall
    const copy = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } })
      .to("[data-hero-scrim]", { opacity: 1, duration: 0.6, ease: "none" }, 0)
      .to("[data-hero-line]", { y: 0, duration: 0.7, stagger: 0.12 }, 0.1)
      .to("[data-hero-fade]", { opacity: 1, y: 0, duration: 0.6, stagger: 0.1 }, 0.35);

    ScrollTrigger.create({
      trigger: hero,
      start: "top top",
      end: () => `+=${window.innerHeight * 2.6}`,
      pin: "[data-hero-pin]",
      anticipatePin: 1,
      invalidateOnRefresh: true,
      scrub: true,
      onUpdate: (self) => {
        gsap.to(state, { scroll: self.progress, duration: 0.45, ease: "power2.out", overwrite: "auto", onUpdate: apply });
        const reveal = gsap.utils.clamp(0, 1, (self.progress - (LIGHTS - 0.04)) / (1 - LIGHTS));
        gsap.to(copy, { progress: reveal, duration: 0.5, ease: "power2.out", overwrite: "auto" });
      },
    });
  }
}

/* ---------------- Magnetic primary CTA ---------------- */
if (!reduce && finePointer) {
  document.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((el) => {
    const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3.out" });
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.25);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
    });
    el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
  });
}

/* ---------------- 3D tilt cards (services) ---------------- */
if (!reduce && finePointer) {
  document.querySelectorAll<HTMLElement>("[data-tilt]").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty("--ry", `${px * 7}deg`);
      card.style.setProperty("--rx", `${-py * 7}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--ry", "0deg");
      card.style.setProperty("--rx", "0deg");
    });
  });
}

/* ---------------- Transformation: pinned, scroll-driven keyframe sequence ---------------- */
const tSection = document.querySelector<HTMLElement>("[data-transform]");
if (tSection) {
  const steps = gsap.utils.toArray<HTMLElement>("[data-step]", tSection);
  const fills = gsap.utils.toArray<HTMLElement>("[data-step-fill]", tSection);
  const lblBefore = tSection.querySelector<HTMLElement>("[data-label-before]");
  const lblAfter = tSection.querySelector<HTMLElement>("[data-label-after]");
  let seq: FrameSequence | null = null;
  const state = { p: 0 };

  // Create (and download) the sequence only when the section approaches
  const loader = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return;
    seq = makeSequence(tSection);
    seq?.set(reduce ? 1 : state.p);
    loader.disconnect();
  }, { rootMargin: "150% 0px" });
  loader.observe(tSection);

  if (reduce) {
    // Reduced motion: no pinning, show the finished result
    state.p = 1;
  } else {
    const apply = () => {
      const p = state.p;
      seq?.set(p);
      const n = steps.length;
      steps.forEach((s, i) => {
        const local = gsap.utils.clamp(0, 1, p * n - i);
        fills[i].style.transform = `scaleX(${local})`;
        s.classList.toggle("is-active", p * n >= i && (p * n < i + 1 || i === n - 1));
      });
      if (lblBefore && lblAfter) {
        lblBefore.style.color = p < 0.5 ? "var(--accent)" : "";
        lblAfter.style.color = p >= 0.5 ? "var(--accent)" : "";
      }
    };

    ScrollTrigger.create({
      trigger: tSection,
      start: "top top",
      end: () => `+=${window.innerHeight * 2.4}`,
      pin: "[data-transform-pin]",
      anticipatePin: 1,
      invalidateOnRefresh: true,
      scrub: true,
      onUpdate: (self) => {
        gsap.to(state, { p: self.progress, duration: 0.35, ease: "power2.out", overwrite: true, onUpdate: apply });
      },
    });
    apply();
  }
}

/* ---------------- Work gallery: horizontal pan (desktop) ---------------- */
const pan = document.querySelector<HTMLElement>("[data-pan]");
if (pan && !reduce) {
  const mm = gsap.matchMedia();
  mm.add("(min-width: 900px)", () => {
    const viewport = pan.querySelector<HTMLElement>("[data-pan-viewport]")!;
    const track = pan.querySelector<HTMLElement>("[data-pan-track]")!;
    const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
    const tween = gsap.to(track, {
      x: () => (rtl ? distance() : -distance()),
      ease: "none",
      scrollTrigger: {
        trigger: pan,
        start: "top top",
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 1,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });
    // inner parallax for each image as it travels across
    gsap.utils.toArray<HTMLElement>("[data-pan-media] img", pan).forEach((img) => {
      gsap.fromTo(img, { xPercent: rtl ? 6 : -6 }, {
        xPercent: rtl ? -6 : 6,
        ease: "none",
        scrollTrigger: {
          trigger: img.closest("li"),
          containerAnimation: tween,
          start: rtl ? "right left" : "left right",
          end: rtl ? "left right" : "right left",
          scrub: true,
        },
      });
    });
    return () => gsap.set(track, { clearProps: "x" });
  });
}

/* ---------------- Process: line fills, steps light up ---------------- */
const proc = document.querySelector<HTMLElement>("[data-process]");
if (proc && !reduce) {
  gsap.to("[data-process-line]", {
    scaleY: 1,
    ease: "none",
    scrollTrigger: { trigger: proc.querySelector(".pr-list"), start: "top 70%", end: "bottom 60%", scrub: true },
  });
  gsap.utils.toArray<HTMLElement>("[data-process-step]").forEach((step) => {
    ScrollTrigger.create({
      trigger: step,
      start: "top 62%",
      onEnter: () => step.classList.add("is-lit"),
      onLeaveBack: () => step.classList.remove("is-lit"),
    });
  });
} else {
  document.querySelectorAll("[data-process-step]").forEach((s) => s.classList.add("is-lit"));
}

/* ---------------- Process: the 3D logo (Blender render) assembles, step by step ---------------- */
const logoStage = document.querySelector<HTMLElement>("[data-logo3d]");
if (proc && logoStage && !reduce) {
  const list = proc.querySelector<HTMLElement>(".pr-list");
  const desktop = window.matchMedia("(min-width: 861px)").matches;
  const state = { p: 0 };
  let seq: FrameSequence | null = null;
  const io = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return;
    io.disconnect();
    seq = makeSequence(logoStage);
    seq?.set(state.p);
  }, { rootMargin: "80% 0px" });
  io.observe(proc);

  ScrollTrigger.create({
    // desktop: the stage is sticky beside the steps, so the steps drive it;
    // phones: the stage scrolls by, so its own passage through the viewport drives it
    trigger: desktop ? list : logoStage,
    start: desktop ? "top 75%" : "top 90%",
    end: desktop ? "bottom 60%" : "bottom 35%",
    onUpdate: (self) => {
      gsap.to(state, { p: self.progress, duration: 0.5, ease: "power2.out", overwrite: true, onUpdate: () => seq?.set(state.p) });
    },
  });
}

/* ---------------- Parallax images ---------------- */
if (!reduce) {
  gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
    const amount = Number(el.dataset.parallax) || 10;
    gsap.fromTo(el, { yPercent: -amount / 2 }, {
      yPercent: amount / 2,
      ease: "none",
      scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
    });
  });
}

// Recalculate after fonts and images settle (avoids pin offsets drifting)
window.addEventListener("load", () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());
