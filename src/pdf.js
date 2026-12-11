/* ============================================
   YEET/UI — PDF viewer
   <div class="y-pdf" data-pdf="/file.pdf"></div>          yeet.init() builds it
   · real PDF rendering (pdf.js, loaded lazily the first time a viewer opens a file)
   · continuous scroll or data-mode="flip" (one page at a time, page-turn animation)
   · thumbnail rail, page jump, zoom + fit width, download, fullscreen
   · drop a PDF anywhere on it (or hit 📂) to open your own file
   · keys: ← → / PgUp PgDn pages · + − zoom · 0 fit · Home / End
   events: pdf:load {pages,title} · pdf:page {page} · pdf:zoom {zoom} · pdf:error {error}
   ============================================ */
import gsap from "gsap";
import { sound } from "./sound.js";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ZOOMS = [0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];

let pdfjsP; // shared lazy import
function pdfjs() {
  return (pdfjsP ||= Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]).then(([lib, worker]) => {
    lib.GlobalWorkerOptions.workerSrc = worker.default;
    return lib;
  }));
}

export function pdfViewer(el, opts = {}) {
  if (el._pdf) return el._pdf;
  const d = el.dataset;
  const mode = opts.mode || d.mode || "scroll"; // scroll | flip
  let showThumbs = opts.thumbs ?? (d.thumbs !== "false");

  el.classList.add("y-pdf", `y-pdf--${mode}`);
  el.tabIndex = 0;
  el.setAttribute("role", "region");
  el.setAttribute("aria-label", "PDF viewer");
  el.innerHTML = `
    <div class="y-pdf__bar">
      <button class="y-pdf__btn" data-a="thumbs" aria-label="Toggle thumbnails" aria-pressed="${showThumbs}">▤</button>
      <span class="y-pdf__title"><b>No file yet</b><small></small></span>
      <div class="y-pdf__group y-pdf__pager">
        <button class="y-pdf__btn" data-a="prev" aria-label="Previous page">‹</button>
        <label class="y-pdf__page"><input inputmode="numeric" aria-label="Page number" value="1" /><span>/ <b class="y-pdf__total">–</b></span></label>
        <button class="y-pdf__btn" data-a="next" aria-label="Next page">›</button>
      </div>
      <div class="y-pdf__group y-pdf__zoomer">
        <button class="y-pdf__btn" data-a="out" aria-label="Zoom out">−</button>
        <button class="y-pdf__zoom" data-a="fit" aria-label="Fit to width">fit</button>
        <button class="y-pdf__btn" data-a="in" aria-label="Zoom in">+</button>
      </div>
      <div class="y-pdf__group y-pdf__tools">
        <button class="y-pdf__btn" data-a="open" aria-label="Open a PDF">📂</button>
        <button class="y-pdf__btn" data-a="download" aria-label="Download">⤓</button>
        <button class="y-pdf__btn" data-a="full" aria-label="Fullscreen">⛶</button>
      </div>
      <input type="file" accept="application/pdf,.pdf" hidden />
    </div>
    <div class="y-pdf__body">
      <nav class="y-pdf__thumbs" aria-label="Pages"></nav>
      <div class="y-pdf__stage"><div class="y-pdf__pages"></div></div>
    </div>
    <div class="y-pdf__progress" aria-hidden="true"><i></i></div>
    <div class="y-pdf__empty">
      <span class="y-pdf__empty-icon">📄</span>
      <b>Drop a PDF here</b>
      <small>or <button type="button" data-a="open">pick a file</button></small>
    </div>
    <div class="y-pdf__drop" aria-hidden="true"><span>drop it like it's hot 🔥</span></div>
    <span class="y-pdf__live" aria-live="polite"></span>`;

  const q = (s) => el.querySelector(s);
  const bar = q(".y-pdf__bar"), stage = q(".y-pdf__stage"), pagesEl = q(".y-pdf__pages"), thumbsEl = q(".y-pdf__thumbs");
  const pageInput = q(".y-pdf__page input"), totalEl = q(".y-pdf__total"), zoomBtn = q(".y-pdf__zoom");
  const fileInput = q('input[type="file"]'), live = q(".y-pdf__live"), progress = q(".y-pdf__progress i");
  el.classList.toggle("is-thumbs", showThumbs);

  let doc = null, srcUrl = null, fileName = "document.pdf", objectUrl = null;
  let page = 1, zoom = 1, fitMode = true, baseW = 600, baseH = 800;
  let pageEls = [], io = null, tio = null, token = 0;
  const rendered = new Map(); // page number -> scale rendered at
  const emit = (name, detail) => el.dispatchEvent(new CustomEvent(name, { detail, bubbles: true }));

  /* ---------- loading ---------- */
  async function load(src, name) {
    const my = ++token;
    el.classList.add("is-loading");
    el.classList.remove("is-empty", "is-error");
    gsap.set(progress, { scaleX: 0 });
    try {
      const lib = await pdfjs();
      if (objectUrl && src !== objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
      const task = lib.getDocument(typeof src === "string" ? { url: src } : { data: src });
      task.onProgress = ({ loaded, total }) => total && gsap.to(progress, { scaleX: loaded / total, duration: 0.2 });
      const next = await task.promise;
      if (my !== token) return next.destroy();
      doc?.destroy();
      doc = next;
      srcUrl = typeof src === "string" ? src : null;
      fileName = name || (srcUrl ? decodeURIComponent(srcUrl.split("/").pop().split("?")[0]) : "document.pdf");
      const meta = await doc.getMetadata().catch(() => null);
      const title = meta?.info?.Title || fileName;
      const first = await doc.getPage(1);
      const vp = first.getViewport({ scale: 1 });
      baseW = vp.width; baseH = vp.height;
      q(".y-pdf__title b").textContent = title;
      q(".y-pdf__title small").textContent = `${doc.numPages} page${doc.numPages === 1 ? "" : "s"}`;
      totalEl.textContent = doc.numPages;
      el.style.setProperty("--ratio", baseW / baseH);
      build();
      fitMode = opts.zoom == null && !d.zoom;
      if (fitMode) zoom = fitZoom(); else zoom = Number(opts.zoom || d.zoom) || 1;
      layout();
      go(clamp(Number(opts.page || d.page) || 1, 1, doc.numPages), { instant: true, quiet: true });
      el.classList.remove("is-loading");
      gsap.to(progress, { scaleX: 1, duration: 0.2, onComplete: () => gsap.set(progress, { scaleX: 0 }) });
      if (!reduced()) gsap.from(pageEls.slice(0, 3), { y: 50, rotate: (i) => (i % 2 ? 2 : -2), opacity: 0, stagger: 0.08, duration: 0.7, ease: "back.out(1.6)", clearProps: "transform,opacity" });
      live.textContent = `${title} loaded, ${doc.numPages} pages`;
      emit("pdf:load", { pages: doc.numPages, title });
    } catch (error) {
      if (my !== token) return;
      el.classList.remove("is-loading");
      el.classList.add("is-error", doc ? "" : "is-empty");
      q(".y-pdf__title b").textContent = "Couldn't open that PDF";
      q(".y-pdf__title small").textContent = String(error?.message || error).slice(0, 80);
      sound.play("bonk");
      emit("pdf:error", { error });
    }
  }

  /* ---------- pages + thumbs ---------- */
  function build() {
    io?.disconnect(); tio?.disconnect();
    rendered.clear();
    pagesEl.innerHTML = ""; thumbsEl.innerHTML = "";
    pageEls = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const p = document.createElement("div");
      p.className = "y-pdf__sheet";
      p.dataset.n = n;
      p.innerHTML = `<canvas></canvas><span class="y-pdf__num">${n}</span>`;
      pagesEl.append(p);
      pageEls.push(p);
      const t = document.createElement("button");
      t.type = "button";
      t.className = "y-pdf__thumb";
      t.dataset.n = n;
      t.setAttribute("aria-label", `Page ${n}`);
      t.innerHTML = `<canvas></canvas><span>${n}</span>`;
      thumbsEl.append(t);
    }
    // render pages near the viewport; track which one is "current" in scroll mode
    io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && renderPage(+e.target.dataset.n)), { root: stage, rootMargin: "600px 0px" });
    pageEls.forEach((p) => io.observe(p));
    tio = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { renderThumb(+e.target.dataset.n); tio.unobserve(e.target); } }), { root: thumbsEl, rootMargin: "300px 0px" });
    thumbsEl.querySelectorAll(".y-pdf__thumb").forEach((t) => tio.observe(t));
  }

  function layout() {
    const w = Math.round(baseW * zoom), h = Math.round(baseH * zoom);
    el.style.setProperty("--pw", `${w}px`);
    el.style.setProperty("--ph", `${h}px`);
    zoomBtn.textContent = fitMode ? "fit" : `${Math.round(zoom * 100)}%`;
    // re-render what's visible at the new size
    pageEls.forEach((p) => { const n = +p.dataset.n; if (rendered.has(n) && rendered.get(n) !== zoom) { rendered.delete(n); if (isNear(p)) renderPage(n); } });
  }
  const isNear = (p) => { const r = p.getBoundingClientRect(), s = stage.getBoundingClientRect(); return r.bottom > s.top - 600 && r.top < s.bottom + 600 && r.right > s.left - 600 && r.left < s.right + 600; };

  async function draw(n, canvas, scale) {
    const pg = await doc.getPage(n);
    const vp = pg.getViewport({ scale });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(vp.width * dpr);
    canvas.height = Math.floor(vp.height * dpr);
    if (canvas._task) canvas._task.cancel();
    const task = pg.render({ canvas, viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null });
    canvas._task = task;
    try { await task.promise; } catch (e) { if (e?.name !== "RenderingCancelledException") throw e; return false; }
    canvas._task = null;
    return true;
  }
  async function renderPage(n) {
    if (!doc || rendered.get(n) === zoom) return;
    const z = zoom;
    rendered.set(n, z);
    const sheet = pageEls[n - 1];
    sheet.classList.add("is-drawing");
    const ok = await draw(n, sheet.querySelector("canvas"), z).catch(() => false);
    if (ok) sheet.classList.remove("is-drawing"); else if (rendered.get(n) === z) rendered.delete(n);
  }
  async function renderThumb(n) {
    const t = thumbsEl.querySelector(`[data-n="${n}"] canvas`);
    if (t) await draw(n, t, 120 / baseW).catch(() => {});
  }

  /* ---------- navigation ---------- */
  function setCurrent(n, quiet) {
    if (n === page && !quiet) return;
    page = n;
    pageInput.value = n;
    thumbsEl.querySelectorAll(".y-pdf__thumb").forEach((t) => t.classList.toggle("is-on", +t.dataset.n === n));
    const on = thumbsEl.querySelector(".is-on");
    // scroll only the thumbnail strip: scrollIntoView would also scroll the page to this viewer
    if (on && showThumbs) {
      const b = thumbsEl.getBoundingClientRect(), r = on.getBoundingClientRect();
      const dy = r.top < b.top ? r.top - b.top : r.bottom > b.bottom ? r.bottom - b.bottom : 0;
      const dx = r.left < b.left ? r.left - b.left : r.right > b.right ? r.right - b.right : 0;
      if (dx || dy) thumbsEl.scrollBy({ top: dy, left: dx, behavior: reduced() ? "auto" : "smooth" });
    }
    el.classList.toggle("is-first", n === 1);
    el.classList.toggle("is-last", doc && n === doc.numPages);
    if (!quiet) emit("pdf:page", { page: n });
  }
  function go(n, { instant = false, quiet = false } = {}) {
    if (!doc) return;
    n = clamp(Math.round(n) || 1, 1, doc.numPages);
    const from = page;
    if (mode === "flip") {
      const out = pageEls[from - 1], into = pageEls[n - 1];
      pageEls.forEach((p) => p.classList.toggle("is-on", p === into));
      renderPage(n);
      if (n + 1 <= doc.numPages) renderPage(n + 1);
      if (!instant && !reduced() && out && out !== into) {
        const dir = n > from ? 1 : -1;
        gsap.fromTo(into, { rotateY: dir * 70, x: dir * 60, opacity: 0, transformOrigin: dir > 0 ? "0% 50%" : "100% 50%" }, { rotateY: 0, x: 0, opacity: 1, duration: 0.6, ease: "power3.out", clearProps: "transform,opacity" });
        sound.play("flip");
      }
    } else {
      const target = pageEls[n - 1];
      stage.scrollTo({ top: target.offsetTop - 16, behavior: instant || reduced() ? "auto" : "smooth" });
      if (!instant && n !== from) {
        sound.play("flip");
        if (!reduced()) gsap.fromTo(target, { scale: 0.97 }, { scale: 1, duration: 0.5, ease: "back.out(2)", clearProps: "scale", delay: 0.25 });
      }
    }
    setCurrent(n, quiet);
  }
  // scroll mode: whichever page crosses the upper third is "current"
  let raf = 0;
  stage.addEventListener("scroll", () => {
    if (mode !== "scroll" || !doc || raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const line = stage.getBoundingClientRect().top + stage.clientHeight / 3;
      const cur = pageEls.find((p) => p.getBoundingClientRect().bottom > line);
      if (cur) setCurrent(+cur.dataset.n);
    });
  }, { passive: true });

  /* ---------- zoom ---------- */
  function fitZoom() {
    const pad = 32;
    const w = stage.clientWidth - pad;
    const fitW = w / baseW;
    if (mode === "flip") return Math.max(0.2, Math.min(fitW, (stage.clientHeight - pad) / baseH));
    return Math.max(0.2, fitW);
  }
  function setZoom(z, { fit = false } = {}) {
    if (!doc) return;
    const keep = page;
    // remember how far into the current page we are (clamped, so a scroll still in flight lands on that page)
    const before = mode === "scroll" ? clamp((stage.scrollTop + 16 - pageEls[keep - 1].offsetTop) / pageEls[keep - 1].offsetHeight, 0, 0.95) : 0;
    fitMode = fit;
    zoom = clamp(fit ? fitZoom() : z, 0.25, 4);
    layout();
    if (mode === "scroll") stage.scrollTo({ top: pageEls[keep - 1].offsetTop - 16 + before * pageEls[keep - 1].offsetHeight, behavior: "auto" });
    if (!reduced()) gsap.fromTo(zoomBtn, { scale: 1.25 }, { scale: 1, duration: 0.5, ease: "elastic.out(1.3, 0.4)" });
    sound.play("tick");
    emit("pdf:zoom", { zoom });
  }
  const step = (dir) => {
    const list = dir > 0 ? ZOOMS.filter((z) => z > zoom + 0.01) : ZOOMS.filter((z) => z < zoom - 0.01).reverse();
    setZoom(list[0] ?? zoom);
  };
  new ResizeObserver(() => { if (doc && fitMode) { zoom = fitZoom(); layout(); } }).observe(stage);

  /* ---------- tools ---------- */
  function download() {
    if (!doc) return;
    const go = (href) => { const a = document.createElement("a"); a.href = href; a.download = fileName; document.body.append(a); a.click(); a.remove(); };
    if (srcUrl) return go(srcUrl);
    doc.getData().then((data) => { const u = URL.createObjectURL(new Blob([data], { type: "application/pdf" })); go(u); setTimeout(() => URL.revokeObjectURL(u), 4000); });
  }
  function fullscreen() {
    if (document.fullscreenElement) return document.exitFullscreen();
    el.requestFullscreen?.().catch(() => el.classList.toggle("is-max"));
  }
  function openFile(file) {
    if (!file) return;
    if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) {
      q(".y-pdf__title small").textContent = "That's not a PDF 🙈";
      sound.play("bonk");
      if (!reduced()) gsap.fromTo(el, { x: -8 }, { x: 0, duration: 0.5, ease: "elastic.out(2, 0.25)" });
      return;
    }
    objectUrl = URL.createObjectURL(file);
    file.arrayBuffer().then((buf) => load(new Uint8Array(buf), file.name));
    sound.play("pop");
  }
  function toggleThumbs(on = !showThumbs) {
    showThumbs = on;
    el.classList.toggle("is-thumbs", on);
    q('[data-a="thumbs"]').setAttribute("aria-pressed", on);
    sound.play("tick");
  }

  el.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a]")?.dataset.a;
    const thumb = e.target.closest(".y-pdf__thumb");
    if (thumb) return go(+thumb.dataset.n);
    if (!a) return;
    ({ prev: () => go(page - 1), next: () => go(page + 1), in: () => step(1), out: () => step(-1), fit: () => setZoom(0, { fit: true }),
      open: () => fileInput.click(), download, full: fullscreen, thumbs: () => toggleThumbs() })[a]?.();
  });
  fileInput.addEventListener("change", () => { openFile(fileInput.files[0]); fileInput.value = ""; });
  pageInput.addEventListener("change", () => go(+pageInput.value));
  pageInput.addEventListener("focus", () => pageInput.select());
  el.addEventListener("keydown", (e) => {
    if (e.target === pageInput || !doc) return;
    const k = e.key;
    const map = { ArrowRight: () => go(page + 1), ArrowLeft: () => go(page - 1), PageDown: () => go(page + 1), PageUp: () => go(page - 1),
      Home: () => go(1), End: () => go(doc.numPages), "+": () => step(1), "=": () => step(1), "-": () => step(-1), "0": () => setZoom(0, { fit: true }) };
    if (map[k] && !(mode === "scroll" && (k === "ArrowRight" || k === "ArrowLeft") && e.target !== el)) { e.preventDefault(); map[k](); }
  });
  // ctrl/⌘ + wheel zooms the document instead of the page
  stage.addEventListener("wheel", (e) => { if (!doc || !(e.ctrlKey || e.metaKey)) return; e.preventDefault(); step(e.deltaY < 0 ? 1 : -1); }, { passive: false });

  // drag + drop
  let depth = 0;
  el.addEventListener("dragenter", (e) => { if (![...(e.dataTransfer?.types || [])].includes("Files")) return; e.preventDefault(); if (depth++ === 0) el.classList.add("is-drop"); });
  el.addEventListener("dragover", (e) => { if ([...(e.dataTransfer?.types || [])].includes("Files")) e.preventDefault(); });
  el.addEventListener("dragleave", () => { if (--depth <= 0) { depth = 0; el.classList.remove("is-drop"); } });
  el.addEventListener("drop", (e) => { e.preventDefault(); depth = 0; el.classList.remove("is-drop"); openFile(e.dataTransfer.files[0]); });

  const api = {
    load: (src, name) => load(src, name), open: openFile, go, next: () => go(page + 1), prev: () => go(page - 1),
    zoom: (z) => setZoom(z), fit: () => setZoom(0, { fit: true }), thumbs: toggleThumbs, download, fullscreen,
    get page() { return page; }, get pages() { return doc?.numPages || 0; }, get scale() { return zoom; },
    destroy() { io?.disconnect(); tio?.disconnect(); doc?.destroy(); if (objectUrl) URL.revokeObjectURL(objectUrl); el._pdf = null; },
  };
  el._pdf = api;

  const src = opts.src || d.pdf;
  if (src) {
    el.classList.add("is-loading");
    // don't pull in pdf.js until the viewer is near the screen
    const lazy = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { lazy.disconnect(); load(src); } }, { rootMargin: "400px" });
    lazy.observe(el);
  } else el.classList.add("is-empty");
  return api;
}
