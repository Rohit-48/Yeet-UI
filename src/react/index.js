"use client";
/* yeet-ui for React
   ------------------------------------------------------------
   Thin React components over the plain-JS core, so there is one source of truth for behaviour.

   How it works: each component renders the same HTML the plain-JS library documents, once, into a
   host element React never diffs again. The plain-JS code then takes that markup over (it adds
   panels, clones items, animates). Rich content (tab panels, accordion answers, popover bodies,
   alert text) is rendered by React through portals into slots inside that markup, so it stays
   fully React: state, hooks and context all work.

   SSR / Next.js: the markup renders on the server. The core touches `window` when it loads,
   so it is imported only in the browser, inside an effect.

   Markup is built from the props of the first render. To rebuild a component from new
   structural props (new options, new rows), change its `key`. Controlled values
   (value, page) stay in sync without a rebuild.

   import "yeet-ui/styles.css";
   import { VendingSelect, toast } from "yeet-ui/react";
*/
import { createElement as h, Fragment, forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

/* ---------- plumbing ---------- */
let corePromise;
/** Loads the plain-JS core once, in the browser only. Resolves to the `yeet` object. */
export const loadYeet = () => (corePromise ||= import("../components.js").then((m) => m.yeet));

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const attr = (name, v) => (v === undefined || v === null || v === false ? "" : v === true ? ` ${name}` : ` ${name}="${esc(v)}"`);
const cx = (...c) => c.filter(Boolean).join(" ");
const tones = { lime: "var(--y-lime)", pink: "var(--y-pink)", blue: "var(--y-blue)", yellow: "var(--y-yellow)", mint: "var(--y-mint)", orange: "var(--y-orange)", purple: "var(--y-purple)" };
const color = (c) => (c ? tones[c] || c : undefined);

/**
 * Build a React component around a plain-JS yeet component.
 *  markup(props)          → HTML string rendered once into the host
 *  mount(yeet, host, p)   → sets the component up and returns its API (exposed through `ref`)
 *  events                 → { onProp: "custom:event" }; every handler gets (detail, event)
 *  sync(api, props)       → keeps controlled props in step after every render
 *  slots(host, props)     → [element, reactNode] pairs rendered through portals after mount
 */
function yeetComponent(displayName, { markup, mount, events = {}, sync, slots, hostClass }) {
  const C = forwardRef(function YeetComponent(props, ref) {
    const { className, style } = props;
    const host = useRef(null);
    const latest = useRef(props);
    latest.current = props;
    const [api, setApi] = useState(null);
    const html = useMemo(() => ({ __html: markup(props) }), []); // first render only: see header

    useImperativeHandle(ref, () => api, [api]);

    useEffect(() => {
      const el = host.current;
      let alive = true;
      const offs = Object.entries(events).map(([prop, type]) => {
        const fn = (e) => latest.current[prop]?.(e.detail ?? e, e);
        el.addEventListener(type, fn);
        return () => el.removeEventListener(type, fn);
      });
      loadYeet().then((yeet) => {
        if (!alive) return;
        setApi(mount(yeet, el, latest.current) ?? { el });
      });
      return () => { alive = false; offs.forEach((off) => off()); };
    }, []);

    useIsoLayoutEffect(() => { if (api && sync) sync(api, props); });

    const portals = api && slots ? slots(host.current, props).filter(([target, node]) => target && node != null).map(([target, node], i) => createPortal(node, target, i)) : null;
    // the host can't have React children (it uses dangerouslySetInnerHTML), so portals render beside it
    return h(Fragment, null,
      h("div", { ref: host, className: cx("y-react", hostClass, className), style, "data-yeet": displayName, suppressHydrationWarning: true, dangerouslySetInnerHTML: html }),
      portals);
  });
  C.displayName = displayName;
  return C;
}

/* ---------- pure-CSS components (React owns everything) ---------- */

/** <Button variant="pink" size="sm">Ship it</Button>. Variants: pink, blue, ink, ghost. */
export const Button = forwardRef(function Button({ variant, size, className, ...rest }, ref) {
  return h("button", { ref, type: "button", ...rest, className: cx("y-btn", variant && `y-btn--${variant}`, size && `y-btn--${size}`, className) });
});

/** <Toggle checked={on} onChange={(e) => setOn(e.target.checked)}>Notifications</Toggle> */
export const Toggle = forwardRef(function Toggle({ children, className, style, ...input }, ref) {
  return h("label", { className: cx("y-toggle", className), style },
    h("input", { ref, type: "checkbox", ...input }),
    h("span", { className: "y-toggle__track" }, h("span", { className: "y-toggle__thumb" })),
    children);
});

/* ---------- Vending Select ---------- */
/**
 * <VendingSelect label="Pick a snack" value={v} onChange={({ value }) => setV(value)}
 *   options={[{ value: "chips", label: "Chips", emoji: "🍟", price: "$1.50" }, { value: "gum", label: "Gum", disabled: true }]} />
 * Props: options, value | defaultValue, placeholder, cols, search, label, name, id, onChange({ value, label, code, emoji }).
 */
export const VendingSelect = yeetComponent("VendingSelect", {
  markup: (p) => `<div data-vending${attr("data-cols", p.cols)}${attr("data-search", p.search)}${attr("data-label", p.label)}${attr("data-placeholder", p.placeholder)}>
    <select${attr("id", p.id)}${attr("name", p.name)}${attr("aria-label", p.label)}>
      <option value="">${esc(p.placeholder ?? "Choose…")}</option>
      ${(p.options || []).map((o) => `<option value="${esc(o.value)}"${attr("data-emoji", o.emoji)}${attr("data-price", o.price)}${attr("disabled", o.disabled)}${String(p.value ?? p.defaultValue ?? "") === String(o.value) ? " selected" : ""}>${esc(o.label ?? o.value)}</option>`).join("")}
    </select></div>`,
  mount: (y, host) => y.vending(host.querySelector("[data-vending]")),
  events: { onChange: "vending:change" },
  sync: (api, p) => { if (p.value !== undefined && api.value !== String(p.value ?? "")) (p.value === "" || p.value === null ? api.clear() : api.set(p.value)); },
});

/* ---------- Radio Group (arcade buttons) ---------- */
/**
 * <RadioGroup legend="Difficulty" name="level" value={lvl} onChange={({ value }) => setLvl(value)}
 *   options={[{ value: "chill", label: "Chill", color: "mint" }, …]} />
 */
export const RadioGroup = yeetComponent("RadioGroup", {
  markup: (p) => `<fieldset class="y-arcade" data-arcade>${p.legend ? `<legend>${esc(p.legend)}</legend>` : ""}
    ${(p.options || []).map((o) => `<label class="y-arcade__btn"${o.color ? ` style="--c:${esc(color(o.color))}"` : ""}><input type="radio" name="${esc(p.name || "yeet-radio")}" value="${esc(o.value)}"${attr("disabled", o.disabled)}${String(p.value ?? p.defaultValue) === String(o.value) ? " checked" : ""}><span class="y-arcade__cap"></span><span class="y-arcade__label">${esc(o.label ?? o.value)}</span></label>`).join("")}
    </fieldset>`,
  mount: (y, host) => { const el = host.querySelector("[data-arcade]"); y.arcade(el); return { el, get value() { return el.querySelector("input:checked")?.value ?? ""; } }; },
  events: { onChange: "arcade:change" },
  sync: (api, p) => { if (p.value !== undefined) api.el.querySelectorAll("input").forEach((i) => (i.checked = i.value === String(p.value))); },
});

/* ---------- Dropdown Menu ---------- */
/**
 * <DropdownMenu label="Project ▾" onSelect={({ value, checked }) => …}
 *   items={[{ value: "rename", label: "Rename", icon: "✏️", kbd: "R" }, "separator", { value: "delete", label: "Delete", danger: true }]} />
 * Checkable items: { value, label, checked: true | false }.
 */
export const DropdownMenu = yeetComponent("DropdownMenu", {
  markup: (p) => `<div data-menu><button type="button" class="${esc(cx("y-btn", p.variant && `y-btn--${p.variant}`, p.size && `y-btn--${p.size}`))}" data-menu-trigger>${esc(p.label ?? "Menu")}</button>
    <div class="y-menu">${(p.items || []).map((it) => it === "separator" || it === "-" ? "<hr>"
      : `<button type="button" data-value="${esc(it.value)}"${it.disabled ? ' aria-disabled="true"' : ""}${it.danger ? ' class="is-danger"' : ""}${it.checked !== undefined ? ` role="menuitemcheckbox" aria-checked="${!!it.checked}"` : ""}>${it.icon ? `<span aria-hidden="true">${esc(it.icon)}</span> ` : ""}${esc(it.label ?? it.value)}${it.kbd ? ` <kbd>${esc(it.kbd)}</kbd>` : ""}</button>`).join("")}</div></div>`,
  mount: (y, host) => y.menu(host.querySelector("[data-menu]")),
  events: { onSelect: "menu:select" },
});

/* ---------- Popover (sticky note) ---------- */
/**
 * <Popover trigger="What's this?" title="Free shipping 🚚" tone="pink">
 *   <p>Orders over $40 ship free.</p>
 *   <button data-popover-close>Got it</button>
 * </Popover>
 * Content is real React. Tones: pink, mint (default yellow note).
 */
export const Popover = yeetComponent("Popover", {
  markup: (p) => `<div data-popover><button type="button" class="${esc(cx("y-btn", p.variant && `y-btn--${p.variant}`, `y-btn--${p.size || "sm"}`))}" data-popover-trigger>${esc(p.trigger ?? "Open")}</button>
    <div class="${esc(cx("y-popover", p.tone && `y-popover--${p.tone}`))}" aria-label="${esc(p.ariaLabel || p.title || p.trigger || "Popover")}">${p.title ? `<h4>${esc(p.title)}</h4>` : ""}<div class="y-react__slot"></div></div></div>`,
  mount: (y, host) => y.popover(host.querySelector("[data-popover]")),
  slots: (host, p) => [[host.querySelector(".y-popover .y-react__slot"), p.children]],
});

/* ---------- OTP Input (safe dial) ---------- */
/**
 * <OtpInput length={6} name="code" label="Login code" onComplete={({ value }) => verify(value)} />
 * check={(code) => code === "424242"} shakes and clears wrong codes; type="alnum" allows letters.
 */
export const OtpInput = yeetComponent("OtpInput", {
  markup: (p) => `<div data-otp${attr("data-length", p.length ?? 6)}${attr("data-type", p.type)}${attr("data-label", p.label)}><input${attr("name", p.name)}></div>`,
  mount: (y, host, p) => y.otp(host.querySelector("[data-otp]"), p.check ? { check: (v) => latestCheck(host)(v) } : {}),
  events: { onChange: "otp:change", onComplete: "otp:complete" },
  sync: (api, p) => { api.el._reactCheck = p.check; },
});
const latestCheck = (host) => (v) => host.querySelector("[data-otp]")._reactCheck?.(v);

/* ---------- Pagination ---------- */
/** <Pagination total={12} page={page} onChange={({ page }) => setPage(page)} /> */
export const Pagination = yeetComponent("Pagination", {
  markup: (p) => `<nav data-pagination data-total="${esc(p.total ?? 1)}" data-page="${esc(p.page ?? p.defaultPage ?? 1)}"${attr("data-siblings", p.siblings)}${attr("data-href", p.href)} aria-label="${esc(p.ariaLabel || "Pages")}"></nav>`,
  mount: (y, host) => y.pagination(host.querySelector("[data-pagination]")),
  events: { onChange: "pagination:change" },
  sync: (api, p) => {
    if (p.total !== undefined && api._total !== p.total) { api._total = p.total; api.total = p.total; }
    if (p.page !== undefined && api.page !== p.page) api.go(p.page, "react");
  },
});

/* ---------- File Upload (mailbox) ---------- */
/**
 * <FileUpload accept="image/*,.pdf" maxSize="5MB" multiple name="attachments" onChange={({ files }) => …} />
 * The inner <input type="file"> stays in sync, so it submits with a normal <form>.
 */
export const FileUpload = yeetComponent("FileUpload", {
  markup: (p) => `<div data-dropzone${attr("data-accept", p.accept)}${attr("data-max-size", p.maxSize)}${attr("data-max-files", p.maxFiles)}${attr("data-multiple", p.multiple)}${attr("data-simulate", p.simulate)}${attr("data-title", p.title)}><input type="file"${attr("name", p.name)}></div>`,
  mount: (y, host) => y.dropzone(host.querySelector("[data-dropzone]")),
  events: { onChange: "dropzone:change" },
});

/* ---------- Data Table (ledger) ---------- */
/**
 * <DataTable label="Orders" search select
 *   columns={[{ key: "id", label: "Order" }, { key: "total", label: "Total", type: "number" }, { key: "note", label: "Note", sortable: false }]}
 *   rows={[{ id: "#1042", total: 128 }]} onSelect={({ rows }) => …} />
 * Cells are text. Number columns sort by value; pass { value, label } for a display label.
 */
export const DataTable = yeetComponent("DataTable", {
  markup: (p) => {
    const cols = p.columns || [];
    const cell = (v) => (v && typeof v === "object" ? `<td data-value="${esc(v.value)}">${esc(v.label ?? v.value)}</td>` : `<td>${esc(v)}</td>`);
    return `<div data-table${attr("data-search", p.search)}${attr("data-select", p.select)}${attr("data-label", p.label)}><table>
      <thead><tr>${cols.map((c) => `<th${attr("data-type", c.type)}${c.sortable === false ? ' data-sort="false"' : ""}>${esc(c.label ?? c.key)}</th>`).join("")}</tr></thead>
      <tbody>${(p.rows || []).map((r) => `<tr>${cols.map((c) => cell(r[c.key])).join("")}</tr>`).join("")}</tbody></table></div>`;
  },
  mount: (y, host) => y.table(host.querySelector("[data-table]")),
  events: { onSelect: "table:select", onSort: "table:sort" },
});

/* ---------- Marquee ---------- */
/** <Marquee items={["limited drop ⚡", "free shipping ⚡"]} bg="lime" reverse speed={18} /> */
export const Marquee = yeetComponent("Marquee", {
  markup: (p) => `<div class="y-marquee" data-marquee${attr("data-reverse", p.reverse)}${attr("data-speed", p.speed)}${p.bg || p.fg ? ` style="${p.bg ? `--bg:${esc(color(p.bg))};` : ""}${p.fg ? `--fg:${esc(color(p.fg))}` : ""}"` : ""}>
    <div class="y-marquee__track">${(p.items || []).map((t) => `<span class="y-marquee__item">${esc(t)}</span>`).join("")}</div></div>`,
  mount: (y, host) => { const el = host.querySelector("[data-marquee]"); y.marquee(el); return { el }; },
});

/* ---------- Tabs ---------- */
/**
 * <Tabs items={[{ label: "For you", content: <Feed /> }, { label: "Trending 🔥", content: <Trending /> }]} defaultIndex={0} />
 */
export const Tabs = yeetComponent("Tabs", {
  markup: (p) => {
    const items = p.items || [], on = p.defaultIndex ?? 0;
    return `<div class="${esc(cx("y-tabs", p.vertical && "y-tabs--vertical"))}" data-tabs><div class="y-tabs__list" role="tablist"><span class="y-tabs__pill"></span>
      ${items.map((it, i) => `<button type="button" class="y-tabs__tab" role="tab" aria-selected="${i === on}">${esc(it.label)}</button>`).join("")}</div>
      ${items.map((_, i) => `<div class="y-tabs__panel" role="tabpanel"${i === on ? "" : " hidden"}></div>`).join("")}</div>`;
  },
  mount: (y, host) => { const el = host.querySelector("[data-tabs]"); y.tabs(el); return { el }; },
  slots: (host, p) => [...host.querySelectorAll(".y-tabs__panel")].map((panel, i) => [panel, p.items?.[i]?.content]),
});

/* ---------- Accordion ---------- */
/** <Accordion items={[{ title: "Is it free?", content: <p>Yep.</p> }]} /> */
export const Accordion = yeetComponent("Accordion", {
  markup: (p) => `<div class="y-accordion" data-accordion>${(p.items || []).map((it) => `<div class="y-accordion__item"><button type="button" class="y-accordion__trigger" aria-expanded="false">${esc(it.title)} <span class="y-accordion__icon">+</span></button><div class="y-accordion__panel"><div class="y-accordion__inner"></div></div></div>`).join("")}</div>`,
  mount: (y, host) => { const el = host.querySelector("[data-accordion]"); y.accordion(el); return { el }; },
  slots: (host, p) => [...host.querySelectorAll(".y-accordion__inner")].map((inner, i) => [inner, p.items?.[i]?.content]),
});

/* ---------- Alert ---------- */
/**
 * <Alert tone="warning" title="Maintenance tonight" onClose={() => …}>Uploads pause from 2 to 3 am UTC.</Alert>
 * Tones: info (default), success, warning, error. dismissible={false} hides the ✕.
 */
const ALERT_ICON = { info: "💡", success: "✅", warning: "🚧", error: "🚨" };
export const Alert = yeetComponent("Alert", {
  markup: (p) => {
    const tone = p.tone || "info";
    return `<div class="${esc(cx("y-alert", tone !== "info" && `y-alert--${tone}`))}" role="${tone === "error" || tone === "warning" ? "alert" : "status"}"><span class="y-alert__icon" aria-hidden="true">${esc(p.icon ?? ALERT_ICON[tone])}</span><div class="y-alert__body">${p.title ? `<b>${esc(p.title)}</b>` : ""}<div class="y-react__slot"></div></div>${p.dismissible === false ? "" : `<button type="button" class="y-alert__x" aria-label="Dismiss">✕</button>`}</div>`;
  },
  mount: (y, host) => { const el = host.querySelector(".y-alert"); y.alertBox(el); return { el, dismiss: () => y.dismissAlert(el) }; },
  events: { onClose: "alert:close" },
  slots: (host, p) => [[host.querySelector(".y-alert .y-react__slot"), p.children]],
});

/* ---------- imperative helpers ---------- */
/** toast("Saved!", { emoji: "✅", bg: "var(--y-lime)" }). Safe to call during SSR (does nothing). */
export const toast = (message, opts) => (typeof window === "undefined" ? Promise.resolve() : loadYeet().then((y) => y.toast(message, opts)));
/** alert({ tone, title, text, into, timeout }) creates a dismissible alert outside React. */
export const alert = (opts) => (typeof window === "undefined" ? Promise.resolve() : loadYeet().then((y) => y.alert(opts)));
