// Dev-only playground: every React component, in StrictMode, with controlled state.
import "../src/styles/yeet.css";
import { createElement as h, StrictMode, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Button, Toggle, VendingSelect, RadioGroup, DropdownMenu, Popover, OtpInput, Pagination, FileUpload, DataTable, Marquee, Tabs, Accordion, Alert, toast } from "../src/react/index.js";

const log = (...a) => { (window.__log ||= []).push(a); console.log(...a); };

function Counter() {
  const [n, setN] = useState(0);
  return h(Button, { size: "sm", onClick: () => setN(n + 1), id: "count" }, `clicked ${n}`);
}

function App() {
  const [snack, setSnack] = useState("donut");
  const [lvl, setLvl] = useState("normal");
  const [page, setPage] = useState(3);
  const [on, setOn] = useState(true);
  const vref = useRef(null);
  window.__set = { setSnack, setLvl, setPage, vref };
  return h("div", { style: { display: "grid", gap: "2rem" } },
    h("h1", null, "yeet-ui × React"),
    h("p", { id: "state" }, `snack=${snack} level=${lvl} page=${page} toggle=${on}`),
    h("div", { style: { display: "flex", gap: ".6rem", flexWrap: "wrap" } },
      h(Button, { onClick: () => toast("Hello from React", { emoji: "⚛️" }) }, "Toast"),
      h(Button, { variant: "pink" }, "Pink"),
      h(Counter)),
    h(Toggle, { checked: on, onChange: (e) => setOn(e.target.checked) }, "Notifications"),
    h("div", { style: { width: 320 } }, h(VendingSelect, { ref: vref, id: "vs", label: "Pick a snack", value: snack, onChange: ({ value }) => { log("vend", value); setSnack(value); },
      options: [{ value: "chips", label: "Chips", emoji: "🍟", price: "$1.50" }, { value: "donut", label: "Donut", emoji: "🍩", price: "$2.25" }, { value: "gum", label: "Gum", emoji: "🍬", disabled: true }, { value: "cookie", label: "Cookie", emoji: "🍪", price: "$1.00" }] })),
    h(RadioGroup, { legend: "Difficulty", name: "level", value: lvl, onChange: ({ value }) => setLvl(value),
      options: [{ value: "chill", label: "Chill", color: "mint" }, { value: "normal", label: "Normal", color: "lime" }, { value: "spicy", label: "Spicy", color: "orange" }] }),
    h(DropdownMenu, { label: "Project ▾", onSelect: (d) => log("menu", d.value),
      items: [{ value: "rename", label: "Rename", icon: "✏️", kbd: "R" }, { value: "share", label: "Copy link", icon: "🔗" }, "separator", { value: "delete", label: "Delete", icon: "🗑️", danger: true }] }),
    h(Popover, { trigger: "What's this?", title: "Free shipping 🚚" }, h("p", null, "Orders over $40 ship free."), h(Counter)),
    h(OtpInput, { length: 4, name: "code", label: "Code", check: (v) => v === "4242", onComplete: (d) => log("otp", d.value, d.ok) }),
    h(Pagination, { total: 12, page, onChange: ({ page }) => setPage(page) }),
    h(FileUpload, { accept: "image/*,.pdf", maxSize: "5MB", multiple: true, simulate: true, name: "files", onChange: ({ files }) => log("files", files.length) }),
    h(DataTable, { label: "Orders", search: true, select: true, onSelect: ({ rows }) => log("rows", rows.length),
      columns: [{ key: "id", label: "Order" }, { key: "who", label: "Customer" }, { key: "total", label: "Total", type: "number" }, { key: "note", label: "Note", sortable: false }],
      rows: [{ id: "#1042", who: "Mo", total: { value: 128, label: "$128.00" }, note: "gift" }, { id: "#1043", who: "Ana", total: { value: 24.5, label: "$24.50" }, note: "—" }, { id: "#1044", who: "Kenji <b>", total: { value: 96, label: "$96.00" }, note: "door" }] }),
    h(Marquee, { items: ["limited drop ⚡", "free shipping ⚡"], bg: "lime" }),
    h(Tabs, { items: [{ label: "For you", content: h("p", { id: "tab0" }, "Curated ✨ ", h(Counter)) }, { label: "Trending", content: h("p", { id: "tab1" }, "Hot 🔥") }] }),
    h(Accordion, { items: [{ title: "Is it free?", content: h("p", { id: "acc0" }, "Yep.") }, { title: "Need React?", content: "Nope." }] }),
    h(Alert, { tone: "warning", title: "Maintenance tonight", onClose: () => log("alert closed") }, h("p", null, "Uploads pause from 2 to 3 am UTC.")),
  );
}
createRoot(document.getElementById("root")).render(h(StrictMode, null, h(App)));
