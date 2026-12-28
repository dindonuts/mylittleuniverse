// You don't need to edit this file to add websites. Use websites.js.
const $ = id => document.getElementById(id);
const STATUS = { "active": "Active", "coming-soon": "Coming soon", "inactive": "Inactive" };
const problems = [];

// Storage can be blocked by some browsers, so fail quietly.
const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

const text = (value, fallback = "") => String(value ?? "").trim() || fallback;

function safeUrl(value) {
  if (!text(value)) return "";
  try {
    const u = new URL(text(value), location.href);
    return ["http:", "https:", location.protocol].includes(u.protocol) ? u.href : "";
  } catch { return ""; }
}

// ---------- Read and check the registry ----------
function readRegistry() {
  if (typeof websites === "undefined" || !Array.isArray(websites)) {
    problems.push("websites.js could not be read. Check for a missing comma, quote, or bracket.");
    return [];
  }
  const ids = new Set();
  return websites.flatMap((w, order) => {
    if (!w || !text(w.name)) { problems.push(`Entry ${order + 1} was skipped because it has no name.`); return []; }
    const name = text(w.name);
    let id = text(w.id, name.toLowerCase().replace(/\s+/g, "-"));
    if (ids.has(id)) {
      problems.push(`"${name}" repeats the id "${id}". Give it a unique id.`);
      id += "-" + order;
    }
    ids.add(id);
    const url = safeUrl(w.url);
    let status = text(w.status).toLowerCase();
    if (!STATUS[status]) { problems.push(`"${name}" has an unknown status, so it is shown as inactive.`); status = "inactive"; }
    if (status === "active" && !url) problems.push(`"${name}" is active but its link is missing or invalid.`);
    return [{ id, name, url, status, order,
      description: text(w.description, "No description yet."),
      category: text(w.category, "Uncategorized"),
      icon: text(w.icon, "✨") }];
  });
}

const sites = readRegistry();
const categories = [...new Set(sites.map(s => s.category))].sort();
let favorites = load("mlu-favorites", []);
if (!Array.isArray(favorites)) favorites = [];
let category = "all";

// ---------- Build elements (textContent keeps your text safe) ----------
function el(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}

function card(s) {
  const box = el("article", "card " + s.status);
  const liked = favorites.includes(s.id);
  const heart = el("button", "fav", liked ? "♥" : "♡");
  heart.type = "button";
  heart.setAttribute("aria-pressed", liked);
  heart.setAttribute("aria-label", "Favorite " + s.name);
  heart.onclick = () => {
    const list = heart.closest(".grid").id;
    favorites = liked ? favorites.filter(f => f !== s.id) : [...favorites, s.id];
    save("mlu-favorites", favorites);
    render();
    $(list).querySelector(`[data-id="${CSS.escape(s.id)}"] .fav`)?.focus();
  };
  box.dataset.id = s.id;

  const canOpen = s.status === "active" && s.url;
  const button = el(canOpen ? "a" : "button", "btn",
    canOpen ? "OPEN WEBSITE" : s.status === "coming-soon" ? "Coming soon" : "Unavailable");
  if (canOpen) { button.href = s.url; button.target = "_blank"; button.rel = "noopener"; }
  else { button.type = "button"; button.disabled = true; }

  box.append(heart, el("span", "icon", s.icon), el("h3", "", s.name), el("p", "", s.description),
    el("span", "tag", s.category), el("span", "tag status " + s.status, STATUS[s.status]), button);
  return box;
}

function fill(id, list, emptyMessage) {
  $(id).replaceChildren(...(list.length ? list.map(card) : [el("p", "empty", emptyMessage)]));
}

function render() {
  const query = $("search").value.trim().toLowerCase();
  const status = $("status").value;
  const sort = $("sort").value;
  const shown = sites
    .filter(s => (s.name + " " + s.description).toLowerCase().includes(query))
    .filter(s => category === "all" || s.category === category)
    .filter(s => status === "all" || s.status === status)
    .sort((a, b) => sort === "new" ? b.order - a.order :
      a.name.localeCompare(b.name) * (sort === "za" ? -1 : 1));

  fill("cards", shown, sites.length ? "No stars match that search. Try another word or reset the filters. ☁️"
                                    : "Your universe is waiting. Add a website in websites.js. 🌷");
  fill("favList", sites.filter(s => favorites.includes(s.id)), "Tap ♡ on a card to keep it here.");
  fill("recentList", sites.slice(-3).reverse(), "New creations will appear here.");

  $("categories").replaceChildren(...["all", ...categories].map(c => {
    const b = el("button", "", c === "all" ? "All categories" : c);
    b.type = "button";
    b.setAttribute("aria-pressed", c === category);
    b.onclick = () => {
      category = c; render();
      [...$("categories").children].find(x => x.getAttribute("aria-pressed") === "true")?.focus();
    };
    return b;
  }));
}

// ---------- Start ----------
const count = status => sites.filter(s => s.status === status).length;
[["Websites", sites.length], ["Active", count("active")], ["Coming soon", count("coming-soon")], ["Categories", categories.length]]
  .forEach(([label, value]) => {
    const box = el("div");
    box.append(el("dt", "", label), el("dd", "", String(value)));
    $("stats").append(box);
  });

const now = new Date(), hour = now.getHours();
$("greeting").textContent = (hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening") + ", lovely";
$("date").textContent = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
$("notice").textContent = problems.length ? "⚠️ " + problems.join(" ") : "";

$("search").oninput = $("status").onchange = $("sort").onchange = render;
$("reset").onclick = () => {
  $("search").value = ""; $("status").value = "all"; $("sort").value = "az"; category = "all"; render();
};

// Reduced motion: follows the device setting until you choose.
let calm = load("mlu-calm", matchMedia("(prefers-reduced-motion: reduce)").matches);
function applyMotion() {
  document.documentElement.classList.toggle("calm", calm);
  $("motion").textContent = calm ? "Turn motion on" : "Reduce motion";
}
$("motion").onclick = () => { calm = !calm; save("mlu-calm", calm); applyMotion(); };
applyMotion();

for (let i = 0; i < 18; i++) {
  const star = el("span", "", ["✦", "✧", "♡", "⋆"][i % 4]);
  star.style.cssText = `left:${Math.random() * 96}%;top:${Math.random() * 96}%;animation-delay:-${Math.random() * 5}s`;
  $("sky").append(star);
}
render();
