// Pure text helpers shared by the notebook and its 1.2 features (history, graph, backup).
// No DOM, no storage: safe to import from any module and easy to test on its own.

export const faNum = (value) => Number(value || 0).toLocaleString("fa-IR");

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

// Compare note titles consistently: collapsed spaces, no case, Arabic letters folded to Persian.
export function normTitle(value) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .trim()
    .toLowerCase();
}

export function normSearch(value) {
  return normTitle(value).replace(/\u200c/g, "");
}

// Every [[Title]] reference inside a markdown source, trimmed and collapsed.
export function extractWikiLinks(markdown) {
  const links = [];
  const pattern = /\[\[([^\[\]\n]{1,120})\]\]/g;
  const source = String(markdown ?? "");
  let match;
  while ((match = pattern.exec(source))) {
    const label = match[1].replace(/\s+/g, " ").trim();
    if (label) links.push(label);
  }
  return links;
}

export function splitTags(raw) {
  return String(raw ?? "")
    .split(/[،,]/)
    .map((tag) => tag.replace(/^#+/, "").trim())
    .filter(Boolean)
    .filter((tag, index, list) => list.indexOf(tag) === index);
}

// A leading "# Title" that repeats the note's own title is dropped from excerpts, counts and preview.
export function stripTitleHeading(markdown, title) {
  const source = String(markdown ?? "");
  const match = /^\s*#\s+([^\n]+)(?:\n+|$)/.exec(source);
  if (match && match[1].trim() === String(title ?? "").trim()) return source.slice(match[0].length);
  return source;
}

export function plainText(markdown, title = "") {
  return stripTitleHeading(markdown, title)
    .replace(/```[\s\S]*?```/g, " [کد] ")
    .replace(/\$\$[\s\S]*?\$\$/g, " [فرمول] ")
    .replace(/\\\[[\s\S]*?\\\]/g, " [فرمول] ")
    .replace(/\$(?!\s)(?:\\.|[^\\$\n])+?(?<!\s)\$/g, " [فرمول] ")
    .replace(/\\\([\s\S]*?\\\)/g, " [فرمول] ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~\-[\]()|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function wordCount(markdown, title = "") {
  const text = plainText(markdown, title).replace(/\[(کد|فرمول)\]/g, " ");
  const words = text.split(/\s+/).filter((word) => word.replace(/[^\p{L}\p{N}]/gu, "").length > 0);
  return words.length;
}

export function readingMinutes(words) {
  return Math.max(1, Math.ceil(words / 200));
}

export function relativeTime(stamp) {
  const then = Number(stamp) || Date.now();
  const diff = Math.max(0, Date.now() - then);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "لحظه‌ای پیش";
  if (minutes < 60) return `${faNum(minutes)} دقیقه پیش`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${faNum(hours)} ساعت پیش`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${faNum(days)} روز پیش`;
  try {
    return new Intl.DateTimeFormat("fa-IR", { day: "numeric", month: "long", year: days > 300 ? "numeric" : undefined }).format(new Date(then));
  } catch {
    return new Date(then).toLocaleDateString("fa-IR");
  }
}

// Full Jalali date and clock time, e.g. "۲ دی ۱۴۰۴، ۱۴:۳۲" (used by history and backup panels).
export function faDateTime(stamp) {
  const date = new Date(Number(stamp) || Date.now());
  try {
    return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit",
    }).format(date);
  } catch {
    try { return date.toLocaleString("fa-IR"); } catch { return String(date); }
  }
}

// A filesystem-friendly Latin date for backup file names, e.g. "2025-12-23".
export function fileDateStamp(stamp = Date.now()) {
  const date = new Date(Number(stamp) || Date.now());
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatBytes(bytes) {
  const size = Number(bytes) || 0;
  if (size < 1024) return `${faNum(size)} بایت`;
  if (size < 1024 * 1024) return `${faNum(Math.round(size / 102.4) / 10)} کیلوبایت`;
  return `${faNum(Math.round(size / 104857.6) / 10)} مگابایت`;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function cssEscape(value) {
  if (typeof window !== "undefined" && window.CSS?.escape) return window.CSS.escape(value);
  return String(value).replace(/["\\]/g, "\\$&");
}

const PERSIAN_DIGIT_MAP = { "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4", "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9", "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9" };
export const toLatinDigits = (value) => String(value ?? "").replace(/[۰-۹٠-٩]/g, (digit) => PERSIAN_DIGIT_MAP[digit] ?? digit);

// Today's Jalali date: a stable key for matching, a short label for the title and a long label.
export function faToday(now = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now);
    const pick = (type) => parts.find((part) => part.type === type)?.value ?? "";
    const year = pick("year"), month = pick("month"), day = pick("day");
    if (year && month && day) {
      const key = `${toLatinDigits(year)}-${toLatinDigits(month).padStart(2, "0")}-${toLatinDigits(day).padStart(2, "0")}`;
      const long = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now);
      const pad2 = (text) => (String(text).length >= 2 ? String(text) : `۰${text}`);
      const short = `${year}/${pad2(month)}/${pad2(day)}`;
      return { key, short, long, title: `یادداشت روزانه — ${short}` };
    }
  } catch {}
  const iso = now.toISOString().slice(0, 10);
  const label = now.toLocaleDateString("fa-IR");
  return { key: iso, short: label, long: label, title: `یادداشت روزانه — ${label}` };
}

// Trim any value to a clean single-line text; used when validating imported data.
export function cleanText(value, max = 0) {
  const text = typeof value === "string" ? value : value == null ? "" : String(value);
  return max > 0 && text.length > max ? text.slice(0, max) : text;
}

// Consistent note title for displays and matching: collapsed spaces, trimmed, with the fallback.
export function displayTitle(title) {
  const text = String(title ?? "").replace(/\s+/g, " ").trim();
  return text || "یادداشت بی‌نام";
}
