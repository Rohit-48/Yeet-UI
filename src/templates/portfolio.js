/* Rae Okafor portfolio: built from yeet/ui
   bar · buttons · cards (product, stat) · btn-group filter · marquee · tabs (folder, line) · toggle
   messages · fieldset + fields + datepicker · dock · dialogs · toast + confetti */
import { $, $$, gsap, ScrollTrigger, yeet, reduced, boot, reveal } from "./base.js";
import "./portfolio.css";
import { cursor, bouncy, stickers, magnetic, skew, scrubRows, rain, spinBadge, rand } from "./crazy.js";

$(".pf-hero").append(spinBadge("for hire ✦ say hi ✦ for hire ✦ say hi ✦ ", { size: 140, bg: "var(--y-yellow)", emoji: "👋" }));
boot();
bouncy(".pf-hero__title", { delay: 0.2 });
reveal();
cursor({ trail: ["✦", "✏️", "🎨", "💿", "⭐"] });
stickers(".pf-hero__art .cz-drag", { bounds: ".pf-hero" });
magnetic(".pf-hero__cta .y-btn, .pf-hero .cz-badge, #sendBtn");
skew(".pf-proj");
scrubRows();

/* googly eyes follow the pointer */
const pupils = $$(".pf-eye i");
if (!reduced()) {
  const movers = pupils.map((p) => ({ p, x: gsap.quickTo(p, "x", { duration: 0.3 }), y: gsap.quickTo(p, "y", { duration: 0.3 }) }));
  addEventListener("pointermove", (e) => movers.forEach(({ p, x, y }) => {
    const r = p.parentElement.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
    x(Math.cos(a) * 11); y(Math.sin(a) * 11);
  }), { passive: true });
  gsap.to(".pf-eye", { scaleY: 0.1, duration: 0.07, yoyo: true, repeat: -1, repeatDelay: 2.8, ease: "none" });
}

/* project cards get dealt onto the table */
if (!reduced()) ScrollTrigger.batch(".pf-proj", { start: "top 88%", once: true,
  onEnter: (els) => gsap.from(els, { y: 140, x: () => rand(-80, 80), rotation: () => rand(-25, 25), opacity: 0, duration: 0.9, ease: "back.out(1.5)", stagger: 0.09 }) });

/* hero entrance */
if (!reduced()) {
  gsap.timeline()
    .from(".pf-hero__text > *:not(h1)", { y: 40, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.1 })
    .from(".pf-face", { scale: 0, rotation: -30, duration: 0.9, ease: "back.out(2)" }, 0.2)
    .from(".pf-emoji, .pf-eyes", { scale: 0, rotation: () => gsap.utils.random(-40, 40), duration: 0.6, ease: "back.out(3)", stagger: 0.08 }, 0.5);
  gsap.to(".pf-emoji", { y: -14, yoyo: true, repeat: -1, duration: 1.6, ease: "sine.inOut", stagger: 0.4 });
}

/* filter projects with the button group */
$("#filter").addEventListener("group:change", (e) => {
  const v = $("#filter [aria-pressed=true]").value;
  const cards = $$(".pf-proj");
  const show = cards.filter((c) => v === "all" || c.dataset.tags.includes(v));
  cards.forEach((c) => (c.hidden = !show.includes(c)));
  if (!reduced()) gsap.fromTo(show, { y: 30, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: "back.out(1.7)", stagger: 0.06 });
  e.stopPropagation();
});

/* case study drawer */
$$("[data-case]").forEach((b) => b.addEventListener("click", () => {
  $("#caseT").textContent = b.dataset.case;
  yeet.dialog($("#caseDlg")).open(b);
}));

/* night owl toggle */
$("#nightToggle").addEventListener("change", (e) => {
  document.body.classList.toggle("is-night", e.target.checked);
  rain(e.target.checked ? ["🌙", "⭐", "🦉", "✨"] : ["☀️", "🌼", "🐝"], 24);
});

/* hire dialog */
$("#hire").addEventListener("dialog:submit", (e) => {
  if (e.detail.value !== "send") return;
  yeet.toast("Calendar link on its way!", { emoji: "📅", bg: "var(--y-lime)" });
});

/* contact form: validate, fake send with a spinner, celebrate */
$("#contactForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  if (!form.checkValidity()) {
    form.querySelectorAll(":invalid").forEach((i) => i.dispatchEvent(new Event("invalid")));
    form.querySelector(":invalid")?.focus();
    yeet.toast("A couple of fields need love", { emoji: "🙈", bg: "var(--y-yellow)" });
    return;
  }
  const btn = $("#sendBtn"), label = btn.innerHTML;
  btn.disabled = true;
  btn.style.opacity = "1";
  btn.innerHTML = `<span class="y-spinner y-spinner--sm" style="--c:var(--y-ink);--c2:#fff"></span> Sending…`;
  setTimeout(() => {
    btn.innerHTML = "Sent ✓";
    yeet.burst(btn, { count: 24, spread: 120 });
    rain(["🚀", "💌", "✨", "🎉"], 30);
    yeet.sound.play("chaching");
    yeet.toast(`Thanks ${form.elements.namedItem("name").value.split(" ")[0]}! Talk soon.`, { emoji: "🎉", bg: "var(--y-lime)" });
    setTimeout(() => { form.reset(); form.querySelectorAll(".is-ok").forEach((f) => f.classList.remove("is-ok")); btn.innerHTML = label; btn.disabled = false; btn.style.opacity = ""; }, 2200);
  }, 1300);
});
