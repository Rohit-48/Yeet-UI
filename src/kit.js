/* ============================================
   YEET/UI — kit behaviours
   burst · toggle fx · confetti buttons · button groups · like · flip card · count-up
   dock · tabbar · datepicker · dialog (+ confirm) · field · thread / message · prompt input
   All wired by yeet.init(); every one is also exported for elements added later.
   ============================================ */
import gsap from "gsap";
import { sound } from "./sound.js";

const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const fire = (el, name, detail) => el.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, cancelable: true }));
const BURST = ["var(--y-lime)", "var(--y-pink)", "var(--y-yellow)", "var(--y-blue)", "var(--y-mint)", "var(--y-orange)"];

/* ---------- confetti burst from a point (or an element's center) ---------- */
export function burst(target, { count = 14, colors = BURST, spread = 90 } = {}) {
  if (reduced()) return;
  let x, y;
  if (target instanceof Element) { const r = target.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; } else ({ x, y } = target);
  for (let i = 0; i < count; i++) {
    const p = document.createElement("i");
    p.className = "y-burst";
    p.style.background = colors[i % colors.length];
    p.style.left = `${x - 5}px`; p.style.top = `${y - 5}px`;
    if (i % 3 === 0) p.style.borderRadius = "50%";
    document.body.append(p);
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.5, d = spread * (0.6 + Math.random() * 0.6);
    gsap.timeline({ onComplete: () => p.remove() })
      .to(p, { x: Math.cos(a) * d, y: Math.sin(a) * d - 20, rotation: gsap.utils.random(-260, 260), duration: 0.55, ease: "power3.out" })
      .to(p, { y: `+=${60 + Math.random() * 40}`, opacity: 0, scale: 0.4, duration: 0.5, ease: "power1.in" });
  }
}

/* ---------- Toggle: squash + stretch, sound, optional burst ---------- */
export function toggleFx(label) {
  if (label._tfx) return;
  label._tfx = true;
  const input = label.querySelector("input"), thumb = label.querySelector(".y-toggle__thumb"), track = label.querySelector(".y-toggle__track");
  if (!input || !thumb) return;
  input.addEventListener("change", () => {
    sound.play(input.checked ? "pop" : "tick");
    fire(label, "toggle:change", { checked: input.checked });
    if (reduced()) return;
    gsap.timeline()
      .fromTo(thumb, { "--sx": 1.55, "--sy": 0.7 }, { "--sx": 1, "--sy": 1, duration: 0.65, ease: "elastic.out(1.3, 0.35)" })
      .fromTo(track, { scale: 0.92 }, { scale: 1, duration: 0.45, ease: "back.out(3)" }, 0);
    if (input.checked && label.matches(".y-toggle--burst")) burst(thumb, { count: 10, spread: 50 });
  });
}

/* ---------- small interactive bits ---------- */
export function confettiBtn(btn) {
  btn.addEventListener("click", () => { burst(btn, { count: 18 }); sound.play("pop"); if (!reduced()) gsap.fromTo(btn, { scale: 0.9 }, { scale: 1, duration: 0.5, ease: "elastic.out(1.4, 0.4)", clearProps: "scale" }); });
}
export function btnGroup(group) {
  const btns = $$(".y-btn", group);
  btns.forEach((b) => b.addEventListener("click", () => {
    if (group.dataset.btnGroup === "multi") b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
    else btns.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
    sound.play("tick");
    fire(group, "group:change", { value: btns.filter((o) => o.getAttribute("aria-pressed") === "true").map((o) => o.value || o.textContent.trim()) });
  }));
}
export function like(btn) {
  btn.addEventListener("click", () => {
    const on = btn.getAttribute("aria-pressed") !== "true";
    btn.setAttribute("aria-pressed", String(on));
    const label = btn.dataset.on && btn.dataset.off;
    if (label) btn.textContent = on ? btn.dataset.on : btn.dataset.off;
    if (on) { burst(btn, { count: 10, spread: 46, colors: ["var(--y-pink)", "#ff3b6b", "var(--y-yellow)"] }); sound.play("pop"); }
    if (!reduced()) gsap.fromTo(btn, { scale: on ? 1.35 : 0.85 }, { scale: 1, duration: 0.55, ease: "elastic.out(1.4, 0.4)", clearProps: "scale" });
    fire(btn, "like:change", { pressed: on });
  });
}
export function flipCard(card) {
  const inner = card.querySelector(".y-card__flipper");
  let flipped = false;
  card.tabIndex = card.tabIndex >= 0 ? card.tabIndex : 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-pressed", "false");
  const flip = () => {
    flipped = !flipped;
    card.setAttribute("aria-pressed", String(flipped));
    sound.play("swish");
    gsap.to(inner, { rotationY: flipped ? 180 : 0, duration: reduced() ? 0 : 0.8, ease: "back.out(1.4)" });
  };
  card.addEventListener("click", (e) => { if (!e.target.closest("a, button:not(.y-card--flip)")) flip(); });
  card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
}
export function countUp(el) {
  const to = parseFloat(el.dataset.countup), dec = (el.dataset.countup.split(".")[1] || "").length;
  const pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
  const fmt = (v) => pre + v.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
  if (reduced() || !("IntersectionObserver" in window)) { el.textContent = fmt(to); return; }
  el.textContent = fmt(0);
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const o = { v: 0 };
    gsap.to(o, { v: to, duration: 1.6, ease: "power3.out", onUpdate: () => (el.textContent = fmt(o.v)) });
    const path = el.closest(".y-card")?.querySelector(".y-card__spark .line");
    if (path) gsap.fromTo(path, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, ease: "power2.out" });
  }, { threshold: 0.4 });
  io.observe(el);
}

/* ---------- Dock: items magnify by distance to the cursor ---------- */
export function dock(el) {
  const items = $$(".y-dock__item", el);
  const max = parseFloat(el.dataset.magnify || 1.7), range = 130;
  const setters = items.map((it) => gsap.quickTo(it, "scale", { duration: 0.25, ease: "power3.out" }));
  if (!matchMedia("(hover: hover)").matches || reduced()) return;
  el.addEventListener("pointermove", (e) => items.forEach((it, i) => {
    const r = it.getBoundingClientRect(), d = Math.abs(e.clientX - (r.left + r.width / 2));
    setters[i](1 + (max - 1) * Math.max(0, 1 - d / range) ** 2);
  }));
  el.addEventListener("pointerleave", () => setters.forEach((s) => s(1)));
  items.forEach((it) => it.addEventListener("click", () => {
    sound.play("pop");
    if (it.dataset.bounce !== undefined) gsap.fromTo(it, { y: 0 }, { y: -26, duration: 0.25, yoyo: true, repeat: 3, ease: "power1.out" });
  }));
}

/* ---------- Tab bar: blob slides, icon hops ---------- */
export function tabbar(el) {
  const items = $$(".y-tabbar__item", el);
  const blob = el.querySelector(".y-tabbar__blob");
  const move = (it, instant) => blob && gsap.to(blob, { x: it.offsetLeft, width: it.offsetWidth, duration: instant ? 0 : 0.5, ease: "back.out(1.5)" });
  const pick = (it, instant = false) => {
    items.forEach((o) => (o === it ? o.setAttribute("aria-current", "page") : o.removeAttribute("aria-current")));
    move(it, instant);
    if (!instant && !reduced()) gsap.fromTo(it.querySelector("i"), { y: 0, rotation: 0 }, { keyframes: [{ y: -10, rotation: -12, duration: 0.18 }, { y: 0, rotation: 0, duration: 0.5, ease: "bounce.out" }] });
    if (!instant) { sound.play("tick"); fire(el, "tabbar:change", { index: items.indexOf(it), label: it.textContent.trim() }); }
  };
  items.forEach((it) => it.addEventListener("click", (e) => { if (it.getAttribute("href") === "#") e.preventDefault(); pick(it); }));
  const start = items.find((i) => i.hasAttribute("aria-current")) || items[0];
  if (start) { pick(start, true); document.fonts?.ready.then(() => move(start, true)); new ResizeObserver(() => move(items.find((i) => i.hasAttribute("aria-current")) || start, true)).observe(el); }
}

/* ============================================
   Date Picker
   <div class="y-dp" data-datepicker><input class="y-input" name="date"></div>
   data-mode="range" · data-inline · data-min / data-max (YYYY-MM-DD | "today") · data-disable="weekends"
   data-week-start="1" · data-locale · data-presets
   ============================================ */
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = (s) => { if (!s) return null; if (s === "today") { const t = new Date(); t.setHours(0, 0, 0, 0); return t; } const [y, m, d] = s.split("-").map(Number); return y ? new Date(y, m - 1, d || 1) : null; };
const same = (a, b) => a && b && a.getTime() === b.getTime();
let dpUid = 0;

export function datepicker(el, opts = {}) {
  if (el._dp) return el._dp;
  const d = el.dataset;
  const mode = opts.mode || d.mode || "single";
  const inline = opts.inline ?? d.inline !== undefined;
  const locale = opts.locale || d.locale || undefined;
  const weekStart = Number(opts.weekStart ?? d.weekStart ?? 0) % 7;
  const min = fromIso(opts.min || d.min), max = fromIso(opts.max || d.max);
  const noWeekends = (opts.disable || d.disable) === "weekends";
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const id = `ydp${++dpUid}`;
  let input = el.querySelector("input");
  if (!input && !inline) { input = document.createElement("input"); input.className = "y-input"; el.append(input); }
  let start = null, end = null, hover = null;
  let view = new Date(today.getFullYear(), today.getMonth(), 1);
  const fmt = (o, dt) => new Intl.DateTimeFormat(locale, o).format(dt);
  const short = (dt) => fmt({ month: "short", day: "numeric", year: "numeric" }, dt);

  el.classList.add("y-dp");
  if (inline) el.classList.add("y-dp--inline");
  let hidden = null;
  if (input) {
    input.readOnly = true;
    input.autocomplete = "off";
    input.placeholder ||= mode === "range" ? "Pick your dates" : "Pick a date";
    input.setAttribute("aria-haspopup", "dialog");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-controls", id);
    if (input.name) { hidden = Object.assign(document.createElement("input"), { type: "hidden", name: input.name }); input.removeAttribute("name"); el.append(hidden); }
    const ctl = document.createElement("div");
    ctl.className = "y-dp__control";
    input.replaceWith(ctl);
    ctl.append(input);
    ctl.insertAdjacentHTML("beforeend", `<button type="button" class="y-dp__btn" tabindex="-1" aria-hidden="true">📅</button>`);
  }
  const presets = (opts.presets ?? d.presets !== undefined) && mode === "range"
    ? `<div class="y-dp__presets"><button type="button" data-preset="2">Weekend trip</button><button type="button" data-preset="6">1 week</button><button type="button" data-preset="13">2 weeks</button></div>` : "";
  el.insertAdjacentHTML("beforeend", `
    <div class="y-dp__pop" id="${id}" ${inline ? "" : 'role="dialog" aria-modal="false" hidden'} aria-label="Choose ${mode === "range" ? "dates" : "a date"}">
      <div class="y-dp__cal">
        ${presets}
        <div class="y-dp__head">
          <button type="button" class="y-dp__nav" data-dp-go="-1" aria-label="Previous month">←</button>
          <b class="y-dp__title" aria-live="polite"></b>
          <button type="button" class="y-dp__nav" data-dp-go="1" aria-label="Next month">→</button>
        </div>
        <div class="y-dp__dow" aria-hidden="true"></div>
        <div class="y-dp__grid" role="grid"></div>
        <div class="y-dp__foot"><button type="button" data-dp-today>Today</button><button type="button" data-dp-clear>Clear</button></div>
      </div>
    </div>`);
  const pop = el.querySelector(".y-dp__pop"), grid = el.querySelector(".y-dp__grid");
  el.querySelector(".y-dp__dow").innerHTML = Array.from({ length: 7 }, (_, i) => `<span>${fmt({ weekday: "narrow" }, new Date(2023, 0, 1 + ((weekStart + i) % 7)))}</span>`).join("");

  const disabled = (dt) => (min && dt < min) || (max && dt > max) || (noWeekends && (dt.getDay() === 0 || dt.getDay() === 6));
  let focusKey = null;
  function render() {
    const y = view.getFullYear(), m = view.getMonth();
    el.querySelector(".y-dp__title").textContent = fmt({ month: "long", year: "numeric" }, view);
    const lead = (new Date(y, m, 1).getDay() - weekStart + 7) % 7;
    const lo = start && (end || (mode === "range" && hover)) ? new Date(Math.min(start, end || hover)) : null;
    const hi = lo ? new Date(Math.max(start, end || hover)) : null;
    const fk = focusKey || iso(start && start.getMonth() === m && start.getFullYear() === y ? start : today.getMonth() === m && today.getFullYear() === y ? today : new Date(y, m, 1));
    let html = "";
    for (let i = 0; i < 42; i++) {
      const dt = new Date(y, m, 1 - lead + i), k = iso(dt);
      const sel = same(dt, start) || same(dt, end);
      const cls = ["y-dp__day", dt.getMonth() !== m && "is-out", same(dt, today) && "is-today", lo && dt > lo && dt < hi && "is-range"].filter(Boolean).join(" ");
      html += `<button type="button" class="${cls}" data-d="${k}" aria-selected="${sel}" tabindex="${k === fk ? 0 : -1}" ${disabled(dt) ? "disabled" : ""} aria-label="${fmt({ weekday: "long", month: "long", day: "numeric", year: "numeric" }, dt)}">${dt.getDate()}</button>`;
    }
    grid.innerHTML = html;
  }
  function value() {
    if (!start) return "";
    if (mode !== "range") return short(start);
    if (!end) return `${short(start)} → …`;
    const nights = Math.round((end - start) / 864e5);
    return `${fmt({ month: "short", day: "numeric" }, start)} → ${short(end)} · ${nights} night${nights === 1 ? "" : "s"}`;
  }
  function sync(silent) {
    if (input) input.value = value();
    if (hidden) hidden.value = start ? (mode === "range" ? `${iso(start)}/${end ? iso(end) : ""}` : iso(start)) : "";
    if (!silent) fire(el, "datepicker:change", { date: start && iso(start), start: start && iso(start), end: end && iso(end), value: value() });
  }
  const isOpen = () => inline || !pop.hidden;
  function open() {
    if (inline || isOpen()) return;
    if (start) view = new Date(start.getFullYear(), start.getMonth(), 1);
    focusKey = null; render();
    pop.hidden = false;
    input?.setAttribute("aria-expanded", "true");
    sound.play("pop");
    if (!reduced()) gsap.fromTo(pop, { opacity: 0, y: -12, scale: 0.92, rotation: -2, transformOrigin: "20% 0" }, { opacity: 1, y: 0, scale: 1, rotation: 0, duration: 0.45, ease: "back.out(1.8)" });
    requestAnimationFrame(() => grid.querySelector("[tabindex='0']")?.focus());
    document.addEventListener("pointerdown", outside, true);
  }
  function close(refocus = true) {
    if (inline || !isOpen()) return;
    document.removeEventListener("pointerdown", outside, true);
    input?.setAttribute("aria-expanded", "false");
    const done = () => { pop.hidden = true; gsap.set(pop, { clearProps: "all" }); };
    if (reduced()) done(); else gsap.to(pop, { opacity: 0, y: -8, scale: 0.96, duration: 0.18, ease: "power2.in", onComplete: done });
    if (refocus) input?.focus();
  }
  const outside = (e) => { if (!el.contains(e.target)) close(false); };
  function go(n, keepFocus) {
    view = new Date(view.getFullYear(), view.getMonth() + n, 1);
    if (!keepFocus) focusKey = null;
    render();
    if (!reduced()) gsap.from(grid, { x: n * 24, opacity: 0, duration: 0.3, ease: "power2.out" });
  }
  function pickDay(dt) {
    if (disabled(dt)) return;
    sound.play("tick");
    if (mode !== "range") { start = dt; end = null; render(); sync(); setTimeout(() => close(), 140); return; }
    if (!start || end || dt < start) { start = dt; end = null; } else { end = dt; }
    hover = null; focusKey = iso(dt); render(); sync();
    if (end) setTimeout(() => close(), 220);
    else grid.querySelector(`[data-d="${iso(dt)}"]`)?.focus();
  }
  function set(a, b) {
    start = a ? (a instanceof Date ? a : fromIso(a)) : null;
    end = mode === "range" && b ? (b instanceof Date ? b : fromIso(b)) : null;
    if (start) view = new Date(start.getFullYear(), start.getMonth(), 1);
    render(); sync(true);
  }

  input?.addEventListener("click", () => (isOpen() ? close(false) : open()));
  el.querySelector(".y-dp__btn")?.addEventListener("click", () => (isOpen() ? close(false) : open()));
  input?.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") { e.preventDefault(); open(); } });
  pop.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.dpGo) return go(Number(b.dataset.dpGo));
    if (b.hasAttribute("data-dp-today")) { view = new Date(today.getFullYear(), today.getMonth(), 1); if (!disabled(today)) { if (mode === "range") { start = today; end = null; render(); sync(); } else pickDay(today); } else render(); return; }
    if (b.hasAttribute("data-dp-clear")) { start = end = null; render(); sync(); sound.play("tear"); return; }
    if (b.dataset.preset) {
      const s = start && !disabled(start) ? start : new Date(today);
      start = s; end = new Date(s.getFullYear(), s.getMonth(), s.getDate() + Number(b.dataset.preset));
      view = new Date(s.getFullYear(), s.getMonth(), 1); render(); sync(); sound.play("tick"); setTimeout(() => close(), 260); return;
    }
    if (b.dataset.d) pickDay(fromIso(b.dataset.d));
  });
  pop.addEventListener("pointerover", (e) => {
    if (mode !== "range" || !start || end) return;
    const b = e.target.closest(".y-dp__day"); if (!b) return;
    const h = fromIso(b.dataset.d); if (same(h, hover)) return;
    hover = h;
    const lo = new Date(Math.min(start, h)), hi = new Date(Math.max(start, h));
    $$(".y-dp__day", grid).forEach((x) => { const t = fromIso(x.dataset.d); x.classList.toggle("is-range", t > lo && t < hi); });
  });
  pop.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    const b = e.target.closest(".y-dp__day");
    if (!b) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    let dt = fromIso(b.dataset.d);
    if (step) dt.setDate(dt.getDate() + step);
    else if (e.key === "PageUp" || e.key === "PageDown") dt = new Date(dt.getFullYear(), dt.getMonth() + (e.key === "PageDown" ? 1 : -1), Math.min(dt.getDate(), 28));
    else if (e.key === "Home") dt = new Date(dt.getFullYear(), dt.getMonth(), 1);
    else if (e.key === "End") dt = new Date(dt.getFullYear(), dt.getMonth() + 1, 0);
    else return;
    e.preventDefault();
    focusKey = iso(dt);
    if (dt.getMonth() !== view.getMonth() || dt.getFullYear() !== view.getFullYear()) { view = new Date(dt.getFullYear(), dt.getMonth(), 1); render(); }
    else $$(".y-dp__day", grid).forEach((x) => (x.tabIndex = x.dataset.d === focusKey ? 0 : -1));
    grid.querySelector(`[data-d="${focusKey}"]`)?.focus();
  });
  if (d.value) { const [a, b] = d.value.split("/"); set(a, b); } else render();

  el._dp = {
    el, open, close, set, clear: () => { start = end = null; render(); sync(); },
    get value() { return mode === "range" ? { start: start && iso(start), end: end && iso(end) } : start && iso(start); },
    get label() { return value(); },
  };
  return el._dp;
}

/* ============================================
   Dialog — native <dialog class="y-dialog"> with GSAP in/out
   <button data-dialog-open="id">  ·  [data-dialog-close] inside  ·  <form method="dialog">
   ============================================ */
function dialogAnim(dlg, dir) {
  const panel = dlg.querySelector(".y-dialog__panel") || dlg.firstElementChild;
  const sheet = dlg.classList.contains("y-dialog--sheet"), side = dlg.classList.contains("y-dialog--side");
  const from = sheet ? { y: "100%" } : side ? { x: "100%" } : { y: 60, scale: 0.7, rotation: -6, opacity: 0 };
  const to = sheet || side ? { x: 0, y: 0 } : { y: 0, scale: 1, rotation: 0, opacity: 1 };
  if (dir === "in") return gsap.fromTo(panel, from, { ...to, duration: sheet || side ? 0.5 : 0.55, ease: sheet || side ? "power4.out" : "back.out(1.7)" });
  return gsap.to(panel, { ...(sheet ? { y: "100%" } : side ? { x: "100%" } : { y: 30, scale: 0.85, rotation: 4, opacity: 0 }), duration: 0.25, ease: "power2.in" });
}
export function dialog(dlg) {
  if (dlg._dlg) return dlg._dlg;
  let opener = null;
  const api = {
    el: dlg,
    open(from) {
      if (dlg.open) return;
      opener = from || document.activeElement;
      dlg.classList.remove("is-closing");
      dlg.showModal();
      sound.play("swish");
      if (!reduced()) dialogAnim(dlg, "in");
      fire(dlg, "dialog:open", {});
    },
    close(value = "") {
      if (!dlg.open || dlg.classList.contains("is-closing")) return;
      dlg.classList.add("is-closing");
      const done = () => { dlg.close(value); dlg.classList.remove("is-closing"); gsap.set(dlg.querySelector(".y-dialog__panel") || dlg.firstElementChild, { clearProps: "all" }); opener?.focus?.(); fire(dlg, "dialog:close", { value }); };
      if (reduced()) done(); else dialogAnim(dlg, "out").eventCallback("onComplete", done);
    },
  };
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); if (dlg.dataset.static === undefined) api.close("cancel"); });
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg && dlg.dataset.static === undefined) api.close("backdrop");
    const c = e.target.closest("[data-dialog-close]");
    if (c && dlg.contains(c)) { e.preventDefault(); api.close(c.value || c.dataset.dialogClose || "close"); }
  });
  dlg.addEventListener("submit", (e) => {
    const form = e.target;
    if (form.method !== "dialog") return;
    e.preventDefault();
    fire(dlg, "dialog:submit", { value: e.submitter?.value || "submit", data: Object.fromEntries(new FormData(form)) });
    api.close(e.submitter?.value || "submit");
  });
  dlg._dlg = api;
  return api;
}
/** await yeet.confirm({ title, body, ok, cancel, emoji, danger }) → true / false */
export function confirmDialog({ title = "You sure?", body = "", ok = "Yes", cancel = "Nah", emoji = "🤔", danger = false } = {}) {
  const dlg = document.createElement("dialog");
  dlg.className = `y-dialog${danger ? " y-dialog--danger" : ""}`;
  dlg.setAttribute("aria-labelledby", "yConfirmTitle");
  dlg.innerHTML = `<form method="dialog" class="y-dialog__panel">
    <div class="y-dialog__head"><span class="y-dialog__icon" aria-hidden="true">${esc(emoji)}</span><div><h2 class="y-dialog__title" id="yConfirmTitle">${esc(title)}</h2>${body ? `<p class="y-dialog__desc">${esc(body)}</p>` : ""}</div></div>
    <div class="y-dialog__actions"><button class="y-btn y-btn--ghost" value="cancel" formnovalidate>${esc(cancel)}</button><button class="y-btn ${danger ? "y-btn--danger" : "y-btn--pink"}" value="ok" autofocus>${esc(ok)}</button></div>
  </form>`;
  document.body.append(dlg);
  const api = dialog(dlg);
  return new Promise((res) => {
    dlg.addEventListener("dialog:close", (e) => { res(e.detail.value === "ok"); setTimeout(() => dlg.remove(), 50); }, { once: true });
    api.open();
  });
}

/* ============================================
   Field — wires ids + aria, char counter, error messages
   <div class="y-field" data-field> <label class="y-label"> · input/textarea/select · .y-hint · .y-field__error
   ============================================ */
let fieldUid = 0;
export function field(el) {
  if (el._field) return;
  el._field = true;
  const ctl = el.querySelector("input:not([type=hidden]), textarea, select");
  if (!ctl) return;
  ctl.id ||= `yf${++fieldUid}`;
  const label = el.querySelector(".y-label");
  if (label && label.tagName === "LABEL") label.htmlFor = ctl.id;
  const hint = el.querySelector(".y-hint"), err = el.querySelector(".y-field__error");
  const ids = [];
  if (hint) { hint.id ||= `${ctl.id}-hint`; ids.push(hint.id); }
  if (err) { err.id ||= `${ctl.id}-err`; ids.push(err.id); err.setAttribute("aria-live", "polite"); }
  if (ids.length) ctl.setAttribute("aria-describedby", ids.join(" "));
  if (ctl.required && label && !label.querySelector(".y-field__req")) label.insertAdjacentHTML("beforeend", ` <span class="y-field__req" aria-hidden="true">*</span>`);
  const max = ctl.maxLength > 0 ? ctl.maxLength : 0;
  let counter = el.querySelector(".y-field__count");
  if (max && ctl.dataset.count !== undefined && !counter) {
    counter = document.createElement("span");
    counter.className = "y-field__count";
    counter.setAttribute("aria-live", "polite");
    (el.querySelector(".y-field__foot") || el).append(counter);
  }
  const count = () => { if (counter) { counter.textContent = `${ctl.value.length}/${max}`; counter.classList.toggle("is-max", ctl.value.length >= max); } };
  count();
  const check = () => {
    if (ctl.matches("[type=checkbox],[type=radio]")) return;
    const bad = !ctl.validity.valid;
    el.classList.toggle("is-error", bad);
    el.classList.toggle("is-ok", !bad && !!ctl.value && el.dataset.field === "validate");
    ctl.setAttribute("aria-invalid", String(bad));
    if (err && bad) err.textContent = ctl.dataset.error || ctl.validationMessage;
    return !bad;
  };
  ctl.addEventListener("input", () => { count(); if (el.classList.contains("is-error")) check(); });
  ctl.addEventListener("blur", () => { if (ctl.value || el.classList.contains("is-error")) check(); });
  ctl.addEventListener("invalid", () => { check(); if (!reduced()) gsap.fromTo(ctl, { x: -6 }, { x: 0, duration: 0.4, ease: "elastic.out(2, 0.25)" }); });
}

/* ============================================
   Message / thread
   yeet.message({ text | html, name, time, avatar, align: "start"|"end"|"center", variant: "plain", actions, reactions })
   yeet.thread(el) → { add, typing, stream, clear }
   ============================================ */
export function message({ text = "", html, name, time, avatar, align = "start", variant, actions, reactions, bg } = {}) {
  const el = document.createElement("div");
  el.className = `y-msg${align === "end" ? " y-msg--end" : align === "center" ? " y-msg--center" : ""}${variant ? ` y-msg--${variant}` : ""}`;
  const av = align === "center" ? "" : `<span class="y-msg__avatar" aria-hidden="true"${bg ? ` style="--bg:${esc(bg)}"` : ""}>${avatar && /^(https?:|\/|data:)/.test(avatar) ? `<img src="${esc(avatar)}" alt="">` : esc(avatar || "🙂")}</span>`;
  const head = name || time ? `<div class="y-msg__header">${name ? `<b>${esc(name)}</b>` : ""}${time ? `<time>${esc(time)}</time>` : ""}</div>` : "";
  const acts = actions ? `<div class="y-msg__footer">${actions.map((a) => `<button type="button" class="y-msg__action" data-action="${esc(a.id || a.label)}" aria-label="${esc(a.title || a.label)}" title="${esc(a.title || a.label)}">${esc(a.label)}</button>`).join("")}${reactions ? reactions.map((r) => `<span class="y-msg__react">${esc(r)}</span>`).join("") : ""}</div>` : reactions ? `<div class="y-msg__footer">${reactions.map((r) => `<span class="y-msg__react">${esc(r)}</span>`).join("")}</div>` : "";
  el.innerHTML = `${av}<div class="y-msg__body">${head}<div class="y-msg__bubble">${html ?? `<p>${esc(text)}</p>`}</div>${acts}</div>`;
  return el;
}
export function thread(el) {
  if (el._thread) return el._thread;
  el.classList.add("y-thread");
  el.setAttribute("role", el.getAttribute("role") || "log");
  el.setAttribute("aria-live", "polite");
  const scroller = () => el.closest("[data-thread-scroll]") || el;
  const toBottom = () => { const s = scroller(); s.scrollTo({ top: s.scrollHeight, behavior: reduced() ? "auto" : "smooth" }); };
  const pop = (m) => {
    if (reduced()) return;
    const end = m.classList.contains("y-msg--end");
    gsap.from(m.querySelector(".y-msg__bubble"), { scale: 0.6, opacity: 0, y: 16, transformOrigin: end ? "100% 100%" : "0 100%", duration: 0.45, ease: "back.out(2)" });
    gsap.from(m.querySelector(".y-msg__avatar"), { scale: 0, duration: 0.35, ease: "back.out(3)" });
  };
  let typingEl = null;
  const api = {
    el,
    add(opts) { const m = opts instanceof Element ? opts : message(opts); el.append(m); pop(m); toBottom(); sound.play(m.classList.contains("y-msg--end") ? "pop" : "tick"); return m; },
    typing(on = true, opts = {}) {
      if (on && !typingEl) { typingEl = message({ ...opts, html: `<span class="y-typing" aria-label="typing"><i></i><i></i><i></i></span>` }); el.append(typingEl); pop(typingEl); toBottom(); }
      if (!on && typingEl) { typingEl.remove(); typingEl = null; }
    },
    /** typewriter a reply in. Returns { done: Promise, stop() } */
    stream(opts, text, { speed = 14, chunk = 3, render } = {}) {
      api.typing(false);
      const m = api.add({ ...opts, html: `<p><span class="y-caret"></span></p>` });
      const bubble = m.querySelector(".y-msg__bubble");
      let i = 0, stopped = false, timer;
      const draw = (s, caret) => { bubble.innerHTML = (render ? render(s) : `<p>${esc(s)}</p>`).replace(/(<\/(?:p|li|code)>)(?![\s\S]*<\/(?:p|li|code)>)/, caret ? `<span class="y-caret"></span>$1` : "$1"); };
      const done = new Promise((res) => {
        const step = () => {
          if (stopped) { draw(text.slice(0, i), false); return res({ stopped: true, el: m }); }
          i = Math.min(text.length, i + chunk + Math.floor(Math.random() * chunk));
          draw(text.slice(0, i), i < text.length);
          const s = scroller(); if (s.scrollHeight - s.scrollTop - s.clientHeight < 160) s.scrollTop = s.scrollHeight;
          if (i < text.length) timer = setTimeout(step, reduced() ? 0 : speed + Math.random() * speed);
          else res({ stopped: false, el: m });
        };
        timer = setTimeout(step, 120);
      });
      return { el: m, done, stop() { stopped = true; clearTimeout(timer); draw(text.slice(0, i), false); } };
    },
    clear() { el.innerHTML = ""; typingEl = null; },
  };
  el._thread = api;
  return api;
}

/* ============================================
   Prompt Input
   <form class="y-prompt" data-prompt data-placeholder="Ask anything…"></form>   (empty = built for you)
   Enter sends, Shift+Enter = new line, drop / paste / 📎 files. Fires prompt:submit { text, files } and prompt:stop.
   ============================================ */
const fileIcon = (f) => (/^image\//.test(f.type) ? "" : /pdf$/.test(f.type) ? "📕" : /^audio/.test(f.type) ? "🎧" : /^video/.test(f.type) ? "🎬" : /(sheet|csv|excel)/.test(f.type) ? "📊" : /(zip|compressed)/.test(f.type) ? "🗜️" : "📄");
const kb = (n) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
export function prompt(form, opts = {}) {
  if (form._prompt) return form._prompt;
  const d = form.dataset;
  if (!form.querySelector(".y-prompt__input")) {
    form.innerHTML = `
      <div class="y-prompt__files"></div>
      <textarea class="y-prompt__input" rows="1" placeholder="${esc(d.placeholder || opts.placeholder || "Ask anything…")}" aria-label="${esc(d.label || "Message")}"></textarea>
      <div class="y-prompt__bar">
        <label class="y-prompt__tool y-prompt__tool--icon" title="Attach files"><input type="file" multiple ${d.accept ? `accept="${esc(d.accept)}"` : ""}>📎<span class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Attach files</span></label>
        ${d.tools ? d.tools.split(",").map((t) => `<button type="button" class="y-prompt__tool" aria-pressed="false">${esc(t.trim())}</button>`).join("") : ""}
        <span class="y-prompt__hint">⏎ send · ⇧⏎ new line</span>
        <button type="submit" class="y-prompt__send" aria-label="Send" disabled>↑</button>
      </div>`;
  }
  form.classList.add("y-prompt");
  form.noValidate = true;
  const ta = form.querySelector(".y-prompt__input"), send = form.querySelector(".y-prompt__send"), list = form.querySelector(".y-prompt__files");
  const fileInput = form.querySelector("input[type=file]");
  let files = [], busy = false;
  const max = Number(d.maxFiles || opts.maxFiles || 6);
  const grow = () => { ta.style.height = "auto"; ta.style.height = `${Math.min(ta.scrollHeight, 220)}px`; };
  const update = () => { send.disabled = !busy && !ta.value.trim() && !files.length; };
  function renderFiles() {
    list.innerHTML = files.map((f, i) => `<span class="y-prompt__file">${f.url ? `<img src="${f.url}" alt="">` : `<i>${fileIcon(f.file)}</i>`}<span><b>${esc(f.file.name)}</b><small>${kb(f.file.size)}</small></span><button type="button" data-rm="${i}" aria-label="Remove ${esc(f.file.name)}">✕</button></span>`).join("");
    update();
  }
  function addFiles(fl) {
    const add = [...fl].slice(0, Math.max(0, max - files.length)).map((file) => ({ file, url: /^image\//.test(file.type) ? URL.createObjectURL(file) : "" }));
    if (!add.length) return;
    files.push(...add);
    renderFiles();
    sound.play("thud");
    if (!reduced()) gsap.from([...list.children].slice(-add.length), { scale: 0.5, opacity: 0, rotation: -8, duration: 0.4, stagger: 0.05, ease: "back.out(2)" });
    fire(form, "prompt:files", { files: files.map((f) => f.file) });
  }
  function clear() { files.forEach((f) => f.url && URL.revokeObjectURL(f.url)); files = []; ta.value = ""; grow(); renderFiles(); }
  function setBusy(on) {
    busy = on;
    form.classList.toggle("is-busy", on);
    send.textContent = on ? "■" : "↑";
    send.setAttribute("aria-label", on ? "Stop" : "Send");
    update();
  }
  ta.addEventListener("input", () => { grow(); update(); });
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  ta.addEventListener("paste", (e) => { if (e.clipboardData?.files?.length) { e.preventDefault(); addFiles(e.clipboardData.files); } });
  fileInput?.addEventListener("change", () => { addFiles(fileInput.files); fileInput.value = ""; });
  list.addEventListener("click", (e) => { const b = e.target.closest("[data-rm]"); if (!b) return; const [f] = files.splice(Number(b.dataset.rm), 1); if (f.url) URL.revokeObjectURL(f.url); renderFiles(); sound.play("tear"); ta.focus(); });
  form.querySelectorAll("button.y-prompt__tool[aria-pressed]").forEach((b) => b.addEventListener("click", () => { b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); sound.play("tick"); }));
  ["dragenter", "dragover"].forEach((t) => form.addEventListener(t, (e) => { if ([...(e.dataTransfer?.types || [])].includes("Files")) { e.preventDefault(); form.classList.add("is-drag"); } }));
  ["dragleave", "drop"].forEach((t) => form.addEventListener(t, (e) => { if (t === "dragleave" && form.contains(e.relatedTarget)) return; form.classList.remove("is-drag"); }));
  form.addEventListener("drop", (e) => { if (e.dataTransfer?.files?.length) { e.preventDefault(); addFiles(e.dataTransfer.files); } });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (busy) { fire(form, "prompt:stop", {}); return; }
    const text = ta.value.trim();
    if (!text && !files.length) return;
    const ok = fire(form, "prompt:submit", { text, files: files.map((f) => f.file) });
    if (!ok) return;
    sound.play("swish");
    if (!reduced()) gsap.fromTo(send, { y: 0 }, { keyframes: [{ y: -14, rotation: -20, duration: 0.15 }, { y: 0, rotation: 0, duration: 0.45, ease: "bounce.out" }] });
    clear();
  });
  update();
  form._prompt = {
    el: form, clear, setBusy, focus: () => ta.focus(), addFiles,
    get value() { return ta.value; }, set value(v) { ta.value = v; grow(); update(); },
    get files() { return files.map((f) => f.file); }, get busy() { return busy; },
  };
  return form._prompt;
}

/* ---------- init everything in a root ---------- */
export function kitInit(root = document) {
  $$(".y-toggle", root).forEach(toggleFx);
  $$("[data-confetti]", root).forEach(confettiBtn);
  $$("[data-btn-group]", root).forEach(btnGroup);
  $$(".y-like", root).forEach(like);
  $$("[data-flip]", root).forEach(flipCard);
  $$("[data-countup]", root).forEach(countUp);
  $$("[data-dock]", root).forEach(dock);
  $$("[data-tabbar]", root).forEach(tabbar);
  $$("[data-datepicker]", root).forEach((el) => datepicker(el));
  $$("dialog.y-dialog", root).forEach(dialog);
  $$("[data-dialog-open]", root).forEach((b) => b.addEventListener("click", () => { const dl = document.getElementById(b.dataset.dialogOpen); if (dl) dialog(dl).open(b); }));
  $$("[data-confirm]", root).forEach((b) => b.addEventListener("click", async () => {
    const yes = await confirmDialog({ title: b.dataset.confirm, body: b.dataset.confirmBody, ok: b.dataset.confirmOk, danger: b.dataset.confirmDanger !== undefined, emoji: b.dataset.confirmEmoji });
    fire(b, "confirm:result", { ok: yes });
  }));
  $$(".y-field", root).forEach(field);
  $$("[data-thread]", root).forEach(thread);
  $$("[data-prompt]", root).forEach((f) => prompt(f));
}
