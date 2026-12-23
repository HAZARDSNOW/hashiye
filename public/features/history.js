// Note history (versioning) for «حاشیه».
// Snapshots live in their own localStorage key, so the engine's notes key and the engine's
// backup/restore keep working unchanged. Entries are stored newest first, per note id:
//   { version: 1, notes: { [noteId]: { entries: [{ id, ts, title, body, tags, reason, hash }] } } }

import { cleanText, normTitle } from "./text.js";

export const HISTORY_KEY = "hashiye-history-1";
export const MAX_PER_NOTE = 30;
export const MAX_TOTAL = 1500;
const MAX_TOTAL_CHARS = 1_200_000; // ~2.4 MB of UTF-16 text, well inside a 5 MB browser quota
const MIN_GAP_MS = 60_000; // ordinary edits: at most one snapshot per minute
const MIN_GAP_FORCE_MS = 8_000; // title/tag changes and big edits: at most one per 8 seconds
const LARGE_DELTA = 240; // characters: a big edit is kept even inside the quiet window
const MAX_BODY_CHARS = 200_000;

const REASON_LABELS = {
  auto: "ویرایش خودکار",
  "before-restore": "پیش از بازیابی",
  manual: "ثبت دستی",
  import: "از پشتیبان",
};
export const reasonLabel = (reason) => REASON_LABELS[reason] ?? REASON_LABELS.auto;

// FNV-1a over title, body and tags: a stable fingerprint used to skip identical snapshots.
export function fingerprint(title, body, tags) {
  const source = `${normTitle(title)}\u0000${String(body ?? "")}\u0000${String(tags ?? "")}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < source.length; i++) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `${(hash >>> 0).toString(36)}:${source.length}`;
}

let store = null;
let quotaWarned = false;

function emptyStore() {
  return { version: 1, notes: {} };
}

function sanitizeEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const ts = Number(raw.ts);
  if (!Number.isFinite(ts) || ts <= 0) return null;
  const entry = {
    id: typeof raw.id === "string" && raw.id ? raw.id.slice(0, 40) : newSnapshotId(ts),
    ts,
    title: cleanText(raw.title, 300),
    body: cleanText(raw.body, MAX_BODY_CHARS),
    tags: cleanText(raw.tags, 500),
    reason: typeof raw.reason === "string" ? raw.reason.slice(0, 24) : "auto",
  };
  entry.hash = typeof raw.hash === "string" && raw.hash ? raw.hash.slice(0, 40) : fingerprint(entry.title, entry.body, entry.tags);
  return entry;
}

function load() {
  if (store) return store;
  store = emptyStore();
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || "null");
    if (!raw || typeof raw !== "object" || !raw.notes || typeof raw.notes !== "object") return store;
    for (const [noteId, bucket] of Object.entries(raw.notes)) {
      const entries = Array.isArray(bucket?.entries) ? bucket.entries : Array.isArray(bucket) ? bucket : [];
      const clean = entries.map(sanitizeEntry).filter(Boolean).sort((a, b) => b.ts - a.ts).slice(0, MAX_PER_NOTE);
      if (clean.length) store.notes[noteId] = { entries: clean };
    }
  } catch {
    store = emptyStore();
  }
  return store;
}

function newSnapshotId(ts = Date.now()) {
  return `h${ts.toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

function countEntries() {
  return Object.values(load().notes).reduce((total, bucket) => total + bucket.entries.length, 0);
}

function totalChars() {
  return Object.values(load().notes).reduce(
    (total, bucket) => total + bucket.entries.reduce((sum, entry) => sum + entry.body.length + entry.title.length + entry.tags.length, 0),
    0,
  );
}

// Drop the oldest snapshots across all notes, keeping a share of the newest. Returns removed count.
function dropOldest(share = 0.25) {
  const data = load();
  const flat = [];
  for (const [noteId, bucket] of Object.entries(data.notes)) {
    bucket.entries.forEach((entry, index) => flat.push({ noteId, entry, index }));
  }
  const removeCount = Math.max(1, Math.floor(flat.length * share));
  if (!flat.length) return 0;
  flat.sort((a, b) => a.entry.ts - b.entry.ts);
  const doomed = new Set(flat.slice(0, removeCount).map((row) => row.entry.id));
  let removed = 0;
  for (const [noteId, bucket] of Object.entries(data.notes)) {
    const kept = bucket.entries.filter((entry) => !doomed.has(entry.id));
    removed += bucket.entries.length - kept.length;
    if (kept.length) bucket.entries = kept;
    else delete data.notes[noteId];
  }
  return removed;
}

function trimCaps() {
  const data = load();
  for (const [noteId, bucket] of Object.entries(data.notes)) {
    if (bucket.entries.length > MAX_PER_NOTE) bucket.entries = bucket.entries.slice(0, MAX_PER_NOTE);
    if (!bucket.entries.length) delete data.notes[noteId];
  }
  let guard = 0;
  while ((countEntries() > MAX_TOTAL || totalChars() > MAX_TOTAL_CHARS) && guard < 50) {
    if (!dropOldest(0.2)) break;
    guard += 1;
  }
}

function persist() {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(load()));
      return true;
    } catch {
      // Quota or disabled storage: shed the oldest snapshots and try again.
      if (!dropOldest(0.25)) return false;
    }
  }
  return false;
}

export function historyAvailable() {
  try {
    const probe = "__hashiye_probe__";
    localStorage.setItem(probe, "1");
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function entriesFor(noteId) {
  return load().notes[noteId]?.entries ?? [];
}

export function totalEntries() {
  return countEntries();
}

export function allEntriesCount(byNote) {
  return Object.values(byNote ?? {}).reduce((total, bucket) => total + (Array.isArray(bucket?.entries) ? bucket.entries.length : 0), 0);
}

// Record a snapshot of `note` ({ id, title, body, tags }) when the change is meaningful.
// Returns the new entry, or null when it was skipped (identical, too soon, or storage failed).
export function recordSnapshot(note, { force = false, reason = "auto", now = Date.now() } = {}) {
  if (!note?.id) return null;
  const data = load();
  const bucket = data.notes[note.id] ?? (data.notes[note.id] = { entries: [] });
  const list = bucket.entries;
  const title = cleanText(note.title, 300);
  const body = cleanText(note.body, MAX_BODY_CHARS);
  const tags = cleanText(note.tags, 500);
  const hash = fingerprint(title, body, tags);
  const last = list[0];
  if (last && last.hash === hash) return null; // never store the same content twice in a row
  if (!force) {
    const gap = last ? now - last.ts : Infinity;
    if (gap < MIN_GAP_FORCE_MS) return null;
    if (gap < MIN_GAP_MS) {
      const bigEdit = Math.abs(body.length - (last?.body.length ?? 0)) >= LARGE_DELTA;
      const metaChanged = !last || last.title !== title || last.tags !== tags;
      if (!bigEdit && !metaChanged) return null;
    }
  }
  const entry = { id: newSnapshotId(now), ts: now, title, body, tags, reason, hash };
  list.unshift(entry);
  trimCaps();
  if (!persist()) {
    // Could not write: undo the in-memory change so the list matches storage.
    list.shift();
    if (!list.length) delete data.notes[note.id];
    if (!quotaWarned) {
      quotaWarned = true;
      return { failed: true };
    }
    return null;
  }
  return entry;
}

// Remove and return a note's whole history (used by delete + undo).
export function takeNoteHistory(noteId) {
  const data = load();
  const bucket = data.notes[noteId];
  if (!bucket?.entries?.length) return [];
  const entries = bucket.entries;
  delete data.notes[noteId];
  persist();
  return entries;
}

export function putNoteHistory(noteId, entries) {
  if (!noteId || !Array.isArray(entries) || !entries.length) return false;
  const data = load();
  const clean = entries.map(sanitizeEntry).filter(Boolean).sort((a, b) => b.ts - a.ts).slice(0, MAX_PER_NOTE);
  if (!clean.length) return false;
  data.notes[noteId] = { entries: clean };
  trimCaps();
  return persist();
}

export function clearNoteHistory(noteId) {
  const data = load();
  if (!data.notes[noteId]) return false;
  delete data.notes[noteId];
  return persist();
}

export function clearAllHistory() {
  store = emptyStore();
  try { localStorage.removeItem(HISTORY_KEY); return true; } catch { return false; }
}

// History of notes that no longer exist (e.g. erased by the engine) is dropped after a day.
export function pruneOrphans(existingIds) {
  const data = load();
  const ids = existingIds instanceof Set ? existingIds : new Set(existingIds ?? []);
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  let changed = false;
  for (const [noteId, bucket] of Object.entries(data.notes)) {
    if (ids.has(noteId)) continue;
    const kept = bucket.entries.filter((entry) => entry.ts < cutoff ? false : true);
    if (kept.length === bucket.entries.length) continue;
    changed = true;
    if (kept.length) bucket.entries = kept;
    else delete data.notes[noteId];
  }
  if (changed) persist();
  return changed;
}

export function exportHistory() {
  return JSON.parse(JSON.stringify(load()));
}

// Replace or merge a history object (from a backup file). Returns { added, notes }.
export function importHistory(raw, { merge = false } = {}) {
  const incoming = sanitizeStore(raw);
  if (!merge) {
    store = incoming;
    persist();
    return { added: countEntries(), used: true };
  }
  const data = load();
  let added = 0;
  for (const [noteId, bucket] of Object.entries(incoming.notes)) {
    const current = data.notes[noteId]?.entries ?? [];
    const seen = new Set(current.map((entry) => `${entry.ts}:${entry.hash}`));
    const extra = bucket.entries.filter((entry) => !seen.has(`${entry.ts}:${entry.hash}`));
    added += extra.length;
    if (extra.length) {
      data.notes[noteId] = { entries: [...current, ...extra].sort((a, b) => b.ts - a.ts).slice(0, MAX_PER_NOTE) };
    }
  }
  trimCaps();
  persist();
  return { added, used: true };
}

export function sanitizeStore(raw) {
  const clean = emptyStore();
  if (!raw || typeof raw !== "object") return clean;
  const source = raw.notes && typeof raw.notes === "object" ? raw.notes : raw;
  for (const [noteId, bucket] of Object.entries(source)) {
    if (!noteId || typeof noteId !== "string") continue;
    const entries = Array.isArray(bucket?.entries) ? bucket.entries : Array.isArray(bucket) ? bucket : [];
    const list = entries.map(sanitizeEntry).filter(Boolean).sort((a, b) => b.ts - a.ts).slice(0, MAX_PER_NOTE);
    if (list.length) clean.notes[noteId] = { entries: list };
  }
  return clean;
}

// ---------- Line diff (for "difference with the current version") ----------

const MAX_DIFF_LINES = 420;

// Returns { ops, truncated } where ops are { type: "same" | "del" | "add", text }.
// "del" lines exist only in `before`, "add" lines only in `after`.
export function diffLines(before, after) {
  const a = String(before ?? "").split("\n");
  const b = String(after ?? "").split("\n");
  const truncated = a.length > MAX_DIFF_LINES || b.length > MAX_DIFF_LINES;
  const left = a.slice(0, MAX_DIFF_LINES);
  const right = b.slice(0, MAX_DIFF_LINES);
  const n = left.length;
  const m = right.length;
  // Classic LCS table; bounded by MAX_DIFF_LINES so the cost stays small.
  const width = m + 1;
  const table = new Uint16Array((n + 1) * width);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      table[i * width + j] = left[i] === right[j]
        ? table[(i + 1) * width + j + 1] + 1
        : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    }
  }
  const ops = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (left[i] === right[j]) {
      ops.push({ type: "same", text: left[i] });
      i += 1; j += 1;
    } else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) {
      ops.push({ type: "del", text: left[i] });
      i += 1;
    } else {
      ops.push({ type: "add", text: right[j] });
      j += 1;
    }
  }
  while (i < n) { ops.push({ type: "del", text: left[i] }); i += 1; }
  while (j < m) { ops.push({ type: "add", text: right[j] }); j += 1; }
  return { ops, truncated };
}

// Summary counts for a diff: { added, removed, same }.
export function diffStats(ops) {
  const stats = { added: 0, removed: 0, same: 0 };
  for (const op of ops) {
    if (op.type === "add") stats.added += 1;
    else if (op.type === "del") stats.removed += 1;
    else stats.same += 1;
  }
  return stats;
}
