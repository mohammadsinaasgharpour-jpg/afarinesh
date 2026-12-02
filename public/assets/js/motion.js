// Motion system for the home page (GSAP 3, served from /assets/js/vendor/).
//
// Rules this file keeps:
// - Content never waits for motion. Nothing is hidden in CSS ahead of time; an element is only prepared
//   for an entrance here, after GSAP has loaded, and only while it is still below the screen. Without
//   JavaScript, before this file runs, or with reduced motion, every element is simply there.
// - transform and opacity only; reads (positions) happen before writes; one shared trigger per group.
// - One timing scale, mirrored from main.css (--ease, --dur-*), so CSS and GSAP motion feel the same.
// - Right-to-left: a sequence reads from the right, so its steps arrive from the right (positive x).
// - Wide screens get the full set; phones keep lighter scroll-linked effects.
// - Every tween is made inside gsap.matchMedia(), so switching breakpoint or turning on reduced motion
//   reverts it cleanly (inline styles removed, triggers killed).
import { toPersianDigits } from "./validate.js";
import { scroller } from "./common.js";

/** Shared timing. ease ≈ main.css --ease: cubic-bezier(.22, 1, .36, 1). */
export const MOTION = {
  ease: "power3.out",
  dur: { quick: 0.15, fast: 0.25, slow: 0.4, verySlow: 0.5, count: 1.1 },
  stagger: 0.06,
  rise: { wide: 34, narrow: 10 }, // px an element travels on entrance
  start: "top 88%", // when an entrance plays: the element's top passes 88% of the screen height
};

const WIDE = "(min-width: 861px)";
const NARROW = "(max-width: 860px)";
const STILL = "(prefers-reduced-motion: reduce)";
// Smooth scrolling glides mouse-wheel and trackpad steps; touch scrolls natively. Magnetic buttons remain pointer-only.
const DESK = "(min-width: 861px) and (hover: hover) and (pointer: fine)";
const VENDOR = "/assets/js/vendor/";

let loading;
/** Loads GSAP and the two plugins once, in order (async=false keeps execution order for added scripts). */
function loadGsap() {
  const load = (name) => new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = VENDOR + name;
    s.async = false;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`could not load ${name}`));
    document.head.append(s);
  });
  const files = ["gsap.min.js", "ScrollTrigger.min.js", "Flip.min.js"];
  files.push("lenis.min.js");
  return (loading ??= Promise.all(files.map(load)).then(() => {
    const { gsap, ScrollTrigger, Flip } = window;
    gsap.registerPlugin(ScrollTrigger, Flip);
    return { gsap, ScrollTrigger, Flip };
  }));
}

/**
 * Below the visible screen right now (only those get an entrance; anything already seen stays put).
 * Positions come from one measuring pass made before any style is written: measuring between writes made
 * the browser lay the page out again for every element. An element whose whole section starts below the
 * screen is not measured itself, so sections the browser has not laid out yet (content-visibility) stay so.
 */
const BLOCKS = "section, .site-footer, .enrol";
let tops = null;
const topOf = (el) => {
  if (!tops.has(el)) tops.set(el, el.getBoundingClientRect().top);
  return tops.get(el);
};
const belowScreen = (el) => {
  const block = el.closest(BLOCKS);
  if (block && topOf(block) > innerHeight) return true;
  return topOf(el) > innerHeight;
};
const measure = () => {
  tops = new Map();
  for (const block of document.querySelectorAll(BLOCKS)) topOf(block);
  const sel = [...GROUPS.map(([c, ch]) => ch.replace(":scope", c)), ".map-card img", ".fact dd", ".mondrian .path", ".features .steps-line", ".campus-grid li"].join(",");
  for (const el of document.querySelectorAll(sel)) belowScreen(el);
};
/** Elements that have had their entrance; a breakpoint change must not hide them again. */
const shown = new WeakSet();

/* Entrances: [container, children]. Children of one container that enter together arrive in order. */
const GROUPS = [
  [".section-head", ":scope > *"], // heading, then its paragraph
  ["#approach .split-text", ":scope > *"],
  [".features", ":scope > li"],
  [".mondrian", ":scope > .cell"],
  [".faq", ":scope > details"],
  [".enrol-row", ":scope > *"],
  [".contact", ":scope > *"],
];

function entrances(gsap, ScrollTrigger, rise, wide) {
  for (const [container, children] of GROUPS) {
    for (const box of document.querySelectorAll(container)) {
      const items = [...box.querySelectorAll(children)].filter((el) => !shown.has(el) && belowScreen(el));
      if (!items.length) continue;
      // the cards' own CSS hover transition would chase every frame of the entrance; it waits until the end
      gsap.set(items, { opacity: 0, y: rise, scale: wide ? 0.97 : 1, transition: "none" });
      ScrollTrigger.batch(items, {
        start: MOTION.start,
        once: true,
        onEnter: (batch) => {
          batch.forEach((el) => shown.add(el));
          box.classList.add("is-seen"); // CSS draws the heading's underline
          gsap.to(batch, {
            opacity: 1, y: 0, scale: 1, duration: wide ? 0.85 : MOTION.dur.verySlow, stagger: wide ? 0.09 : MOTION.stagger,
            overwrite: true, clearProps: "opacity,transform,transition",
          });
        },
      });
    }
  }
}

/** Pictures settle from a slight zoom inside their frame (the frame clips, so nothing moves around it). */
function pictures(gsap) {
  for (const img of document.querySelectorAll(".map-card img")) {
    if (shown.has(img) || !belowScreen(img)) continue;
    gsap.fromTo(img, { scale: 1.06, opacity: 0.6 }, {
      scale: 1, opacity: 1, duration: 0.9, clearProps: "transform,opacity",
      scrollTrigger: { trigger: img, start: MOTION.start, once: true, onEnter: () => shown.add(img) },
    });
  }
}

/**
 * Figures count up once when they come into view and end on exactly the text in the page. The live count
 * is hidden from screen readers, which read the real value from a visually hidden copy the whole time.
 */
function counters(gsap) {
  const FA = /([۰-۹0-9]+)/;
  const toNumber = (s) => Number(s.replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
  const write = document.documentElement.lang === "en" ? String : toPersianDigits;
  const restores = [];
  for (const dd of document.querySelectorAll(".fact dd")) {
    if (shown.has(dd) || !belowScreen(dd)) continue;
    const text = dd.textContent;
    const parts = text.split(FA); // odd entries are the numbers
    if (parts.length < 2) continue;
    const real = Object.assign(document.createElement("span"), { className: "visually-hidden", textContent: text });
    const live = document.createElement("span");
    live.setAttribute("aria-hidden", "true");
    const state = { p: 0 };
    const draw = () => { live.textContent = parts.map((s, i) => (i % 2 ? write(Math.round(toNumber(s) * state.p)) : s)).join(""); };
    const restore = () => { dd.textContent = text; };
    restores.push(restore);
    dd.replaceChildren(real, live);
    draw();
    gsap.to(state, {
      p: 1, duration: MOTION.dur.count, ease: "power2.out", onUpdate: draw, onComplete: restore,
      scrollTrigger: { trigger: dd, start: "top 92%", once: true, onEnter: () => shown.add(dd) },
    });
  }
  return () => restores.forEach((r) => r()); // matchMedia revert: the real text comes back
}

/**
 * Step sequences (a project's path, the admission steps) light up one after another. On wide screens
 * the lighting follows the scroll, so the story moves at the reader's pace without pinning anything;
 * on phones it plays once.
 */
function sequences(gsap, wide) {
  for (const list of document.querySelectorAll(".mondrian .path, .features .steps-line")) {
    const steps = [...list.children];
    if (shown.has(list) || !belowScreen(list)) continue;
    shown.add(list);
    const from = { opacity: 0.25, x: 12 };
    const to = { opacity: 1, x: 0, stagger: wide ? 0.5 : MOTION.stagger * 1.5, duration: wide ? 1 : MOTION.dur.slow, ease: wide ? "none" : MOTION.ease };
    gsap.fromTo(steps, from, {
      ...to,
      scrollTrigger: wide
        ? { trigger: list, start: "top 85%", end: "center 55%", scrub: 0.5 }
        : { trigger: list, start: "top 85%", once: true },
    });
  }
}

/** Campus photos open from inside their frame, one after another, with a slow zoom settling. */
function gallery(gsap) {
  const shots = [...document.querySelectorAll(".campus-grid li")].filter((li) => !shown.has(li) && belowScreen(li));
  if (!shots.length) return;
  shots.forEach((li) => shown.add(li));
  gsap.set(shots, { clipPath: "inset(14% 14% 14% 14% round 14px)", opacity: 0 });
  gsap.set(shots.map((li) => li.querySelector("img")), { scale: 1.18 });
  ScrollTrigger.batch(shots, {
    start: "top 90%",
    once: true,
    onEnter: (batch) => {
      gsap.to(batch, { clipPath: "inset(0% 0% 0% 0% round 10px)", opacity: 1, duration: 0.9, stagger: 0.08, ease: "power3.out", clearProps: "clipPath,opacity" });
      gsap.to(batch.map((li) => li.querySelector("img")), { scale: 1, duration: 1.4, stagger: 0.08, ease: "power2.out", clearProps: "transform" });
    },
  });
}

/** Wide screens: each campus photo drifts inside its frame as the page passes it, so the grid has depth. */
function photoDepth(gsap) {
  for (const img of document.querySelectorAll(".campus-grid img, .map-card img")) {
    gsap.fromTo(img, { yPercent: -5, scale: 1.12 }, {
      yPercent: 5, scale: 1.12, ease: "none",
      scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: 0.6 },
    });
  }
}

/** Desktops: cards lean toward the pointer a few degrees and lift, and settle back when it leaves. */
function tilt(gsap) {
  const undo = [];
  for (const card of document.querySelectorAll(".features > li, .mondrian > .cell, .fact, .contact > *")) {
    gsap.set(card, { transformPerspective: 900 });
    const rx = gsap.quickTo(card, "rotationX", { duration: 0.5, ease: MOTION.ease });
    const ry = gsap.quickTo(card, "rotationY", { duration: 0.5, ease: MOTION.ease });
    const lift = gsap.quickTo(card, "y", { duration: 0.5, ease: MOTION.ease });
    const move = (e) => {
      const r = card.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 6);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 6);
      lift(-4);
    };
    const leave = () => { rx(0); ry(0); lift(0); };
    card.addEventListener("pointermove", move);
    card.addEventListener("pointerleave", leave);
    undo.push(() => { card.removeEventListener("pointermove", move); card.removeEventListener("pointerleave", leave); gsap.set(card, { clearProps: "transform" }); });
  }
  return () => undo.forEach((u) => u());
}

/** The hero photo drifts a little slower than the page (wide screens only, about 8% of its height). */
function heroDepth(gsap) {
  // the slideshow adds more photo layers; all of them drift together
  const media = document.querySelectorAll(".hero-media");
  if (!media.length) return;
  gsap.to(media, {
    yPercent: 8, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.4 },
  });
}

/**
 * Smooth wheel scrolling (Lenis) on desktops: a short, light glide (no long inertia), driven by GSAP's
 * ticker so ScrollTrigger reads the same position every frame. In-page links keep the header offset
 * (Lenis reads scroll-padding-top), and boxes that scroll on their own keep their native scrolling.
 * Script scrolling (back to top, the FAQ) goes through `scroller`, so nothing fights the engine.
 */
function smoothScroll(gsap, ScrollTrigger) {
  const Lenis = window.Lenis;
  if (!Lenis) return undefined;
  // lerp 0.09: each wheel step glides out over about half a second instead of stopping short
  // touch keeps the phone's own scrolling: a flick travels as far and as fast as on the enrolment page
  const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, syncTouch: false, allowNestedScroll: true, autoRaf: false, stopInertiaOnNavigate: true });
  lenis.on("scroll", ScrollTrigger.update);
  // in-page links glide to their section instead of jumping. Sections further down are laid out only as
  // they come near (content-visibility), so the target can move while the page travels: on arrival the
  // position is checked once more and finished with a short correction.
  const onLink = (e) => {
    const a = e.target.closest?.('a[href^="#"], a[href^="/#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.pathname !== location.pathname || !a.hash) return;
    const el = document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (!el) return;
    e.preventDefault();
    if (location.hash !== a.hash) { history.pushState(null, "", a.hash); dispatchEvent(new HashChangeEvent("hashchange")); }
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    lenis.scrollTo(el, {
      duration: 0.9, easing: (t) => 1 - (1 - t) ** 3, force: true,
      onComplete: () => { if (Math.abs(el.getBoundingClientRect().top - pad) > 2) lenis.scrollTo(el, { duration: 0.25, force: true }); },
    });
  };
  document.addEventListener("click", onLink);
  const raf = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);
  scroller.engine = {
    to: (y, smooth = true) => lenis.scrollTo(y, { immediate: !smooth, force: true }),
    by: (dy, smooth = true) => lenis.scrollTo((smooth ? lenis.targetScroll : lenis.animatedScroll) + dy, { immediate: !smooth, force: true }),
  };
  let stopped = false;
  const cleanup = () => {
    if (stopped) return;
    stopped = true;
    document.removeEventListener("click", onLink);
    removeEventListener("pagehide", cleanup);
    scroller.engine = null;
    gsap.ticker.remove(raf);
    gsap.ticker.lagSmoothing(500, 33);
    lenis.destroy();
  };
  addEventListener("pagehide", cleanup, { once: true });
  return cleanup;
}

/** The main calls to action lean a few pixels toward the pointer (desktops only); a click is never moved off. */
function magnetic(gsap) {
  const undo = [];
  for (const btn of document.querySelectorAll(".hero-cta .btn-cta, .site-header .btn-cta")) {
    const x = gsap.quickTo(btn, "x", { duration: MOTION.dur.slow, ease: MOTION.ease });
    const y = gsap.quickTo(btn, "y", { duration: MOTION.dur.slow, ease: MOTION.ease });
    const move = (e) => {
      const r = btn.getBoundingClientRect();
      x(((e.clientX - r.left) / r.width - 0.5) * 8); // at most 4 px either way
      y(((e.clientY - r.top) / r.height - 0.5) * 6);
    };
    const leave = () => { x(0); y(0); };
    btn.addEventListener("pointermove", move);
    btn.addEventListener("pointerleave", leave);
    undo.push(() => { btn.removeEventListener("pointermove", move); btn.removeEventListener("pointerleave", leave); gsap.set(btn, { clearProps: "transform" }); });
  }
  return () => undo.forEach((u) => u());
}

/**
 * Trigger positions follow layout changes below them (photos arriving, the teacher deck finishing). The refresh
 * waits until the page stops moving: recalculating in the middle of a scroll is what made scrolling halt.
 */
function followLayout(ScrollTrigger) {
  let timer, pending = false;
  const refresh = () => { pending = false; ScrollTrigger.refresh(); };
  ScrollTrigger.addEventListener("scrollEnd", () => { if (pending) refresh(); });
  const ro = new ResizeObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (ScrollTrigger.isScrolling()) pending = true; else refresh(); }, 250);
  });
  ro.observe(document.body);
}

/**
 * FAQ answer open/shut: height, a short fade of the answer, and the plus icon turning (CSS, on .is-open).
 * A new click on the same question replaces the running animation from where it is, so fast clicks never
 * stack. Resolves when the motion ends.
 */
function makeAccordion(gsap) {
  return (d, open) => new Promise((resolve) => {
    const summary = d.querySelector("summary");
    const answer = [...d.children].filter((c) => c !== summary);
    gsap.killTweensOf([d, ...answer]);
    const from = d.offsetHeight;
    const frame = d.offsetHeight - d.clientHeight;
    d.style.height = "";
    if (open) d.open = true;
    d.classList.toggle("is-open", open);
    const to = open ? d.offsetHeight : summary.offsetHeight + frame;
    gsap.fromTo(d, { height: from }, {
      height: to, duration: 0.32, ease: MOTION.ease, overwrite: true,
      onComplete: () => {
        if (!open) d.open = false;
        gsap.set([d, ...answer], { clearProps: "height,opacity,transform" });
        resolve();
      },
    });
    if (open) gsap.fromTo(answer, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: MOTION.dur.slow, delay: 0.06 });
    else gsap.to(answer, { opacity: 0, duration: MOTION.dur.quick });
  });
}

/**
 * Moves elements smoothly from where they were to where `change()` puts them (search results narrowing
 * or widening). Elements that appear fade in; ones that leave go at once. Any previous move is finished
 * first, so typing quickly never leaves cards halfway.
 */
function makeFlip(gsap, Flip) {
  let running;
  return (targets, change, { root } = {}) => {
    running?.progress(1);
    const state = Flip.getState(targets);
    change();
    root?.classList.add("is-flipping");
    running = Flip.from(state, {
      duration: MOTION.dur.slow, ease: MOTION.ease, prune: true,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: MOTION.dur.slow, clearProps: "opacity,transform" }),
      onComplete: () => root?.classList.remove("is-flipping"),
    });
  };
}

/** Starts the motion system; returns helpers for UI code, or null when motion is off or GSAP failed. */
export async function initMotion() {
  let lib;
  try { lib = await loadGsap(); } catch { return null; }
  const { gsap, ScrollTrigger, Flip } = lib;
  gsap.defaults({ ease: MOTION.ease, duration: MOTION.dur.slow });
  ScrollTrigger.config({ ignoreMobileResize: true });

  const mm = gsap.matchMedia();
  // The school asked for motion everywhere, so entrances also run with the system's reduce-motion setting on;
  // only the large effects (parallax, magnetic buttons) stay off there.
  mm.add({ wide: WIDE, narrow: NARROW, still: STILL }, (ctx) => {
    const { wide, still } = ctx.conditions;
    measure(); // every read first, then the writes below
    entrances(gsap, ScrollTrigger, wide ? MOTION.rise.wide : MOTION.rise.narrow, wide);
    pictures(gsap);
    const undoCount = counters(gsap);
    sequences(gsap, wide);
    gallery(gsap);
    if (wide && !still) { heroDepth(gsap); photoDepth(gsap); }
    return undoCount;
  });
  // all devices: Lenis smooth scrolling; magnetic buttons still only run where a precise pointer exists
  mm.add("all", () => {
    const undoScroll = smoothScroll(gsap, ScrollTrigger);
    const desk = matchMedia(DESK).matches && !matchMedia(STILL).matches;
    const undoMagnet = desk ? magnetic(gsap) : () => {};
    const undoTilt = desk ? tilt(gsap) : () => {};
    return () => { undoTilt(); undoMagnet(); undoScroll?.(); };
  });
  followLayout(ScrollTrigger);

  const still = () => false;
  const accordion = makeAccordion(gsap);
  const flip = makeFlip(gsap, Flip);
  return {
    accordion: (d, open) => (still() ? null : accordion(d, open)),
    flip: (targets, change, opts) => (still() ? change() : flip(targets, change, opts)),
  };
}
