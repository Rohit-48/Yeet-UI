/* ============================================
   Vending Select — a <select> that works like a vending machine.
   Open it, browse the glass, punch a code (B2) and the snack drops in the tray.

   <div data-vending data-cols="3" data-label="Snack">
     <select name="snack">
       <option value="">Pick a snack</option>
       <option value="chips" data-emoji="🍟" data-price="$1.50">Chips</option>
       <option value="gum" data-emoji="🍬" disabled>Gum</option>      ← sold out
     </select>
   </div>

   data-search   type to filter (editable combobox)
   Events: "vending:change" { value, label, code, emoji } on the wrapper,
           plus a native "change" on the <select>, so plain forms just work.
   ============================================ */
import gsap from "gsap";
import { sound } from "./sound.js";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const ROWS = "ABCDEFGHIJKLMNOP";
let uid = 0;

export function vending(el, opts = {}) {
  if (el._vend) return el._vend;
  const select = el.querySelector("select");
  if (!select) return null;
  const d = el.dataset;
  const cols = Math.max(1, Number(opts.cols || d.cols || 3));
  const searchable = opts.search ?? d.search !== undefined;
  const id = `yv${++uid}`;
  const blank = [...select.options].find((o) => o.value === "");
  const placeholder = opts.placeholder || d.placeholder || blank?.textContent.trim() || "Make a selection";
  const items = [...select.options].filter((o) => o.value !== "").map((o, i) => ({
    i, value: o.value, label: o.textContent.trim(), emoji: o.dataset.emoji || "📦",
    price: o.dataset.price || "", sold: o.disabled,
    code: ROWS[Math.floor(i / cols) % ROWS.length] + ((i % cols) + 1),
  }));

  el.classList.add("y-vend");
  select.classList.add("y-vend__native");
  select.tabIndex = -1;
  select.setAttribute("aria-hidden", "true");

  el.insertAdjacentHTML("beforeend", `
    <div class="y-vend__control">
      <span class="y-vend__code" aria-hidden="true">--</span>
      <input class="y-input y-vend__input" id="${id}-in" role="combobox" autocomplete="off" spellcheck="false"
        aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}-list" aria-autocomplete="${searchable ? "list" : "none"}"
        placeholder="${esc(placeholder)}" ${searchable ? "" : "readonly"}>
      <button type="button" class="y-vend__coin" tabindex="-1" aria-hidden="true"><span></span></button>
    </div>
    <div class="y-vend__pop" hidden>
      <div class="y-vend__machine">
        <div class="y-vend__top"><b>YEET-O-MAT</b><span class="y-vend__lcd" aria-hidden="true">READY</span></div>
        <div class="y-vend__glass">
          <div class="y-vend__grid" role="listbox" id="${id}-list" style="--cols:${cols}">
            ${items.map((it) => `
            <div class="y-vend__slot" role="option" id="${id}-${it.i}" data-i="${it.i}" aria-selected="false"${it.sold ? ' aria-disabled="true"' : ""}>
              <span class="y-vend__item" aria-hidden="true">${esc(it.emoji)}</span>
              <span class="y-vend__coil" aria-hidden="true"></span>
              <span class="y-vend__tag"><b>${it.code}</b> ${esc(it.label)}${it.price ? `<i>${esc(it.price)}</i>` : ""}</span>
              ${it.sold ? '<span class="y-vend__sold">sold out</span>' : ""}
            </div>`).join("")}
          </div>
          <p class="y-vend__empty" hidden>Nothing in here. Try another word.</p>
        </div>
        <div class="y-vend__tray" aria-hidden="true"><span class="y-vend__flap">push</span></div>
      </div>
    </div>`);

  const $ = (s) => el.querySelector(s);
  const input = $(".y-vend__input"), pop = $(".y-vend__pop"), machine = $(".y-vend__machine");
  const grid = $(".y-vend__grid"), lcd = $(".y-vend__lcd"), codeEl = $(".y-vend__code");
  const tray = $(".y-vend__tray"), empty = $(".y-vend__empty"), coin = $(".y-vend__coin");
  const slots = [...grid.children];
  const control = $(".y-vend__control");
  // top layer (popover) so no overflow:hidden parent can clip the machine
  const canPop = typeof pop.showPopover === "function";
  if (canPop) pop.setAttribute("popover", "manual");

  // accessible name: <label for="select-id">, data-label, or the placeholder
  const lab = select.id && document.querySelector(`label[for="${CSS.escape(select.id)}"]`);
  if (lab) { lab.htmlFor = input.id; grid.setAttribute("aria-labelledby", lab.id || (lab.id = `${id}-lab`)); }
  else { const name = opts.label || d.label || placeholder; input.setAttribute("aria-label", name); grid.setAttribute("aria-label", name); }
  if (select.disabled) { input.disabled = true; el.classList.add("is-disabled"); }

  let active = -1, selected = -1, busy = false, buf = "", bufT = 0, opened = false;
  const isOpen = () => opened;
  const shown = () => slots.filter((s) => !s.hidden).map((s) => Number(s.dataset.i));
  const lcdFor = (it) => (it.sold ? `${it.code} SOLD OUT` : `${it.code} ${it.price || "FREE"}`);

  function setActive(i) {
    active = i;
    slots.forEach((s) => s.classList.toggle("is-active", Number(s.dataset.i) === i));
    if (i < 0) { input.removeAttribute("aria-activedescendant"); lcd.textContent = "READY"; return; }
    input.setAttribute("aria-activedescendant", `${id}-${i}`);
    lcd.textContent = lcdFor(items[i]);
    if (isOpen()) { // scroll the glass only, never the page
      const glass = grid.parentElement, b = glass.getBoundingClientRect(), r = slots[i].getBoundingClientRect();
      if (r.top < b.top) glass.scrollTop += r.top - b.top - 6;
      else if (r.bottom > b.bottom) glass.scrollTop += r.bottom - b.bottom + 6;
    }
  }

  function show(i) { // reflect the selection in the closed control
    const it = items[i];
    input.value = it ? it.label : "";
    codeEl.textContent = it ? it.code : "--";
    el.classList.toggle("has-value", !!it);
  }

  function onOutside(e) { if (!el.contains(e.target)) close(); }

  function place() {
    if (!canPop || !opened) return;
    const r = control.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    const below = innerHeight - r.bottom, up = below < h + 16 && r.top > below;
    pop.style.left = `${Math.max(8, Math.min(r.left, innerWidth - w - 8))}px`;
    pop.style.top = `${up ? r.top - h - 12 : r.bottom + 12}px`;
    pop.classList.toggle("is-up", up);
  }

  function open() {
    if (isOpen() || input.disabled) return;
    opened = true;
    pop.hidden = false;
    if (canPop) { pop.showPopover(); place(); addEventListener("scroll", place, { capture: true, passive: true }); addEventListener("resize", place); }
    input.setAttribute("aria-expanded", "true");
    el.classList.add("is-open");
    const list = shown();
    setActive(selected >= 0 && list.includes(selected) ? selected : list.find((i) => !items[i].sold) ?? list[0] ?? -1);
    document.addEventListener("pointerdown", onOutside, true);
    sound.play("flip");
    if (reduced()) return;
    gsap.fromTo(machine, { y: pop.classList.contains("is-up") ? 14 : -14, scaleY: 0.86, opacity: 0, transformOrigin: pop.classList.contains("is-up") ? "50% 100%" : "50% 0%" }, { y: 0, scaleY: 1, opacity: 1, duration: 0.42, ease: "back.out(2)" });
    gsap.fromTo(grid.querySelectorAll(".y-vend__item"), { y: -16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: "back.out(3)", stagger: 0.025, delay: 0.08, clearProps: "transform,opacity" });
  }

  function close() {
    if (!isOpen()) return;
    opened = false;
    if (canPop) { pop.hidePopover(); removeEventListener("scroll", place, { capture: true }); removeEventListener("resize", place); }
    pop.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    el.classList.remove("is-open");
    document.removeEventListener("pointerdown", onOutside, true);
    if (searchable) { filter(""); show(selected); }
  }

  function filter(q) {
    q = q.trim().toLowerCase();
    slots.forEach((s, i) => { const it = items[i]; s.hidden = !!q && !it.label.toLowerCase().includes(q) && it.code.toLowerCase() !== q; });
    const list = shown();
    empty.hidden = list.length > 0;
    setActive(list.find((i) => !items[i].sold) ?? list[0] ?? -1);
  }

  function move(step, abs) {
    const list = shown();
    if (!list.length) return;
    let p = list.indexOf(active);
    p = abs != null ? abs : p < 0 ? 0 : Math.min(list.length - 1, Math.max(0, p + step));
    setActive(list[(p + list.length) % list.length]);
    sound.play("tick");
  }

  function commit(i, silent) {
    selected = i;
    slots.forEach((s) => s.setAttribute("aria-selected", String(Number(s.dataset.i) === i)));
    const it = items[i];
    select.value = it ? it.value : "";
    show(i);
    if (silent) return;
    select.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new CustomEvent("vending:change", { bubbles: true, detail: it ? { value: it.value, label: it.label, code: it.code, emoji: it.emoji } : { value: "" } }));
  }

  function landed() {
    busy = false;
    close();
    sound.play("pop");
    if (!reduced()) gsap.fromTo([codeEl, input], { scale: 0.9 }, { scale: 1, duration: 0.5, ease: "elastic.out(1.2, .4)", clearProps: "scale" });
  }

  function pick(i) {
    if (busy || i < 0) return;
    const it = items[i], slot = slots[i];
    if (it.sold) {
      lcd.textContent = `${it.code} SOLD OUT`;
      sound.play("bonk");
      if (!reduced()) gsap.fromTo(slot, { x: -5 }, { x: 0, duration: 0.4, ease: "elastic.out(1.4, .25)", clearProps: "x" });
      return;
    }
    commit(i);
    if (reduced()) { lcd.textContent = "ENJOY ✦"; sound.play("thud"); return landed(); }

    // the coil turns, the snack tips off the shelf and drops into the tray
    busy = true;
    const item = slot.querySelector(".y-vend__item"), coil = slot.querySelector(".y-vend__coil");
    const m = machine.getBoundingClientRect(), a = item.getBoundingClientRect(), t = tray.getBoundingClientRect();
    const fly = Object.assign(document.createElement("span"), { className: "y-vend__fly", textContent: it.emoji });
    fly.style.left = `${a.left - m.left}px`;
    fly.style.top = `${a.top - m.top}px`;
    machine.append(fly);
    item.style.visibility = "hidden";
    const dx = t.left + t.width / 2 - (a.left + a.width / 2);
    const dy = t.top + t.height / 2 - (a.top + a.height / 2);
    lcd.textContent = `${it.code} VENDING`;
    gsap.timeline({ onComplete: () => { fly.remove(); item.style.visibility = ""; landed(); } })
      .to(coil, { backgroundPositionX: "+=28px", duration: 0.5, ease: "power1.inOut" })
      .to(fly, { y: 4, rotate: 18, duration: 0.5, ease: "power1.in" }, 0)
      .to(fly, { x: dx, y: dy, rotate: gsap.utils.random(-220, 220), duration: 0.42, ease: "power2.in" })
      .add(() => { sound.play("thud"); lcd.textContent = "ENJOY ✦"; gsap.fromTo(tray, { y: 0 }, { y: 4, duration: 0.07, yoyo: true, repeat: 1 }); })
      .to(fly, { y: dy - 12, duration: 0.12, yoyo: true, repeat: 1, ease: "power1.out" })
      .to({}, { duration: 0.3 });
  }

  // typeahead for the read-only version: a code ("b2") or the start of a name
  function typeahead(ch) {
    clearTimeout(bufT);
    buf += ch.toLowerCase();
    bufT = setTimeout(() => (buf = ""), 700);
    const hit = items.find((it) => it.code.toLowerCase() === buf) || items.find((it) => it.label.toLowerCase().startsWith(buf))
      || (buf.length > 1 && items.find((it) => it.label.toLowerCase().startsWith(ch.toLowerCase())));
    if (hit) { if (!isOpen()) open(); setActive(hit.i); }
  }

  input.addEventListener("keydown", (e) => {
    if (busy) { if (e.key !== "Tab") e.preventDefault(); return; }
    const k = e.key;
    if (k === "Tab") return close();
    if (k === "Escape") { if (isOpen()) { e.preventDefault(); close(); } return; }
    if (!isOpen()) {
      if (k === "ArrowDown" || k === "ArrowUp" || k === "Enter" || (k === " " && !searchable)) { e.preventDefault(); open(); }
      else if (!searchable && k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); typeahead(k); }
      return;
    }
    if (k === "ArrowDown") { e.preventDefault(); move(cols); }
    else if (k === "ArrowUp") { e.preventDefault(); move(-cols); }
    else if (!searchable && k === "ArrowRight") { e.preventDefault(); move(1); }
    else if (!searchable && k === "ArrowLeft") { e.preventDefault(); move(-1); }
    else if (!searchable && k === "Home") { e.preventDefault(); move(0, 0); }
    else if (!searchable && k === "End") { e.preventDefault(); move(0, shown().length - 1); }
    else if (k === "Enter" || (k === " " && !searchable)) { e.preventDefault(); pick(active); }
    else if (!searchable && k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); typeahead(k); }
  });
  input.addEventListener("input", () => { if (!searchable) return; open(); filter(input.value); });
  input.addEventListener("click", () => { if (!searchable && isOpen()) close(); else open(); });
  coin.addEventListener("click", () => { if (isOpen()) close(); else { open(); input.focus(); } });
  el.addEventListener("focusout", (e) => { if (!busy && !el.contains(e.relatedTarget)) close(); });
  grid.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus on the input
  grid.addEventListener("pointermove", (e) => { const s = e.target.closest(".y-vend__slot"); if (s && Number(s.dataset.i) !== active && !busy) setActive(Number(s.dataset.i)); });
  grid.addEventListener("click", (e) => { const s = e.target.closest(".y-vend__slot"); if (s) pick(Number(s.dataset.i)); });
  select.form?.addEventListener("reset", () => setTimeout(() => commit(items.findIndex((it) => it.value === select.value), true)));

  commit(items.findIndex((it) => it.value === select.value && select.value !== ""), true);

  el._vend = {
    el, open, close,
    set(value) { const i = items.findIndex((it) => it.value === String(value)); commit(i); },
    clear() { commit(-1); },
    get value() { return select.value; },
    get item() { const it = items[selected]; return it ? { value: it.value, label: it.label, code: it.code, emoji: it.emoji } : null; },
  };
  return el._vend;
}
