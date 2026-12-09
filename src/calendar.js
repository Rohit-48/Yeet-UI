/* ============================================
   YEET/UI — Scrapbook calendar
   <div class="y-cal" data-cal data-demo></div>          yeet.init() builds it
   · spiral-bound grid-paper page, flips to the next / previous month
   · events render as washi tape, sticky notes, ticket stubs, stamps, polaroids
   · tap a day → hand-drawn circle + agenda note (add plans right there)
   · drag stickers from the tray onto the page (kept per month)
   · themes: data-theme="blue | candy | lab"   binding: data-binding="top | left | clip"
   ============================================ */
import gsap from "gsap";
import { sound } from "./sound.js";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pad = (n) => String(n).padStart(2, "0");
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967295; };
const NAMED = ["ink", "paper", "white", "lime", "pink", "blue", "orange", "purple", "yellow", "mint", "muted"];
const colorOf = (c) => (NAMED.includes(c) ? `var(--y-${c})` : c);
const PICTO = /\p{Extended_Pictographic}/u;
const CIRCLE = `<svg class="y-cal__circle" viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="M58 9C80 9 95 25 93 48 91 74 68 92 43 89 18 86 5 64 8 41 11 20 30 6 55 8 63 9 70 12 74 15"/></svg>`;
const DEFAULT_STICKERS = ["⭐", "💙", "✨", "😎", "🌊", "❤️", "24/7", "TOP SECRET"];

/** Demo plans relative to the shown month, so the page always looks lived-in. */
function demoEvents(y, m) {
  const d = (n) => `${y}-${pad(m + 1)}-${pad(n)}`;
  return [
    { date: d(2), title: "Teaser drop", time: "6 PM", kind: "tape", color: "blue" },
    { date: d(4), title: "First look", kind: "sticker", emoji: "⭐" },
    { date: d(8), title: "Photo shoot #1", time: "10 AM", kind: "note", color: "yellow" },
    { date: d(10), title: "Track list", kind: "ticket", color: "blue" },
    { date: d(14), title: "Pop-up store", time: "open 11–8", kind: "note", color: "mint" },
    { date: d(16), title: "Sold out", kind: "stamp", color: "pink" },
    { date: d(19), title: "Highlight medley", kind: "tape", color: "purple" },
    { date: d(22), title: "D-DAY!", time: "7 PM", kind: "dday" },
    { date: d(22), title: "MV release", kind: "tape", color: "pink" },
    { date: d(26), title: "Beach day", kind: "photo", emoji: "🌊" },
    { date: d(28), title: "Pop-up closing", kind: "tape", color: "orange" },
  ];
}

function bitHTML(ev, i) {
  const k = ev.kind || "tape";
  const r = hash(ev.date + ev.title + i);
  const rot = ((r * 2 - 1) * (k === "stamp" ? 14 : k === "sticker" ? 18 : 4)).toFixed(1);
  const style = `--r:${rot}deg;${ev.color ? `--c:${colorOf(ev.color)};` : ""}`;
  const t = esc(ev.title), time = ev.time ? `<small>${esc(ev.time)}</small>` : "";
  const cls = `y-cal__bit y-cal__bit--${k}`;
  if (k === "sticker") return `<span class="${cls}" style="${style}" title="${t}">${esc(ev.emoji || "⭐")}</span>`;
  if (k === "photo") return `<span class="${cls}" style="${style}"><i>${ev.img ? `<img src="${esc(ev.img)}" alt="" loading="lazy">` : esc(ev.emoji || "📷")}</i><b>${t}</b></span>`;
  if (k === "stamp") return `<span class="${cls}" style="${style}"><b>${t}</b></span>`;
  return `<span class="${cls}" style="${style}">${time}<b>${t}</b></span>`;
}

function stickerHTML(s, { x, y, r }) {
  const text = !PICTO.test(s) || s.length > 3;
  return `<button type="button" class="y-cal__sticker${text ? " y-cal__sticker--text" : ""}" style="left:${x}%;top:${y}%;--r:${r}deg" aria-label="Sticker ${esc(s)} (Delete to peel off)">${esc(s)}</button>`;
}

export function calendar(el, opts = {}) {
  if (el._cal) return el._cal;
  const d = el.dataset;
  const locale = d.locale || opts.locale || undefined;
  const weekStart = Number(d.weekStart ?? opts.weekStart ?? 0) % 7;
  const binding = d.binding || opts.binding || "top";
  let events = [];
  try { events = opts.events || (d.events ? JSON.parse(d.events) : []); } catch { events = []; }
  const demo = d.demo !== undefined || opts.demo;
  const stickers = (opts.stickers || (d.stickers ? d.stickers.split(",").map((s) => s.trim()) : DEFAULT_STICKERS)).filter(Boolean);
  const placed = new Map(); // "YYYY-MM" -> [{ s, x, y, r }]
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let view = d.month ? parse(`${d.month}-01`) : new Date(today.getFullYear(), today.getMonth(), 1);
  let selected = null;
  let uid = 0;
  events = events.map((e) => ({ id: e.id || `e${++uid}`, ...e }));
  if (demo && !events.length) events = demoEvents(view.getFullYear(), view.getMonth()).map((e) => ({ id: `e${++uid}`, ...e }));

  if (d.theme) el.classList.add(`y-cal--${d.theme}`);
  el.classList.add(`y-cal--bind-${binding}`);
  el.setAttribute("role", "group");
  if (!el.hasAttribute("aria-label")) el.setAttribute("aria-label", "Calendar");

  const rings = binding === "clip" ? `<div class="y-cal__clip" aria-hidden="true"></div>` : `<div class="y-cal__rings" aria-hidden="true">${"<i></i>".repeat(binding === "left" ? 16 : 13)}</div>`;
  el.innerHTML = `
    <div class="y-cal__sheet">
      ${rings}
      <div class="y-cal__page">
        <header class="y-cal__head">
          <div class="y-cal__heading"><span class="y-cal__year"></span><h3 class="y-cal__month" aria-live="polite"></h3></div>
          <div class="y-cal__nav">
            <button type="button" class="y-cal__btn" data-go="-1" aria-label="Previous month">←</button>
            <button type="button" class="y-cal__btn y-cal__btn--today" data-go="0">today</button>
            <button type="button" class="y-cal__btn" data-go="1" aria-label="Next month">→</button>
          </div>
        </header>
        <div class="y-cal__dow" aria-hidden="true"></div>
        <div class="y-cal__grid"></div>
        <div class="y-cal__deco"></div>
      </div>
    </div>
    <div class="y-cal__foot">
      <div class="y-cal__agenda">
        <div class="y-cal__agenda-head"><b></b><small></small></div>
        <ul class="y-cal__list"></ul>
        <form class="y-cal__add"><input class="y-cal__input" maxlength="40" placeholder="+ add a plan…" aria-label="Add a plan to the selected day"><button type="submit">stick it</button></form>
      </div>
      <div class="y-cal__tray" role="group" aria-label="Stickers: drag onto the page, or press to stick">
        ${stickers.map((s) => `<button type="button" class="y-cal__sticker y-cal__sticker--tray${!PICTO.test(s) || s.length > 3 ? " y-cal__sticker--text" : ""}" data-s="${esc(s)}" aria-label="Stick ${esc(s)}">${esc(s)}</button>`).join("")}
      </div>
    </div>`;

  const q = (s) => el.querySelector(s);
  const sheet = q(".y-cal__sheet");
  let page = q(".y-cal__page");
  const listEl = q(".y-cal__list"), input = q(".y-cal__input");
  const fire = (name, detail) => el.dispatchEvent(new CustomEvent(`cal:${name}`, { detail, bubbles: true }));
  const monthKey = () => `${view.getFullYear()}-${pad(view.getMonth() + 1)}`;
  const eventsOn = (k) => events.filter((e) => e.date === k);
  const fmt = (o, dt) => new Intl.DateTimeFormat(locale, o).format(dt);

  function fill(p) {
    const y = view.getFullYear(), m = view.getMonth();
    p.querySelector(".y-cal__year").textContent = `${y}.${pad(m + 1)}`;
    p.querySelector(".y-cal__month").textContent = fmt({ month: "long" }, view);
    p.querySelector(".y-cal__dow").innerHTML = Array.from({ length: 7 }, (_, i) => {
      const wd = (weekStart + i) % 7, dt = new Date(2023, 0, 1 + wd); // 2023-01-01 is a Sunday
      return `<span class="${wd === 0 ? "is-sun" : wd === 6 ? "is-sat" : ""}">${fmt({ weekday: "short" }, dt)}</span>`;
    }).join("");
    const first = new Date(y, m, 1), lead = (first.getDay() - weekStart + 7) % 7, days = new Date(y, m + 1, 0).getDate();
    const total = Math.ceil((lead + days) / 7) * 7;
    let html = "";
    for (let i = 0; i < total; i++) {
      const dt = new Date(y, m, 1 - lead + i), k = keyOf(dt), inMonth = dt.getMonth() === m;
      if (!inMonth) { html += `<div class="y-cal__day is-out" aria-hidden="true"><span class="y-cal__num">${dt.getDate()}</span></div>`; continue; }
      const evs = eventsOn(k), isToday = dt.getTime() === today.getTime(), isSel = selected === k;
      const label = `${fmt({ weekday: "long", month: "long", day: "numeric" }, dt)}${evs.length ? `, ${evs.length} plan${evs.length > 1 ? "s" : ""}: ${evs.map((e) => e.title).join(", ")}` : ""}`;
      html += `<button type="button" class="y-cal__day${isToday ? " is-today" : ""}${isSel ? " is-sel" : ""}${evs.some((e) => e.kind === "dday") ? " is-dday" : ""}" data-date="${k}" tabindex="${isSel || (!selected && isToday) ? 0 : -1}" aria-pressed="${isSel}"${isToday ? ' aria-current="date"' : ""} aria-label="${esc(label)}">
        <span class="y-cal__num">${dt.getDate()}</span>${CIRCLE}
        <span class="y-cal__bits">${evs.slice(0, 2).map(bitHTML).join("")}${evs.length > 2 ? `<span class="y-cal__more">+${evs.length - 2}</span>` : ""}</span>
        ${evs.length ? `<span class="y-cal__dots" aria-hidden="true">${evs.slice(0, 3).map((e) => `<i style="${e.color ? `--c:${colorOf(e.color)}` : ""}"></i>`).join("")}</span>` : ""}
      </button>`;
    }
    p.querySelector(".y-cal__grid").innerHTML = html;
    if (!p.querySelector(".y-cal__grid [tabindex='0']")) p.querySelector(".y-cal__grid button")?.setAttribute("tabindex", "0");
    p.querySelector(".y-cal__deco").innerHTML = (placed.get(monthKey()) || []).map((s) => stickerHTML(s.s, s)).join("");
  }

  function agenda() {
    const k = selected || (view.getMonth() === today.getMonth() && view.getFullYear() === today.getFullYear() ? keyOf(today) : keyOf(view));
    const dt = parse(k), evs = eventsOn(k);
    q(".y-cal__agenda-head b").textContent = fmt({ weekday: "short", day: "numeric" }, dt);
    q(".y-cal__agenda-head small").textContent = fmt({ month: "long", year: "numeric" }, dt);
    listEl.innerHTML = evs.length
      ? evs.map((e) => `<li style="${e.color ? `--c:${colorOf(e.color)}` : ""}"><i>${esc(e.kind === "sticker" || e.kind === "photo" ? e.emoji || "★" : "")}</i><b>${esc(e.title)}</b>${e.time ? `<small>${esc(e.time)}</small>` : ""}<button type="button" data-del="${esc(e.id)}" aria-label="Remove ${esc(e.title)}">✕</button></li>`).join("")
      : `<li class="is-empty">nothing yet ✦ free day</li>`;
    el._agendaKey = k;
  }

  function draw(day) {
    const path = day?.querySelector(".y-cal__circle path");
    if (!path) return;
    if (reduced()) { gsap.set(path, { strokeDashoffset: 0 }); return; }
    gsap.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.45, ease: "power2.out" });
  }

  function render() { fill(page); agenda(); }

  function select(k, { focus = false, silent = false } = {}) {
    const dt = parse(k);
    if (dt.getMonth() !== view.getMonth() || dt.getFullYear() !== view.getFullYear()) {
      selected = k;
      return go(dt.getFullYear() * 12 + dt.getMonth() - (view.getFullYear() * 12 + view.getMonth()), { focus });
    }
    selected = k;
    page.querySelectorAll(".y-cal__day[data-date]").forEach((b) => {
      const on = b.dataset.date === k;
      b.classList.toggle("is-sel", on);
      b.setAttribute("aria-pressed", on);
      b.tabIndex = on ? 0 : -1;
      if (!on) b.querySelector(".y-cal__circle path")?.style.removeProperty("stroke-dashoffset");
    });
    const day = page.querySelector(`[data-date="${k}"]`);
    draw(day);
    if (focus) day?.focus();
    agenda();
    if (!silent) { sound.play("pop"); fire("select", { date: k, events: eventsOn(k) }); }
  }

  let busy = false;
  function go(delta, { focus = false } = {}) {
    if (busy) return Promise.resolve();
    if (delta === 0 && (view.getMonth() !== today.getMonth() || view.getFullYear() !== today.getFullYear())) {
      delta = today.getFullYear() * 12 + today.getMonth() - (view.getFullYear() * 12 + view.getMonth());
      selected = keyOf(today);
    } else if (delta === 0) { select(keyOf(today), { focus }); return Promise.resolve(); }
    view = new Date(view.getFullYear(), view.getMonth() + delta, 1);
    if (selected) { const s = parse(selected); if (s.getMonth() !== view.getMonth() || s.getFullYear() !== view.getFullYear()) selected = null; }
    sound.play("flip");
    const done = () => {
      agenda();
      if (focus) page.querySelector(".y-cal__grid [tabindex='0']")?.focus();
      if (selected) draw(page.querySelector(`[data-date="${selected}"]`));
      fire("month", { year: view.getFullYear(), month: view.getMonth() + 1 });
    };
    if (reduced()) { fill(page); done(); return Promise.resolve(); }
    busy = true;
    const ghost = page.cloneNode(true);
    ghost.classList.add("is-ghost");
    ghost.setAttribute("aria-hidden", "true");
    ghost.inert = true;
    const side = binding === "left";
    const axis = side ? "rotationY" : "rotationX";
    const lift = side ? -100 : 100;
    fill(page);
    return new Promise((res) => {
      const end = () => { ghost.remove(); gsap.set(page, { clearProps: "transform,zIndex" }); busy = false; done(); res(); };
      if (delta > 0) {
        sheet.appendChild(ghost); // old page on top, lifts away
        gsap.fromTo(ghost, { [axis]: 0 }, { [axis]: lift, opacity: 0.15, duration: 0.55, ease: "power2.in", transformPerspective: 1400, onComplete: end });
      } else {
        sheet.insertBefore(ghost, page); // new page drops down over the old one
        gsap.set(page, { zIndex: 2 });
        gsap.fromTo(page, { [axis]: lift, opacity: 0.2 }, { [axis]: 0, opacity: 1, duration: 0.6, ease: "power3.out", transformPerspective: 1400, onComplete: end });
      }
    });
  }

  /* ---------- events ---------- */
  function add(ev) {
    const e = { id: ev.id || `e${++uid}`, kind: "tape", ...ev };
    events.push(e);
    const dt = parse(e.date);
    if (dt.getMonth() === view.getMonth() && dt.getFullYear() === view.getFullYear()) {
      fill(page);
      const bit = page.querySelector(`[data-date="${e.date}"] .y-cal__bit:last-of-type`);
      if (bit && !reduced()) gsap.from(bit, { scale: 1.8, opacity: 0, rotation: -12, duration: 0.45, ease: "back.out(2.4)" });
      if (selected) page.querySelector(`[data-date="${selected}"] .y-cal__circle path`)?.style.setProperty("stroke-dashoffset", "0");
    }
    agenda();
    fire("add", { event: e });
    return e;
  }
  function remove(id) {
    const i = events.findIndex((e) => e.id === id);
    if (i < 0) return;
    const [e] = events.splice(i, 1);
    fill(page);
    if (selected) page.querySelector(`[data-date="${selected}"] .y-cal__circle path`)?.style.setProperty("stroke-dashoffset", "0");
    agenda();
    fire("remove", { event: e });
  }

  el.addEventListener("click", (e) => {
    const nav = e.target.closest("[data-go]");
    if (nav) return go(Number(nav.dataset.go));
    const day = e.target.closest(".y-cal__day[data-date]");
    if (day && !page.classList.contains("is-ghost")) return select(day.dataset.date);
    const del = e.target.closest("[data-del]");
    if (del) { sound.play("tear"); remove(del.dataset.del); }
  });
  q(".y-cal__add").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = input.value.trim();
    if (!title) return;
    const kinds = ["tape", "note", "tape", "ticket"], colors = ["pink", "blue", "yellow", "mint", "purple", "orange"];
    sound.play("thud");
    add({ date: el._agendaKey, title, kind: kinds[events.length % kinds.length], color: colors[events.length % colors.length] });
    input.value = "";
  });
  el.addEventListener("keydown", (e) => {
    const day = e.target.closest?.(".y-cal__day[data-date]");
    if (e.target.classList?.contains("y-cal__sticker") && !e.target.classList.contains("y-cal__sticker--tray") && (e.key === "Delete" || e.key === "Backspace")) {
      e.preventDefault(); peel(e.target); return;
    }
    if (!day) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    const dt = parse(day.dataset.date);
    if (step) { e.preventDefault(); dt.setDate(dt.getDate() + step); select(keyOf(dt), { focus: true }); }
    else if (e.key === "PageUp" || e.key === "PageDown") { e.preventDefault(); go(e.key === "PageDown" ? 1 : -1, { focus: true }); }
    else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      const n = e.key === "Home" ? 1 : new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
      select(keyOf(new Date(view.getFullYear(), view.getMonth(), n)), { focus: true });
    }
  });

  /* ---------- stickers: drag from the tray, reposition, Delete / double-click to peel ---------- */
  const store = () => { const k = monthKey(); if (!placed.has(k)) placed.set(k, []); return placed.get(k); };
  function save() {
    const list = [...page.querySelectorAll(".y-cal__deco .y-cal__sticker")].map((n) => ({
      s: n.textContent, x: parseFloat(n.style.left), y: parseFloat(n.style.top), r: parseFloat(n.style.getPropertyValue("--r")) || 0,
    }));
    placed.set(monthKey(), list);
    fire("sticker", { month: monthKey(), stickers: list });
  }
  function peel(node) {
    sound.play("tear");
    const fin = () => { node.remove(); save(); };
    if (reduced()) return fin();
    gsap.to(node, { y: "-=30", rotation: "+=25", scale: 0.4, opacity: 0, duration: 0.3, ease: "power2.in", onComplete: fin });
  }
  function stick(s, x, y) {
    const r = Math.round((Math.random() * 2 - 1) * 20);
    const deco = page.querySelector(".y-cal__deco");
    deco.insertAdjacentHTML("beforeend", stickerHTML(s, { x, y, r }));
    return deco.lastElementChild;
  }
  function slap(node) {
    sound.play("pop");
    if (!reduced()) gsap.fromTo(node, { scale: 1.5 }, { scale: 1, duration: 0.4, ease: "back.out(3)", clearProps: "scale" });
  }

  el.addEventListener("pointerdown", (e) => {
    const src = e.target.closest(".y-cal__sticker");
    if (!src || e.button > 0 || busy) return;
    const fromTray = src.classList.contains("y-cal__sticker--tray");
    const pr = page.getBoundingClientRect();
    const sx = e.clientX, sy = e.clientY;
    let node = fromTray ? null : src, moved = false;
    const pos = (ev) => ({ x: ((ev.clientX - pr.left) / pr.width) * 100, y: ((ev.clientY - pr.top) / pr.height) * 100 });
    const move = (ev) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
      if (!moved) {
        moved = true;
        if (fromTray) { const p = pos(ev); node = stick(src.dataset.s, p.x, p.y); }
        node.classList.add("is-drag");
        sound.play("tick");
      }
      const p = pos(ev);
      node.style.left = `${p.x}%`; node.style.top = `${p.y}%`;
    };
    const up = (ev) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (!moved) return;
      el._dragged = true; setTimeout(() => { el._dragged = false; });
      node.classList.remove("is-drag");
      const p = pos(ev);
      if (p.x < -2 || p.x > 102 || p.y < -2 || p.y > 102) return peel(node);
      node.style.left = `${Math.min(97, Math.max(3, p.x)).toFixed(1)}%`;
      node.style.top = `${Math.min(97, Math.max(3, p.y)).toFixed(1)}%`;
      slap(node); save();
    };
    if (fromTray) e.preventDefault();
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  });
  // tray click / Enter with no drag: stick it somewhere random
  el.addEventListener("click", (e) => {
    const t = e.target.closest(".y-cal__sticker--tray");
    if (!t || el._dragged) return;
    const node = stick(t.dataset.s, 10 + Math.random() * 80, 22 + Math.random() * 70);
    slap(node); save();
  });
  el.addEventListener("dblclick", (e) => { const s = e.target.closest(".y-cal__deco .y-cal__sticker"); if (s) peel(s); });

  render();
  if (!reduced()) {
    gsap.from(page.querySelectorAll(".y-cal__bit"), {
      scale: 1.6, opacity: 0, duration: 0.4, ease: "back.out(2)", stagger: 0.04,
      delay: 0.15, clearProps: "scale,opacity",
    });
  }

  el._cal = {
    el,
    go: (n) => go(n),
    next: () => go(1),
    prev: () => go(-1),
    today: () => go(0),
    select: (date) => select(typeof date === "string" ? date : keyOf(date)),
    add,
    remove,
    setEvents(list) { events = list.map((e) => ({ id: e.id || `e${++uid}`, ...e })); render(); },
    get events() { return events.slice(); },
    get selected() { return selected; },
    get month() { return { year: view.getFullYear(), month: view.getMonth() + 1 }; },
    get stickers() { return Object.fromEntries(placed); },
  };
  return el._cal;
}
