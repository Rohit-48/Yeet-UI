/* Loud extras shared by the templates: cursor + emoji trail, bouncy split text, fling-able stickers,
   magnetic buttons, scroll skew, giant scrub text, emoji rain. Everything is skipped for reduced motion,
   and the pointer toys are skipped on touch screens. */
import { gsap, ScrollTrigger, reduced, $$ } from "./base.js";
import { SplitText } from "gsap/SplitText";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import "./crazy.css";

gsap.registerPlugin(SplitText, Draggable, InertiaPlugin);
const fine = () => matchMedia("(hover: hover) and (pointer: fine)").matches;
const rand = gsap.utils.random;

/** Blob cursor that grows over links/buttons, shows a label from [data-cursor], and drops an emoji trail. */
export function cursor({ trail = ["✦"], every = 70 } = {}) {
  if (reduced() || !fine()) return;
  const ring = document.createElement("div");
  ring.className = "cz-cursor";
  ring.innerHTML = "<span></span>";
  document.body.append(ring);
  document.documentElement.classList.add("cz-has-cursor");
  const label = ring.firstChild;
  const xTo = gsap.quickTo(ring, "x", { duration: 0.35, ease: "power3" });
  const yTo = gsap.quickTo(ring, "y", { duration: 0.35, ease: "power3" });
  let last = 0, lx = 0, ly = 0, i = 0;
  addEventListener("pointermove", (e) => {
    xTo(e.clientX); yTo(e.clientY);
    const now = performance.now(), dist = Math.hypot(e.clientX - lx, e.clientY - ly);
    if (now - last < every || dist < 40) return;
    last = now; lx = e.clientX; ly = e.clientY;
    const p = document.createElement("i");
    p.className = "cz-trail";
    p.textContent = trail[i++ % trail.length];
    p.style.left = `${e.clientX}px`; p.style.top = `${e.clientY}px`;
    document.body.append(p);
    gsap.fromTo(p, { scale: 0, rotation: rand(-60, 60) }, { scale: 1, y: rand(20, 60), rotation: rand(-120, 120), opacity: 0, duration: 0.9, ease: "power2.out", onComplete: () => p.remove() });
  }, { passive: true });
  document.addEventListener("pointerover", (e) => {
    const t = e.target.closest("a, button, label, select, input, textarea, [data-cursor], .cz-drag");
    ring.classList.toggle("is-hot", !!t);
    const text = t?.closest("[data-cursor]")?.dataset.cursor || "";
    label.textContent = text;
    ring.classList.toggle("is-label", !!text);
  });
  document.addEventListener("pointerdown", () => gsap.fromTo(ring, { scale: 0.7 }, { scale: 1, duration: 0.5, ease: "elastic.out(1.2, 0.4)" }));
  document.addEventListener("pointerleave", () => gsap.to(ring, { opacity: 0, duration: 0.2 }));
  document.addEventListener("pointerenter", () => gsap.to(ring, { opacity: 1, duration: 0.2 }));
}

/** Split a headline into chars that drop in, then jump + spin when hovered. */
export function bouncy(sel, { delay = 0.1 } = {}) {
  $$(sel).forEach((el) => {
    const split = SplitText.create(el, { type: "chars,words", charsClass: "cz-ch", wordsClass: "cz-w" });
    if (reduced()) return;
    gsap.from(split.chars, { y: () => rand(-220, -120), rotation: () => rand(-90, 90), opacity: 0, duration: 1, ease: "bounce.out", stagger: { each: 0.035, from: "random" }, delay });
    split.chars.forEach((c) => c.addEventListener("pointerenter", () => {
      if (gsap.isTweening(c)) return;
      gsap.timeline()
        .to(c, { y: -26, rotation: rand(-25, 25), scaleY: 1.15, duration: 0.18, ease: "power2.out" })
        .to(c, { y: 0, rotation: 0, scaleY: 1, duration: 0.7, ease: "elastic.out(1.4, 0.3)" });
    }));
  });
}

/** Stickers you can grab and fling; they spin on release and bump to the top. */
export function stickers(sel = ".cz-drag", { bounds } = {}) {
  const els = $$(sel);
  if (!els.length) return;
  if (!reduced()) gsap.from(els, { scale: 0, rotation: () => rand(-180, 180), duration: 0.8, ease: "back.out(2.4)", stagger: 0.07, delay: 0.6 });
  if (!fine() && innerWidth < 700) return; // keep phone scrolling smooth
  let z = 10;
  els.forEach((el) => {
    const tilt = gsap.quickTo(el, "rotation", { duration: 0.4, ease: "power3" });
    const base = gsap.getProperty(el, "rotation");
    Draggable.create(el, {
      type: "x,y", bounds: bounds || el.offsetParent || document.body, inertia: true, edgeResistance: 0.6,
      onPress() { el.style.zIndex = ++z; gsap.to(el, { scale: 1.15, duration: 0.2 }); },
      onDrag() { tilt(base + gsap.utils.clamp(-35, 35, this.deltaX * 3)); },
      onThrowUpdate() { tilt(base + gsap.utils.clamp(-35, 35, this.deltaX * 3)); },
      onRelease() { gsap.to(el, { scale: 1, duration: 0.5, ease: "elastic.out(1.2, 0.4)" }); },
      onThrowComplete() { tilt(base); },
    });
  });
}

/** Pull elements toward the cursor while it's near. */
export function magnetic(sel, strength = 0.35) {
  if (reduced() || !fine()) return;
  $$(sel).forEach((el) => {
    const xTo = gsap.quickTo(el, "x", { duration: 0.5, ease: "elastic.out(1, 0.35)" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.5, ease: "elastic.out(1, 0.35)" });
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * strength); yTo((e.clientY - r.top - r.height / 2) * strength);
    });
    el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
  });
}

/** Skew things by how fast you scroll. */
export function skew(sel) {
  if (reduced()) return;
  const els = $$(sel);
  if (!els.length) return;
  const to = gsap.quickTo(els, "skewY", { duration: 0.6, ease: "power3" });
  ScrollTrigger.create({ onUpdate: (s) => to(gsap.utils.clamp(-7, 7, s.getVelocity() / -260)) });
}

/** Giant outline words that slide sideways as you scroll past. */
export function scrubRows(sel = ".cz-giant__row") {
  if (reduced()) return;
  $$(sel).forEach((row, i) => gsap.fromTo(row, { xPercent: i % 2 ? -30 : 0 }, { xPercent: i % 2 ? 0 : -30, ease: "none",
    scrollTrigger: { trigger: row, start: "top bottom", end: "bottom top", scrub: 0.6 } }));
}

/** Throw a handful of emoji across the screen. */
export function rain(emojis = ["🎉"], count = 28) {
  if (reduced()) return;
  for (let i = 0; i < count; i++) {
    const p = document.createElement("i");
    p.className = "cz-rain";
    p.textContent = emojis[i % emojis.length];
    p.style.left = `${rand(0, 100)}vw`;
    p.style.fontSize = `${rand(1.4, 3.4)}rem`;
    document.body.append(p);
    gsap.fromTo(p, { y: -80, rotation: rand(-90, 90) }, { y: innerHeight + 120, rotation: `+=${rand(-360, 360)}`, x: rand(-120, 120), duration: rand(1.6, 3), delay: rand(0, 0.8), ease: "power1.in", onComplete: () => p.remove() });
  }
}

/** Round rotating text badge. */
export function spinBadge(text, { size = 140, bg = "var(--y-yellow)", emoji = "✦" } = {}) {
  const id = `cz${Math.random().toString(36).slice(2, 7)}`;
  const b = document.createElement("div");
  b.className = "cz-badge";
  b.style.cssText = `--size:${size}px;--bg:${bg}`;
  b.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true"><defs><path id="${id}" d="M100,100 m-72,0 a72,72 0 1,1 144,0 a72,72 0 1,1 -144,0"/></defs><text><textPath href="#${id}" textLength="446" lengthAdjust="spacing">${text}</textPath></text></svg><b>${emoji}</b>`;
  return b;
}

export { gsap, rand };
