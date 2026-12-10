/* yeet chat: AI assistant template built only from yeet/ui parts
   sidebar · thread (Message) · Prompt Input · Dialog · Toggle · Field · Button group · Spinner */
import { $, $$, gsap, yeet, reduced, boot } from "./base.js";
import "./chat.css";
import { bouncy, rain, rand } from "./crazy.js";

boot();
const { thread: makeThread, prompt: makePrompt, toast, sound } = yeet;
const t = makeThread($("#thread"));
const box = makePrompt($("#prompt"));
const empty = $("#empty"), side = $("#side"), chat = $(".chat");
let name = "Mika", streaming = null, stream = true;

/* ---------- greeting by time of day ---------- */
const h = new Date().getHours();
$("#greet").textContent = h < 5 ? "Up late" : h < 12 ? "Morning" : h < 18 ? "Hey" : "Evening";
bouncy(".chat__hello", { delay: 0.25 });
if (!reduced()) {
  gsap.from(".chat__empty > :not(h1)", { y: 24, opacity: 0, duration: 0.7, ease: "back.out(1.6)", stagger: 0.08 });
  gsap.from(".chat__orb", { scale: 0, rotation: -200, duration: 1.1, ease: "elastic.out(1, 0.45)" });
}

/* ---------- the mascot: eyes follow you, it blinks, spins while thinking, hops when done ---------- */
const pupils = $$(".chat__eyes b");
if (!reduced()) {
  const movers = pupils.map((p) => ({ p, x: gsap.quickTo(p, "x", { duration: 0.25 }), y: gsap.quickTo(p, "y", { duration: 0.25 }) }));
  addEventListener("pointermove", (e) => movers.forEach(({ p, x, y }) => {
    const r = p.parentElement.getBoundingClientRect();
    if (!r.width) return;
    const a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2), d = r.width * 0.22;
    x(Math.cos(a) * d); y(Math.sin(a) * d);
  }), { passive: true });
  gsap.to(".chat__eyes i", { scaleY: 0.1, duration: 0.07, yoyo: true, repeat: -1, repeatDelay: 3.2, ease: "none" });
}
let think = null;
const buddy = {
  think() { if (reduced()) return; think?.kill(); think = gsap.to(".chat__buddy", { rotation: "+=360", duration: 0.9, ease: "none", repeat: -1 }); },
  done() {
    think?.kill(); think = null;
    if (reduced()) return;
    gsap.timeline().to(".chat__buddy", { rotation: 0, y: -16, scaleY: 1.15, duration: 0.2, ease: "power2.out" }).to(".chat__buddy", { y: 0, scaleY: 1, duration: 0.6, ease: "bounce.out" });
  },
};
$(".chat__orb").addEventListener("click", () => {
  if (reduced()) return;
  gsap.fromTo(".chat__orb", { rotation: 0 }, { rotation: 360, duration: 0.8, ease: "back.inOut(2)" });
  yeet.burst($(".chat__orb"), { count: 18, spread: 110 });
  sound.play("pop");
});
$(".chat__orb").style.cursor = "pointer";

/* ---------- tiny markdown → html (paragraphs, lists, code, bold, inline code) ---------- */
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function md(src) {
  const out = [];
  const parts = src.split(/```(\w*)\n?([\s\S]*?)(?:```|$)/g);
  for (let i = 0; i < parts.length; i += 3) {
    const text = parts[i];
    text.split(/\n{2,}/).filter((b) => b.trim()).forEach((block) => {
      const inline = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
      const lines = block.trim().split("\n");
      if (lines.every((l) => /^(\d+\.|-)\s/.test(l))) {
        const tag = /^\d/.test(lines[0]) ? "ol" : "ul";
        out.push(`<${tag}>${lines.map((l) => `<li>${inline(l.replace(/^(\d+\.|-)\s/, ""))}</li>`).join("")}</${tag}>`);
      } else out.push(`<p>${inline(block.trim()).replace(/\n/g, "<br>")}</p>`);
    });
    if (parts[i + 2] !== undefined) out.push(`<pre><code>${esc(parts[i + 2].replace(/\n$/, ""))}</code></pre>`);
  }
  return out.join("") || "<p></p>";
}

/* ---------- canned "model" ---------- */
const REPLIES = [
  [/hoodie|launch|tweet|drop|hype/i, `Okay this one has to go hard. Three options, pick your fighter:

1. **chrome hoodie just dropped.** it's shiny. it's soft. it's gone by friday. 🪩
2. we made a hoodie that reflects your personality. literally. it's chrome.
3. POV: you're the main character and your hoodie is too ✦ link in bio

Post option 1 at 6pm, pin it, and reply to the first 20 comments with a 🪩. Want a matching email subject line?`],
  [/gsap|stagger|animat|code/i, `Here's a bouncy entrance for a card grid. Cards rise, tilt back and land one after another:

\`\`\`js
gsap.from(".card", {
  y: 60,
  rotation: -4,
  opacity: 0,
  duration: 0.7,
  ease: "back.out(1.7)",
  stagger: { each: 0.08, from: "start" },
  scrollTrigger: { trigger: ".grid", start: "top 80%" },
});
\`\`\`

Swap \`from: "start"\` for \`"center"\` or \`"random"\` to change the order. Keep **each** under 0.1s or it starts to feel slow.`],
  [/tokyo|trip|travel|plan/i, `3 days in Tokyo on a budget, the fun way:

- **Day 1 · Shibuya + Harajuku.** Scramble crossing, Takeshita St crêpes, sunset from Shibuya Sky (book ahead).
- **Day 2 · Asakusa + Akihabara.** Sensō-ji at 8am before the crowds, then arcades and a ¥500 gacha budget.
- **Day 3 · Shimokitazawa.** Vintage shops, coffee, and a tiny live house show at night.

Get a Suica card on day one, eat at conveyor sushi for lunch, and you'll stay around ¥8,000 a day before rooms.`],
  [/container quer|css|explain/i, `Imagine your toy box. Normally a toy only knows how big the **whole room** is (that's a media query).

A container query lets the toy ask "how big is **my box**?" instead. So the same card can be big and fancy in a wide box, and small and simple in a skinny box, without caring about the room.

\`\`\`css
.box { container-type: inline-size; }
@container (max-width: 400px) {
  .card { flex-direction: column; }
}
\`\`\``],
];
const FALLBACK = (q) => `Love that question. Here's my take on "${q.slice(0, 60)}${q.length > 60 ? "…" : ""}":

Start small, ship something today, and make it a little louder than feels safe. If it gets a reaction, do more of that. If it doesn't, change one thing and try again.

Want me to turn that into a step-by-step plan?`;
const reply = (q) => (REPLIES.find(([re]) => re.test(q))?.[1]) ?? FALLBACK(q);

/* ---------- conversation ---------- */
const now = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const ai = { avatar: "✦", bg: "var(--y-lime)", name: "yeet", variant: "plain" };
let lastQ = "";

function hideEmpty() {
  if (empty.hidden) return;
  if (reduced()) { empty.hidden = true; return; }
  gsap.to(empty, { opacity: 0, y: -20, duration: 0.25, onComplete: () => { empty.hidden = true; gsap.set(empty, { clearProps: "all" }); } });
}
function addActions(msg, text) {
  const foot = document.createElement("div");
  foot.className = "y-msg__footer";
  foot.innerHTML = `<button class="y-msg__action" data-act="copy" aria-label="Copy" title="Copy">📋</button><button class="y-msg__action" data-act="good" aria-pressed="false" aria-label="Good reply" title="Good reply">👍</button><button class="y-msg__action" data-act="bad" aria-pressed="false" aria-label="Bad reply" title="Bad reply">👎</button><button class="y-msg__action" data-act="retry" aria-label="Regenerate" title="Regenerate">↻</button>`;
  msg.querySelector(".y-msg__body").append(foot);
  foot.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "copy") { try { await navigator.clipboard.writeText(text); } catch { /* blocked */ } toast("Copied to clipboard", { emoji: "📋", bg: "var(--y-lime)", duration: 1.4 }); }
    if (b.dataset.act === "good" || b.dataset.act === "bad") {
      const on = b.getAttribute("aria-pressed") !== "true";
      foot.querySelectorAll("[data-act=good],[data-act=bad]").forEach((x) => x.setAttribute("aria-pressed", "false"));
      b.setAttribute("aria-pressed", String(on));
      if (on && b.dataset.act === "good") { yeet.burst(b, { count: 10, spread: 40 }); rain(["💖", "👍", "✨"], 14); }
      sound.play("pop");
    }
    if (b.dataset.act === "retry" && !box.busy) { msg.remove(); answer(lastQ); }
  });
}
async function answer(q) {
  const text = reply(q) + ($("#model").value === "chaos" ? "\n\n(chaos mode says: add a cat. always add a cat. 🐈)" : "");
  box.setBusy(true);
  buddy.think();
  t.typing(true, { avatar: "✦", bg: "var(--y-lime)", variant: "plain" });
  await new Promise((r) => setTimeout(r, $("#model").value === "think" ? 1600 : 700));
  if (!box.busy) { t.typing(false); return; }
  if (stream) {
    streaming = t.stream(ai, text, { render: md, speed: 12, chunk: 4 });
    const res = await streaming.done;
    streaming = null;
    addActions(res.el, text);
  } else {
    t.typing(false);
    addActions(t.add({ ...ai, html: md(text) }), text);
  }
  box.setBusy(false);
  buddy.done();
  if ($("#model").value === "chaos") rain(["🐈", "🌀", "✨", "🙀", "🎉"], 26);
  box.focus();
}
function ask(q, files = []) {
  lastQ = q;
  hideEmpty();
  const m = t.add({ text: q || "(files)", align: "end", avatar: "🦄", bg: "var(--y-pink)", time: now() });
  if (files.length) {
    const f = document.createElement("div");
    f.className = "chat__files";
    f.innerHTML = files.map((x) => `<span>📎 ${esc(x.name)}</span>`).join("");
    m.querySelector(".y-msg__body").append(f);
  }
  addHistory(q);
  answer(q || "these files");
}
let historyAdded = false;
function addHistory(q) {
  if (historyAdded || !q) return;
  historyAdded = true;
  const a = document.createElement("a");
  a.className = "y-sidebar__item";
  a.href = "#";
  a.setAttribute("aria-current", "page");
  a.innerHTML = `<i>💬</i><span></span>`;
  a.querySelector("span").textContent = q.length > 34 ? `${q.slice(0, 34)}…` : q;
  $$("#history [aria-current]").forEach((x) => x.removeAttribute("aria-current"));
  $("#history .y-sidebar__label").after(a);
  if (!reduced()) gsap.from(a, { x: -30, opacity: 0, duration: 0.5, ease: "back.out(2)" });
}

$("#prompt").addEventListener("prompt:submit", (e) => ask(e.detail.text, e.detail.files));
$("#prompt").addEventListener("prompt:stop", () => { if (streaming) streaming.stop(); else { t.typing(false); box.setBusy(false); } });
/* idea cards fly into the composer before sending */
$$("[data-idea]").forEach((b) => b.addEventListener("click", () => {
  if (reduced()) { box.value = b.dataset.idea; $("#prompt").requestSubmit(); return; }
  const a = b.getBoundingClientRect(), z = $("#prompt").getBoundingClientRect();
  const ghost = b.cloneNode(true);
  Object.assign(ghost.style, { position: "fixed", left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, margin: 0, zIndex: 999, animation: "none", pointerEvents: "none" });
  document.body.append(ghost);
  gsap.to(ghost, { x: z.left + z.width / 2 - a.left - a.width / 2, y: z.top - a.top, scale: 0.3, rotation: rand(-40, 40), opacity: 0.2, duration: 0.55, ease: "power3.in",
    onComplete: () => { ghost.remove(); box.value = b.dataset.idea; $("#prompt").requestSubmit(); gsap.fromTo("#prompt", { scale: 0.96 }, { scale: 1, duration: 0.6, ease: "elastic.out(1.4, 0.35)" }); } });
  sound.play("swish");
}));

function newChat() {
  if (streaming) streaming.stop();
  box.setBusy(false);
  t.clear();
  historyAdded = false;
  empty.hidden = false;
  $$("#history [aria-current]").forEach((x) => x.removeAttribute("aria-current"));
  if (!reduced()) gsap.from(".chat__empty > *", { y: 20, opacity: 0, duration: 0.5, ease: "back.out(1.6)", stagger: 0.06 });
  sound.play("swish");
  closeSide();
  box.focus();
}
$("#newChat").addEventListener("click", newChat);
document.addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") { e.preventDefault(); newChat(); } });

/* old chats: load a canned conversation */
const OLD = { drop: "Write a hype launch tweet for our chrome hoodie drop", gsap: "Show me a GSAP stagger animation for a card grid", trip: "Plan a 3 day trip to Tokyo on a budget", names: "Give me names for a frog café", css: "Explain CSS grid but make it cute" };
$("#history").addEventListener("click", (e) => {
  const a = e.target.closest(".y-sidebar__item");
  if (!a) return;
  e.preventDefault();
  if (box.busy) return;
  $$("#history [aria-current]").forEach((x) => x.removeAttribute("aria-current"));
  a.setAttribute("aria-current", "page");
  t.clear(); empty.hidden = true; historyAdded = true;
  const q = OLD[a.dataset.chat] || a.textContent.trim();
  lastQ = q;
  t.add({ text: q, align: "end", avatar: "🦄", bg: "var(--y-pink)", time: "earlier" });
  addActions(t.add({ ...ai, html: md(reply(q)) }), reply(q));
  closeSide();
});
$("#chatSearch").addEventListener("input", (e) => {
  const q = e.target.value.toLowerCase();
  $$("#history .y-sidebar__item").forEach((a) => (a.hidden = !!q && !a.textContent.toLowerCase().includes(q)));
});

/* ---------- mobile sidebar drawer ---------- */
function openSide() {
  side.classList.add("is-open"); chat.classList.add("is-side");
  $("#burger").setAttribute("aria-expanded", "true");
  if (!reduced()) gsap.fromTo(side, { x: -40 }, { x: 0, duration: 0.45, ease: "back.out(1.6)" });
  sound.play("swish");
}
function closeSide() {
  if (!side.classList.contains("is-open")) return;
  side.classList.remove("is-open"); chat.classList.remove("is-side");
  $("#burger").setAttribute("aria-expanded", "false");
}
$("#burger").addEventListener("click", openSide);
$$("[data-side-close]").forEach((b) => b.addEventListener("click", closeSide));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSide(); });

/* ---------- settings ---------- */
$("#setSound").checked = !sound.muted;
$("#setSound").addEventListener("change", (e) => { sound.muted = !e.target.checked; });
$("#setStream").addEventListener("change", (e) => { stream = e.target.checked; });
$("#setEnter").addEventListener("change", (e) => { $(".y-prompt__hint")?.toggleAttribute("hidden", !e.target.checked); });
$("#setName").addEventListener("input", (e) => { name = e.target.value.trim() || "you"; $(".chat__hello").innerHTML = `<span id="greet">${$("#greet")?.textContent || "Hey"}</span>, ${esc(name)}.<br />What are we making?`; $(".chat__me-name b").textContent = name; });
$("#clearAll").addEventListener("click", async () => {
  const ok = await yeet.confirm({ title: "Delete all chats?", body: "Every conversation in the sidebar goes. No undo.", ok: "Delete all", danger: true, emoji: "🗑️" });
  if (!ok) return;
  $$("#history .y-sidebar__item").forEach((a) => a.remove());
  newChat();
  toast("All chats deleted", { emoji: "🧹", bg: "var(--y-yellow)" });
});
$("#copyLink").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("#share input").value); } catch { /* blocked */ }
  yeet.dialog($("#share")).close("copied");
  toast("Link copied. Go share it.", { emoji: "🔗", bg: "var(--y-lime)" });
});
$("#model").addEventListener("change", (e) => {
  const chaos = e.target.value === "chaos";
  document.body.classList.toggle("is-chaos", chaos);
  if (chaos) {
    rain(["🌀", "🐈", "🙀", "✨", "🔥", "🎉"], 40);
    if (!reduced()) gsap.fromTo(".chat__main", { rotation: -2 }, { rotation: 0, duration: 1, ease: "elastic.out(1.6, 0.25)" });
    sound.play("bonk");
    toast("yeet-chaos unlocked. good luck.", { emoji: "🌀", bg: "var(--y-pink)", duration: 1.8 });
  } else toast(`Switched to ${e.target.selectedOptions[0].textContent.split("·")[0].trim()}`, { emoji: "🔀", duration: 1.4 });
});
box.focus();
