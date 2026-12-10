/* Wander travel site: built from yeet/ui
   bar · field + datepicker (range) + select · tabs (line, folder) · product cards + likes · spinner
   scrapbook calendar · stat cards · messages · accordion · input group · dialogs · toggle · dock */
import { $, $$, gsap, ScrollTrigger, yeet, reduced, boot, reveal } from "./base.js";
import "./travel.css";
import { cursor, bouncy, stickers, magnetic, skew, scrubRows, rain, spinBadge, rand } from "./crazy.js";

const TRIPS = [
  { id: "bali", name: "Bali Waterfalls", where: "Indonesia", kind: "beach", emoji: "🌊", price: 890, days: 6, rating: 4.9, g: "#3dffc5,#3d5afe", tag: "best seller" },
  { id: "kyoto", name: "Kyoto Slow Days", where: "Japan", kind: "city", emoji: "⛩️", price: 1180, days: 3, rating: 4.8, g: "#ffd1e8,#ff4fd8", tag: "small group" },
  { id: "iceland", name: "Aurora Chasers", where: "Iceland", kind: "wild", emoji: "🌌", price: 1540, days: 5, rating: 5.0, g: "#9b5cff,#3d5afe", tag: "northern lights" },
  { id: "cdmx", name: "Taco Marathon", where: "Mexico City", kind: "city", emoji: "🌮", price: 640, days: 4, rating: 4.7, g: "#ffe14d,#ff7a1a", tag: "foodie" },
  { id: "lisbon", name: "Lisbon Sun Club", where: "Portugal", kind: "beach", emoji: "🚋", price: 720, days: 5, rating: 4.8, g: "#ffe14d,#3dffc5", tag: "new" },
  { id: "capetown", name: "Penguins + Peaks", where: "Cape Town", kind: "wild", emoji: "🐧", price: 1320, days: 7, rating: 4.9, g: "#c6ff3d,#3dffc5", tag: "adventure" },
];
const money = (n) => `$${n.toLocaleString()}`;

/* render the trip cards before yeet.init() so tilt + like get wired */
const card = (t) => `
  <article class="y-card y-card--product tv-card" data-tilt data-kind="${t.kind}">
    <div class="y-card__media" style="--media:linear-gradient(135deg,${t.g})"><span class="tv-emo">${t.emoji}</span><span class="y-card__price">${money(t.price)} <small>/ person</small></span><span class="y-badge y-badge--tilt tv-tag">${t.tag}</span></div>
    <h3 class="y-card__title">${t.name}</h3>
    <div class="y-card__meta"><span>📍 ${t.where}</span><span>· ${t.days} days</span><span class="tv-rating">· ⭐ ${t.rating.toFixed(1)}</span></div>
    <div class="y-card__row"><button class="y-btn y-btn--sm" data-book="${t.id}">Book trip</button><button class="y-like" aria-pressed="false" aria-label="Save ${t.name}">♡</button></div>
  </article>`;
$("#grid").innerHTML = TRIPS.map(card).join("");

$(".tv-hero").append(spinBadge("go loud ✦ go far ✦ go loud ✦ go far ✦ ", { size: 150, bg: "var(--y-lime)", emoji: "🧳" }));
boot();
bouncy(".tv-hero__title");
$$(".tv-loud .cz-ch").forEach((c, i) => c.style.setProperty("--c", ["var(--y-orange)", "var(--y-pink)", "var(--y-lime)", "var(--y-blue)", "var(--y-yellow)"][i % 5]));
reveal();
cursor({ trail: ["✈️", "🌴", "☀️", "🌊", "🍹"] });
stickers(".tv-stickers .cz-drag", { bounds: ".tv-hero" });
magnetic(".tv-go, #spinBtn, .tv-hero .cz-badge");
skew(".tv-card, .tv-review-grid .y-msg");
scrubRows();

/* hero motion */
if (!reduced()) {
  gsap.from(".tv-hero__inner > *:not(h1)", { y: 40, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.1, delay: 0.5 });
  gsap.fromTo(".tv-plane", { x: () => -$(".tv-plane").offsetWidth - 40 }, { x: () => innerWidth + 40, y: -40, duration: 18, ease: "none", repeat: -1, delay: 0.6, invalidateOnRefresh: true });
  gsap.to(".tv-plane__ico", { rotation: -8, y: -4, yoyo: true, repeat: -1, duration: 0.9, ease: "sine.inOut" });
  gsap.to(".tv-sun__face", { scaleY: 0.1, duration: 0.08, yoyo: true, repeat: -1, repeatDelay: 3, ease: "none" });
  /* cards flip in like boarding passes being dealt */
  ScrollTrigger.batch(".tv-card", { start: "top 88%", once: true,
    onEnter: (els) => gsap.from(els, { rotationY: -80, rotation: () => rand(-10, 10), y: 80, opacity: 0, transformPerspective: 900, duration: 0.9, ease: "back.out(1.6)", stagger: 0.1 }) });
  gsap.to(".tv-cloud", { x: 40, duration: 6, yoyo: true, repeat: -1, ease: "sine.inOut", stagger: 1.2 });
  gsap.to(".tv-sun", { scale: 1.06, yoyo: true, repeat: -1, duration: 1.6, ease: "sine.inOut" });
}

/* tabs filter the same grid (it moves into the active panel) */
const tabsEl = $("#placeTabs");
function filter(kind) {
  const cards = $$(".tv-card");
  const show = cards.filter((c) => kind === "all" || c.dataset.kind === kind);
  cards.forEach((c) => (c.hidden = !show.includes(c)));
  $("#resultCount").textContent = `${show.length} trip${show.length === 1 ? "" : "s"}`;
  if (!reduced()) gsap.fromTo(show, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "back.out(1.6)", stagger: 0.06 });
}
$$(".y-tabs__tab", tabsEl).forEach((tab, i) => tab.addEventListener("click", () => {
  $$(".y-tabs__panel", tabsEl)[i].append($("#grid"));
  filter(tab.dataset.kind);
}));

/* search: spinner on the button, then jump to results */
$("#search").addEventListener("submit", (e) => {
  e.preventDefault();
  const btn = $("#goBtn"), label = btn.innerHTML;
  btn.disabled = true; btn.style.opacity = "1";
  btn.innerHTML = `<span class="y-spinner y-spinner--dots y-spinner--sm"><i></i><i></i><i></i></span> Searching`;
  const where = e.target.where.value.trim();
  setTimeout(() => {
    btn.innerHTML = label; btn.disabled = false; btn.style.opacity = "";
    $("#places").scrollIntoView({ behavior: reduced() ? "auto" : "smooth" });
    yeet.toast(where ? `${TRIPS.length} trips near ${where.split(",")[0]}` : `${TRIPS.length} trips ready to go`, { emoji: "🧭", bg: "var(--y-yellow)" });
  }, 1100);
});

/* planner: a few bookings already on it */
const cal = yeet.calendar($("#planner"));
const t0 = new Date(), d = (n) => { const x = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
cal.setEvents([
  { date: d(2), title: "Passport photo", kind: "note", color: "yellow" },
  { date: d(9), title: "Fly to Kyoto", time: "09:40", kind: "ticket" },
  { date: d(9), title: "Departure", kind: "dday" },
  { date: d(10), title: "Fushimi Inari", kind: "photo", emoji: "⛩️" },
  { date: d(11), title: "Matcha class", kind: "tape", color: "mint" },
  { date: d(12), title: "Fly home", kind: "stamp", color: "#1f3fbf" },
]);

/* booking dialog */
const book = $("#book");
let trip = TRIPS[0];
const dates = yeet.datepicker($("#bookDates"));
function total() {
  const v = dates.value, people = Number($("#bookPeople [aria-pressed=true]")?.value || 2);
  const nights = v.start && v.end ? Math.max(1, Math.round((new Date(v.end) - new Date(v.start)) / 864e5)) : trip.days;
  const sum = Math.round((trip.price * people * nights) / trip.days + ($("#bookIns").checked ? 39 * people : 0));
  const el = $("#bookTotal"), from = Number(el.dataset.v || 0);
  el.dataset.v = sum;
  const o = { v: from };
  gsap.to(o, { v: sum, duration: reduced() ? 0 : 0.5, ease: "power2.out", onUpdate: () => (el.textContent = money(Math.round(o.v))) });
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-book]");
  if (!b) return;
  trip = TRIPS.find((t) => t.id === b.dataset.book) || TRIPS[0];
  $("#bookT").textContent = trip.name;
  $("#bookEmoji").textContent = trip.emoji;
  $("#bookDesc").textContent = `${trip.where} · ${trip.days} days · from ${money(trip.price)} per person`;
  dates.set(d(14), d(14 + trip.days));
  total();
  yeet.dialog(book).open(b);
});
$("#bookDates").addEventListener("datepicker:change", total);
$("#bookPeople").addEventListener("group:change", total);
$("#bookIns").addEventListener("change", total);
book.addEventListener("dialog:submit", (e) => {
  if (e.detail.value !== "book") return;
  yeet.burst({ x: innerWidth / 2, y: innerHeight / 2 }, { count: 30, spread: 180 });
  rain([trip.emoji, "✈️", "🎉", "🧳"], 34);
  yeet.sound.play("chaching");
  yeet.toast(`${trip.name} booked! Pack light.`, { emoji: "✈️", bg: "var(--y-lime)" });
  const v = dates.value;
  if (v.start) cal.add({ date: v.start, title: trip.name, kind: "ticket", color: "pink" });
});

/* sign in + newsletter */
$("#signin").addEventListener("dialog:submit", (e) => { if (e.detail.value === "send") yeet.toast("Magic link sent. Check your inbox.", { emoji: "✨", bg: "var(--y-lime)" }); });
$("#news").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = e.target.querySelector("input[type=email]");
  if (!input.checkValidity()) { input.closest(".y-field").classList.add("is-error"); gsap.fromTo(input.closest(".y-input-group"), { x: -8 }, { x: 0, duration: 0.5, ease: "elastic.out(2, 0.25)" }); return; }
  input.closest(".y-field").classList.remove("is-error");
  yeet.burst(e.target.querySelector("button"), { count: 16 });
  yeet.toast("You're on the list. Postcards incoming!", { emoji: "📮", bg: "var(--y-yellow)" });
  input.value = "";
});

/* ---------- spin the globe: a 3-reel slot machine ---------- */
const REELS = {
  where: TRIPS.map((t) => [t.emoji, t.where, t.id]),
  do: [["🍜", "eat everything"], ["🎤", "karaoke"], ["🏄", "surf badly"], ["📸", "photo walk"], ["🛶", "kayak"], ["🕺", "dance all night"]],
  vibe: [["😌", "slow + cozy"], ["🔥", "full chaos"], ["💸", "fancy mode"], ["🎒", "backpacker"], ["🧘", "zen"], ["🤠", "yeehaw"]],
};
const LOOPS = 6;
$$(".tv-reel").forEach((r) => {
  const items = REELS[r.dataset.reel];
  const cells = Array.from({ length: LOOPS }, () => items).flat();
  r.innerHTML = `<div class="tv-reel__strip">${cells.map(([e, l]) => `<div class="tv-reel__cell"><i>${e}</i>${l}</div>`).join("")}</div>`;
  r._pos = 0;
});
let spinning = false;
function spin() {
  if (spinning) return;
  spinning = true;
  $("#slotBook").hidden = true;
  $("#slotOut").textContent = "spinning…";
  yeet.sound.play("tick");
  if (!reduced()) gsap.fromTo("#lever", { rotation: 0 }, { rotation: 160, duration: 0.25, yoyo: true, repeat: 1, ease: "power2.in" });
  const res = {};
  const tl = gsap.timeline({ onComplete: done });
  $$(".tv-reel").forEach((r, i) => {
    const items = REELS[r.dataset.reel], n = items.length, h = r.offsetHeight;
    const idx = Math.floor(Math.random() * n);
    res[r.dataset.reel] = items[idx];
    const strip = r.firstChild;
    gsap.set(strip, { y: -r._pos * h });
    tl.to(strip, { y: -((LOOPS - 1) * n + idx) * h, duration: reduced() ? 0 : 1.6 + i * 0.5, ease: "power4.out",
      onComplete: () => { yeet.sound.play("thud"); if (!reduced()) gsap.fromTo(r, { y: -6 }, { y: 0, duration: 0.4, ease: "bounce.out" }); } }, 0);
    r._pos = idx;
  });
  function done() {
    spinning = false;
    const pick = TRIPS.find((t) => t.id === res.where[2]);
    $("#slotOut").textContent = `${pick.where}: ${res.do[1]}, ${res.vibe[1]} ${res.vibe[0]}`;
    $("#slotBook").hidden = false;
    $("#slotBook").dataset.book = pick.id;
    yeet.burst($("#slotOut"), { count: 26, spread: 160 });
    yeet.sound.play("chaching");
    if (!reduced()) gsap.fromTo("#slot", { rotation: -1.5 }, { rotation: 0, duration: 0.6, ease: "elastic.out(1.5, 0.3)" });
  }
}
$("#spinBtn").addEventListener("click", spin);
$("#lever").addEventListener("click", spin);
