import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { decideDensity, firstOverflowingSection } from "./fitting";
import { resizePhoto, validatePhotoFile } from "./photo";
import { createExampleDraft } from "./example";
import { isDraftEmpty, renderCvPreview } from "./renderer";
import {
  accentIds,
  createBullet,
  createEducationEntry,
  createEmptyDraft,
  createExperienceEntry,
  createLanguageEntry,
  createProfessionalLink,
  createSkillGroupEntry,
  createTextEntry,
  type CvDraftV1,
  type EducationEntry,
  type ExperienceEntry,
  type LanguageEntry,
  type ProfessionalLink,
  type SkillGroupEntry,
  type TextEntry,
} from "./schema";
import { CorruptDraftError, createDraftStore, MemoryDraftStore, type DraftStore } from "./storage";
import { validateDraft, type ValidationIssue } from "./validation";

export interface CvBuilderConfig {
  readonly interfaceLocale: Locale;
  readonly messages: Messages;
  readonly documentMessages: Record<Locale, Messages["document"]>;
}

type TextControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
type CollectionName = "links" | "experience" | "education" | "skillGroups" | "languages" | "qualifications" | "interests";

function queryRequired<T extends Element>(root: ParentNode, selector: string): T {
  const result = root.querySelector<T>(selector);
  if (!result) throw new Error(`CV builder element missing: ${selector}`);
  return result;
}

function createElement<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function labelledControl(
  labelText: string,
  id: string,
  value: string,
  options: {
    type?: string;
    multiline?: boolean;
    collection: string;
    entryId: string;
    field: string;
    parentId?: string;
    placeholder?: string;
  },
): HTMLDivElement {
  const wrapper = createElement("div", "builder-field");
  const label = createElement("label", undefined, labelText);
  label.htmlFor = id;
  const control = options.multiline ? createElement("textarea") : createElement("input");
  control.id = id;
  control.value = value;
  control.dataset.collection = options.collection;
  control.dataset.entryId = options.entryId;
  control.dataset.field = options.field;
  if (options.parentId) control.dataset.parentId = options.parentId;
  if (control instanceof HTMLInputElement) control.type = options.type ?? "text";
  if (control instanceof HTMLTextAreaElement) control.rows = 2;
  if (options.placeholder) control.placeholder = options.placeholder;
  wrapper.append(label, control);
  return wrapper;
}

function actionButton(symbol: string, label: string, action: string, collection: string, id: string, disabled = false): HTMLButtonElement {
  const button = createElement("button", "builder-icon-button", symbol);
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.dataset.action = action;
  button.dataset.collection = collection;
  button.dataset.entryId = id;
  button.disabled = disabled;
  return button;
}

function entryActions(
  collection: CollectionName | "bullets",
  id: string,
  index: number,
  length: number,
  label: string,
  messages: Messages,
): HTMLDivElement {
  const suffix = collection === "bullets" ? "-bullet" : "";
  const target = `${label} ${index + 1}`;
  const actions = createElement("div", "builder-entry-actions");
  if (length > 1) {
    actions.append(
      actionButton("↑", `${messages.builder.moveUp}: ${target}`, `move-up${suffix}`, collection, id, index === 0),
      actionButton("↓", `${messages.builder.moveDown}: ${target}`, `move-down${suffix}`, collection, id, index === length - 1),
    );
  }
  const remove = actionButton("×", `${messages.builder.remove}: ${target}`, `remove${suffix}`, collection, id);
  remove.classList.add("builder-remove-button");
  actions.append(remove);
  return actions;
}

/** Pointer shortcut for sorting. The arrow buttons do the same for keyboard and screen reader users. */
function dragHandle(length: number, messages: Messages): HTMLElement[] {
  if (length < 2) return [];
  const handle = createElement("span", "builder-drag-handle", "⠿");
  handle.dataset.drag = "";
  handle.title = messages.builder.dragHandle;
  handle.setAttribute("aria-hidden", "true");
  return [handle];
}

function entryTitle(primary: string, secondary: string, fallback: string): string {
  return [primary.trim(), secondary.trim()].filter(Boolean).join(" · ") || fallback;
}

/** One line per record: its fields, then the move and remove buttons. */
function rowEntry(label: string, index: number, length: number, id: string, fields: HTMLElement[], actions: HTMLElement, messages: Messages): HTMLFieldSetElement {
  const fieldset = createElement("fieldset", "builder-row-entry");
  fieldset.dataset.sortId = id;
  const row = createElement("div", "builder-row");
  const group = createElement("div", "builder-row-fields");
  group.append(...fields);
  row.append(...dragHandle(length, messages), group, actions);
  fieldset.append(createElement("legend", "sr-only", `${label} ${index + 1}`), row);
  return fieldset;
}

function cardEntry(title: string, length: number, id: string, actions: HTMLElement, messages: Messages): HTMLFieldSetElement {
  const fieldset = createElement("fieldset", "builder-entry");
  fieldset.dataset.sortId = id;
  const legend = createElement("legend", "sr-only", title);
  const header = createElement("div", "builder-entry-header");
  const visibleTitle = createElement("p", "builder-entry-title", title);
  visibleTitle.setAttribute("aria-hidden", "true");
  header.append(...dragHandle(length, messages), visibleTitle, actions);
  fieldset.append(legend, header);
  return fieldset;
}

function renderLinks(container: HTMLElement, entries: ProfessionalLink[], messages: Messages): void {
  container.replaceChildren();
  entries.forEach((entry, index) => {
    const fieldset = rowEntry(messages.builder.professionalLinks, index, entries.length, entry.id, [
      labelledControl(messages.builder.linkLabel, `link-label-${entry.id}`, entry.label, { collection: "links", entryId: entry.id, field: "label" }),
      labelledControl(messages.builder.linkUrl, `link-url-${entry.id}`, entry.url, { type: "url", collection: "links", entryId: entry.id, field: "url", placeholder: "https://" }),
    ], entryActions("links", entry.id, index, entries.length, messages.builder.professionalLinks, messages), messages);
    container.append(fieldset);
  });
}

function renderBullets(container: HTMLElement, entry: ExperienceEntry, messages: Messages): void {
  container.replaceChildren();
  entry.bullets.forEach((bullet, index) => {
    const row = createElement("div", "builder-row");
    const field = labelledControl(`${messages.builder.bulletPoints} ${index + 1}`, `bullet-${bullet.id}`, bullet.text, {
      multiline: true,
      collection: "bullets",
      entryId: bullet.id,
      parentId: entry.id,
      field: "text",
    });
    const actions = entryActions("bullets", bullet.id, index, entry.bullets.length, messages.builder.bulletPoints, messages);
    for (const button of actions.querySelectorAll("button")) button.dataset.parentId = entry.id;
    row.dataset.sortId = bullet.id;
    row.append(...dragHandle(entry.bullets.length, messages), field, actions);
    container.append(row);
  });
}

function renderExperience(container: HTMLElement, entries: ExperienceEntry[], messages: Messages): void {
  container.replaceChildren();
  entries.forEach((entry, index) => {
    const fieldset = cardEntry(entryTitle(entry.role, entry.organization, `${messages.builder.experience} ${index + 1}`), entries.length, entry.id, entryActions("experience", entry.id, index, entries.length, messages.builder.experience, messages), messages);
    const grid = createElement("div", "builder-entry-grid");
    grid.append(
      labelledControl(messages.builder.role, `${entry.id}-role`, entry.role, { collection: "experience", entryId: entry.id, field: "role" }),
      labelledControl(messages.builder.organization, `${entry.id}-organization`, entry.organization, { collection: "experience", entryId: entry.id, field: "organization" }),
      labelledControl(messages.builder.startDate, `${entry.id}-startDate`, entry.startDate, { type: "month", placeholder: messages.builder.datePlaceholder, collection: "experience", entryId: entry.id, field: "startDate" }),
      labelledControl(messages.builder.endDate, `${entry.id}-endDate`, entry.endDate, { type: "month", placeholder: messages.builder.datePlaceholder, collection: "experience", entryId: entry.id, field: "endDate" }),
      labelledControl(messages.builder.entryLocation, `${entry.id}-location`, entry.location, { collection: "experience", entryId: entry.id, field: "location" }),
    );
    const endDate = grid.querySelector<HTMLInputElement>(`#${CSS.escape(`${entry.id}-endDate`)}`);
    if (endDate) endDate.disabled = entry.current;
    const currentWrapper = createElement("div", "builder-check-field");
    const current = createElement("input");
    current.type = "checkbox";
    current.id = `${entry.id}-current`;
    current.checked = entry.current;
    current.dataset.collection = "experience";
    current.dataset.entryId = entry.id;
    current.dataset.field = "current";
    const currentLabel = createElement("label", undefined, messages.builder.current);
    currentLabel.htmlFor = current.id;
    currentWrapper.append(current, currentLabel);
    grid.append(currentWrapper);
    fieldset.append(grid);
    const bulletHeading = createElement("h4", "builder-subheading", messages.builder.bulletPoints);
    const bullets = createElement("div", "builder-bullet-list");
    bullets.dataset.bulletsFor = entry.id;
    renderBullets(bullets, entry, messages);
    const addBullet = createElement("button", "builder-add-button", messages.builder.addBullet);
    addBullet.type = "button";
    addBullet.dataset.action = "add-bullet";
    addBullet.dataset.collection = "bullets";
    addBullet.dataset.parentId = entry.id;
    fieldset.append(bulletHeading, bullets, addBullet);
    container.append(fieldset);
  });
}

function renderEducation(container: HTMLElement, entries: EducationEntry[], messages: Messages): void {
  container.replaceChildren();
  entries.forEach((entry, index) => {
    const fieldset = cardEntry(entryTitle(entry.qualification, entry.institution, `${messages.builder.education} ${index + 1}`), entries.length, entry.id, entryActions("education", entry.id, index, entries.length, messages.builder.education, messages), messages);
    const grid = createElement("div", "builder-entry-grid");
    grid.append(
      labelledControl(messages.builder.qualification, `${entry.id}-qualification`, entry.qualification, { collection: "education", entryId: entry.id, field: "qualification" }),
      labelledControl(messages.builder.institution, `${entry.id}-institution`, entry.institution, { collection: "education", entryId: entry.id, field: "institution" }),
      labelledControl(messages.builder.startDate, `${entry.id}-startDate`, entry.startDate, { type: "month", placeholder: messages.builder.datePlaceholder, collection: "education", entryId: entry.id, field: "startDate" }),
      labelledControl(messages.builder.endDate, `${entry.id}-endDate`, entry.endDate, { type: "month", placeholder: messages.builder.datePlaceholder, collection: "education", entryId: entry.id, field: "endDate" }),
      labelledControl(messages.builder.entryLocation, `${entry.id}-location`, entry.location, { collection: "education", entryId: entry.id, field: "location" }),
      labelledControl(messages.builder.details, `${entry.id}-details`, entry.details, { multiline: true, collection: "education", entryId: entry.id, field: "details" }),
    );
    fieldset.append(grid);
    container.append(fieldset);
  });
}

function renderSkillGroups(container: HTMLElement, entries: SkillGroupEntry[], messages: Messages): void {
  container.replaceChildren();
  entries.forEach((entry, index) => {
    const fieldset = rowEntry(messages.builder.skillGroups, index, entries.length, entry.id, [
      labelledControl(messages.builder.groupName, `${entry.id}-name`, entry.name, { collection: "skillGroups", entryId: entry.id, field: "name" }),
      labelledControl(messages.builder.skills, `${entry.id}-skills`, entry.skills, { collection: "skillGroups", entryId: entry.id, field: "skills" }),
    ], entryActions("skillGroups", entry.id, index, entries.length, messages.builder.skillGroups, messages), messages);
    if (index === entries.length - 1) fieldset.append(createElement("p", "builder-field-help", messages.builder.skillsHelp));
    container.append(fieldset);
  });
}

function renderLanguages(container: HTMLElement, entries: LanguageEntry[], messages: Messages): void {
  container.replaceChildren();
  entries.forEach((entry, index) => {
    const fieldset = rowEntry(messages.builder.languages, index, entries.length, entry.id, [
      labelledControl(messages.builder.languageName, `${entry.id}-name`, entry.name, { collection: "languages", entryId: entry.id, field: "name" }),
      labelledControl(messages.builder.languageLevel, `${entry.id}-level`, entry.level, { collection: "languages", entryId: entry.id, field: "level" }),
    ], entryActions("languages", entry.id, index, entries.length, messages.builder.languages, messages), messages);
    container.append(fieldset);
  });
}

function renderTextEntries(container: HTMLElement, entries: TextEntry[], collection: "qualifications" | "interests", label: string, messages: Messages): void {
  container.replaceChildren();
  entries.forEach((entry, index) => {
    const field = labelledControl(`${label} ${index + 1}`, `${entry.id}-text`, entry.text, { collection, entryId: entry.id, field: "text" });
    field.querySelector("label")?.classList.add("sr-only");
    const fieldset = rowEntry(label, index, entries.length, entry.id, [field], entryActions(collection, entry.id, index, entries.length, label, messages), messages);
    container.append(fieldset);
  });
}

function moveItem<T extends { readonly id: string }>(items: T[], id: string, direction: -1 | 1): boolean {
  const index = items.findIndex((item) => item.id === id);
  const destination = index + direction;
  if (index < 0 || destination < 0 || destination >= items.length) return false;
  [items[index], items[destination]] = [items[destination], items[index]];
  return true;
}

function findItem<T extends { readonly id: string }>(items: T[], id: string): T | undefined {
  return items.find((item) => item.id === id);
}

export async function startCvBuilder(config: CvBuilderConfig): Promise<void> {
  const app = queryRequired<HTMLElement>(document, "[data-builder-app]");
  const form = queryRequired<HTMLFormElement>(app, "[data-builder-form]");
  const preview = queryRequired<HTMLElement>(app, "[data-cv-preview]");
  const previewViewport = queryRequired<HTMLElement>(app, "[data-preview-viewport]");
  const previewScaler = queryRequired<HTMLElement>(app, "[data-preview-scaler]");
  const saveStatus = queryRequired<HTMLElement>(app, "[data-save-status]");
  const fitStatus = queryRequired<HTMLElement>(app, "[data-fit-status]");
  const exportStatus = queryRequired<HTMLElement>(app, "[data-export-status]");
  const storageWarning = queryRequired<HTMLElement>(app, "[data-storage-warning]");
  const printButton = queryRequired<HTMLButtonElement>(app, "[data-print]");
  const validationSummary = queryRequired<HTMLElement>(app, "[data-validation-summary]");
  const photoInput = queryRequired<HTMLInputElement>(app, "#builder-photo");
  const removePhoto = queryRequired<HTMLButtonElement>(app, "[data-remove-photo]");
  const zoomButton = queryRequired<HTMLButtonElement>(app, "[data-zoom]");
  const examplePanel = queryRequired<HTMLElement>(app, "[data-example-panel]");
  const undoBar = queryRequired<HTMLElement>(app, "[data-undo-bar]");
  const undoText = queryRequired<HTMLElement>(app, "[data-undo-text]");
  const confirmDialog = queryRequired<HTMLDialogElement>(app, "[data-confirm]");
  const moveStatus = queryRequired<HTMLElement>(app, "[data-move-status]");
  const lists = {
    links: queryRequired<HTMLElement>(app, "[data-list=links]"),
    experience: queryRequired<HTMLElement>(app, "[data-list=experience]"),
    education: queryRequired<HTMLElement>(app, "[data-list=education]"),
    skillGroups: queryRequired<HTMLElement>(app, "[data-list=skillGroups]"),
    languages: queryRequired<HTMLElement>(app, "[data-list=languages]"),
    qualifications: queryRequired<HTMLElement>(app, "[data-list=qualifications]"),
    interests: queryRequired<HTMLElement>(app, "[data-list=interests]"),
  };

  let store: DraftStore = await createDraftStore();
  let draft: CvDraftV1;
  try {
    draft = (await store.load()) ?? createEmptyDraft(config.interfaceLocale);
  } catch (error) {
    if (error instanceof CorruptDraftError) {
      await store.clear().catch(() => undefined);
      draft = createEmptyDraft(config.interfaceLocale);
      storageWarning.textContent = config.messages.builder.corruptWarning;
      storageWarning.hidden = false;
    } else {
      store = new MemoryDraftStore();
      draft = createEmptyDraft(config.interfaceLocale);
    }
  }

  if (store.mode === "memory") {
    storageWarning.textContent = config.messages.builder.storageWarning;
    storageWarning.hidden = false;
    saveStatus.textContent = config.messages.builder.sessionOnly;
  } else {
    saveStatus.textContent = config.messages.builder.saved;
  }

  let saveTimer = 0;
  let fitToken = 0;
  let overflow = false;
  let wholePage = true;
  let activeTab: "edit" | "preview" = "edit";
  const mobileTabs = window.matchMedia("(max-width: 63.99rem)");

  function setStaticValues(): void {
    const values: Record<string, string> = {
      "identity-name": draft.identity.name,
      "identity-headline": draft.identity.headline,
      "identity-email": draft.identity.email,
      "identity-phone": draft.identity.phone,
      "identity-location": draft.identity.location,
      "builder-profile": draft.profile,
      "document-language": draft.documentLanguage,
    };
    for (const [id, value] of Object.entries(values)) {
      const control = form.elements.namedItem(id);
      if (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement || control instanceof HTMLSelectElement) control.value = value;
    }
    for (const radio of app.querySelectorAll<HTMLInputElement>("input[name=accent]")) radio.checked = radio.value === draft.accent;
    removePhoto.hidden = !draft.identity.photo;
    photoInput.value = "";
  }

  function renderEditor(): void {
    renderLinks(lists.links, draft.identity.links, config.messages);
    renderExperience(lists.experience, draft.experience, config.messages);
    renderEducation(lists.education, draft.education, config.messages);
    renderSkillGroups(lists.skillGroups, draft.skillGroups, config.messages);
    renderLanguages(lists.languages, draft.languages, config.messages);
    renderTextEntries(lists.qualifications, draft.qualifications, "qualifications", config.messages.document.qualifications, config.messages);
    renderTextEntries(lists.interests, draft.interests, "interests", config.messages.document.interests, config.messages);
  }

  function clearValidation(): void {
    validationSummary.hidden = true;
    validationSummary.replaceChildren();
    form.querySelectorAll("[aria-invalid=true]").forEach((field) => field.removeAttribute("aria-invalid"));
  }

  function scalePreview(): void {
    const naturalWidth = preview.offsetWidth;
    const naturalHeight = preview.offsetHeight;
    if (!naturalWidth || !naturalHeight) return;
    const style = getComputedStyle(previewViewport);
    const available = Math.max(1, previewViewport.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight));
    // The viewport has a height limit only beside the editor. On small screens the page fits the width.
    const maxHeight = Number.parseFloat(style.maxHeight) - Number.parseFloat(style.paddingTop) - Number.parseFloat(style.paddingBottom) - 2;
    const besideEditor = maxHeight > 0;
    const heightScale = besideEditor ? maxHeight / naturalHeight : 1;
    // Zoomed in means real size. Fitting the width would change nothing in tall windows.
    const scale = !wholePage && besideEditor ? 1 : Math.min(1, available / naturalWidth, heightScale);
    preview.style.setProperty("--preview-scale", String(scale));
    previewScaler.style.width = `${Math.ceil(naturalWidth * scale)}px`;
    previewScaler.style.height = `${Math.ceil(naturalHeight * scale)}px`;
  }

  function fitsPage(): boolean {
    return preview.scrollHeight <= preview.clientHeight + 1 && preview.scrollWidth <= preview.clientWidth + 1;
  }

  function waitForPreviewResources(): Promise<void> {
    return Promise.all([
      document.fonts.ready,
      ...Array.from(preview.querySelectorAll("img")).map((image) => image.complete ? Promise.resolve() : image.decode().catch(() => undefined)),
      new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    ]).then(() => undefined);
  }

  async function fitPreview(): Promise<void> {
    const token = ++fitToken;
    fitStatus.textContent = config.messages.builder.fitChecking;
    preview.dataset.density = "standard";
    renderCvPreview(draft, preview, config.documentMessages[draft.documentLanguage], config.messages.builder.emptyStatus);
    await waitForPreviewResources();
    if (token !== fitToken) return;
    const standardFits = fitsPage();
    let compactFits = standardFits;
    if (!standardFits) {
      preview.dataset.density = "compact";
      await waitForPreviewResources();
      if (token !== fitToken) return;
      compactFits = fitsPage();
    }
    const pageBottom = preview.clientHeight - Number.parseFloat(getComputedStyle(preview).paddingBottom || "0");
    const sectionMeasurements = Array.from(preview.querySelectorAll<HTMLElement>("[data-cv-section]")).map((section) => ({
      id: section.dataset.cvSection ?? config.messages.builder.overflowSectionFallback,
      bottom: section.offsetTop + section.offsetHeight,
    }));
    const overflowId = firstOverflowingSection(sectionMeasurements, pageBottom) ?? config.messages.builder.overflowSectionFallback;
    const decision = decideDensity(standardFits, compactFits, overflowId);
    preview.dataset.density = decision.density;
    overflow = !decision.fits;
    const empty = isDraftEmpty(draft);
    examplePanel.hidden = !empty;
    if (empty) {
      fitStatus.textContent = config.messages.builder.emptyStatus;
    } else if (decision.fits) {
      fitStatus.textContent = decision.density === "standard" ? config.messages.builder.fitStandard : config.messages.builder.fitCompact;
    } else {
      const sectionLabel = config.documentMessages[draft.documentLanguage][overflowId as keyof Messages["document"]] ?? overflowId;
      fitStatus.textContent = config.messages.builder.fitOverflow.replace("{section}", sectionLabel);
    }
    const issues = validateDraft(draft, config.messages);
    exportStatus.textContent = overflow ? fitStatus.textContent : issues.length > 0 ? config.messages.builder.incomplete : config.messages.builder.ready;
    printButton.disabled = overflow;
    printButton.setAttribute("aria-disabled", String(overflow));
    printButton.toggleAttribute("data-incomplete", !overflow && issues.length > 0);
    scalePreview();
  }

  function scheduleFit(): void {
    void fitPreview();
  }

  async function persistDraft(): Promise<void> {
    draft.updatedAt = new Date().toISOString();
    try {
      await store.save(draft);
      saveStatus.textContent = store.mode === "memory" ? config.messages.builder.sessionOnly : config.messages.builder.saved;
    } catch {
      store = new MemoryDraftStore();
      await store.save(draft);
      storageWarning.textContent = config.messages.builder.storageWarning;
      storageWarning.hidden = false;
      saveStatus.textContent = config.messages.builder.sessionOnly;
    }
  }

  function markChanged(): void {
    clearValidation();
    saveStatus.textContent = store.mode === "memory" ? config.messages.builder.sessionOnly : config.messages.builder.saving;
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => void persistDraft(), 450);
    scheduleFit();
  }

  function focusEntry(id: string): void {
    requestAnimationFrame(() => {
      const escaped = CSS.escape(id);
      form.querySelector<HTMLElement>(`input[data-entry-id="${escaped}"], textarea[data-entry-id="${escaped}"], select[data-entry-id="${escaped}"]`)?.focus();
    });
  }

  interface RemovedItem { collection: CollectionName | "bullets"; parentId: string; index: number; item: { readonly id: string }; label: string }
  let removedItems: RemovedItem[] = [];

  function itemsFor(collection: CollectionName | "bullets", parentId = ""): { readonly id: string }[] | undefined {
    if (collection === "bullets") return findItem(draft.experience, parentId)?.bullets;
    return collection === "links" ? draft.identity.links : draft[collection];
  }

  function describeItem(collection: CollectionName | "bullets", item: { readonly id: string }, index: number): string {
    const values = item as unknown as Record<string, unknown>;
    const text = (field: string) => typeof values[field] === "string" ? values[field] : "";
    const labels = config.messages.builder;
    switch (collection) {
      case "experience": return entryTitle(text("role"), text("organization"), `${labels.experience} ${index + 1}`);
      case "education": return entryTitle(text("qualification"), text("institution"), `${labels.education} ${index + 1}`);
      case "links": return entryTitle(text("label"), "", `${labels.professionalLinks} ${index + 1}`);
      case "skillGroups": return entryTitle(text("name"), "", `${labels.skillGroups} ${index + 1}`);
      case "languages": return entryTitle(text("name"), "", `${labels.languages} ${index + 1}`);
      case "bullets": return entryTitle(text("text"), "", `${labels.bulletPoints} ${index + 1}`);
      default: return entryTitle(text("text"), "", `${config.messages.document[collection]} ${index + 1}`);
    }
  }

  function hasContent(item: { readonly id: string }): boolean {
    return Object.entries(item).some(([key, value]) => {
      if (key === "id") return false;
      if (Array.isArray(value)) return value.some(hasContent);
      return typeof value === "string" && value.trim().length > 0;
    });
  }

  function askToConfirm(message: string, acceptLabel: string): Promise<boolean> {
    queryRequired<HTMLElement>(confirmDialog, "[data-confirm-text]").textContent = message;
    queryRequired<HTMLButtonElement>(confirmDialog, "[data-confirm-accept]").textContent = acceptLabel;
    // Escape closes the dialog without setting a value, so clear the previous answer.
    confirmDialog.returnValue = "";
    confirmDialog.showModal();
    return new Promise((resolve) => {
      confirmDialog.addEventListener("close", () => resolve(confirmDialog.returnValue === "confirm"), { once: true });
    });
  }

  function showUndo(): void {
    const last = removedItems.at(-1);
    undoBar.hidden = !last;
    undoText.textContent = last ? config.messages.builder.removed.replace("{item}", () => last.label) : "";
  }

  function forgetRemoved(): void {
    removedItems = [];
    showUndo();
  }

  function sortNode(id: string): HTMLElement | null {
    return form.querySelector<HTMLElement>(`[data-sort-id="${CSS.escape(id)}"]`);
  }

  function flash(id: string): void {
    sortNode(id)?.classList.add("builder-flash");
  }

  function announceMove(collection: CollectionName | "bullets", items: { readonly id: string }[], id: string): void {
    const position = items.findIndex((item) => item.id === id);
    if (position < 0) return;
    moveStatus.textContent = config.messages.builder.moved
      .replace("{position}", String(position + 1))
      .replace("{total}", String(items.length))
      .replace("{item}", () => describeItem(collection, items[position], position));
  }

  function updateDynamicField(control: TextControl): boolean {
    const collection = control.dataset.collection;
    const id = control.dataset.entryId;
    const field = control.dataset.field;
    if (!collection || !id || !field) return false;
    const value: string | boolean = control instanceof HTMLInputElement && control.type === "checkbox" ? control.checked : control.value;
    if (collection === "bullets") {
      const experience = findItem(draft.experience, control.dataset.parentId ?? "");
      const bullet = experience && findItem(experience.bullets, id);
      if (bullet && field === "text" && typeof value === "string") bullet.text = value;
      return Boolean(bullet);
    }
    let entry: { readonly id: string } | undefined;
    if (collection === "links") entry = findItem(draft.identity.links, id);
    if (collection === "experience") entry = findItem(draft.experience, id);
    if (collection === "education") entry = findItem(draft.education, id);
    if (collection === "skillGroups") entry = findItem(draft.skillGroups, id);
    if (collection === "languages") entry = findItem(draft.languages, id);
    if (collection === "qualifications") entry = findItem(draft.qualifications, id);
    if (collection === "interests") entry = findItem(draft.interests, id);
    if (!entry || !(field in entry)) return false;
    (entry as unknown as Record<string, unknown>)[field] = value;
    if (collection === "experience" || collection === "education") {
      const title = describeItem(collection, entry, (itemsFor(collection) ?? []).indexOf(entry));
      for (const node of sortNode(id)?.querySelectorAll(":scope > legend, .builder-entry-title") ?? []) node.textContent = title;
    }
    if (collection === "experience" && field === "current" && value === true) {
      (entry as unknown as ExperienceEntry).endDate = "";
      const endDate = form.querySelector<HTMLInputElement>(`#${CSS.escape(`${id}-endDate`)}`);
      if (endDate) { endDate.value = ""; endDate.disabled = true; }
    }
    if (collection === "experience" && field === "current" && value === false) {
      const endDate = form.querySelector<HTMLInputElement>(`#${CSS.escape(`${id}-endDate`)}`);
      if (endDate) endDate.disabled = false;
    }
    return true;
  }

  app.addEventListener("input", (event) => {
    const control = event.target;
    if (!(control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement || control instanceof HTMLSelectElement)) return;
    if (control.dataset.collection) {
      if (updateDynamicField(control)) markChanged();
      return;
    }
    switch (control.name) {
      case "identity-name": draft.identity.name = control.value; break;
      case "identity-headline": draft.identity.headline = control.value; break;
      case "identity-email": draft.identity.email = control.value; break;
      case "identity-phone": draft.identity.phone = control.value; break;
      case "identity-location": draft.identity.location = control.value; break;
      case "builder-profile": draft.profile = control.value; break;
      case "document-language": if (control.value === "en" || control.value === "de") draft.documentLanguage = control.value; break;
      case "accent": if (accentIds.includes(control.value as CvDraftV1["accent"])) draft.accent = control.value as CvDraftV1["accent"]; break;
      default: return;
    }
    markChanged();
  });

  form.addEventListener("click", async (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>("button[data-action], button[data-add]");
    if (!button) return;
    const add = button.dataset.add as CollectionName | undefined;
    if (add) {
      let id = "";
      if (add === "links") { const entry = createProfessionalLink(); draft.identity.links.push(entry); id = entry.id; }
      if (add === "experience") { const entry = createExperienceEntry(); entry.bullets.push(createBullet()); draft.experience.push(entry); id = entry.id; }
      if (add === "education") { const entry = createEducationEntry(); draft.education.push(entry); id = entry.id; }
      if (add === "skillGroups") { const entry = createSkillGroupEntry(); draft.skillGroups.push(entry); id = entry.id; }
      if (add === "languages") { const entry = createLanguageEntry(); draft.languages.push(entry); id = entry.id; }
      if (add === "qualifications") { const entry = createTextEntry("qualification"); draft.qualifications.push(entry); id = entry.id; }
      if (add === "interests") { const entry = createTextEntry("interest"); draft.interests.push(entry); id = entry.id; }
      renderEditor();
      focusEntry(id);
      markChanged();
      return;
    }
    const action = button.dataset.action;
    const collection = button.dataset.collection as CollectionName | "bullets" | undefined;
    const parentId = button.dataset.parentId ?? "";
    const items = collection && itemsFor(collection, parentId);
    if (!action || !collection || !items) return;
    if (action === "add-bullet") {
      const bullet = createBullet();
      items.push(bullet);
      renderEditor();
      focusEntry(bullet.id);
      markChanged();
      return;
    }
    const id = button.dataset.entryId ?? "";
    const index = items.findIndex((item) => item.id === id);
    if (index < 0) return;
    if (action.startsWith("remove")) {
      const label = describeItem(collection, items[index], index);
      if (hasContent(items[index])) {
        const question = config.messages.builder.removeConfirm.replace("{item}", () => label);
        if (!await askToConfirm(question, config.messages.builder.remove)) return;
      }
      const [item] = items.splice(index, 1);
      removedItems.push({ collection, parentId, index, item, label });
      renderEditor();
      showUndo();
      queryRequired<HTMLButtonElement>(undoBar, "[data-undo]").focus({ preventScroll: true });
    } else {
      const top = button.getBoundingClientRect().top;
      if (!moveItem(items, id, action.startsWith("move-up") ? -1 : 1)) return;
      renderEditor();
      flash(id);
      announceMove(collection, items, id);
      // Keep the same button under the pointer, so it can be pressed again.
      const buttons = Array.from(sortNode(id)?.querySelectorAll<HTMLButtonElement>(`button[data-entry-id="${CSS.escape(id)}"]`) ?? []);
      const same = buttons.find((candidate) => candidate.dataset.action === action);
      const next = same?.disabled ? buttons.find((candidate) => !candidate.disabled) : same;
      if (same) window.scrollBy({ top: same.getBoundingClientRect().top - top, behavior: "instant" });
      next?.focus({ preventScroll: true });
    }
    markChanged();
  });

  queryRequired<HTMLButtonElement>(undoBar, "[data-undo]").addEventListener("click", () => {
    const last = removedItems.pop();
    const items = last && itemsFor(last.collection, last.parentId);
    if (last && items) {
      items.splice(Math.min(last.index, items.length), 0, last.item);
      renderEditor();
      flash(last.item.id);
      sortNode(last.item.id)?.scrollIntoView({ block: "nearest", behavior: "instant" });
      focusEntry(last.item.id);
      markChanged();
    }
    showUndo();
  });
  queryRequired<HTMLButtonElement>(undoBar, "[data-undo-dismiss]").addEventListener("click", forgetRemoved);

  form.addEventListener("pointerdown", (event) => {
    const handle = (event.target as Element).closest<HTMLElement>("[data-drag]");
    const node = handle?.closest<HTMLElement>("[data-sort-id]");
    const list = node?.parentElement;
    if (!handle || !node || !list || event.button !== 0) return;
    event.preventDefault();
    const id = node.dataset.sortId ?? "";
    const parentId = list.dataset.bulletsFor ?? "";
    const collection = (parentId ? "bullets" : list.dataset.list) as CollectionName | "bullets";
    // Long entries shrink to their title while sorting. Scroll so the handle stays under the pointer.
    const top = handle.getBoundingClientRect().top;
    list.classList.add("builder-sorting");
    node.classList.add("builder-dragging");
    window.scrollBy({ top: handle.getBoundingClientRect().top - top, behavior: "instant" });

    const middle = (element: Element) => {
      const box = element.getBoundingClientRect();
      return box.top + box.height / 2;
    };
    const start = node.getBoundingClientRect();
    const onMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== event.pointerId) return;
      const y = moveEvent.clientY;
      // Swap once the dragged entry would cover half of its neighbour.
      const draggedTop = start.top + y - event.clientY;
      const draggedBottom = draggedTop + start.height;
      // Move the neighbours instead of the dragged node, which must stay attached to receive touch events.
      while (node.previousElementSibling && draggedTop < middle(node.previousElementSibling)) node.after(node.previousElementSibling);
      while (node.nextElementSibling && draggedBottom > middle(node.nextElementSibling)) node.before(node.nextElementSibling);
      if (y < 170) window.scrollBy({ top: -14, behavior: "instant" });
      if (y > window.innerHeight - 60) window.scrollBy({ top: 14, behavior: "instant" });
    };
    const finish = (commit: boolean) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey, true);
      const order = Array.from(list.children, (child) => (child as HTMLElement).dataset.sortId ?? "");
      const items = itemsFor(collection, parentId);
      const changed = commit && items !== undefined && items.some((item, index) => item.id !== order[index]);
      const position = handle.getBoundingClientRect().top;
      list.classList.remove("builder-sorting");
      if (changed) items.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
      renderEditor();
      const newHandle = sortNode(id)?.querySelector("[data-drag]");
      if (newHandle) window.scrollBy({ top: newHandle.getBoundingClientRect().top - position, behavior: "instant" });
      if (changed) {
        flash(id);
        announceMove(collection, items, id);
        markChanged();
      }
    };
    const onUp = (upEvent: PointerEvent) => { if (upEvent.pointerId === event.pointerId) finish(true); };
    const onCancel = () => finish(false);
    const onKey = (keyEvent: KeyboardEvent) => { if (keyEvent.key === "Escape") { keyEvent.preventDefault(); finish(false); } };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey, true);
  });

  photoInput.addEventListener("change", async () => {
    const file = photoInput.files?.[0];
    if (!file) return;
    const validation = validatePhotoFile(file);
    if (validation) {
      photoInput.setCustomValidity(validation === "type" ? config.messages.builder.invalidPhotoType : config.messages.builder.invalidPhotoSize);
      photoInput.reportValidity();
      photoInput.value = "";
      return;
    }
    photoInput.setCustomValidity("");
    try {
      draft.identity.photo = await resizePhoto(file);
      removePhoto.hidden = false;
      markChanged();
    } catch {
      photoInput.setCustomValidity(config.messages.builder.photoFailed);
      photoInput.reportValidity();
      photoInput.value = "";
    }
  });

  removePhoto.addEventListener("click", () => {
    delete draft.identity.photo;
    removePhoto.hidden = true;
    photoInput.value = "";
    markChanged();
  });

  queryRequired<HTMLButtonElement>(app, "[data-example]").addEventListener("click", () => {
    draft = createExampleDraft(config.interfaceLocale);
    forgetRemoved();
    setStaticValues();
    renderEditor();
    markChanged();
    queryRequired<HTMLInputElement>(form, "#identity-name").focus();
  });

  zoomButton.addEventListener("click", () => {
    wholePage = !wholePage;
    queryRequired<HTMLElement>(app, ".builder-workspace").toggleAttribute("data-zoomed", !wholePage);
    zoomButton.textContent = (wholePage ? zoomButton.dataset.labelWidth : zoomButton.dataset.labelPage) ?? "";
    scalePreview();
  });

  // Browsers suggest the page title as the PDF file name.
  const pageTitle = document.title;
  window.addEventListener("beforeprint", () => {
    const name = draft.identity.name.trim();
    if (name) document.title = `${name} ${config.messages.builder.fileSuffix}`;
  });
  window.addEventListener("afterprint", () => { document.title = pageTitle; });

  function showValidation(issues: ValidationIssue[]): void {
    validationSummary.replaceChildren();
    const list = createElement("ul");
    for (const issue of issues) list.append(createElement("li", undefined, issue.message));
    validationSummary.append(list);
    validationSummary.hidden = false;
    for (const issue of issues) document.getElementById(issue.fieldId)?.setAttribute("aria-invalid", "true");
    setActiveTab("edit");
    const firstField = document.getElementById(issues[0]?.fieldId ?? "") ?? validationSummary;
    firstField.focus();
  }

  printButton.addEventListener("click", () => {
    const issues = validateDraft(draft, config.messages);
    if (issues.length > 0) {
      showValidation(issues);
      return;
    }
    if (overflow) {
      fitStatus.focus();
      return;
    }
    clearValidation();
    window.print();
  });

  queryRequired<HTMLButtonElement>(app, "[data-delete-draft]").addEventListener("click", async () => {
    if (!await askToConfirm(config.messages.builder.deleteConfirm, config.messages.builder.deleteDraft)) return;
    window.clearTimeout(saveTimer);
    await store.clear().catch(() => undefined);
    draft = createEmptyDraft(config.interfaceLocale);
    setStaticValues();
    renderEditor();
    clearValidation();
    forgetRemoved();
    saveStatus.textContent = config.messages.builder.deleted;
    scheduleFit();
  });

  function setActiveTab(tab: "edit" | "preview"): void {
    activeTab = tab;
    app.dataset.activeView = tab;
    for (const button of app.querySelectorAll<HTMLButtonElement>("[data-builder-tab]")) {
      const selected = button.dataset.builderTab === tab;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
    }
    const editorPanel = queryRequired<HTMLElement>(app, "#builder-editor-panel");
    const previewPanel = queryRequired<HTMLElement>(app, "#builder-preview-panel");
    editorPanel.hidden = mobileTabs.matches && tab !== "edit";
    previewPanel.hidden = mobileTabs.matches && tab !== "preview";
    if (!mobileTabs.matches) { editorPanel.hidden = false; previewPanel.hidden = false; }
    if (tab === "preview") requestAnimationFrame(scalePreview);
  }

  function revealMobileWorkspace(): void {
    if (!mobileTabs.matches) return;
    requestAnimationFrame(() => {
      const workspace = queryRequired<HTMLElement>(app, ".builder-workspace");
      const commandBar = queryRequired<HTMLElement>(app, ".builder-command-bar");
      const header = document.querySelector<HTMLElement>(".site-header");
      const top = window.scrollY + workspace.getBoundingClientRect().top
        - commandBar.offsetHeight
        - (header?.offsetHeight ?? 0)
        - 12;
      window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
    });
  }

  app.querySelectorAll<HTMLButtonElement>("[data-builder-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      setActiveTab(button.dataset.builderTab === "preview" ? "preview" : "edit");
      revealMobileWorkspace();
    });
    button.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const next = activeTab === "edit" ? "preview" : "edit";
      setActiveTab(next);
      revealMobileWorkspace();
      app.querySelector<HTMLButtonElement>(`[data-builder-tab="${next}"]`)?.focus();
    });
  });

  mobileTabs.addEventListener("change", () => setActiveTab(activeTab));
  new ResizeObserver(scalePreview).observe(previewViewport);
  window.addEventListener("resize", scalePreview);

  setStaticValues();
  renderEditor();
  app.hidden = false;
  setActiveTab("edit");
  await fitPreview();
}
