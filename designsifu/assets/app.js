import { SERVICES, DISTRICTS, CATEGORIES } from "./data.js";

const els = {
  q: /** @type {HTMLInputElement} */ (document.getElementById("q")),
  district: /** @type {HTMLSelectElement} */ (document.getElementById("district")),
  category: /** @type {HTMLSelectElement} */ (document.getElementById("category")),
  budget: /** @type {HTMLSelectElement} */ (document.getElementById("budget")),
  verifiedOnly: /** @type {HTMLInputElement} */ (document.getElementById("verifiedOnly")),
  availableSoon: /** @type {HTMLInputElement} */ (document.getElementById("availableSoon")),
  reset: /** @type {HTMLButtonElement} */ (document.getElementById("reset")),
  results: /** @type {HTMLElement} */ (document.getElementById("results")),
  empty: /** @type {HTMLElement} */ (document.getElementById("empty")),
  resultCount: /** @type {HTMLElement} */ (document.getElementById("resultCount")),
  year: /** @type {HTMLElement} */ (document.getElementById("year")),
};

function uniqSorted(values) {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
}

function normalize(s) {
  return (s ?? "").toString().trim().toLowerCase();
}

function tokensForService(svc) {
  const parts = [
    svc.name,
    svc.baseDistrict,
    ...(svc.serves ?? []),
    ...(svc.categories ?? []),
    ...(svc.tags ?? []),
    ...(svc.languages ?? []),
    ...(svc.highlights ?? []),
    svc.budget,
  ];
  return normalize(parts.filter(Boolean).join(" | "));
}

const INDEX = SERVICES.map((svc) => ({ svc, haystack: tokensForService(svc) }));

function populateSelect(selectEl, values) {
  for (const v of values) {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    selectEl.appendChild(opt);
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function badge(label, kind) {
  const cls = kind ? `badge badge--${kind}` : "badge";
  return `<span class="${cls}">${escapeHtml(label)}</span>`;
}

function linkButton(href, label) {
  if (!href) return "";
  const safe = escapeHtml(label);
  const safeHref = escapeHtml(href);
  return `<a class="link" href="${safeHref}" target="_blank" rel="noopener noreferrer">${safe}</a>`;
}

function renderCard(svc) {
  const badges = [badge(svc.budget || "$$", null)];
  if (svc.verified) badges.push(badge("Verified", "verified"));
  if (svc.availableSoon) badges.push(badge("Available soon", "soon"));

  const tags = (svc.tags ?? []).slice(0, 8).map((t) => `<span class="tag">${escapeHtml(t)}</span>`);

  const serves = (svc.serves ?? []).join(", ");
  const cats = (svc.categories ?? []).join(", ");
  const langs = (svc.languages ?? []).join(", ");

  const website = svc.contact?.website || "";
  const phone = svc.contact?.phone || "";
  const telHref = phone ? `tel:${phone.replace(/\s+/g, "")}` : "";

  return `
    <article class="card" aria-label="${escapeHtml(svc.name)}">
      <div class="card__top">
        <h3 class="card__name">${escapeHtml(svc.name)}</h3>
        <div class="card__badges">${badges.join("")}</div>
      </div>

      <div class="card__meta">
        <div class="kv"><div class="kv__k">Base</div><div class="kv__v">${escapeHtml(svc.baseDistrict)}</div></div>
        <div class="kv"><div class="kv__k">Serves</div><div class="kv__v">${escapeHtml(serves || "—")}</div></div>
        <div class="kv"><div class="kv__k">Category</div><div class="kv__v">${escapeHtml(cats || "—")}</div></div>
        <div class="kv"><div class="kv__k">Languages</div><div class="kv__v">${escapeHtml(langs || "—")}</div></div>
      </div>

      <div class="tags" aria-label="Tags">${tags.join("")}</div>

      <div class="links" aria-label="Links">
        ${linkButton(website, "Website")}
        ${linkButton(telHref, phone ? `Call ${phone}` : "")}
      </div>
    </article>
  `;
}

function filterServices() {
  const q = normalize(els.q.value);
  const district = els.district.value;
  const category = els.category.value;
  const budget = els.budget.value;
  const verifiedOnly = els.verifiedOnly.checked;
  const availableSoon = els.availableSoon.checked;

  return INDEX.filter(({ svc, haystack }) => {
    if (q && !haystack.includes(q)) return false;
    if (district) {
      const ok = svc.baseDistrict === district || (svc.serves ?? []).includes(district);
      if (!ok) return false;
    }
    if (category && !(svc.categories ?? []).includes(category)) return false;
    if (budget && svc.budget !== budget) return false;
    if (verifiedOnly && !svc.verified) return false;
    if (availableSoon && !svc.availableSoon) return false;
    return true;
  }).map(({ svc }) => svc);
}

function render() {
  const filtered = filterServices();
  els.resultCount.textContent = String(filtered.length);

  els.results.setAttribute("aria-busy", "true");
  els.results.innerHTML = filtered.map(renderCard).join("");
  els.results.setAttribute("aria-busy", "false");

  els.empty.hidden = filtered.length !== 0;
}

function wire() {
  populateSelect(els.district, uniqSorted(DISTRICTS));
  populateSelect(els.category, uniqSorted(CATEGORIES));

  els.year.textContent = String(new Date().getFullYear());

  const onChange = () => render();

  els.q.addEventListener("input", onChange);
  els.district.addEventListener("change", onChange);
  els.category.addEventListener("change", onChange);
  els.budget.addEventListener("change", onChange);
  els.verifiedOnly.addEventListener("change", onChange);
  els.availableSoon.addEventListener("change", onChange);

  els.reset.addEventListener("click", () => {
    els.q.value = "";
    els.district.value = "";
    els.category.value = "";
    els.budget.value = "";
    els.verifiedOnly.checked = false;
    els.availableSoon.checked = false;
    render();
    els.q.focus();
  });

  render();
}

wire();
