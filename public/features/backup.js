// Advanced backup & recovery for «حاشیه» 1.2.
// A backup is one JSON file with the engine records (notes), the display settings and the
// note history. 1.1 backups ({ mode, records }) are still accepted; the format version is
// detected from the file itself. Restoring always keeps a temporary safety copy first.

import { cleanText, faDateTime, faNum, fileDateStamp, formatBytes, normTitle, relativeTime, downloadBlob } from "./text.js";
import { exportHistory, importHistory, sanitizeStore, allEntriesCount } from "./history.js";

export const BACKUP_FORMAT = "hashiye-backup";
export const BACKUP_VERSION = "1.2";
export const SAFETY_KEY = "hashiye-backup-safety-1";
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_NOTES = 5000;
const MAX_BODY = 2_000_000;
const UI_KEYS = ["view", "sort", "activeId", "focus", "fontEditor", "fontPreview", "section", "lastBackupAt"];

let memorySafety = null; // fallback when localStorage is full or blocked

// ---------- Building a backup ----------

export function buildBackup({ engine, ui, appVersion = BACKUP_VERSION, now = Date.now() }) {
  const state = engine && typeof engine === "object" ? engine : { mode: "auto", records: {} };
  return {
    app: "hashiye",
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    appVersion,
    exportedAt: now,
    mode: ["auto", "light", "dark"].includes(state.mode) ? state.mode : "auto",
    records: { note: Array.isArray(state.records?.note) ? state.records.note : [] },
    settings: { ui: sanitizeUi(ui) },
    history: exportHistory(),
  };
}

export function backupText(options) {
  return JSON.stringify(buildBackup(options), null, 2);
}

function sanitizeUi(raw) {
  const clean = {};
  if (!raw || typeof raw !== "object") return clean;
  for (const key of UI_KEYS) {
    if (!(key in raw)) continue;
    const value = raw[key];
    if (key === "view" && ["write", "split", "preview"].includes(value)) clean.view = value;
    else if (key === "sort" && ["title", "updated"].includes(value)) clean.sort = value;
    else if (key === "section" && ["notes", "graph"].includes(value)) clean.section = value;
    else if (key === "activeId" && (typeof value === "string" || value === null)) clean.activeId = value;
    else if (key === "focus") clean.focus = Boolean(value);
    else if (key === "fontEditor" || key === "fontPreview") {
      const num = Number(value);
      if (Number.isFinite(num)) clean[key] = Math.min(22, Math.max(13, Math.round(num * 2) / 2));
    } else if (key === "lastBackupAt") {
      const num = Number(value);
      if (Number.isFinite(num) && num > 0) clean.lastBackupAt = num;
    }
  }
  return clean;
}

// ---------- Reading and validating a backup ----------

function fail(error) {
  return { ok: false, error };
}

function newId(taken) {
  let id;
  do { id = `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`; } while (taken.has(id));
  taken.add(id);
  return id;
}

function sanitizeNotes(rawList) {
  const notes = [];
  const takenIds = new Set();
  const takenTitles = new Set();
  let invalid = 0;
  let renamed = 0;
  for (const raw of rawList.slice(0, MAX_NOTES)) {
    if (!raw || typeof raw !== "object") { invalid += 1; continue; }
    let id = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim().slice(0, 80) : "";
    if (!id || takenIds.has(id)) id = newId(takenIds);
    else takenIds.add(id);
    const baseTitle = cleanText(raw.title, 300).trim();
    let title = baseTitle;
    // Duplicate titles are allowed in general, but never let an imported note silently shadow another.
    if (title && takenTitles.has(normTitle(title))) {
      let counter = 1;
      while (takenTitles.has(normTitle(title))) {
        counter += 1;
        title = `${baseTitle} (${faNum(counter)})`;
      }
      renamed += 1;
    }
    if (title) takenTitles.add(normTitle(title));
    const createdAt = Number.isFinite(Number(raw.createdAt)) && Number(raw.createdAt) > 0 ? Number(raw.createdAt) : Date.now();
    const updatedAt = Number.isFinite(Number(raw.updatedAt)) && Number(raw.updatedAt) > 0 ? Number(raw.updatedAt) : createdAt;
    const note = {
      id,
      title,
      body: cleanText(raw.body, MAX_BODY),
      tags: cleanText(raw.tags, 500),
      pinned: Boolean(raw.pinned),
      favorite: Boolean(raw.favorite),
      createdAt,
      updatedAt,
    };
    if (typeof raw.dailyKey === "string" && raw.dailyKey.trim()) note.dailyKey = raw.dailyKey.trim().slice(0, 24);
    notes.push(note);
  }
  if (rawList.length > MAX_NOTES) invalid += rawList.length - MAX_NOTES;
  return { notes, invalid, renamed };
}

// Validates a backup file's text. Never touches current data.
export function validateBackupText(text) {
  const source = String(text ?? "");
  const sizeBytes = new Blob([source]).size;
  if (!source.trim()) return fail("فایل خالی است.");
  if (sizeBytes > MAX_FILE_BYTES) return fail("حجم فایل پشتیبان بیش از ۲۰ مگابایت است.");
  let data;
  try {
    data = JSON.parse(source);
  } catch {
    return fail("فایل انتخاب‌شده یک JSON معتبر نیست.");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return fail("ساختار فایل پشتیبان شناخته نشد.");
  const isModern = data.format === BACKUP_FORMAT || data.app === "hashiye";
  const records = isModern ? data.records ?? data.engine?.records : data.records;
  if (!records || typeof records !== "object" || !Array.isArray(records.note)) {
    return fail(isModern || data.records
      ? "ساختار یادداشت‌های این فایل با «حاشیه» سازگار نیست."
      : "این فایل پشتیبان «حاشیه» نیست.");
  }
  const { notes, invalid, renamed } = sanitizeNotes(records.note);
  const warnings = [];
  if (invalid) warnings.push(`${faNum(invalid)} مورد نامعتبر در فایل نادیده گرفته شد.`);
  if (renamed) warnings.push(`${faNum(renamed)} عنوان تکراری با شمارهٔ تازه ذخیره می‌شود.`);
  const history = isModern && data.history ? sanitizeStore(data.history) : { version: 1, notes: {} };
  const ui = isModern && data.settings?.ui ? sanitizeUi(data.settings.ui) : null;
  const exportedAt = Number(data.exportedAt);
  const parsed = {
    format: isModern ? "v2" : "v1",
    version: isModern ? cleanText(data.version, 12) || "1.0" : "1.0/1.1",
    appVersion: isModern ? cleanText(data.appVersion, 12) : "",
    exportedAt: Number.isFinite(exportedAt) && exportedAt > 0 ? exportedAt : 0,
    mode: ["auto", "light", "dark"].includes(data.mode) ? data.mode : "auto",
    notes,
    history,
    ui,
    sizeBytes,
    warnings,
  };
  return {
    ok: true,
    data: parsed,
    summary: {
      format: parsed.format,
      version: parsed.version,
      exportedAt: parsed.exportedAt,
      notesCount: notes.length,
      historyCount: allEntriesCount(history.notes),
      hasSettings: Boolean(ui),
      sizeBytes,
      warnings,
    },
  };
}

// ---------- Applying a backup ----------

export function saveSafetyBackup(payload) {
  const wrapped = { at: Date.now(), data: payload };
  memorySafety = wrapped;
  try {
    localStorage.setItem(SAFETY_KEY, JSON.stringify(wrapped));
    return {...wrapped, stored: true };
  } catch {
    return { ...wrapped, stored: false };
  }
}

export function readSafetyBackup() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAFETY_KEY) || "null");
    if (raw?.data?.records && Array.isArray(raw.data.records.note)) return { at: Number(raw.at) || 0, data: raw.data, stored: true };
  } catch {}
  if (memorySafety) return { at: memorySafety.at, data: memorySafety.data, stored: false };
  return null;
}

export function clearSafetyBackup() {
  memorySafety = null;
  try { localStorage.removeItem(SAFETY_KEY); } catch {}
}

function normalizeIncoming(payload) {
  // Accepts a normalized parsed backup (validateBackupText) or one of our own safety snapshots.
  if (payload.notes && payload.history) return payload;
  if (payload.format === BACKUP_FORMAT && Array.isArray(payload.records?.note)) {
    // Our own snapshot: keep notes exactly as they were (duplicate titles are allowed in a notebook).
    const taken = new Set();
    const notes = [];
    for (const raw of payload.records.note) {
      if (!raw || typeof raw !== "object") continue;
      let id = typeof raw.id === "string" && raw.id ? raw.id.slice(0, 80) : newId(taken);
      if (taken.has(id)) id = newId(taken);
      else taken.add(id);
      const createdAt = Number(raw.createdAt) > 0 ? Number(raw.createdAt) : Date.now();
      const note = {
        id,
        title: cleanText(raw.title, 300),
        body: cleanText(raw.body, MAX_BODY),
        tags: cleanText(raw.tags, 500),
        pinned: Boolean(raw.pinned),
        favorite: Boolean(raw.favorite),
        createdAt,
        updatedAt: Number(raw.updatedAt) > 0 ? Number(raw.updatedAt) : createdAt,
      };
      if (typeof raw.dailyKey === "string" && raw.dailyKey.trim()) note.dailyKey = raw.dailyKey.trim().slice(0, 24);
      notes.push(note);
    }
    return {
      format: "v2",
      version: cleanText(payload.version, 12) || BACKUP_VERSION,
      exportedAt: Number(payload.exportedAt) || 0,
      mode: ["auto", "light", "dark"].includes(payload.mode) ? payload.mode : "auto",
      notes,
      history: sanitizeStore(payload.history),
      ui: payload.settings?.ui ? sanitizeUi(payload.settings.ui) : null,
      warnings: [],
    };
  }
  const { notes, invalid } = sanitizeNotes(Array.isArray(payload.records?.note) ? payload.records.note : []);
  return {
    format: "v2",
    version: cleanText(payload.version, 12) || BACKUP_VERSION,
    exportedAt: Number(payload.exportedAt) || 0,
    mode: ["auto", "light", "dark"].includes(payload.mode) ? payload.mode : "auto",
    notes,
    history: sanitizeStore(payload.history),
    ui: payload.settings?.ui ? sanitizeUi(payload.settings.ui) : null,
    warnings: invalid ? [`${faNum(invalid)} مورد نامعتبر نادیده گرفته شد.`] : [],
  };
}

// Merges imported notes into the current list. Returns the new notes list and counters.
export function mergeNotes(current, incoming) {
  const result = [...current];
  const byId = new Map(current.map((note) => [note.id, note]));
  const byTitle = new Map();
  for (const note of current) {
    const key = normTitle(note.title);
    if (key && !byTitle.has(key)) byTitle.set(key, note);
  }
  const takenIds = new Set(current.map((note) => note.id));
  const takenTitles = new Set(current.map((note) => normTitle(note.title)).filter(Boolean));
  let added = 0;
  let skipped = 0;
  let renamed = 0;
  for (const note of incoming) {
    const sameId = byId.get(note.id);
    if (sameId) {
      if (sameId.title === note.title && sameId.body === note.body && (sameId.tags ?? "") === (note.tags ?? "")) {
        skipped += 1;
        continue;
      }
      // Same id, different content: keep both by giving the imported copy a fresh id.
      const fresh = newId(takenIds);
      let copy = { ...note, id: fresh };
      copy = resolveTitle(copy, takenTitles, () => { renamed += 1; });
      result.push(copy);
      added += 1;
      continue;
    }
    const sameTitle = byTitle.get(normTitle(note.title));
    if (sameTitle && sameTitle.body === note.body && (sameTitle.tags ?? "") === (note.tags ?? "")) {
      skipped += 1;
      continue;
    }
    const fresh = newId(takenIds);
    let copy = { ...note, id: fresh };
    copy = resolveTitle(copy, takenTitles, () => { renamed += 1; });
    result.push(copy);
    added += 1;
  }
  return { notes: result, added, skipped, renamed };
}

function resolveTitle(note, takenTitles, onRename) {
  const base = note.title || "";
  const key = normTitle(base);
  if (!key || !takenTitles.has(key)) {
    if (key) takenTitles.add(key);
    return note;
  }
  let counter = 1;
  let title = base;
  while (takenTitles.has(normTitle(title))) {
    counter += 1;
    title = `${base} (${faNum(counter)})`;
  }
  takenTitles.add(normTitle(title));
  onRename();
  return { ...note, title };
}

// Applies a validated backup. ctx: { getEngineState, importEngine, getUi, writeUi, resetMemory }
// Returns { mode, stats, snapshot } — the caller shows the undo toast.
export function applyBackup(parsedInput, mode, ctx) {
  const parsed = normalizeIncoming(parsedInput);
  const currentEngine = ctx.getEngineState();
  const currentUi = ctx.getUi();
  const currentNotes = Array.isArray(currentEngine.records?.note) ? currentEngine.records.note : [];
  // 1) Safety copy of the current state, before anything changes.
  const snapshot = buildBackup({ engine: currentEngine, ui: currentUi, appVersion: BACKUP_VERSION });
  const safety = saveSafetyBackup(snapshot);

  let nextEngine;
  let nextUi = currentUi;
  let stats = { added: 0, skipped: 0, renamed: 0, notes: parsed.notes.length };

  if (mode === "merge") {
    const merged = mergeNotes(currentNotes, parsed.notes);
    stats = { added: merged.added, skipped: merged.skipped, renamed: merged.renamed, notes: parsed.notes.length };
    nextEngine = {
      ...currentEngine,
      records: { ...currentEngine.records, note: merged.notes },
    };
    importHistory(parsed.history, { merge: true });
  } else {
    nextEngine = {
      ...currentEngine,
      mode: parsed.mode ?? currentEngine.mode ?? "auto",
      records: { ...currentEngine.records, note: parsed.notes },
    };
    importHistory(parsed.history, { merge: false });
    if (parsed.ui) {
      nextUi = { ...currentUi, ...parsed.ui };
      if (nextUi.activeId && !parsed.notes.some((note) => note.id === nextUi.activeId)) nextUi.activeId = null;
      ctx.writeUi(nextUi);
    }
  }
  ctx.resetMemory(nextUi);
  ctx.importEngine(nextEngine);
  return { mode, stats, snapshot, stored: safety.stored };
}

// ---------- The backup dialog ----------

// ctx: { el, ic, openModal, toast, getEngineState, importEngine, getUi, writeUi, resetMemory, appVersion }
export function openBackupDialog(ctx) {
  const { el, ic, openModal, toast } = ctx;

  const lastBackupNote = el("p.nb-hint", {}, "");
  const refreshLastBackup = () => {
    const at = Number(ctx.getUi()?.lastBackupAt) || 0;
    lastBackupNote.textContent = at
      ? `آخرین نسخهٔ پشتیبان دستی: ${relativeTime(at)} (${faDateTime(at)})`
      : "هنوز نسخهٔ پشتیبانی از این مرورگر دریافت نکرده‌ای.";
  };
  refreshLastBackup();

  function exportBackup() {
    const now = Date.now();
    const text = backupText({ engine: ctx.getEngineState(), ui: ctx.getUi(), appVersion: ctx.appVersion, now });
    const notes = ctx.getEngineState().records?.note?.length ?? 0;
    downloadBlob(new Blob([text], { type: "application/json;charset=utf-8" }), `hashiye-backup-${fileDateStamp(now)}.json`);
    ctx.writeUi({ lastBackupAt: now });
    refreshLastBackup();
    toast(`نسخهٔ پشتیبان با ${faNum(notes)} یادداشت آماده شد`);
  }

  const exportButton = el("button.nb-primary-btn.nb-backup-download", { type: "button", onclick: exportBackup },
    ic("download"), el("span", {}, "دریافت نسخهٔ پشتیبان (JSON)"));

  const exportPanel = el("section.nb-panel", {},
    el("h3.nb-panel-title", {}, ic("download"), "دریافت نسخهٔ پشتیبان"),
    el("p.nb-panel-text", {}, "یک فایل JSON از همهٔ یادداشت‌ها، تنظیمات نمایش و تاریخچهٔ نسخه‌ها. این فایل را جای امنی نگه دار؛ برای انتقال به دستگاه دیگر یا بازگردانی بعدی به کار می‌آید."),
    el("div.nb-panel-actions", {}, exportButton),
    lastBackupNote);

  // ----- Import -----

  const errorBox = el("div.nb-backup-error", { hidden: true, role: "alert" });
  const summaryBox = el("div.nb-backup-summary", { hidden: true });
  const optionsBox = el("div.nb-backup-options", { hidden: true });
  const fileInput = el("input", { type: "file", accept: "application/json,.json", hidden: true });

  let pending = null;
  let mode = "replace";
  let confirmed = false;

  const modeReplace = el("input", { type: "radio", name: "nb-restore-mode", value: "replace", checked: true });
  const modeMerge = el("input", { type: "radio", name: "nb-restore-mode", value: "merge" });
  const confirmBox = el("input", { type: "checkbox" });
  const confirmRow = el("label.nb-backup-confirm", {}, confirmBox, el("span", {}, "می‌دانم با این کار یادداشت‌های فعلی جایگزین می‌شوند."));
  const applyButton = el("button.nb-backup-apply", { type: "button", disabled: true }, ic("shield"), el("span", {}, "بازیابی پشتیبان"));

  function syncApplyState() {
    applyButton.disabled = !pending || (mode === "replace" && !confirmed);
    applyButton.classList.toggle("is-danger", mode === "replace");
  }

  modeReplace.addEventListener("change", () => { if (modeReplace.checked) { mode = "replace"; } syncApplyState(); });
  modeMerge.addEventListener("change", () => { if (modeMerge.checked) { mode = "merge"; } syncApplyState(); });
  confirmBox.addEventListener("change", () => { confirmed = confirmBox.checked; syncApplyState(); });

  function setError(message) {
    errorBox.hidden = !message;
    errorBox.textContent = message || "";
    if (message) {
      summaryBox.hidden = true;
      optionsBox.hidden = true;
    }
  }

  function renderSummary(result, file) {
    const { summary } = result;
    const rows = [];
    const row = (label, value) => rows.push(el("div.nb-summary-row", {}, el("span", {}, label), el("strong", {}, value)));
    row("ساختار فایل", summary.format === "v2"
      ? `پشتیبان کامل نسخهٔ ${summary.version}${summary.appVersion && summary.appVersion !== summary.version ? ` (برنامه ${summary.appVersion})` : ""}`
      : "پشتیبان نسخهٔ ۱٫۰/۱٫۱ (بدون تاریخچه و تنظیمات)");
    row("زمان تهیه", summary.exportedAt ? `${relativeTime(summary.exportedAt)} — ${faDateTime(summary.exportedAt)}` : "نامشخص");
    row("یادداشت‌ها", `${faNum(summary.notesCount)} یادداشت`);
    row("تاریخچهٔ نسخه‌ها", summary.historyCount ? `${faNum(summary.historyCount)} نسخه` : "ندارد");
    row("تنظیمات نمایش", summary.hasSettings ? "همراه فایل است" : "همراه فایل نیست");
    row("حجم فایل", formatBytes(summary.sizeBytes));
    const currentCount = ctx.getEngineState().records?.note?.length ?? 0;
    row("وضعیت فعلی", `${faNum(currentCount)} یادداشت در این مرورگر`);
    const children = [el("h4.nb-summary-title", {}, ic("archive"), `خلاصهٔ فایل «${file.name}»`), el("div.nb-summary-rows", {}, rows)];
    if (summary.warnings?.length) {
      children.push(el("div.nb-summary-warn", {}, summary.warnings.map((text) => el("p", {}, text))));
    }
    summaryBox.replaceChildren(...children);
    summaryBox.hidden = false;
  }

  async function handleFile(file) {
    if (!file) return;
    setError("");
    pending = null;
    confirmed = false;
    confirmBox.checked = false;
    syncApplyState();
    if (file.size > MAX_FILE_BYTES) { setError("حجم فایل پشتیبان بیش از ۲۰ مگابایت است."); return; }
    let text;
    try {
      text = await file.text();
    } catch {
      setError("خواندن فایل ممکن نشد. دوباره تلاش کن.");
      return;
    }
    const result = validateBackupText(text);
    if (!result.ok) {
      setError(`بازیابی انجام نشد: ${result.error}`);
      return;
    }
    pending = result.data;
    renderSummary(result, file);
    optionsBox.hidden = false;
    mode = "replace";
    modeReplace.checked = true;
    modeMerge.checked = false;
    syncApplyState();
    optionsBox.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }

  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    handleFile(file);
  });

  const chooseButton = el("button.nb-backup-choose", { type: "button", onclick: () => fileInput.click() },
    ic("upload"), el("span", {}, "انتخاب فایل پشتیبان…"));
  const dropZone = el("div.nb-backup-drop", {
    onclick: (event) => { if (event.target === dropZone || event.target.closest?.(".nb-backup-choose") == null) fileInput.click(); },
  },
    el("span.nb-drop-art", {}, ic("upload")),
    el("strong", {}, "فایل پشتیبان را اینجا رها کن"),
    el("small", {}, "یا فایل JSON را انتخاب کن — پیش از هر تغییری خلاصهٔ آن را می‌بینی"),
    chooseButton,
    fileInput);
  ["dragenter", "dragover"].forEach((name) => dropZone.addEventListener(name, (event) => {
    event.preventDefault();
    dropZone.classList.add("is-dragging");
  }));
  ["dragleave", "drop"].forEach((name) => dropZone.addEventListener(name, (event) => {
    event.preventDefault();
    dropZone.classList.remove("is-dragging");
  }));
  dropZone.addEventListener("drop", (event) => {
    const file = event.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  });

  optionsBox.append(
    el("h4.nb-summary-title", {}, ic("shield"), "روش بازیابی"),
    el("label.nb-backup-option", {}, modeReplace,
      el("span", {}, el("strong", {}, "جایگزینی کامل"), el("small", {}, "یادداشت‌ها، تنظیمات و تاریخچهٔ فعلی با محتوای پشتیبان جایگزین می‌شوند."))),
    el("label.nb-backup-option", {}, modeMerge,
      el("span", {}, el("strong", {}, "ادغام با یادداشت‌های فعلی"), el("small", {}, "یادداشت‌های پشتیبان به دفتر فعلی اضافه می‌شوند؛ موارد کاملاً یکسان نادیده گرفته می‌شوند و تنظیمات فعلی دست‌نخورده می‌ماند."))),
    confirmRow,
    el("p.nb-backup-note", {}, ic("shield"), "پیش از بازیابی، از وضعیت فعلی یک نسخهٔ ایمنی موقت ساخته می‌شود تا اگر لازم شد برگردی."),
    el("div.nb-panel-actions", {}, applyButton));

  const restorePanel = el("section.nb-panel", {},
    el("h3.nb-panel-title", {}, ic("upload"), "بازیابی از پشتیبان"),
    el("p.nb-panel-text", {}, "فایل پشتیبان «حاشیه» را انتخاب کن. اعتبار فایل بررسی می‌شود و خلاصهٔ محتوای آن پیش از هر تغییری نمایش داده می‌شود."),
    dropZone, errorBox, summaryBox, optionsBox);

  // ----- Safety copy panel -----

  const safetyPanel = el("section.nb-panel.nb-panel-safety", { hidden: true });

  function renderSafety() {
    const safety = readSafetyBackup();
    safetyPanel.hidden = !safety;
    if (!safety) return;
    const count = safety.data.records?.note?.length ?? 0;
    const restoreButton = el("button.nb-backup-choose", { type: "button", onclick: () => {
      dialog.close();
      restoreSafety(safety.data);
    } }, ic("history"), el("span", {}, "بازگردانی وضعیت پیش از آخرین بازیابی"));
    safetyPanel.replaceChildren(
      el("h3.nb-panel-title", {}, ic("shield"), "نسخهٔ ایمنی موقت"),
      el("p.nb-panel-text", {}, `از وضعیت این مرورگر پیش از آخرین بازیابی نگه داشته شده است: ${faNum(count)} یادداشت${safety.stored ? "" : " (فقط تا بستن این صفحه در حافظه)"} · ${relativeTime(safety.at)}`),
      el("div.nb-panel-actions", {}, restoreButton));
  }

  function restoreSafety(data) {
    const result = applyBackup(normalizeIncoming(data), "replace", ctx);
    toast("وضعیت پیش از آخرین بازیابی برگشت", "بازگردانی دوباره", () => {
      applyBackup(normalizeIncoming(result.snapshot), "replace", ctx);
      toast("نسخهٔ بعد از بازیابی برگشت");
    });
  }

  applyButton.addEventListener("click", () => {
    if (!pending) return;
    if (mode === "replace" && !confirmed) return;
    const chosen = pending;
    dialog.close();
    const result = applyBackup(chosen, mode, ctx);
    const parts = [];
    if (mode === "merge") {
      if (result.stats.added) parts.push(`${faNum(result.stats.added)} یادداشت افزوده شد`);
      if (result.stats.skipped) parts.push(`${faNum(result.stats.skipped)} مورد یکسان نادیده گرفته شد`);
      if (result.stats.renamed) parts.push(`${faNum(result.stats.renamed)} عنوان تکراری با شمارهٔ تازه ذخیره شد`);
      toast(parts.length ? `ادغام انجام شد: ${parts.join("؛ ")}` : "چیز تازه‌ای برای ادغام پیدا نشد", "بازگردانی وضعیت قبلی", () => {
        applyBackup(normalizeIncoming(result.snapshot), "replace", ctx);
        toast("وضعیت قبلی برگشت");
      });
    } else {
      toast(`پشتیبان بازیابی شد: ${faNum(result.stats.notes)} یادداشت`, "بازگردانی وضعیت قبلی", () => {
        applyBackup(normalizeIncoming(result.snapshot), "replace", ctx);
        toast("وضعیت قبلی برگشت");
      });
    }
  });

  const dialog = openModal("پشتیبان‌گیری و بازیابی",
    el("p.nb-dialog-lead", {}, "پشتیبان کامل بگیر، فایل پشتیبان قبلی را بررسی و بازیابی کن. همه‌چیز در همین مرورگر می‌ماند و هیچ داده‌ای جایی فرستاده نمی‌شود."),
    el("div.nb-backup-grid", {}, exportPanel, restorePanel, safetyPanel),
    el("div.nb-dialog-footnote", {}, `حاشیه · نسخهٔ ${faNum(ctx.appVersion)} · ساختار پشتیبان ${faNum(BACKUP_VERSION)}`));
  dialog.classList.add("nb-backup-dialog");
  renderSafety();
  syncApplyState();
  return dialog;
}
