const KEYS = ["region", "origin", "party"];
const LABELS = { region: "Élu·e en", origin: "Originaire de", party: "Parti" };
const UNKNOWN = "__none__";
const UNKNOWN_LABEL = { region: "Non renseignée", origin: "À compléter", party: "Non renseigné" };
const PARTY_COLORS = {
  RDPC: "#1f6fb5", SDF: "#1a8a3f", UNDP: "#2b9bd6", UDC: "#d97a00",
  PCRN: "#7a3db8", FSNC: "#c0392b", MDR: "#8d6e63", UMS: "#e84393",
};

const $ = (s) => document.querySelector(s);
const norm = (s) => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const valueOf = (d, key) => d[key] || UNKNOWN;
const labelOf = (key, v) => (v === UNKNOWN ? UNKNOWN_LABEL[key] : v);

const state = { q: "", region: new Set(), origin: new Set(), party: new Set() };
let deputes = [];
const totals = {};

/* ---------- URL state ---------- */
function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  state.q = p.get("q") || "";
  for (const k of KEYS) state[k] = new Set(p.getAll(k));
}
function writeHash() {
  const p = new URLSearchParams();
  if (state.q) p.set("q", state.q);
  for (const k of KEYS) for (const v of state[k]) p.append(k, v);
  const h = p.toString();
  history.replaceState(null, "", h ? `#${h}` : location.pathname + location.search);
}

/* ---------- Filtering ---------- */
function matches(d, skipKey) {
  if (state.q) {
    const hay = norm(`${d.name} ${d.circonscription} ${d.region} ${d.origin} ${d.party} ${d.partyName}`);
    if (!norm(state.q).split(/\s+/).every((t) => hay.includes(t))) return false;
  }
  for (const k of KEYS) {
    if (k !== skipKey && state[k].size && !state[k].has(valueOf(d, k))) return false;
  }
  return true;
}

/* ---------- Rendering ---------- */
function originHtml(d) {
  if (!d.origin) return `<span class="origin unknown">Origine à compléter</span>`;
  const est = d.originConfidence === "low" ? ` <span class="est" title="Supposée être la région de la circonscription">≈</span>` : "";
  return `<span class="origin">Originaire : ${esc(d.origin)}${est}</span>`;
}

function cardHtml(d, i) {
  const loc = [d.circonscription, d.region].filter(Boolean).join(" · ") || "Circonscription non renseignée";
  return `<li><button class="card" type="button" data-i="${i}">
    <img class="photo" src="${esc(d.photo)}" alt="" loading="lazy" decoding="async" width="360" height="480">
    <div class="card-body">
      <p class="name">${esc(d.name)}</p>
      <span class="party" style="--c:${PARTY_COLORS[d.party] || "#888"}"><i></i>${esc(d.party)}</span>
      <span class="meta">${esc(loc)}</span>
      ${originHtml(d)}
    </div>
  </button></li>`;
}

function renderGrid(list) {
  $("#grid").innerHTML = list.map((d) => cardHtml(d, deputes.indexOf(d))).join("");
  $("#empty").hidden = list.length > 0;
  const n = list.length;
  $("#count").innerHTML = `<strong>${n}</strong> député${n > 1 ? "s" : ""} sur ${deputes.length}`;
  $("#apply-count").textContent = n;
}

function renderFilters() {
  for (const key of KEYS) {
    const counts = new Map();
    for (const d of deputes) if (matches(d, key)) counts.set(valueOf(d, key), (counts.get(valueOf(d, key)) || 0) + 1);
    const all = [...new Set(deputes.map((d) => valueOf(d, key)))].sort((a, b) =>
      a === UNKNOWN ? 1 : b === UNKNOWN ? -1 : key === "party"
        ? totals[key].get(b) - totals[key].get(a) || a.localeCompare(b)
        : a.localeCompare(b, "fr"));
    const box = document.querySelector(`fieldset[data-key="${key}"] .opts`);
    box.innerHTML = all.map((v) => {
      const c = counts.get(v) || 0;
      return `<label class="opt${c ? "" : " zero"}"><input type="checkbox" data-key="${key}" value="${esc(v)}"${state[key].has(v) ? " checked" : ""}><span>${esc(labelOf(key, v))} <small>${c}</small></span></label>`;
    }).join("");
  }
}

function renderChips() {
  const chips = [];
  for (const k of KEYS) for (const v of state[k]) {
    chips.push(`<button type="button" class="chip" data-key="${k}" data-value="${esc(v)}" aria-label="Retirer ${esc(labelOf(k, v))}"><small>${LABELS[k]}</small> ${esc(labelOf(k, v))}</button>`);
  }
  $("#chips").innerHTML = chips.join("");
  const n = KEYS.reduce((s, k) => s + state[k].size, 0);
  $("#filter-count").hidden = !n;
  $("#filter-count").textContent = n;
}

function render() {
  renderGrid(deputes.filter((d) => matches(d)));
  renderFilters();
  renderChips();
  writeHash();
}

/* ---------- Detail ---------- */
function openDetail(d) {
  const loc = (v) => esc(v || "Non renseignée");
  const origin = d.origin
    ? `${esc(d.origin)}${d.originConfidence === "low" ? ' <span class="est">≈ supposée</span>' : ""}`
    : '<span class="origin unknown">À compléter</span>';
  $("#detail .d-body").innerHTML = `
    <img src="${esc(d.photo)}" alt="Portrait de ${esc(d.name)}">
    <div class="d-info">
      <h2 id="d-name">${esc(d.name)}</h2>
      <span class="party" style="--c:${PARTY_COLORS[d.party] || "#888"}"><i></i>${esc(d.partyName)} (${esc(d.party)})</span>
      <dl>
        <dt>Circonscription</dt><dd>${loc(d.circonscription)}</dd>
        <dt>Région d'élection</dt><dd>${loc(d.region)}</dd>
        <dt>Région d'origine</dt><dd>${origin}</dd>
      </dl>
      ${d.note ? `<p class="note">${esc(d.note)}</p>` : ""}
      <a href="https://assnatcm.com/fr/deputes/annuaire/${encodeURIComponent(d.slug)}" target="_blank" rel="noopener">Fiche officielle ↗</a>
    </div>`;
  $("#detail").showModal();
}

/* ---------- Filter sheet (mobile) ---------- */
const sheet = $("#filters");
function setSheet(open) {
  sheet.classList.toggle("open", open);
  $("#scrim").hidden = !open;
  $("#open-filters").setAttribute("aria-expanded", open);
  document.body.style.overflow = open ? "hidden" : "";
  if (open) $("#close-filters").focus();
}

/* ---------- Events ---------- */
function bind() {
  let t;
  $("#q").addEventListener("input", (e) => {
    clearTimeout(t);
    t = setTimeout(() => { state.q = e.target.value.trim(); render(); }, 120);
  });
  sheet.addEventListener("change", (e) => {
    const el = e.target;
    if (!el.dataset.key) return;
    state[el.dataset.key][el.checked ? "add" : "delete"](el.value);
    render();
  });
  $("#chips").addEventListener("click", (e) => {
    const c = e.target.closest(".chip");
    if (!c) return;
    state[c.dataset.key].delete(c.dataset.value);
    render();
  });
  $("#reset").addEventListener("click", () => { for (const k of KEYS) state[k].clear(); render(); });
  $("#grid").addEventListener("click", (e) => {
    const c = e.target.closest(".card");
    if (c) openDetail(deputes[+c.dataset.i]);
  });
  $("#detail").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
  $("#open-filters").addEventListener("click", () => setSheet(true));
  $("#close-filters").addEventListener("click", () => setSheet(false));
  $("#apply").addEventListener("click", () => setSheet(false));
  $("#scrim").addEventListener("click", () => setSheet(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && sheet.classList.contains("open")) setSheet(false); });
}

async function init() {
  readHash();
  $("#q").value = state.q;
  deputes = await (await fetch("data/deputes.json")).json();
  for (const k of KEYS) {
    totals[k] = new Map();
    for (const d of deputes) totals[k].set(valueOf(d, k), (totals[k].get(valueOf(d, k)) || 0) + 1);
  }
  bind();
  render();
}

init().catch((err) => {
  $("#count").textContent = "Impossible de charger les données.";
  console.error(err);
});
