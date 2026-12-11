/* Shared setup for the template sites: the library CSS + JS, nothing from the showcase shell. */
import "../styles/tokens.css";
import "../styles/components.css";
import "../styles/widgets.css";
import "../styles/calendar.css";
import "../styles/pdf.css";
import "../styles/vending.css";
import "../styles/core.css";
import "../styles/kit.css";
import "./templates.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { yeet } from "../components.js";

gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger, yeet };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const TEMPLATES = [
  { href: "/templates/chat.html", emoji: "💬", name: "yeet chat" },
  { href: "/templates/portfolio.html", emoji: "🧑🏾‍🎨", name: "Portfolio" },
  { href: "/templates/travel.html", emoji: "✈️", name: "Wander travel" },
];

/** "← yeet/ui" back bar + template switcher. Renders into [data-yeet-back] if the page has one, else floats bottom-left. */
export function backBar() {
  const slot = document.querySelector("[data-yeet-back]");
  const nav = document.createElement("nav");
  nav.className = `ex-back${slot ? " ex-back--inline" : ""}`;
  nav.setAttribute("aria-label", "yeet/ui templates");
  const here = location.pathname.replace(/\/$/, "");
  nav.innerHTML = `<a class="ex-back__home" href="/#templates" title="Back to yeet/ui"><span aria-hidden="true">←</span> <b>yeet/ui</b></a>
    <span class="ex-back__sep" aria-hidden="true"></span>
    ${TEMPLATES.map((t) => `<a class="ex-back__tpl" href="${t.href}" title="${t.name}" aria-label="${t.name} template"${here.endsWith(t.href.split("/").pop()) ? ' aria-current="page"' : ""}>${t.emoji}</a>`).join("")}`;
  (slot || document.body).append(nav);
}

/** fade + rise sections in as they scroll into view */
export function reveal(sel = "[data-reveal]") {
  const els = $$(sel);
  if (reduced() || !("IntersectionObserver" in window)) return;
  // hide only what's still below the fold, then rise in when it shows up (robust to late layout shifts)
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    gsap.to(e.target, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" });
  }), { rootMargin: "0px 0px -8% 0px" });
  els.forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight * 0.92) return;
    gsap.set(el, { y: 40, opacity: 0 });
    io.observe(el);
  });
}

export function boot() {
  yeet.init();
  backBar();
}
