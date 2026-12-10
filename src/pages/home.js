import { track } from "../analytics.js";
import { $, $$, gsap, ScrollTrigger, reduced, splitChars, initShell, components, yeet } from "../shell.js";

/* ---------- headliners: 4 showpiece components, live ---------- */
const folders = [
  ["Doc-01", "Illustration", "12 pieces", "var(--y-orange)"],
  ["Doc-02", "Graphic Design", "posters + type", "var(--y-pink)"],
  ["Doc-03", "UI / UX", "apps + sites", "var(--y-blue)"],
  ["Doc-04", "Motion", "gsap studies", "#8ecbff"],
].map(([doc, label, note, color]) => yeet.folderHTML({ doc, label, note, color, content: `<h3>${label}</h3><p>Your work goes here. Swap this for real projects.</p>` })).join("");
const HIGHLIGHTS = [
  { id: "keyboard", cls: "hl--kbd", c: "var(--y-yellow)", tag: "just start typing", html: `<div class="y-kbd" data-kbd style="--w:100%"></div>` },
  { id: "receipt-machine", cls: "hl--pos", c: "var(--y-orange)", tag: "tap PAY", html: `
    <div class="hl__chips">
      <button class="y-chip" data-manual data-pos-add="#hlPos" data-name="Iced Oat Latte" data-price="6.25">🧋 $6.25</button>
      <button class="y-chip" data-manual data-pos-add="#hlPos" data-name="Bucket Hat" data-price="22">🧢 $22</button>
      <button class="y-chip" data-manual data-pos-add="#hlPos" data-name="Chunky Sneakers" data-price="120">👟 $120</button>
    </div>
    <div class="y-pos" id="hlPos" data-pos data-auto-tear="0" style="--w:250px"></div>` },
  { id: "recorder", cls: "hl--rec", c: "var(--y-blue)", tag: "● rec", html: `<div class="y-rec" data-recorder style="--w:220px"></div>` },
  { id: "filebox", cls: "hl--box", c: "var(--y-pink)", tag: "tap a folder", html: `
    <div class="y-filebox" data-filebox data-cat data-sound style="width:min(100%,270px)">
      <div class="y-filebox__back"></div>
      <div class="y-filebox__stack">${folders}</div>
      <div class="y-filebox__front"><span class="y-filebox__handle"></span><span class="y-filebox__note">Portfolio</span>
        <div class="y-filebox__meta"><span class="y-filebox__count">04 / 12</span><span class="y-filebox__slots"></span></div></div>
      <span class="y-filebox__live" aria-live="polite"></span>
    </div>` },
];
$("#hlGrid").innerHTML = HIGHLIGHTS.map((hl) => {
  const c = components.find((x) => x.id === hl.id);
  return `
    <article class="hl ${hl.cls}" style="--hl:${hl.c}">
      <header class="hl__top">
        <b class="hl__name">${c.emoji} ${c.name}</b>
        <span class="hl__tag">${hl.tag}</span>
        <a class="hl__go" href="/docs.html#${c.id}" aria-label="${c.name} docs">docs ↗</a>
      </header>
      <div class="hl__stage">${hl.html}</div>
    </article>`;
}).join("");

/* ---------- every component as a chip ---------- */
$("#allCount").textContent = components.length;
$("#allChips").innerHTML = components.map((c) =>
  `<a class="achip" href="/docs.html#${c.id}" style="--c:var(--y-${c.color === "ink" ? "lime" : c.color})"><span>${c.emoji}</span>${c.name}</a>`).join("");

/* ---------- shell (nav, search, footer, transitions) ---------- */
await initShell();

/* install pill: copy + a little pop */
$(".hero__install").addEventListener("click", async (e) => {
  const b = e.currentTarget, label = $("i", b);
  try { await navigator.clipboard.writeText(b.dataset.copy); track("install_command_copied"); } catch {}
  label.textContent = "copied ✓";
  yeet.sound?.play?.("pop");
  gsap.fromTo(b, { scale: 0.94 }, { scale: 1, duration: 0.5, ease: "elastic.out(1.2, 0.4)" });
  setTimeout(() => (label.textContent = "copy"), 1400);
});

/* ---------- hero: split + intro ---------- */
$$("[data-split]").forEach((n) => splitChars(n));

// The opening curtain lives in the shell; this runs as it lifts. One overlapping ~1.2s timeline.
if (!reduced) {
  gsap.timeline({ defaults: { ease: "expo.out" } })
    .from(".hero__mesh", { opacity: 0, scale: 0.8, duration: 1.6, ease: "power2.out" }, 0)
    .from(".hero__title .char", { yPercent: 105, rotate: 8, stagger: 0.022, duration: 1.1 }, 0.05)
    .from(".topbar", { yPercent: -160, duration: 0.9 }, 0.1)
    .from(".prop img", { scale: 0, rotate: -90, stagger: { each: 0.06, from: "random" }, duration: 1, ease: "back.out(1.9)" }, 0.15)
    .from(".hero__kicker", { scale: 0, rotate: -25, duration: 0.8, ease: "back.out(2.4)" }, 0.3)
    .from(".hero__sub, .hero__ctas > *, .hero__install", { y: 24, opacity: 0, stagger: 0.07, duration: 0.9 }, 0.35);

  /* hero background: float, follow the cursor, scatter on scroll */
  const hero = $(".hero");
  const props = $$(".prop", hero);
  props.forEach((p, i) => {
    const d = +p.dataset.depth;
    gsap.to($("img", p), { y: gsap.utils.random(10, 22) * d, duration: gsap.utils.random(2, 3.2), yoyo: true, repeat: -1, ease: "sine.inOut", delay: i * 0.12 });
    p._mx = gsap.quickTo(p, "x", { duration: 1.1, ease: "power3.out" });
  });
  $$(".hero__mesh i").forEach((m) => gsap.to(m, {
    xPercent: () => gsap.utils.random(-18, 18), yPercent: () => gsap.utils.random(-14, 14), scale: () => gsap.utils.random(0.85, 1.2),
    duration: () => gsap.utils.random(6, 10), yoyo: true, repeat: -1, repeatRefresh: true, ease: "sine.inOut",
  }));
  const meshX = gsap.quickTo(".hero__mesh", "x", { duration: 1.6, ease: "power3.out" });
  const meshY = gsap.quickTo(".hero__mesh", "y", { duration: 1.6, ease: "power3.out" });
  hero.addEventListener("pointermove", (e) => {
    const px = e.clientX / innerWidth - 0.5, py = e.clientY / innerHeight - 0.5;
    props.forEach((p) => p._mx(px * 90 * +p.dataset.depth));
    meshX(px * -50); meshY(py * -40);
  });
  gsap.timeline({ scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.8 } })
    .to(".hero__bg", { opacity: 0, ease: "power1.in" }, 0)
    .to(".hero__mesh", { yPercent: 22, scale: 1.25, opacity: 0.3, ease: "none" }, 0)
    .to(props, {
      y: (i, el) => -innerHeight * 0.65 * el.dataset.depth,
      rotation: (i, el) => (i % 2 ? 1 : -1) * 70 * el.dataset.depth,
      ease: "none",
    }, 0)
    .to(".hero__title", { scale: 0.88, opacity: 0.2, y: -60, ease: "none" }, 0);

  /* sections rise in */
  gsap.from(".hl", { y: 70, opacity: 0, stagger: 0.1, duration: 0.9, ease: "back.out(1.4)", clearProps: "transform,opacity", scrollTrigger: { trigger: ".hlgrid", start: "top 80%", once: true } });
  gsap.from(".achip", { y: 24, scale: 0.8, opacity: 0, stagger: { each: 0.02, from: "random" }, duration: 0.6, ease: "back.out(2)", clearProps: "transform,opacity", scrollTrigger: { trigger: ".allchips", start: "top 85%", once: true } });

  /* chips: a quick hop on hover */
  $$(".achip").forEach((a) => a.addEventListener("pointerenter", () =>
    gsap.fromTo($("span", a), { rotate: -20, scale: 1.3 }, { rotate: 0, scale: 1, duration: 0.6, ease: "elastic.out(1.2, 0.4)" })));
}

ScrollTrigger.refresh();
