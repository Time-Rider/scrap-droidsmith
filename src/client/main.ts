import {
  isPartsCatalog,
  type Part,
  type PartsCatalog,
} from "../shared/catalog.js";
import {
  filterArchetypes,
  isArchetypeCatalog,
  type ArchetypeCatalog,
  type DroidArchetype,
} from "../shared/archetypes.js";
import { initializeWorkbench } from "./workbench.js";
import { providesMovement } from "../shared/assembly/index.js";
import "./style.css";

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) {
  throw new Error("App root element was not found");
}
const appRoot: HTMLDivElement = root;

let parts: Part[] = [];
let searchTerm = "";
let selectedCategory = "all";

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });

const formatKey = (key: string): string =>
  key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (letter) => letter.toUpperCase())
    .replace(/Kg\b/g, "(kg)")
    .replace(/Tb\b/g, "(TB)")
    .replace(/M\b/g, "(m)");

const formatValue = (value: string | number | boolean | string[]): string => {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
};

function renderGlyph(part: Pick<Part, "name" | "glyph">): string {
  const paths = part.glyph.paths
    .map(
      (path) =>
        `<path d="${escapeHtml(path)}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
    )
    .join("");
  return `<svg viewBox="0 0 48 48" role="img" aria-label="${escapeHtml(part.name)} icon">${paths}</svg>`;
}

function renderPartCard(part: Part, index = 0, draggable = false): string {
  const characteristics = Object.entries(part.characteristics)
    .map(
      ([key, value]) =>
        `<div class="characteristic"><dt>${escapeHtml(formatKey(key))}</dt><dd>${escapeHtml(formatValue(value))}</dd></div>`,
    )
    .join("");
  const glyph = draggable
    ? `<button type="button" class="part-glyph part-add" aria-label="Add ${escapeHtml(part.name)} to workbench" title="Add to workbench">${renderGlyph(part)}</button>`
    : `<div class="part-glyph">${renderGlyph(part)}</div>`;
  const required = part.category === "Chassis" || part.category === "Head / Sensor Pod";
  const movement = providesMovement(part);
  const requirementLabel = required ? "Required" : movement ? "Required option" : "Optional";
  const requirementTitle = part.category === "Chassis"
    ? "Choose exactly one chassis for the base assembly."
    : part.category === "Head / Sensor Pod"
      ? "Choose exactly one head / sensor pod for every body shape."
      : movement
        ? "Choose at least one movement-capable locomotion or propulsion part; these are alternatives."
        : "Optional for the base assembly; specific roles may require this type of equipment.";

  return `
    <article class="part-card"${draggable ? ` draggable="true" data-part-id="${escapeHtml(part.id)}"` : ""} style="--card-index: ${index}">
      <div class="part-card__top">
        ${glyph}
        <div class="part-badges">
          <span class="requirement-badge${required ? " requirement-badge--required" : ""}" title="${escapeHtml(requirementTitle)}">${requirementLabel}</span>
          <span class="tier-badge">${escapeHtml(part.tier)}</span>
        </div>
      </div>
      <div class="part-card__heading">
        <span class="part-category">${escapeHtml(part.category)}</span>
        <h3>${escapeHtml(part.name)}</h3>
      </div>
      <p class="part-description">${escapeHtml(part.description)}</p>
      <dl class="characteristics">${characteristics}</dl>
    </article>`;
}

function renderPartCards(): void {
  const list = document.querySelector<HTMLDivElement>("#parts-list");
  const count = document.querySelector<HTMLSpanElement>("#visible-count");
  if (!list || !count) return;

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filtered = parts.filter((part) => {
    const categoryMatches =
      selectedCategory === "all" || part.category === selectedCategory;
    const searchable = [
      part.name,
      part.category,
      part.tier,
      part.description,
      ...Object.entries(part.characteristics).flatMap(([key, value]) => [
        key,
        formatValue(value),
      ]),
    ]
      .join(" ")
      .toLowerCase();
    return categoryMatches && searchable.includes(normalizedSearch);
  });

  count.textContent = `${filtered.length} ${filtered.length === 1 ? "part" : "parts"}`;
  list.innerHTML = filtered.length
    ? filtered
        .map((part, index) => renderPartCard(part, index, true))
        .join("")
    : `<div class="empty-state"><span class="empty-state__mark">⌕</span><p>No matching salvage found.</p><span>Try another search or category.</span></div>`;
}

function renderGuidanceSection(title: string, suggestions: string[]): string {
  if (suggestions.length === 0) return "";
  return `
    <h4>${escapeHtml(title)}</h4>
    <ul>${suggestions.map((suggestion) => `<li>${escapeHtml(suggestion)}</li>`).join("")}</ul>`;
}

function renderArchetypes(archetypes: readonly DroidArchetype[]): string {
  if (archetypes.length === 0) {
    return `<div class="empty-state"><p>No matching archetypes.</p><span>Try another characteristic.</span></div>`;
  }
  return archetypes.map((archetype) => `
    <article class="archetype-card">
      <div class="part-glyph archetype-glyph">${renderGlyph(archetype)}</div>
      <span class="part-category">${escapeHtml(archetype.role)}</span>
      <h3><button type="button" class="archetype-toggle" aria-label="${escapeHtml(archetype.name)} details" aria-expanded="false" aria-controls="archetype-details-${escapeHtml(archetype.id)}">${escapeHtml(archetype.name)}</button></h3>
      <p class="archetype-description">${escapeHtml(archetype.description)}</p>
      <p class="archetype-examples"><strong>Popular models:</strong> ${archetype.examples.map(escapeHtml).join(", ")}</p>
      <div id="archetype-details-${escapeHtml(archetype.id)}" class="archetype-details" hidden>
        ${renderGuidanceSection("Characteristics", archetype.characteristics)}
        ${renderGuidanceSection("Functional requirements", archetype.requirements)}
        ${renderGuidanceSection("Core suggestions", archetype.coreSuggestions)}
        ${renderGuidanceSection("Options / alternatives", archetype.options)}
        ${renderGuidanceSection("Generally avoid", archetype.avoid)}
        ${renderGuidanceSection("Compatibility notes", archetype.compatibilityNotes)}
      </div>
    </article>
  `).join("");
}

function renderPlayground(catalog: PartsCatalog, archetypes: ArchetypeCatalog): void {
  parts = catalog.parts;
  const categories = [...new Set(catalog.parts.map((part) => part.category))].sort();
  const characteristics = [
    ...new Set(archetypes.archetypes.flatMap((archetype) => archetype.characteristics)),
  ].sort();
  appRoot.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <a class="brand" href="${escapeHtml(import.meta.env.BASE_URL)}" aria-label="Scrap-Droidsmith home">
          <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="brand-copy"><strong>SCRAP<span>•</span>DROIDSMITH</strong><small>FIELD WORKBENCH / OUTER RIM</small></span>
        </a>
        <svg class="desert-sketch" viewBox="0 0 180 64" role="img" aria-label="A Jawa assembling a droid from salvaged parts on sandy dunes beneath twin suns">
          <circle class="desert-sketch__sun" cx="23" cy="21" r="10"/>
          <circle class="desert-sketch__sun desert-sketch__sun--small" cx="46" cy="14" r="6"/>
          <path class="desert-sketch__dune--far" d="M2 48Q31 25 68 42T178 39V61H2Z"/>
          <path class="desert-sketch__dune--near" d="M2 55Q48 42 93 51T178 47V61H2Z"/>
          <g class="desert-sketch__scrap">
            <path d="M151 53l7-10 9 6-7 10zM163 56l5-8 9 8zM21 57l5-8 11 5-2 5"/>
            <circle cx="146" cy="56" r="4"/>
            <path d="M39 54h9v5h-9z"/>
          </g>
          <g class="desert-sketch__droid">
            <path d="M116 29h23v21h-23zM115 26q12-19 25 0zM120 50v8h-7m22-8v8h7"/>
            <path class="desert-sketch__open-panel" d="M122 34h11v11h-11z"/>
            <path class="desert-sketch__wiring" d="M125 35v4h5v5m-8-3h5m5-7l7-3 3 12-9 2"/>
            <circle class="desert-sketch__hood" cx="131" cy="22" r="2.5"/>
            <path d="M139 32l7 6v8"/>
          </g>
          <path class="desert-sketch__robe" d="M70 31Q70 19 83 11Q96 17 99 30L104 57Q84 63 62 57Z"/>
          <path class="desert-sketch__hood" d="M75 29Q77 21 85 18Q94 21 96 29L92 36H79Z"/>
          <circle class="desert-sketch__eye" cx="85" cy="27" r="1.8"/>
          <circle class="desert-sketch__eye" cx="92" cy="26" r="1.8"/>
          <path class="desert-sketch__seam" d="M73 37l23 13M71 43l24 13M82 42l-3 16"/>
          <path class="desert-sketch__robe" d="M93 33l12 6 9-6 4 6-12 9-17-7Z"/>
          <path class="desert-sketch__tool" d="M112 36l8-6m0 0l-2-5m2 5l5 1"/>
          <path class="desert-sketch__spark" d="M119 20l-1-3m7 6l3-2m-5-6l2-3"/>
          <path class="desert-sketch__ground" d="M3 61H177M7 56h6m40 1h4m108-17h8"/>
        </svg>
      </header>

      <main>
        <section class="workbench" aria-label="Droid assembly playground">
          <section class="bench-panel catalog-panel" aria-labelledby="catalog-title">
            <div class="panel-heading">
              <div class="panel-heading__title">
                <h2 id="catalog-title">Parts Catalog</h2>
              </div>
            </div>
            <div class="sidebar-tabs" role="tablist" aria-label="Reference library">
              <button type="button" id="parts-tab" role="tab" aria-selected="true" aria-controls="parts-view">Parts Catalog</button>
              <button type="button" id="archetypes-tab" role="tab" aria-selected="false" aria-controls="archetypes-view" tabindex="-1">Droid Archetypes</button>
            </div>
            <div id="parts-view" role="tabpanel" aria-labelledby="parts-tab">
            <div class="catalog-tools">
              <label class="search-box">
                <span aria-hidden="true">⌕</span>
                <input id="part-search" type="search" placeholder="Search the salvage..." autocomplete="off" aria-label="Search parts catalog" />
                <kbd>/</kbd>
              </label>
              <label class="filter-select">
                <span class="sr-only">Filter by part category</span>
                <select id="category-filter">
                  <option value="all">All categories</option>
                  ${categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("")}
                </select>
                <span aria-hidden="true">⌄</span>
              </label>
            </div>
            <div class="list-meta"><span>AVAILABLE STOCK</span><span id="visible-count"></span></div>
            <div id="parts-list" class="parts-list" aria-live="polite"></div>
            </div>
            <div id="archetypes-view" role="tabpanel" aria-labelledby="archetypes-tab" tabindex="0" hidden>
              <div class="archetype-tools">
                <label class="filter-select">
                  <span class="sr-only">Filter archetypes by characteristic</span>
                  <select id="archetype-filter">
                    <option value="all">All characteristics</option>
                    ${characteristics.map((characteristic) => `<option value="${escapeHtml(characteristic)}">${escapeHtml(characteristic)}</option>`).join("")}
                  </select>
                  <span aria-hidden="true">⌄</span>
                </label>
              </div>
              <div class="list-meta"><span>ROLE &amp; BUILD GUIDES</span><span id="archetype-count" aria-live="polite" aria-atomic="true">${archetypes.archetypes.length} archetypes</span></div>
              <div class="archetypes-list">${renderArchetypes(archetypes.archetypes)}</div>
            </div>
          </section>

          <section class="bench-panel empty-panel scrapyard-panel" aria-labelledby="yard-title">
            <div class="panel-heading">
              <div class="panel-heading__title">
                <h2 id="yard-title">Scrapyard</h2>
              </div>
            </div>
          </section>

          <section class="bench-panel empty-panel hangar-panel" aria-labelledby="hangar-title">
            <div class="panel-heading">
              <div class="panel-heading__title">
                <h2 id="hangar-title">Droid Hangar</h2>
              </div>
            </div>
            <div class="hangar-content">
              <div id="hangar-list" class="hangar-list"></div>
            </div>
          </section>

          <section class="bench-panel workbench-panel" aria-labelledby="workbench-title">
            <div class="panel-heading workbench-heading">
              <div class="workbench-heading__summary">
                <h2 id="workbench-title"><button type="button" id="workbench-toggle" aria-expanded="true" aria-controls="workbench-body">Workbench</button><span id="workbench-count">0 parts</span></h2>
                <p id="workbench-validation" class="workbench-validation" role="status" aria-atomic="true"></p>
              </div>
              <div class="workbench-actions">
                <button type="button" id="save-droid" aria-describedby="workbench-validation" disabled>Assemble droid</button>
                <button type="button" id="clear-workbench" disabled>Clear all</button>
              </div>
            </div>
            <div id="workbench-body">
              <div id="workbench-dropzone" class="workbench-dropzone" role="region" aria-label="Drop catalog parts onto the workbench" aria-describedby="workbench-hint" tabindex="-1">
                <p id="workbench-hint">Drag parts here, or click a catalog glyph to add.</p>
                <ul id="workbench-parts" class="workbench-parts" aria-label="Workbench parts"></ul>
              </div>
            </div>
            <p id="workbench-status" class="sr-only" role="status"></p>
          </section>
        </section>
      </main>

    </div>
    <div id="workbench-preview" class="workbench-preview" role="tooltip" hidden></div>`;

  const searchInput = document.querySelector<HTMLInputElement>("#part-search");
  const categoryFilter = document.querySelector<HTMLSelectElement>("#category-filter");
  const partsTab = document.querySelector<HTMLButtonElement>("#parts-tab");
  const archetypesTab = document.querySelector<HTMLButtonElement>("#archetypes-tab");
  const partsView = document.querySelector<HTMLDivElement>("#parts-view");
  const archetypesView = document.querySelector<HTMLDivElement>("#archetypes-view");
  const sidebarTitle = document.querySelector<HTMLHeadingElement>("#catalog-title");
  const archetypeFilter = document.querySelector<HTMLSelectElement>("#archetype-filter");
  const archetypeList = document.querySelector<HTMLDivElement>(".archetypes-list");
  const archetypeCount = document.querySelector<HTMLSpanElement>("#archetype-count");
  if (
    !searchInput || !categoryFilter || !partsTab || !archetypesTab ||
    !partsView || !archetypesView || !sidebarTitle ||
    !archetypeFilter || !archetypeList || !archetypeCount
  ) {
    throw new Error("Reference library elements were not found");
  }

  const selectView = (view: "parts" | "archetypes"): void => {
    const showParts = view === "parts";
    partsView.hidden = !showParts;
    archetypesView.hidden = showParts;
    partsTab.setAttribute("aria-selected", String(showParts));
    archetypesTab.setAttribute("aria-selected", String(!showParts));
    partsTab.tabIndex = showParts ? 0 : -1;
    archetypesTab.tabIndex = showParts ? -1 : 0;
    sidebarTitle.textContent = showParts ? "Parts Catalog" : "Droid Archetypes";
  };

  const tabs = [partsTab, archetypesTab];
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectView(index === 0 ? "parts" : "archetypes"));
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? 1 : 1 - index;
      selectView(nextIndex === 0 ? "parts" : "archetypes");
      tabs[nextIndex]?.focus();
    });
  });

  archetypeFilter.addEventListener("change", () => {
    const filtered = filterArchetypes(archetypes.archetypes, archetypeFilter.value);
    archetypeList.innerHTML = renderArchetypes(filtered);
    archetypeCount.textContent = `${filtered.length} ${filtered.length === 1 ? "archetype" : "archetypes"}`;
    archetypeList.scrollTop = 0;
  });
  archetypeList.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const toggle = event.target.closest<HTMLButtonElement>(".archetype-toggle");
    if (!toggle) return;
    const detailsId = toggle.getAttribute("aria-controls");
    const details = detailsId ? document.getElementById(detailsId) : null;
    if (!details) throw new Error("Archetype details panel was not found");
    const expanded = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(expanded));
    details.hidden = !expanded;
  });

  searchInput?.addEventListener("input", () => {
    searchTerm = searchInput.value;
    renderPartCards();
  });
  categoryFilter?.addEventListener("change", () => {
    selectedCategory = categoryFilter.value;
    renderPartCards();
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "/" &&
      !(event.target instanceof HTMLInputElement) &&
      !(event.target instanceof HTMLTextAreaElement)
    ) {
      event.preventDefault();
      selectView("parts");
      searchInput?.focus();
    }
  });

  renderPartCards();
  initializeWorkbench(parts, renderGlyph, renderPartCard);
}

async function loadCatalog(): Promise<void> {
  try {
    const source = import.meta.env.MODE === "pages" ? `${import.meta.env.BASE_URL}api/` : "/api/";
    const extension = import.meta.env.MODE === "pages" ? ".json" : "";
    const [response, archetypesResponse] = await Promise.all([
      fetch(`${source}catalog${extension}`),
      fetch(`${source}archetypes${extension}`),
    ]);
    if (!response.ok || !archetypesResponse.ok) {
      throw new Error(`Reference library request failed: catalog ${response.status}, archetypes ${archetypesResponse.status}`);
    }
    const [catalog, archetypes]: [unknown, unknown] = await Promise.all([
      response.json(),
      archetypesResponse.json(),
    ]);
    if (!isPartsCatalog(catalog)) {
      throw new Error("Catalog response has an invalid format");
    }
    if (!isArchetypeCatalog(archetypes)) {
      throw new Error("Archetype guide response has an invalid format");
    }
    renderPlayground(catalog, archetypes);
  } catch (error) {
    console.error("Unable to load the reference library", error);
    appRoot.innerHTML = `
      <main class="load-error">
        <span>REFERENCE LIBRARY OFFLINE</span>
        <h1>Can't reach the salvage ledger.</h1>
        <p>${import.meta.env.MODE === "pages" ? "The reference catalogs could not be loaded. Reload this page or check the deployment." : "Make sure the Scrap-Droidsmith server is running, then reload this page."}</p>
        <button type="button" onclick="window.location.reload()">Try again</button>
      </main>`;
  }
}

void loadCatalog();
