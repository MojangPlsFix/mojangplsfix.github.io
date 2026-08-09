import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { decideDensity, firstOverflowingSection } from "./fitting";
import { resizePhoto, validatePhotoFile } from "./photo";
import { renderCvPreview } from "./renderer";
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
  if (options.placeholder) control.placeholder = options.placeholder;
  wrapper.append(label, control);
  return wrapper;
}

function actionButton(label: string, action: string, collection: string, id: string, disabled = false): HTMLButtonElement {
  const button = createElement("button", "builder-small-button", label);
  button.type = "button";
  button.dataset.action = action;
  button.dataset.collection = collection;
  button.dataset.entryId = id;
  button.disabled = disabled;
  return button;
}

function appendEntryActions(
  fieldset: HTMLFieldSetElement,
  collection: CollectionName,
  id: string,
  index: number,
  length: number,
  label: string,
  messages: Messages,
): void {
  const actions = createElement("div", "builder-entry-actions");
  const up = actionButton(messages.builder.moveUp, "move-up", collection, id, index === 0);
  const down = actionButton(messages.builder.moveDown, "move-down", collection, id, index === length - 1);
  const remove = actionButton(messages.builder.remove, "remove", collection, id);
  up.setAttribute("aria-label", `${messages.builder.moveUp}: ${label} ${index + 1}`);
  down.setAttribute("aria-label", `${messages.builder.moveDown}: ${label} ${index + 1}`);
  remove.setAttribute("aria-label", `${messages.builder.remove}: ${label} ${index + 1}`);
  actions.append(up, down, remove);
  fieldset.append(actions);
}

function renderLinks(container: HTMLElement, entries: ProfessionalLink[], messages: Messages): void {
  container.replaceChildren();
  entries.forEach((entry, index) => {
    const fieldset = createElement("fieldset", "builder-entry");
    fieldset.dataset.entryId = entry.id;
    const legend = createElement("legend", undefined, `${messages.builder.professionalLinks} ${index + 1}`);
    fieldset.append(
      legend,
      labelledControl(messages.builder.linkLabel, `link-label-${entry.id}`, entry.label, { collection: "links", entryId: entry.id, field: "label" }),
      labelledControl(messages.builder.linkUrl, `link-url-${entry.id}`, entry.url, { type: "url", collection: "links", entryId: entry.id, field: "url", placeholder: "https://" }),
    );
    appendEntryActions(fieldset, "links", entry.id, index, entries.length, messages.builder.professionalLinks, messages);
    container.append(fieldset);
  });
}

function renderBullets(container: HTMLElement, entry: ExperienceEntry, messages: Messages): void {
  container.replaceChildren();
  entry.bullets.forEach((bullet, index) => {
    const row = createElement("div", "builder-bullet-row");
    const field = labelledControl(`${messages.builder.bulletPoints} ${index + 1}`, `bullet-${bullet.id}`, bullet.text, {
      multiline: true,
      collection: "bullets",
      entryId: bullet.id,
      parentId: entry.id,
      field: "text",
    });
    const actions = createElement("div", "builder-bullet-actions");
    const up = actionButton(messages.builder.moveUp, "move-up-bullet", "bullets", bullet.id, index === 0);
    const down = actionButton(messages.builder.moveDown, "move-down-bullet", "bullets", bullet.id, index === entry.bullets.length - 1);
    const remove = actionButton(messages.builder.remove, "remove-bullet", "bullets", bullet.id);
    for (const button of [up, down, remove]) button.dataset.parentId = entry.id;
    actions.append(up, down, remove);
    row.append(field, actions);
    container.append(row);
  });
}

function renderExperience(container: HTMLElement, entries: ExperienceEntry[], messages: Messages): void {
  container.replaceChildren();
  entries.forEach((entry, index) => {
    const fieldset = createElement("fieldset", "builder-entry builder-history-entry");
    fieldset.dataset.entryId = entry.id;
    fieldset.append(createElement("legend", undefined, `${messages.builder.experience} ${index + 1}`));
    const grid = createElement("div", "builder-entry-grid");
    grid.append(
      labelledControl(messages.builder.role, `${entry.id}-role`, entry.role, { collection: "experience", entryId: entry.id, field: "role" }),
      labelledControl(messages.builder.organization, `${entry.id}-organization`, entry.organization, { collection: "experience", entryId: entry.id, field: "organization" }),
      labelledControl(messages.builder.entryLocation, `${entry.id}-location`, entry.location, { collection: "experience", entryId: entry.id, field: "location" }),
      labelledControl(messages.builder.startDate, `${entry.id}-startDate`, entry.startDate, { type: "month", collection: "experience", entryId: entry.id, field: "startDate" }),
      labelledControl(messages.builder.endDate, `${entry.id}-endDate`, entry.endDate, { type: "month", collection: "experience", entryId: entry.id, field: "endDate" }),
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
    appendEntryActions(fieldset, "experience", entry.id, index, entries.length, messages.builder.experience, messages);
    container.append(fieldset);
  });
}

function renderEducation(container: HTMLElement, entries: EducationEntry[], messages: Messages): void {
  container.replaceChildren();
  entries.forEach((entry, index) => {
    const fieldset = createElement("fieldset", "builder-entry builder-history-entry");
    fieldset.dataset.entryId = entry.id;
    fieldset.append(createElement("legend", undefined, `${messages.builder.education} ${index + 1}`));
    const grid = createElement("div", "builder-entry-grid");
    grid.append(
      labelledControl(messages.builder.qualification, `${entry.id}-qualification`, entry.qualification, { collection: "education", entryId: entry.id, field: "qualification" }),
      labelledControl(messages.builder.institution, `${entry.id}-institution`, entry.institution, { collection: "education", entryId: entry.id, field: "institution" }),
      labelledControl(messages.builder.entryLocation, `${entry.id}-location`, entry.location, { collection: "education", entryId: entry.id, field: "location" }),
      labelledControl(messages.builder.startDate, `${entry.id}-startDate`, entry.startDate, { type: "month", collection: "education", entryId: entry.id, field: "startDate" }),
      labelledControl(messages.builder.endDate, `${entry.id}-endDate`, entry.endDate, { type: "month", collection: "education", entryId: entry.id, field: "endDate" }),
      labelledControl(messages.builder.details, `${entry.id}-details`, entry.details, { multiline: true, collection: "education", entryId: entry.id, field: "details" }),
    );
    fieldset.append(grid);
    appendEntryActions(fieldset, "education", entry.id, index, entries.length, messages.builder.education, messages);
    container.append(fieldset);
  });
}

function renderSkillGroups(container: HTMLElement, entries: SkillGroupEntry[], messages: Messages): void {
  container.replaceChildren();
  entries.forEach((entry, index) => {
    const fieldset = createElement("fieldset", "builder-entry");
    fieldset.append(
      createElement("legend", undefined, `${messages.builder.skillGroups} ${index + 1}`),
      labelledControl(messages.builder.groupName, `${entry.id}-name`, entry.name, { collection: "skillGroups", entryId: entry.id, field: "name" }),
      labelledControl(messages.builder.skills, `${entry.id}-skills`, entry.skills, { collection: "skillGroups", entryId: entry.id, field: "skills" }),
    );
    const help = createElement("p", "builder-field-help", messages.builder.skillsHelp);
    fieldset.append(help);
    appendEntryActions(fieldset, "skillGroups", entry.id, index, entries.length, messages.builder.skillGroups, messages);
    container.append(fieldset);
  });
}

function renderLanguages(container: HTMLElement, entries: LanguageEntry[], messages: Messages): void {
  container.replaceChildren();
  entries.forEach((entry, index) => {
    const fieldset = createElement("fieldset", "builder-entry builder-inline-entry");
    fieldset.append(
      createElement("legend", undefined, `${messages.builder.languages} ${index + 1}`),
      labelledControl(messages.builder.languageName, `${entry.id}-name`, entry.name, { collection: "languages", entryId: entry.id, field: "name" }),
      labelledControl(messages.builder.languageLevel, `${entry.id}-level`, entry.level, { collection: "languages", entryId: entry.id, field: "level" }),
    );
    appendEntryActions(fieldset, "languages", entry.id, index, entries.length, messages.builder.languages, messages);
    container.append(fieldset);
  });
}

function renderTextEntries(container: HTMLElement, entries: TextEntry[], collection: "qualifications" | "interests", label: string, messages: Messages): void {
  container.replaceChildren();
  entries.forEach((entry, index) => {
    const fieldset = createElement("fieldset", "builder-entry builder-inline-entry");
    fieldset.append(
      createElement("legend", undefined, `${label} ${index + 1}`),
      labelledControl(label, `${entry.id}-text`, entry.text, { collection, entryId: entry.id, field: "text" }),
    );
    appendEntryActions(fieldset, collection, entry.id, index, entries.length, label, messages);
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
    for (const radio of form.querySelectorAll<HTMLInputElement>("input[name=accent]")) radio.checked = radio.value === draft.accent;
    removePhoto.hidden = !draft.identity.photo;
    photoInput.value = "";
  }

  function renderEditor(): void {
    renderLinks(lists.links, draft.identity.links, config.messages);
    renderExperience(lists.experience, draft.experience, config.messages);
    renderEducation(lists.education, draft.education, config.messages);
    renderSkillGroups(lists.skillGroups, draft.skillGroups, config.messages);
    renderLanguages(lists.languages, draft.languages, config.messages);
    renderTextEntries(lists.qualifications, draft.qualifications, "qualifications", config.messages.builder.qualifications, config.messages);
    renderTextEntries(lists.interests, draft.interests, "interests", config.messages.builder.interests, config.messages);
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
    const available = Math.max(1, previewViewport.clientWidth - 4);
    const scale = Math.min(1, available / naturalWidth);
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
    if (decision.fits) {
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

  form.addEventListener("input", (event) => {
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

  form.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>("button[data-action], button[data-add]");
    if (!button) return;
    const add = button.dataset.add as CollectionName | undefined;
    if (add) {
      let id = "";
      if (add === "links") { const entry = createProfessionalLink(); draft.identity.links.push(entry); id = entry.id; }
      if (add === "experience") { const entry = createExperienceEntry(); draft.experience.push(entry); id = entry.id; }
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
    const id = button.dataset.entryId ?? "";
    if (collection === "bullets") {
      const experience = findItem(draft.experience, button.dataset.parentId ?? "");
      if (!experience) return;
      if (action === "add-bullet") {
        const bullet = createBullet();
        experience.bullets.push(bullet);
        renderEditor();
        focusEntry(experience.id);
      } else {
        const index = experience.bullets.findIndex((bullet) => bullet.id === id);
        if (action === "remove-bullet" && index >= 0) experience.bullets.splice(index, 1);
        if (action === "move-up-bullet") moveItem(experience.bullets, id, -1);
        if (action === "move-down-bullet") moveItem(experience.bullets, id, 1);
        renderEditor();
        focusEntry(experience.id);
      }
      markChanged();
      return;
    }
    if (!collection) return;
    const arrays: Record<CollectionName, { readonly id: string }[]> = {
      links: draft.identity.links,
      experience: draft.experience,
      education: draft.education,
      skillGroups: draft.skillGroups,
      languages: draft.languages,
      qualifications: draft.qualifications,
      interests: draft.interests,
    };
    const items = arrays[collection];
    const index = items.findIndex((entry) => entry.id === id);
    if (action === "remove" && index >= 0) items.splice(index, 1);
    if (action === "move-up") moveItem(items, id, -1);
    if (action === "move-down") moveItem(items, id, 1);
    renderEditor();
    if (action !== "remove") focusEntry(id);
    else queryRequired<HTMLButtonElement>(form, `[data-add="${collection}"]`).focus();
    markChanged();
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
    if (!window.confirm(config.messages.builder.deleteConfirm)) return;
    window.clearTimeout(saveTimer);
    await store.clear().catch(() => undefined);
    draft = createEmptyDraft(config.interfaceLocale);
    setStaticValues();
    renderEditor();
    clearValidation();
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

  setStaticValues();
  renderEditor();
  app.hidden = false;
  setActiveTab("edit");
  await fitPreview();
}
