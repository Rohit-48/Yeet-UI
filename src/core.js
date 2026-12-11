/* ============================================
   Core basics, each with a physical-object twist.
   arcade (radio group) · menu (dropdown) · popover (sticky note) · otp (safe dial)
   stepper (elevator) · alert (caution tape) · skeleton (wet paint)
   pagination (ticket counter) · dropzone (mailbox) · table (ledger)
   Styles: src/styles/core.css
   ============================================ */
import gsap from "gsap";
import { sound } from "./sound.js";

const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const fire = (el, name, detail) => el.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, cancelable: true }));
let uid = 0;
const nid = (p) => `${p}${++uid}`;

/* ---------- floating layer: top-layer popover anchored to a trigger ---------- */
function floating(box, ref, { gap = 10, align = "start" } = {}) {
  const canPop = typeof box.showPopover === "function";
  if (canPop) box.setAttribute("popover", "manual");
  box.hidden = true;
  let on = false;
  const place = () => {
    if (!on || !canPop) return;
    const r = ref.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
    const below = innerHeight - r.bottom, up = below < h + gap + 8 && r.top > below;
    let x = align === "end" ? r.right - w : align === "center" ? r.left + r.width / 2 - w / 2 : r.left;
    x = Math.max(8, Math.min(x, innerWidth - w - 8));
    box.style.left = `${x}px`;
    box.style.top = `${up ? r.top - h - gap : r.bottom + gap}px`;
    box.classList.toggle("is-up", up);
  };
  return {
    show() {
      if (on) return;
      on = true; box.hidden = false;
      if (canPop) { box.showPopover(); place(); addEventListener("scroll", place, { capture: true, passive: true }); addEventListener("resize", place); }
    },
    hide() {
      if (!on) return;
      on = false;
      if (canPop) { box.hidePopover(); removeEventListener("scroll", place, { capture: true }); removeEventListener("resize", place); }
      box.hidden = true;
    },
    get open() { return on; },
    get up() { return box.classList.contains("is-up"); },
    place,
  };
}
const wrapFloat = (panel) => { const f = document.createElement("div"); f.className = "y-float"; panel.replaceWith(f); f.append(panel); return f; };

/* ============================================
   Radio group — arcade buttons
   <fieldset class="y-arcade" data-arcade><legend>…</legend>
     <label class="y-arcade__btn" style="--c:var(--y-lime)"><input type="radio" name="x" value="a"><span class="y-arcade__cap"></span><span class="y-arcade__label">A</span></label>
   Native radios: arrows, Tab and forms work for free.
   ============================================ */
export function arcade(group) {
  if (group._arcade) return;
  group._arcade = true;
  group.addEventListener("change", (e) => {
    const inp = e.target.closest("input[type=radio]");
    if (!inp) return;
    const cap = inp.closest(".y-arcade__btn")?.querySelector(".y-arcade__cap");
    sound.play("key", { big: true });
    if (cap && !reduced()) gsap.fromTo(cap, { scaleX: 1.14, scaleY: 0.8 }, { scaleX: 1, scaleY: 1, duration: 0.55, ease: "elastic.out(1.3, .35)", clearProps: "transform" });
    fire(group, "arcade:change", { value: inp.value, name: inp.name });
  });
}

/* ============================================
   Dropdown menu — unfolds like a paper fan
   <div data-menu [data-align="end"]>
     <button class="y-btn" data-menu-trigger>Actions</button>
     <div class="y-menu">
       <button data-value="rename"><span>✏️</span> Rename <kbd>R</kbd></button>
       <button role="menuitemcheckbox" aria-checked="true">Show grid</button>
       <hr>
       <button class="is-danger">Delete</button>
     </div>
   </div>
   ============================================ */
export function menu(root) {
  if (root._menu) return root._menu;
  const trigger = root.querySelector("[data-menu-trigger]") || root.querySelector("button");
  const panel = root.querySelector(".y-menu");
  if (!trigger || !panel) return null;
  const id = nid("ym");
  panel.id ||= id;
  panel.setAttribute("role", "menu");
  trigger.id ||= `${id}-t`;
  panel.setAttribute("aria-labelledby", trigger.id);
  trigger.setAttribute("aria-haspopup", "menu");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-controls", panel.id);
  $$(":scope > button, :scope > a", panel).forEach((b) => { if (!b.getAttribute("role")) b.setAttribute("role", "menuitem"); b.tabIndex = -1; });
  $$(":scope > hr", panel).forEach((h) => h.setAttribute("role", "separator"));
  const box = wrapFloat(panel);
  const fl = floating(box, trigger, { align: root.dataset.align || "start" });
  const items = () => $$('[role^="menuitem"]:not([aria-disabled="true"])', panel);
  let buf = "", bufT = 0;

  const focusAt = (i) => { const l = items(); if (l.length) l[((i % l.length) + l.length) % l.length].focus(); };
  const outside = (e) => { if (!root.contains(e.target)) close(false); };

  function open(at = 0) {
    if (!fl.open) {
      fl.show();
      trigger.setAttribute("aria-expanded", "true");
      root.classList.add("is-open");
      document.addEventListener("pointerdown", outside, true);
      sound.play("flip");
      if (!reduced()) {
        const up = fl.up;
        gsap.fromTo(panel, { scale: 0.7, rotate: up ? 5 : -5, opacity: 0, transformOrigin: up ? "0% 100%" : "0% 0%" }, { scale: 1, rotate: 0, opacity: 1, duration: 0.35, ease: "back.out(2)", clearProps: "transform,opacity" });
        gsap.fromTo(panel.children, { rotate: up ? 34 : -34, opacity: 0, transformOrigin: "0% 50%" }, { rotate: 0, opacity: 1, duration: 0.45, ease: "back.out(2.2)", stagger: 0.035, clearProps: "transform,opacity" });
      }
    }
    focusAt(at === -1 ? items().length - 1 : at);
  }
  function close(focus = true) {
    if (!fl.open) return;
    fl.hide();
    trigger.setAttribute("aria-expanded", "false");
    root.classList.remove("is-open");
    document.removeEventListener("pointerdown", outside, true);
    if (focus) trigger.focus();
  }
  function choose(it) {
    if (it.getAttribute("aria-disabled") === "true") return;
    const value = it.dataset.value || it.textContent.trim();
    if (it.getAttribute("role") === "menuitemcheckbox") {
      const on = it.getAttribute("aria-checked") !== "true";
      it.setAttribute("aria-checked", String(on));
      sound.play("tick");
      fire(root, "menu:select", { value, checked: on, item: it });
      return;
    }
    sound.play("pop");
    fire(root, "menu:select", { value, item: it });
    if (it.tagName !== "A") close();
  }

  trigger.addEventListener("click", () => (fl.open ? close() : open(0)));
  trigger.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); open(0); }
    else if (e.key === "ArrowUp") { e.preventDefault(); open(-1); }
  });
  panel.addEventListener("click", (e) => { const it = e.target.closest('[role^="menuitem"]'); if (it) choose(it); });
  panel.addEventListener("keydown", (e) => {
    const l = items(), i = l.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); focusAt(i + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); focusAt(i - 1); }
    else if (e.key === "Home") { e.preventDefault(); focusAt(0); }
    else if (e.key === "End") { e.preventDefault(); focusAt(-1); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Tab") close(false);
    else if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      clearTimeout(bufT);
      buf += e.key.toLowerCase();
      bufT = setTimeout(() => (buf = ""), 600);
      const start = Math.max(0, i);
      const text = (x) => (x.dataset.label || [...x.childNodes].filter((c) => c.nodeType === 3 || !(c.matches("[aria-hidden], kbd"))).map((c) => c.textContent).join("")).trim().replace(/^[^\p{L}\p{N}]+/u, "").toLowerCase();
      const hit = [...l.slice(start + (buf.length === 1 ? 1 : 0)), ...l].find((x) => text(x).startsWith(buf));
      hit?.focus();
    }
  });
  panel.addEventListener("pointermove", (e) => { const it = e.target.closest('[role^="menuitem"]'); if (it && it !== document.activeElement && it.getAttribute("aria-disabled") !== "true") it.focus({ preventScroll: true }); });

  root._menu = { el: root, open, close };
  return root._menu;
}

/* ============================================
   Popover — a sticky note on a spring
   <div data-popover><button class="y-btn" data-popover-trigger>Info</button>
     <div class="y-popover" aria-label="About">…<button data-popover-close>Got it</button></div></div>
   ============================================ */
export function popover(root) {
  if (root._pop) return root._pop;
  const trigger = root.querySelector("[data-popover-trigger]") || root.querySelector("button");
  const note = root.querySelector(".y-popover");
  if (!trigger || !note) return null;
  note.id ||= nid("yp");
  note.setAttribute("role", "dialog");
  note.tabIndex = -1;
  if (!note.hasAttribute("aria-label") && !note.hasAttribute("aria-labelledby")) note.setAttribute("aria-labelledby", trigger.id ||= `${note.id}-t`);
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-controls", note.id);
  const box = wrapFloat(note);
  const fl = floating(box, trigger, { gap: 14, align: root.dataset.align || "center" });
  const outside = (e) => { if (!root.contains(e.target)) close(false); };

  function open() {
    if (fl.open) return;
    fl.show();
    trigger.setAttribute("aria-expanded", "true");
    document.addEventListener("pointerdown", outside, true);
    sound.play("pop");
    if (!reduced()) gsap.fromTo(note, { scale: 0.4, rotate: -16, y: fl.up ? 16 : -16, opacity: 0 }, { scale: 1, rotate: 0, y: 0, opacity: 1, duration: 0.6, ease: "elastic.out(1.1, .45)", clearProps: "transform,opacity" });
    const first = note.querySelector("button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])");
    if (first) first.focus({ preventScroll: true });
  }
  function close(focus = true) {
    if (!fl.open) return;
    const inside = note.contains(document.activeElement);
    fl.hide();
    trigger.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", outside, true);
    if (focus || inside) trigger.focus();
  }
  trigger.addEventListener("click", () => (fl.open ? close() : open()));
  root.addEventListener("keydown", (e) => { if (e.key === "Escape" && fl.open) { e.preventDefault(); close(); } });
  note.addEventListener("click", (e) => { if (e.target.closest("[data-popover-close]")) close(); });
  root._pop = { el: root, open, close };
  return root._pop;
}

/* ============================================
   OTP / PIN — a safe with a combination dial
   <div data-otp data-length="6" [data-type="alnum"] [data-expect="123456"] data-label="Login code"><input name="code"></div>
   yeet.otp(el, { check: async (code) => true|false })
   ============================================ */
export function otp(el, opts = {}) {
  if (el._otp) return el._otp;
  const d = el.dataset;
  const n = Number(opts.length || d.length || 6);
  const alnum = (opts.type || d.type) === "alnum";
  const label = opts.label || d.label || "Verification code";
  const name = el.querySelector("input")?.name || "";
  el.classList.add("y-otp");
  el.setAttribute("role", "group");
  el.setAttribute("aria-label", label);
  el.innerHTML = `
    <span class="y-otp__dial" aria-hidden="true"><i></i></span>
    <span class="y-otp__wheels">${Array.from({ length: n }, (_, i) => `<input class="y-otp__cell" type="text" inputmode="${alnum ? "text" : "numeric"}" autocomplete="${i === 0 ? "one-time-code" : "off"}" autocapitalize="characters" spellcheck="false" aria-label="${esc(label)}, character ${i + 1} of ${n}">`).join("")}</span>
    <span class="y-otp__door" aria-hidden="true"><i>🔒</i></span>
    ${name ? `<input type="hidden" name="${esc(name)}">` : ""}
    <span class="y-otp__live" aria-live="polite"></span>`;
  const cells = $$(".y-otp__cell", el), wheels = el.querySelector(".y-otp__wheels");
  const knob = el.querySelector(".y-otp__dial i"), door = el.querySelector(".y-otp__door"), lock = door.querySelector("i");
  const hid = el.querySelector("input[type=hidden]"), live = el.querySelector(".y-otp__live");
  const clean = (s) => (alnum ? s.replace(/[^a-z0-9]/gi, "").toUpperCase() : s.replace(/\D/g, ""));
  const value = () => cells.map((c) => c.value).join("");
  const checker = opts.check || (d.expect ? (x) => x === d.expect.toUpperCase() : null);
  let turns = 0, busy = false, lastFull = "";

  const spin = (ch) => { turns += ((parseInt(ch, 36) || 0) + 3) * 24 * (turns % 2 ? -1 : 1); if (!reduced()) gsap.to(knob, { rotate: turns, duration: 0.5, ease: "back.out(1.6)" }); };
  const roll = (c) => { if (!reduced()) gsap.fromTo(c, { rotateX: 80, y: -6 }, { rotateX: 0, y: 0, duration: 0.35, ease: "back.out(2)", clearProps: "transform" }); };

  function fill(from, chars) {
    let i = from;
    for (const ch of chars) { if (i >= n) break; cells[i].value = ch; roll(cells[i]); i++; }
    spin(chars.at(-1));
    sound.play("tick");
    const next = cells[Math.min(i, n - 1)];
    next.focus();
    next.select();
    sync();
  }
  function sync() {
    const v = value();
    if (hid) hid.value = v;
    fire(el, "otp:change", { value: v });
    if (v.length === n && v !== lastFull) { lastFull = v; check(v); }
    if (v.length < n) lastFull = "";
  }
  async function check(v) {
    if (busy) return;
    if (!checker) { fire(el, "otp:complete", { value: v }); return; }
    busy = true;
    el.classList.add("is-checking");
    let ok = false;
    try { ok = !!(await checker(v)); } catch { ok = false; }
    el.classList.remove("is-checking");
    fire(el, "otp:complete", { value: v, ok });
    if (ok) {
      el.classList.add("is-open");
      cells.forEach((c) => (c.readOnly = true));
      lock.textContent = "🔓";
      live.textContent = "Code accepted. The safe is open.";
      sound.play("chaching");
      if (!reduced()) gsap.fromTo(door, { rotateY: 0 }, { rotateY: -120, duration: 0.8, ease: "back.out(1.4)", transformOrigin: "0% 50%" });
      busy = false;
      return;
    }
    live.textContent = "Wrong code. Try again.";
    sound.play("bonk");
    el.classList.add("is-wrong");
    const done = () => { el.classList.remove("is-wrong"); clear(); busy = false; };
    if (reduced()) setTimeout(done, 600);
    else gsap.fromTo(wheels, { x: -12 }, { x: 0, duration: 0.6, ease: "elastic.out(1.6, .2)", onComplete: done });
  }
  function clear() {
    cells.forEach((c) => { c.value = ""; c.readOnly = false; });
    lastFull = "";
    if (hid) hid.value = "";
    el.classList.remove("is-open");
    lock.textContent = "🔒";
    gsap.set(door, { rotateY: 0 });
    cells[0].focus();
  }

  cells.forEach((c, i) => {
    c.addEventListener("input", (e) => {
      if (busy) { c.value = c.value.slice(0, 1); return; }
      const chars = clean(e.inputType === "insertText" && e.data ? e.data : c.value);
      if (!chars) { c.value = ""; sync(); return; }
      fill(i, chars);
    });
    c.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !c.value && i > 0) { e.preventDefault(); cells[i - 1].value = ""; cells[i - 1].focus(); sync(); }
      else if (e.key === "ArrowLeft" && i > 0) { e.preventDefault(); cells[i - 1].focus(); }
      else if (e.key === "ArrowRight" && i < n - 1) { e.preventDefault(); cells[i + 1].focus(); }
    });
    c.addEventListener("focus", () => c.select());
    c.addEventListener("paste", (e) => {
      const t = clean(e.clipboardData?.getData("text") || "");
      if (!t || busy) return;
      e.preventDefault();
      fill(t.length >= n ? 0 : i, t);
    });
  });

  el._otp = { el, clear, focus: () => cells[0].focus(), get value() { return value(); } };
  return el._otp;
}

/* ============================================
   Stepper — an elevator panel
   <div data-stepper [data-linear]>
     <section data-step="Account">…</section>
     <section data-step="Address">…</section>
     <div class="y-stepper__foot"><button data-step-prev>Back</button><button data-step-next data-finish="Ship it">Next</button></div>
   </div>
   Next checks the step's fields (native validation) before the doors close.
   ============================================ */
export function stepper(el) {
  if (el._step) return el._step;
  const panels = $$("[data-step]", el);
  const n = panels.length;
  if (!n) return null;
  const linear = el.dataset.linear !== undefined;
  const id = nid("ys");
  el.classList.add("y-stepper");
  el.insertAdjacentHTML("afterbegin", `
    <div class="y-stepper__panel">
      <div class="y-stepper__display" aria-hidden="true"><span class="y-stepper__arrow">▲</span><b class="y-stepper__floor">1</b></div>
      <ol class="y-stepper__floors">${panels.map((p, i) => `<li><button type="button" class="y-stepper__btn" data-go="${i}" aria-controls="${id}-${i}"><span class="y-stepper__num">${i + 1}</span><span class="y-stepper__label">${esc(p.dataset.step)}</span></button></li>`).join("")}</ol>
    </div>
    <div class="y-stepper__shaft"><div class="y-stepper__doors" aria-hidden="true"><i></i><i></i></div></div>`);
  const shaft = el.querySelector(".y-stepper__shaft"), doors = [...el.querySelector(".y-stepper__doors").children];
  const btns = $$(".y-stepper__btn", el), floor = el.querySelector(".y-stepper__floor"), arrow = el.querySelector(".y-stepper__arrow");
  panels.forEach((p, i) => {
    shaft.append(p);
    p.id = `${id}-${i}`;
    p.setAttribute("role", "group");
    p.setAttribute("aria-label", `Step ${i + 1} of ${n}: ${p.dataset.step}`);
    p.tabIndex = -1;
    p.hidden = i !== 0;
  });
  shaft.append(shaft.querySelector(".y-stepper__doors"));
  const prev = el.querySelector("[data-step-prev]"), next = el.querySelector("[data-step-next]");
  const nextLabel = next?.textContent;
  let cur = 0, reached = 0, moving = false;
  gsap.set(doors, { scaleX: 0 });

  function valid(i) {
    for (const f of $$("input, select, textarea", panels[i])) if (!f.checkValidity()) { f.reportValidity(); return false; }
    return true;
  }
  function render() {
    btns.forEach((b, i) => {
      if (i === cur) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      b.classList.toggle("is-done", i < cur || (i <= reached && i !== cur && i < reached));
      b.disabled = linear && i > reached;
    });
    floor.textContent = cur + 1;
    if (prev) prev.disabled = cur === 0;
    if (next) next.textContent = cur === n - 1 ? next.dataset.finish || "Finish ✦" : nextLabel;
  }
  function go(i, focus = true) {
    if (moving || i === cur || i < 0 || i >= n) return;
    if (i > cur && !valid(cur)) { sound.play("bonk"); return; }
    if (linear && i > reached + 1) return;
    const from = cur, up = i > cur;
    cur = i;
    reached = Math.max(reached, i);
    arrow.textContent = up ? "▲" : "▼";
    const swap = () => {
      panels[from].hidden = true;
      panels[i].hidden = false;
      render();
      fire(el, "stepper:change", { index: i, label: panels[i].dataset.step });
    };
    if (reduced()) { swap(); if (focus) panels[i].focus({ preventScroll: true }); return; }
    moving = true;
    sound.play("beep");
    gsap.timeline({ onComplete: () => { moving = false; if (focus) panels[i].focus({ preventScroll: true }); } })
      .to(doors, { scaleX: 1, duration: 0.28, ease: "power2.in" })
      .add(() => { swap(); sound.play("thud"); })
      .fromTo(floor, { y: up ? 14 : -14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: "back.out(2)" })
      .add(() => sound.play("beep", { pitch: 1.5 }))
      .to(doors, { scaleX: 0, duration: 0.34, ease: "power2.out" }, "+=0.05");
  }
  btns.forEach((b) => b.addEventListener("click", () => go(Number(b.dataset.go))));
  prev?.addEventListener("click", () => go(cur - 1));
  next?.addEventListener("click", () => {
    if (cur < n - 1) return go(cur + 1);
    if (!valid(cur)) { sound.play("bonk"); return; }
    sound.play("chaching");
    fire(el, "stepper:finish", { index: cur });
  });
  render();
  el._step = { el, go, next: () => go(cur + 1), prev: () => go(cur - 1), get index() { return cur; } };
  return el._step;
}

/* ============================================
   Alert — caution tape, stamps and sticky notices
   <div class="y-alert y-alert--warning" role="alert"><span class="y-alert__icon">🚧</span>
     <div class="y-alert__body"><b>Heads up</b><p>…</p></div><button class="y-alert__x" aria-label="Dismiss">✕</button></div>
   yeet.alert({ tone, title, text, into, timeout })
   ============================================ */
const ALERT_ICONS = { info: "💡", success: "✅", warning: "🚧", error: "🚨" };
export function dismissAlert(el) {
  if (el._closing) return;
  el._closing = true;
  sound.play("tear");
  fire(el, "alert:close", {});
  if (reduced()) return el.remove();
  gsap.timeline({ onComplete: () => el.remove() })
    .to(el, { rotate: gsap.utils.random(-6, 6), y: 24, opacity: 0, duration: 0.35, ease: "power2.in" })
    .to(el, { height: 0, marginTop: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0, duration: 0.25, ease: "power2.inOut" });
}
export function alertBox(el) {
  if (el._alert) return;
  el._alert = true;
  el.querySelector(".y-alert__x")?.addEventListener("click", () => dismissAlert(el));
}
export function createAlert({ tone = "info", title = "", text = "", into, timeout = 0, dismissible = true } = {}) {
  const el = document.createElement("div");
  el.className = `y-alert y-alert--${tone}`;
  el.setAttribute("role", tone === "error" || tone === "warning" ? "alert" : "status");
  el.innerHTML = `<span class="y-alert__icon" aria-hidden="true">${ALERT_ICONS[tone] || "💡"}</span>
    <div class="y-alert__body">${title ? `<b>${esc(title)}</b>` : ""}${text ? `<p>${esc(text)}</p>` : ""}</div>
    ${dismissible ? `<button type="button" class="y-alert__x" aria-label="Dismiss">✕</button>` : ""}`;
  (typeof into === "string" ? document.querySelector(into) : into || document.body).prepend(el);
  alertBox(el);
  sound.play(tone === "error" ? "bonk" : "pop");
  if (!reduced()) gsap.fromTo(el, { y: -18, rotate: -2, opacity: 0 }, { y: 0, rotate: 0, opacity: 1, duration: 0.55, ease: "back.out(2)", clearProps: "transform,opacity" });
  if (timeout) setTimeout(() => dismissAlert(el), timeout);
  return el;
}

/* ============================================
   Skeleton — wet paint while it loads
   <div class="y-skelwrap" aria-busy="true" data-skeleton>
     <div class="y-skelwrap__ghost"> .y-skel blocks </div>
     <div class="y-skelwrap__real"> real content </div>
   </div>
   yeet.skeleton(el).done()  ·  .loading()   ·  <button data-skeleton-toggle="#id">
   ============================================ */
export function skeleton(el) {
  if (el._skel) return el._skel;
  const real = el.querySelector(".y-skelwrap__real");
  el._skel = {
    el,
    loading() { el.setAttribute("aria-busy", "true"); },
    done() {
      if (el.getAttribute("aria-busy") === "false") return;
      el.setAttribute("aria-busy", "false");
      sound.play("pop");
      if (real && !reduced()) gsap.fromTo(real.children, { y: 10, opacity: 0, filter: "blur(4px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.45, stagger: 0.06, ease: "power2.out", clearProps: "all" });
    },
    get busy() { return el.getAttribute("aria-busy") === "true"; },
  };
  return el._skel;
}

/* ============================================
   Pagination — "now serving" ticket counter
   <nav data-pagination data-total="12" data-page="1" [data-href="?page={n}"] aria-label="Results pages"></nav>
   ============================================ */
export function pagination(el, opts = {}) {
  if (el._pages) return el._pages;
  const d = el.dataset;
  let total = Math.max(1, Number(opts.total || d.total || 1));
  let page = Math.min(total, Math.max(1, Number(opts.page || d.page || 1)));
  const href = opts.href || d.href || "";
  const sib = Number(d.siblings ?? 1);
  el.classList.add("y-pages");
  if (el.tagName !== "NAV") el.setAttribute("role", "navigation");
  if (!el.hasAttribute("aria-label")) el.setAttribute("aria-label", "Pagination");
  const pad = (x) => String(x).padStart(2, "0");

  function list() {
    const out = [1];
    const lo = Math.max(2, page - sib), hi = Math.min(total - 1, page + sib);
    if (lo > 2) out.push("…");
    for (let i = lo; i <= hi; i++) out.push(i);
    if (hi < total - 1) out.push("…");
    if (total > 1) out.push(total);
    return out;
  }
  function ctl(p, text, cls, { label, current, disabled } = {}) {
    const a = `class="${cls}"${label ? ` aria-label="${esc(label)}"` : ""}${current ? ' aria-current="page"' : ""}`;
    if (href && !disabled) return `<a ${a} href="${esc(href.replace("{n}", p))}" data-page="${p}">${text}</a>`;
    return `<button type="button" ${a} data-page="${p}"${disabled ? " disabled" : ""}>${text}</button>`;
  }
  function render() {
    el.innerHTML = `
      <div class="y-pages__led" aria-hidden="true"><small>now serving</small><b>${pad(page)}</b></div>
      <ul class="y-pages__list">
        <li>${ctl(page - 1, "←<span> Prev</span>", "y-pages__step", { label: "Previous page", disabled: page <= 1 })}</li>
        ${list().map((p) => (p === "…" ? `<li class="y-pages__gap" aria-hidden="true">…</li>` : `<li class="y-pages__num">${ctl(p, p, "y-pages__ticket", { label: `Page ${p}`, current: p === page })}</li>`)).join("")}
        <li class="y-pages__of" aria-hidden="true">${page} / ${total}</li>
        <li>${ctl(page + 1, "<span>Next </span>→", "y-pages__step", { label: "Next page", disabled: page >= total })}</li>
      </ul>`;
  }
  function go(p, from) {
    p = Math.min(total, Math.max(1, p));
    if (p === page) return;
    const dir = p > page ? 1 : -1;
    page = p;
    render();
    sound.play("print");
    if (!reduced()) {
      gsap.fromTo(el.querySelector(".y-pages__led b"), { y: 16 * dir, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: "back.out(2)" });
      gsap.fromTo(el.querySelector("[aria-current]"), { y: -10, rotate: -8 }, { y: 0, rotate: 0, duration: 0.5, ease: "elastic.out(1.2, .4)", clearProps: "transform" });
    }
    const again = from === "step" ? el.querySelector(`.y-pages__step:not([disabled])[aria-label="${dir > 0 ? "Next page" : "Previous page"}"]`) : null;
    (again || el.querySelector("[aria-current]"))?.focus();
    fire(el, "pagination:change", { page });
  }
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-page]");
    if (!b || b.disabled) return;
    go(Number(b.dataset.page), b.classList.contains("y-pages__step") ? "step" : "num");
  });
  render();
  el._pages = {
    el, go,
    get page() { return page; },
    set total(t) { total = Math.max(1, t); page = Math.min(page, total); render(); },
  };
  return el._pages;
}

/* ============================================
   File upload — drop letters in the mailbox
   <div data-dropzone data-accept="image/*,.pdf" data-max-size="5MB" data-multiple [data-simulate]>
     <input type="file" name="files"></div>
   yeet.dropzone(el, { upload: (file, progress) => Promise })
   ============================================ */
const toBytes = (s) => { if (!s) return 0; const m = String(s).trim().match(/^([\d.]+)\s*(kb|mb|gb|b)?$/i); if (!m) return 0; return Number(m[1]) * ({ b: 1, kb: 1e3, mb: 1e6, gb: 1e9 }[(m[2] || "b").toLowerCase()]); };
const human = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
const kindIcon = (f) => (/^image\//.test(f.type) ? "🖼️" : /pdf$/.test(f.type) ? "📕" : /^audio/.test(f.type) ? "🎧" : /^video/.test(f.type) ? "🎬" : /(zip|compressed)/.test(f.type) ? "🗜️" : "📄");
export function dropzone(el, opts = {}) {
  if (el._drop) return el._drop;
  const d = el.dataset;
  const input = el.querySelector("input[type=file]");
  if (!input) return null;
  const accept = (opts.accept ?? d.accept ?? input.accept ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (accept.length) input.accept = accept.join(",");
  const maxSize = toBytes(opts.maxSize || d.maxSize);
  const maxFiles = Number(opts.maxFiles || d.maxFiles || 0);
  input.multiple ||= d.multiple !== undefined;
  const simulate = opts.simulate ?? d.simulate !== undefined;
  const upload = opts.upload || (simulate ? fakeUpload : null);
  input.id ||= nid("yd");
  input.classList.add("y-drop__input");
  el.classList.add("y-drop");
  const hint = [accept.length ? accept.join(", ") : "", maxSize ? `up to ${human(maxSize)}` : ""].filter(Boolean).join(" · ");
  el.insertAdjacentHTML("beforeend", `
    <label class="y-drop__box" for="${input.id}">
      <span class="y-drop__mailbox" aria-hidden="true"><span class="y-drop__lid"></span><span class="y-drop__slot"></span><span class="y-drop__flag"></span><span class="y-drop__post"></span></span>
      <span class="y-drop__text"><b>${esc(d.title || "Drop files in the mailbox")}</b><small>or <u>browse your files</u>${hint ? ` · ${esc(hint)}` : ""}</small></span>
    </label>
    <ul class="y-drop__list"></ul>
    <span class="y-drop__live" aria-live="polite"></span>`);
  const box = el.querySelector(".y-drop__box"), list = el.querySelector(".y-drop__list"), live = el.querySelector(".y-drop__live");
  const mailbox = el.querySelector(".y-drop__mailbox"), flag = el.querySelector(".y-drop__flag");
  let entries = [], depth = 0;

  function ok(f) {
    if (accept.length) {
      const name = f.name.toLowerCase(), type = (f.type || "").toLowerCase();
      const hit = accept.some((a) => (a.startsWith(".") ? name.endsWith(a) : a.endsWith("/*") ? type.startsWith(a.slice(0, -1)) : type === a));
      if (!hit) return "wrong type";
    }
    if (maxSize && f.size > maxSize) return `over ${human(maxSize)}`;
    return "";
  }
  function syncInput() {
    try { const dt = new DataTransfer(); entries.filter((e) => !e.error).forEach((e) => dt.items.add(e.file)); input.files = dt.files; } catch { /* old browsers: input keeps its own pick */ }
    fire(el, "dropzone:change", { files: entries.filter((e) => !e.error).map((e) => e.file) });
  }
  function row(e) {
    const li = document.createElement("li");
    li.className = `y-drop__file${e.error ? " is-error" : ""}`;
    const thumb = /^image\//.test(e.file.type) && !e.error ? `<img alt="" src="${URL.createObjectURL(e.file)}">` : kindIcon(e.file);
    li.innerHTML = `<span class="y-drop__icon" aria-hidden="true">${thumb}</span>
      <span class="y-drop__meta"><b>${esc(e.file.name)}</b><small>${e.error ? `returned to sender: ${esc(e.error)}` : `${human(e.file.size)}${upload ? " · in the mail" : " · ready"}`}</small>${upload && !e.error ? `<span class="y-drop__bar" role="progressbar" aria-label="Upload ${esc(e.file.name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></span>` : ""}</span>
      <button type="button" class="y-drop__rm" aria-label="Remove ${esc(e.file.name)}">✕</button>`;
    li.querySelector(".y-drop__rm").addEventListener("click", () => remove(e));
    e.li = li;
    return li;
  }
  function post() { // a letter flies into the slot, the flag pops up
    if (reduced()) { flag.classList.add("is-up"); return; }
    const letter = Object.assign(document.createElement("span"), { className: "y-drop__letter", textContent: "✉️" });
    mailbox.append(letter);
    gsap.timeline({ onComplete: () => letter.remove() })
      .fromTo(letter, { y: -46, x: -10, rotate: -25, opacity: 0, scale: 1.2 }, { y: -20, x: 0, rotate: 0, opacity: 1, scale: 1, duration: 0.25, ease: "power2.out" })
      .to(letter, { y: 2, scale: 0.4, opacity: 0, duration: 0.25, ease: "power2.in" })
      .add(() => { flag.classList.add("is-up"); sound.play("thud"); });
  }
  function add(fileList) {
    let files = [...fileList];
    if (!input.multiple) { entries.forEach((e) => e.li?.remove()); entries = []; files = files.slice(0, 1); }
    if (maxFiles) files = files.slice(0, Math.max(0, maxFiles - entries.filter((e) => !e.error).length));
    if (!files.length) { sound.play("bonk"); live.textContent = maxFiles ? `The mailbox is full (${maxFiles} files max).` : ""; return; }
    sound.play("swish");
    post();
    let good = 0, bad = 0;
    files.forEach((file) => {
      const e = { file, error: ok(file) };
      e.error ? bad++ : good++;
      entries.push(e);
      const li = row(e);
      list.append(li);
      if (!reduced()) gsap.fromTo(li, { y: -14, rotate: gsap.utils.random(-4, 4), opacity: 0 }, { y: 0, rotate: 0, opacity: 1, duration: 0.45, ease: "back.out(2)", clearProps: "transform,opacity" });
      if (!e.error && upload) send(e);
    });
    live.textContent = `${good} file${good === 1 ? "" : "s"} added${bad ? `, ${bad} returned to sender` : ""}.`;
    syncInput();
  }
  async function send(e) {
    const bar = e.li.querySelector(".y-drop__bar"), fill = bar?.querySelector("i"), small = e.li.querySelector("small");
    const progress = (p) => { const v = Math.round(Math.min(1, Math.max(0, p)) * 100); if (fill) fill.style.width = `${v}%`; bar?.setAttribute("aria-valuenow", v); };
    try {
      await upload(e.file, progress);
      progress(1);
      e.li.classList.add("is-done");
      small.textContent = `${human(e.file.size)} · delivered ✓`;
      sound.play("tick");
    } catch (err) {
      e.li.classList.add("is-error");
      small.textContent = `lost in the mail: ${err?.message || "upload failed"}`;
    }
  }
  function remove(e) {
    entries = entries.filter((x) => x !== e);
    sound.play("tear");
    const gone = () => { e.li.remove(); if (!entries.length) flag.classList.remove("is-up"); };
    if (reduced()) gone(); else gsap.to(e.li, { x: 40, rotate: 6, opacity: 0, duration: 0.25, ease: "power2.in", onComplete: gone });
    syncInput();
    input.focus();
  }

  input.addEventListener("change", () => { if (input.files?.length) add(input.files); });
  box.addEventListener("dragenter", (e) => { e.preventDefault(); depth++; box.classList.add("is-over"); });
  box.addEventListener("dragover", (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; });
  box.addEventListener("dragleave", () => { if (--depth <= 0) { depth = 0; box.classList.remove("is-over"); } });
  box.addEventListener("drop", (e) => { e.preventDefault(); depth = 0; box.classList.remove("is-over"); if (e.dataTransfer?.files?.length) add(e.dataTransfer.files); });

  el._drop = { el, add, clear: () => { entries.forEach((e) => e.li.remove()); entries = []; flag.classList.remove("is-up"); syncInput(); }, get files() { return entries.filter((e) => !e.error).map((e) => e.file); } };
  return el._drop;
}
function fakeUpload(file, progress) {
  return new Promise((res) => { let p = 0; const t = setInterval(() => { p += 0.08 + Math.random() * 0.18; progress(p); if (p >= 1) { clearInterval(t); res(); } }, 140); });
}

/* ============================================
   Data table — a ledger with sort, search and row select
   <div data-table [data-search] [data-select] data-label="Orders">
     <table><thead><tr><th>Name</th><th data-type="number">Total</th><th data-sort="false">Notes</th></tr></thead><tbody>…</tbody></table></div>
   ============================================ */
export function table(el) {
  if (el._table) return el._table;
  const tbl = el.querySelector("table");
  if (!tbl?.tHead || !tbl.tBodies[0]) return null;
  const d = el.dataset;
  const label = d.label || tbl.querySelector("caption")?.textContent || "Table";
  const body = tbl.tBodies[0], head = tbl.tHead.rows[0];
  const rows = [...body.rows];
  rows.forEach((r, i) => (r.dataset.i = i));
  el.classList.add("y-ledger");
  tbl.classList.add("y-ledger__table");
  const scroll = document.createElement("div");
  scroll.className = "y-ledger__scroll";
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", `${label} (scrolls sideways)`);
  tbl.replaceWith(scroll);
  scroll.append(tbl);
  const selectable = d.select !== undefined, searchable = d.search !== undefined;
  el.insertAdjacentHTML("afterbegin", `<div class="y-ledger__bar">${searchable ? `<input class="y-input y-ledger__search" type="search" placeholder="Search the ledger…" aria-label="Search ${esc(label)}">` : ""}<span class="y-ledger__count" aria-live="polite"></span></div>`);
  const count = el.querySelector(".y-ledger__count"), search = el.querySelector(".y-ledger__search");
  const cols = head.cells.length;
  let all = null;

  if (selectable) {
    const th = document.createElement("th");
    th.className = "y-ledger__check";
    th.innerHTML = `<input type="checkbox" class="y-ledger__box" aria-label="Select all rows">`;
    head.prepend(th);
    rows.forEach((r) => {
      const td = document.createElement("td");
      td.className = "y-ledger__check";
      td.innerHTML = `<input type="checkbox" class="y-ledger__box" aria-label="Select row: ${esc(r.cells[0]?.textContent.trim() || r.dataset.i)}">`;
      r.prepend(td);
    });
    all = th.querySelector("input");
  }
  const off = selectable ? 1 : 0;
  const empty = document.createElement("tr");
  empty.className = "y-ledger__empty";
  empty.innerHTML = `<td colspan="${cols + off}">Nothing in the books matches that. 📒</td>`;
  empty.hidden = true;
  body.append(empty);

  const visible = () => rows.filter((r) => !r.hidden);
  const selected = () => rows.filter((r) => r.classList.contains("is-sel"));
  function update() {
    const v = visible().length, s = selected().length;
    count.textContent = `${v === rows.length ? `${rows.length} rows` : `${v} of ${rows.length} rows`}${s ? ` · ${s} selected` : ""}`;
    if (all) {
      const vs = visible().filter((r) => r.classList.contains("is-sel")).length;
      all.checked = v > 0 && vs === v;
      all.indeterminate = vs > 0 && vs < v;
    }
    empty.hidden = v > 0;
  }
  function pick(r, on) {
    r.classList.toggle("is-sel", on);
    r.querySelector(".y-ledger__box").checked = on;
    r.setAttribute("aria-selected", String(on));
  }

  // sorting
  const num = (s) => { const x = parseFloat(String(s).replace(/[^\d.-]/g, "")); return Number.isNaN(x) ? null : x; };
  const cellText = (r, c) => (r.cells[c + off]?.dataset.value ?? r.cells[c + off]?.textContent ?? "").trim();
  const sortState = { col: -1, dir: "none" };
  [...head.cells].slice(off).forEach((th, c) => {
    if (th.dataset.sort === "false") return;
    const isNum = th.dataset.type === "number" || (th.dataset.type !== "text" && rows.every((r) => num(cellText(r, c)) !== null));
    th.setAttribute("aria-sort", "none");
    th.innerHTML = `<button type="button" class="y-ledger__sort">${th.innerHTML}<span class="y-ledger__arrow" aria-hidden="true"></span></button>`;
    if (isNum) th.classList.add("is-num");
    rows.forEach((r) => { if (isNum) r.cells[c + off]?.classList.add("is-num"); });
    th.querySelector("button").addEventListener("click", () => {
      const dir = sortState.col !== c ? "ascending" : sortState.dir === "ascending" ? "descending" : sortState.dir === "descending" ? "none" : "ascending";
      sortState.col = c;
      sortState.dir = dir;
      [...head.cells].forEach((h) => h.hasAttribute("aria-sort") && h.setAttribute("aria-sort", "none"));
      th.setAttribute("aria-sort", dir);
      const before = new Map(rows.map((r) => [r, r.getBoundingClientRect().top]));
      const sorted = [...rows].sort((a, b) => {
        if (dir === "none") return a.dataset.i - b.dataset.i;
        const x = cellText(a, c), y = cellText(b, c);
        const cmp = isNum ? num(x) - num(y) : x.localeCompare(y, undefined, { numeric: true, sensitivity: "base" });
        return dir === "ascending" ? cmp : -cmp;
      });
      sorted.forEach((r) => body.insertBefore(r, empty));
      sound.play("flip");
      if (!reduced()) {
        rows.forEach((r) => { if (r.hidden) return; const dy = before.get(r) - r.getBoundingClientRect().top; if (dy) gsap.fromTo(r, { y: dy }, { y: 0, duration: 0.45, ease: "power3.out", clearProps: "transform" }); });
        gsap.fromTo(th.querySelector(".y-ledger__arrow"), { scale: 2.2, rotate: -25, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.4, ease: "back.out(3)" });
      }
      fire(el, "table:sort", { column: c, dir });
    });
  });

  // search
  search?.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    rows.forEach((r) => (r.hidden = !!q && !r.textContent.toLowerCase().includes(q)));
    update();
  });

  // select
  if (selectable) {
    body.addEventListener("change", (e) => {
      const box = e.target.closest(".y-ledger__box");
      if (!box) return;
      pick(box.closest("tr"), box.checked);
      sound.play("tick");
      update();
      fire(el, "table:select", { rows: selected() });
    });
    all.addEventListener("change", () => {
      visible().forEach((r) => pick(r, all.checked));
      sound.play("tick");
      update();
      fire(el, "table:select", { rows: selected() });
    });
  }
  update();
  el._table = { el, get selected() { return selected(); }, get rows() { return rows; } };
  return el._table;
}

/* ---------- auto-init ---------- */
export function coreInit(root = document) {
  $$("[data-arcade]", root).forEach(arcade);
  $$("[data-menu]", root).forEach(menu);
  $$("[data-popover]", root).forEach(popover);
  $$("[data-otp]", root).forEach((el) => otp(el));
  $$("[data-stepper]", root).forEach(stepper);
  $$(".y-alert", root).forEach(alertBox);
  $$("[data-skeleton]", root).forEach(skeleton);
  $$("[data-pagination]", root).forEach((el) => pagination(el));
  $$("[data-dropzone]", root).forEach((el) => dropzone(el));
  $$("[data-table]", root).forEach(table);
  // demo helpers
  $$("[data-skeleton-toggle]", root).forEach((b) => b.addEventListener("click", () => {
    const s = skeleton(document.querySelector(b.dataset.skeletonToggle));
    if (s.busy) s.done(); else s.loading();
    b.textContent = s.busy ? "Finish loading" : "Load again";
  }));
  $$("[data-alert-demo]", root).forEach((b) => b.addEventListener("click", () => {
    const [tone, title, text] = b.dataset.alertDemo.split("|");
    createAlert({ tone, title, text, into: b.dataset.into, timeout: 6000 });
  }));
}
