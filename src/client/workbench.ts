import type { Part } from "../shared/catalog.js";
import { validateAssembly } from "../shared/assembly/index.js";

const partTransferType = "application/x-scrap-droidsmith-part";

export function initializeWorkbench(
  parts: readonly Part[],
  renderGlyph: (part: Part) => string,
  renderPartCard: (part: Part) => string,
): void {
  const catalog = document.querySelector<HTMLDivElement>("#parts-list");
  const dropzone = document.querySelector<HTMLDivElement>("#workbench-dropzone");
  const list = document.querySelector<HTMLUListElement>("#workbench-parts");
  const count = document.querySelector<HTMLSpanElement>("#workbench-count");
  const clear = document.querySelector<HTMLButtonElement>("#clear-workbench");
  const status = document.querySelector<HTMLParagraphElement>("#workbench-status");
  const preview = document.querySelector<HTMLDivElement>("#workbench-preview");
  const playground = document.querySelector<HTMLElement>(".workbench");
  const toggle = document.querySelector<HTMLButtonElement>("#workbench-toggle");
  const body = document.querySelector<HTMLDivElement>("#workbench-body");
  const save = document.querySelector<HTMLButtonElement>("#save-droid");
  const hangar = document.querySelector<HTMLDivElement>("#hangar-list");
  const validationMessage = document.querySelector<HTMLParagraphElement>("#workbench-validation");
  if (!catalog || !dropzone || !list || !count || !clear || !status || !preview ||
    !playground || !toggle || !body || !save || !hangar || !validationMessage) {
    throw new Error("Assembly workbench elements were not found");
  }

  const partById = new Map(parts.map((part) => [part.id, part]));
  const configuredParts = new Map<HTMLLIElement, Part>();
  let nextDroidId = 1;
  let previewTrigger: HTMLButtonElement | null = null;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  let dragDepth = 0;

  const hidePreview = (): void => {
    clearTimeout(hideTimer);
    preview.hidden = true;
    previewTrigger?.removeAttribute("aria-describedby");
    previewTrigger = null;
  };
  const scheduleHide = (): void => {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!preview.matches(":hover") && !previewTrigger?.matches(":hover, :focus")) {
        hidePreview();
      }
    }, 140);
  };
  const showPreview = (trigger: HTMLButtonElement, part: Part): void => {
    hidePreview();
    previewTrigger = trigger;
    preview.innerHTML = renderPartCard(part);
    preview.hidden = false;
    trigger.setAttribute("aria-describedby", preview.id);
    const anchor = trigger.getBoundingClientRect();
    const bounds = preview.getBoundingClientRect();
    const left = anchor.left - bounds.width - 12;
    const right = anchor.right + 12;
    preview.style.left = `${Math.max(12, Math.min(
      left >= 12 ? left : right,
      innerWidth - bounds.width - 12,
    ))}px`;
    preview.style.top = `${Math.max(12, Math.min(anchor.top, innerHeight - bounds.height - 12))}px`;
  };
  const setExpanded = (expanded: boolean): void => {
    hidePreview();
    toggle.setAttribute("aria-expanded", String(expanded));
    body.hidden = !expanded;
    playground.classList.toggle("workbench--collapsed", !expanded);
  };
  const updateWorkbench = (): boolean => {
    const total = configuredParts.size;
    const validation = validateAssembly([...configuredParts.values()]);
    count.textContent = `${total} ${total === 1 ? "part" : "parts"}`;
    clear.disabled = total === 0;
    save.disabled = !validation.valid;
    validationMessage.textContent = validation.valid
      ? "Ready to assemble."
      : validation.issues.join(" ");
    validationMessage.classList.toggle("workbench-validation--valid", validation.valid);
    return validation.valid;
  };
  const createPartTag = (part: Part): HTMLLIElement => {
    const tag = document.createElement("li");
    tag.className = "workbench-tag";
    const inspect = document.createElement("button");
    inspect.type = "button";
    inspect.className = "workbench-tag__inspect";
    inspect.setAttribute("aria-label", `${part.name} details`);
    const glyph = document.createElement("span");
    glyph.className = "workbench-tag__glyph";
    glyph.setAttribute("aria-hidden", "true");
    glyph.innerHTML = renderGlyph(part);
    const name = document.createElement("span");
    name.textContent = part.name;
    inspect.append(glyph, name);
    inspect.addEventListener("pointerenter", () => showPreview(inspect, part));
    inspect.addEventListener("pointerleave", scheduleHide);
    inspect.addEventListener("focus", () => showPreview(inspect, part));
    inspect.addEventListener("blur", scheduleHide);
    inspect.addEventListener("click", () => showPreview(inspect, part));
    tag.append(inspect);
    return tag;
  };
  const addPart = (id: string): void => {
    const part = partById.get(id);
    if (!part) {
      status.textContent = "This part is not in the catalog and cannot be added.";
      return;
    }

    setExpanded(true);
    const tag = createPartTag(part);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "workbench-tag__remove";
    remove.textContent = "\u00d7";
    remove.setAttribute("aria-label", `Remove ${part.name}`);
    remove.title = "Remove part";
    remove.addEventListener("click", () => {
      const next = tag.nextElementSibling ?? tag.previousElementSibling;
      hidePreview();
      configuredParts.delete(tag);
      tag.remove();
      updateWorkbench();
      status.textContent = `${part.name} removed. ${count.textContent} on the workbench.`;
      (next?.querySelector<HTMLButtonElement>(".workbench-tag__remove") ?? dropzone).focus();
    });
    tag.append(remove);
    configuredParts.set(tag, part);
    list.append(tag);
    updateWorkbench();
    status.textContent = `${part.name} added. ${count.textContent} on the workbench.`;
    tag.scrollIntoView({ block: "nearest" });
  };
  const resetDrag = (): void => {
    dragDepth = 0;
    dropzone.classList.remove("is-ready", "is-over");
  };

  catalog.addEventListener("dragstart", (event) => {
    if (!(event.target instanceof Element) || !event.dataTransfer) return;
    const card = event.target.closest<HTMLElement>("[data-part-id]");
    if (!card?.dataset.partId) return;
    setExpanded(true);
    event.dataTransfer.setData(partTransferType, card.dataset.partId);
    event.dataTransfer.effectAllowed = "copy";
    dropzone.classList.add("is-ready");
  });
  catalog.addEventListener("dragend", resetDrag);
  catalog.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || !event.target.closest(".part-add")) return;
    const card = event.target.closest<HTMLElement>("[data-part-id]");
    if (card?.dataset.partId) addPart(card.dataset.partId);
  });
  dropzone.addEventListener("dragenter", (event) => {
    if (!event.dataTransfer?.types.includes(partTransferType)) return;
    event.preventDefault();
    dragDepth += 1;
    dropzone.classList.add("is-over");
  });
  dropzone.addEventListener("dragleave", () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropzone.classList.remove("is-over");
  });
  dropzone.addEventListener("dragover", (event) => {
    if (!event.dataTransfer?.types.includes(partTransferType)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  });
  dropzone.addEventListener("drop", (event) => {
    if (!event.dataTransfer?.types.includes(partTransferType)) return;
    event.preventDefault();
    resetDrag();
    addPart(event.dataTransfer.getData(partTransferType));
  });
  clear.addEventListener("click", () => {
    hidePreview();
    configuredParts.clear();
    list.replaceChildren();
    updateWorkbench();
    status.textContent = "Workbench cleared.";
    (body.hidden ? toggle : dropzone).focus();
  });
  toggle.addEventListener("click", () => {
    setExpanded(toggle.getAttribute("aria-expanded") !== "true");
  });
  save.addEventListener("click", () => {
    if (!updateWorkbench()) return;
    hidePreview();
    const droidParts = [...configuredParts.values()];
    const name = `Droid ${nextDroidId++}`;
    const card = document.createElement("article");
    card.className = "droid-card";
    card.setAttribute("aria-label", name);
    const heading = document.createElement("div");
    heading.className = "droid-card__heading";
    const title = document.createElement("h3");
    title.textContent = name;
    const total = document.createElement("p");
    total.textContent = `${droidParts.length} ${droidParts.length === 1 ? "part" : "parts"}`;
    const details = document.createElement("div");
    details.append(title, total);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-droid";
    remove.textContent = "Disassemble droid";
    remove.setAttribute("aria-label", `Disassemble ${name}`);
    remove.addEventListener("click", () => {
      const next = card.nextElementSibling ?? card.previousElementSibling;
      hidePreview();
      card.remove();
      status.textContent = `${name} disassembled.`;
      (next?.querySelector<HTMLButtonElement>(".delete-droid") ??
        (save.disabled ? toggle : save)).focus();
    });
    heading.append(details, remove);
    const savedParts = document.createElement("ul");
    savedParts.className = "workbench-parts";
    savedParts.setAttribute("aria-label", `${name} parts`);
    savedParts.append(...droidParts.map(createPartTag));
    card.append(heading, savedParts);
    hangar.append(card);
    status.textContent = `${name} assembled and added to the hangar.`;
    card.scrollIntoView({ block: "nearest" });
  });
  preview.addEventListener("pointerenter", () => clearTimeout(hideTimer));
  preview.addEventListener("pointerleave", scheduleHide);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hidePreview();
  });
  document.addEventListener("pointerdown", (event) => {
    if (event.target instanceof Node && !preview.contains(event.target) &&
      !previewTrigger?.contains(event.target)) hidePreview();
  });
  document.addEventListener("scroll", (event) => {
    if (!(event.target instanceof Node) || !preview.contains(event.target)) hidePreview();
  }, true);
  window.addEventListener("resize", hidePreview);
  updateWorkbench();
}
