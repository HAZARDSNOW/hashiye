// CUSTOM BLOCK: the notebook behind «حاشیه».
// Markdown is rendered locally with marked + DOMPurify, formulas with KaTeX and code with highlight.js.
// Notes live in the engine's records under the "note" type, so backup, restore and erase keep working.

const TYPE = "note";
const UI_KEY = "hashiye-ui-1";

const ICONS = {
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4"/>',
  pin: '<path d="M9 4h6l-1 6 4 3v2H6v-2l4-3zM12 15v5"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  download: '<path d="M12 4v11M8 11l4 4 4-4M5 20h14"/>',
  upload: '<path d="M12 16V5M8 9l4-4 4 4M5 20h14"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>',
  moon: '<path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5z"/>',
  auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M12 7.5a4.5 4.5 0 0 1 0 9z"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  split: '<rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="M12 5v14"/>',
  bold: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a4 4 0 0 1 0 8H7z"/>',
  italic: '<path d="M10 5h7M7 19h7M14 5l-4 14"/>',
  heading: '<path d="M6 5v14M18 5v14M6 12h12"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  ordered: '<path d="M10 6h10M10 12h10M10 18h10M4 5h2v4M4 9h2M4 14h2l-2 3h2"/>',
  task: '<path d="M4.5 5.5h15v14h-15zM8 9l1.8 1.8L13.5 7M8 15.5h7"/>',
  quote: '<path d="M5 7h5v5c0 3-2 5-4 5M14 7h5v5c0 3-2 5-4 5"/>',
  code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
  link: '<path d="M10.5 13.5a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1.2 1.2M13.5 10.5a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1.2-1.2"/>',
  sigma: '<path d="M18 5H6l6 7-6 7h12"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  book: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="1.5"/><path d="M5 15H4V4h11v1"/>',
  shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  settings: '<path d="M4 7h9m5 0h2M4 17h2m5 0h9M15.5 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8.5 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  printer: '<path d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v6H7z"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  focus: '<path d="M4 9V5a1 1 0 0 1 1-1h4M20 9V5a1 1 0 0 0-1-1h-4M4 15v4a1 1 0 0 0 1 1h4M20 15v4a1 1 0 0 1-1 1h-4"/>',
  minimize: '<path d="M9 4v4a1 1 0 0 1-1 1H4M15 4v4a1 1 0 0 0 1 1h4M9 20v-4a1 1 0 0 0-1-1H4M15 20v-4a1 1 0 0 1 1-1h4"/>',
  type: '<path d="M3 18L8 6l5 12M4.6 14h6.8M20 18v-5a3 3 0 0 0-5.8-1.2M20 14.5c-4 0-5.5.6-5.5 2.2 0 1.1.9 1.8 2.3 1.8 1.4 0 2.5-.8 3.2-1.7"/>',
  template: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 9h6M9 13h6M9 17h4"/>',
  command: '<path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3"/>',
};

const APP_VERSION_FALLBACK = "1.1";
const FONT_DEFAULT = 15.5;
const FONT_MIN = 13;
const FONT_MAX = 22;

let markedReady = false;
let activeFlush = null;
let activePalette = null;
let activeFocusExit = null;

// Persist a draft even if the tab is closed or switched before the autosave pause ends.
if (!window.__hashiyeFlushBound) {
  window.__hashiyeFlushBound = true;
  const flush = () => { try { activeFlush?.(); } catch {} };
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
}

// Global shortcuts: Ctrl+P opens the command palette, Escape leaves focus mode.
if (!window.__hashiyeKeysBound) {
  window.__hashiyeKeysBound = true;
  window.addEventListener("keydown", (event) => {
    const key = String(event.key ?? "").toLowerCase();
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && key === "p") {
      const openDialog = document.querySelector("dialog[open]");
      if (openDialog) {
        if (openDialog.classList.contains("nb-dialog")) event.preventDefault();
        return;
      }
      if (!activePalette) return;
      event.preventDefault();
      activePalette();
      return;
    }
    if (event.key === "Escape" && !document.querySelector("dialog[open]")) {
      activeFocusExit?.();
    }
  });
}

function setupMarkdown() {
  if (markedReady || !window.marked || !window.katex) return;
  markedReady = true;

  const tex = (source, displayMode) => {
    try {
      return window.katex.renderToString(source, {
        displayMode,
        throwOnError: false,
        strict: "ignore",
        trust: false,
        output: "htmlAndMathml",
      });
    } catch (error) {
      const safe = String(source).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
      return `<code class="math-error" dir="ltr">${safe}</code>`;
    }
  };

  const blockMath = {
    name: "blockMath",
    level: "block",
    start(src) {
      const match = /(?:^|\n)\s*(\$\$|\\\[)/.exec(src);
      return match ? match.index + match[0].indexOf(match[1]) : undefined;
    },
    tokenizer(src) {
      const match = /^(?:\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\])[ \t]*(?:\n+|$)/.exec(src);
      if (!match) return undefined;
      return { type: "blockMath", raw: match[0], text: (match[1] ?? match[2]).trim(), displayMode: true };
    },
    renderer(token) {
      return `<div class="math-block" dir="ltr">${tex(token.text, true)}</div>`;
    },
  };

  const inlineMath = {
    name: "inlineMath",
    level: "inline",
    start(src) {
      const dollar = src.indexOf("$");
      const paren = src.indexOf("\\(");
      if (dollar < 0) return paren;
      if (paren < 0) return dollar;
      return Math.min(dollar, paren);
    },
    tokenizer(src) {
      // $$...$$ inside a paragraph still renders as display math.
      let match = /^\$\$([\s\S]+?)\$\$/.exec(src);
      if (match) return { type: "inlineMath", raw: match[0], text: match[1].trim(), displayMode: true };
      match = /^\\\(([\s\S]+?)\\\)/.exec(src);
      if (match) return { type: "inlineMath", raw: match[0], text: match[1].trim(), displayMode: false };
      // $...$ must not start or end with a space, so "$5 and $10" is left alone.
      match = /^\$(?!\s)((?:\\.|[^\\$\n])+?)(?<!\s)\$/.exec(src);
      if (match) return { type: "inlineMath", raw: match[0], text: match[1], displayMode: false };
      return undefined;
    },
    renderer(token) {
      return token.displayMode
        ? `<span class="math-block" dir="ltr">${tex(token.text, true)}</span>`
        : `<span class="math-inline" dir="ltr">${tex(token.text, false)}</span>`;
    },
  };

  // [[Title]] links to another note. The title is escaped here and resolved after sanitising.
  const noteLink = {
    name: "noteLink",
    level: "inline",
    start(src) {
      const index = src.indexOf("[[");
      return index < 0 ? undefined : index;
    },
    tokenizer(src) {
      const match = /^\[\[([^\[\]\n]{1,120})\]\]/.exec(src);
      if (!match) return undefined;
      const title = match[1].replace(/\s+/g, " ").trim();
      if (!title) return undefined;
      return { type: "noteLink", raw: match[0], title };
    },
    renderer(token) {
      const safe = escapeHtml(token.title);
      return `<a href="#" class="note-link" data-note-title="${safe}" dir="auto">${safe}</a>`;
    },
  };

  window.marked.use({
    gfm: true,
    breaks: false,
    pedantic: false,
    extensions: [blockMath, inlineMath, noteLink],
  });
}

// Markdown -> clean HTML, safe to put in the preview.
function renderMarkdown(source) {
  setupMarkdown();
  ensureLibraries();
  if (!String(source).trim()) return "";
  let html = window.marked.parse(String(source), { async: false });
  html = window.DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true, mathMl: true },
    ADD_ATTR: ["target", "rel", "dir"],
    FORBID_TAGS: ["style", "iframe", "object", "embed", "form"],
    FORBID_ATTR: ["onerror", "onclick", "onload"],
  });
  return html;
}

function ensureLibraries() {
  if (!window.marked || !window.DOMPurify || !window.katex) {
    throw new Error("کتابخانه‌های نمایش مارک‌داون بارگذاری نشده‌اند.");
  }
}

// Adds the interactive bits to already sanitised markdown HTML.
function enhancePreview(preview, options = {}) {
  const { resolveId = null, onNoteLink = null, highlight = true } = options;
  // Wrap wide tables so they can scroll on small screens while filling the full width.
  preview.querySelectorAll("table").forEach((table) => {
    if (table.parentElement?.classList.contains("table-scroll")) return;
    const scroll = document.createElement("div");
    scroll.className = "table-scroll";
    table.replaceWith(scroll);
    scroll.append(table);
  });
  preview.querySelectorAll('input[type="checkbox"]').forEach((box) => {
    box.disabled = true;
  });
  preview.querySelectorAll("a:not(.note-link)").forEach((link) => {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  });
  preview.querySelectorAll("a.note-link").forEach((link) => {
    const wanted = link.dataset.noteTitle || link.textContent || "";
    const id = resolveId ? resolveId(wanted) : null;
    if (id) {
      link.classList.remove("is-broken");
      link.dataset.noteId = id;
      link.title = `رفتن به یادداشت «${wanted}»`;
      link.setAttribute("aria-label", `رفتن به یادداشت ${wanted}`);
      if (onNoteLink) link.addEventListener("click", (event) => { event.preventDefault(); onNoteLink(id, wanted); });
    } else {
      link.classList.add("is-broken");
      link.dataset.noteId = "";
      link.title = "این یادداشت وجود ندارد؛ برای ساختنش کلیک کن";
      link.setAttribute("aria-label", `یادداشت ${wanted} وجود ندارد؛ برای ساختن کلیک کن`);
      if (onNoteLink) link.addEventListener("click", (event) => { event.preventDefault(); onNoteLink(null, wanted); });
    }
  });
  if (highlight && window.hljs) {
    preview.querySelectorAll("pre code").forEach((block) => {
      try { window.hljs.highlightElement(block); } catch {}
    });
  }
}

function paintPreview(preview, source, title = "", options = {}) {
  const body = stripTitleHeading(source, title);
  preview.replaceChildren();
  const emptyText = options.emptyText ?? "شروع به نوشتن کن؛ پیش‌نمایش همین‌جا ساخته می‌شود.";
  if (!String(body).trim()) {
    const empty = document.createElement("div");
    empty.className = "pv-empty";
    empty.innerHTML = `<span class="pv-empty-art">${ICONS.sparkle}</span><p>${emptyText}</p>`;
    preview.append(empty);
    return;
  }
  try {
    preview.innerHTML = renderMarkdown(body);
    enhancePreview(preview, options);
  } catch (error) {
    preview.innerHTML = "";
    const note = document.createElement("p");
    note.className = "pv-error";
    note.textContent = "نمایش این بخش ممکن نشد: " + (error?.message ?? "خطای ناشناخته");
    preview.append(note);
  }
}

// ---------- Small helpers ----------

const faNum = (value) => Number(value || 0).toLocaleString("fa-IR");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

// Compare note titles consistently: collapsed spaces, no case, Arabic letters folded to Persian.
function normTitle(value) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .trim()
    .toLowerCase();
}

function normSearch(value) {
  return normTitle(value).replace(/\u200c/g, "");
}

// Every [[Title]] reference inside a markdown source, trimmed and collapsed.
function extractWikiLinks(markdown) {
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

function clampFont(value, fallback = FONT_DEFAULT) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round(num * 2) / 2));
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

const PERSIAN_DIGIT_MAP = { "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4", "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9", "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9" };
const toLatinDigits = (value) => String(value ?? "").replace(/[۰-۹٠-٩]/g, (digit) => PERSIAN_DIGIT_MAP[digit] ?? digit);

// Today's Jalali date: a stable key for matching, a short label for the title and a long label.
function faToday() {
  const now = new Date();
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

const DAILY_BODY = [
  "## امروز در یک نگاه", "", "",
  "## کارهای امروز", "- [ ] ", "",
  "## یادداشت‌های آزاد", "",
].join("\n");

// Ready-made markdown structures for a new note.
const TEMPLATES = [
  {
    id: "blank",
    label: "یادداشت ساده",
    hint: "صفحهٔ سفید برای هر چیزی",
    icon: "note",
    make: () => ({ title: "", body: "" }),
  },
  {
    id: "study",
    label: "یادداشت درسی",
    hint: "خلاصه، مفاهیم کلیدی و تمرین",
    icon: "book",
    make: () => ({
      title: "یادداشت درسی",
      body: [
        "## خلاصهٔ درس", "", "",
        "## مفاهیم کلیدی", "- ", "",
        "## فرمول‌ها و نکته‌ها", "$$", "", "$$", "",
        "## پرسش‌ها و تمرین‌ها", "- [ ] ", "",
        "## مرور بعدی", "- ",
      ].join("\n"),
    }),
  },
  {
    id: "book",
    label: "خلاصهٔ کتاب",
    hint: "ایدهٔ اصلی، نکته‌ها و نقل‌قول",
    icon: "book",
    make: () => ({
      title: "خلاصهٔ کتاب",
      body: [
        "## مشخصات کتاب", "- عنوان:", "- نویسنده:", "- موضوع:", "",
        "## ایدهٔ اصلی", "", "",
        "## نکته‌های کلیدی", "- ", "",
        "## نقل‌قول", "> ", "",
        "## برداشت من", "",
      ].join("\n"),
    }),
  },
  {
    id: "meeting",
    label: "صورت‌جلسه",
    hint: "حاضران، مصوبات و اقدامات",
    icon: "calendar",
    make: () => ({
      title: "صورت‌جلسه",
      body: [
        "## اطلاعات جلسه", `- تاریخ: ${faToday().long}`, "- زمان:", "- مکان:", "",
        "## حاضران", "- ", "",
        "## دستور جلسه", "1. ", "",
        "## مصوبات", "- [ ] ", "",
        "## اقدامات پیگیری", "| اقدام | مسئول | مهلت |", "| --- | --- | --- |", "|  |  |  |",
      ].join("\n"),
    }),
  },
  {
    id: "idea",
    label: "ایده و یادداشت سریع",
    hint: "جرقهٔ اولیه و اولین قدم",
    icon: "sparkle",
    make: () => ({
      title: "ایده",
      body: [
        "## جرقهٔ اولیه", "", "",
        "## چرا مهم است؟", "", "",
        "## اولین قدم", "- [ ] ", "",
        "## یادداشت‌های بیشتر", "",
      ].join("\n"),
    }),
  },
  {
    id: "week",
    label: "برنامهٔ هفتگی",
    hint: "اولویت‌ها و برنامهٔ روزها",
    icon: "list",
    make: () => ({
      title: "برنامهٔ هفتگی",
      body: [
        "## اولویت‌های هفته", "1. ", "2. ", "3. ", "",
        "## روزها", "| روز | برنامهٔ اصلی | کارهای مهم |", "| --- | --- | --- |",
        "| شنبه |  |  |", "| یکشنبه |  |  |", "| دوشنبه |  |  |", "| سه‌شنبه |  |  |",
        "| چهارشنبه |  |  |", "| پنجشنبه |  |  |", "| جمعه |  |  |", "",
        "## کارهای انجام‌شده", "- [ ] ",
      ].join("\n"),
    }),
  },
  {
    id: "docs",
    label: "مستندات پروژه",
    hint: "معرفی، اجرا و تصمیم‌ها",
    icon: "template",
    make: () => ({
      title: "مستندات پروژه",
      body: [
        "## معرفی پروژه", "", "",
        "## وضعیت فعلی", "", "",
        "## اجرا و راه‌اندازی", "```bash", "# دستورهای اجرا", "```", "",
        "## ساختار و بخش‌ها", "- ", "",
        "## تصمیم‌ها و نکته‌ها", "- ", "",
        "## کارهای بعدی", "- [ ] ",
      ].join("\n"),
    }),
  },
];

function readUi() {
  try { return JSON.parse(localStorage.getItem(UI_KEY)) || {}; } catch { return {}; }
}
function writeUi(patch) {
  try { localStorage.setItem(UI_KEY, JSON.stringify({ ...readUi(), ...patch })); } catch {}
}

function splitTags(raw) {
  return String(raw ?? "")
    .split(/[،,]/)
    .map((tag) => tag.replace(/^#+/, "").trim())
    .filter(Boolean)
    .filter((tag, index, list) => list.indexOf(tag) === index);
}

// A leading "# Title" that repeats the note's own title is dropped from excerpts, counts and preview.
function stripTitleHeading(markdown, title) {
  const source = String(markdown ?? "");
  const match = /^\s*#\s+([^\n]+)(?:\n+|$)/.exec(source);
  if (match && match[1].trim() === String(title ?? "").trim()) return source.slice(match[0].length);
  return source;
}

function plainText(markdown, title = "") {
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

function wordCount(markdown, title = "") {
  const text = plainText(markdown, title).replace(/\[(کد|فرمول)\]/g, " ");
  const words = text.split(/\s+/).filter((word) => word.replace(/[^\p{L}\p{N}]/gu, "").length > 0);
  return words.length;
}

function readingMinutes(words) {
  return Math.max(1, Math.ceil(words / 200));
}

function relativeTime(stamp) {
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

const FORMULAS = [
  { label: "کسر", tex: "\\frac{a}{b}" },
  { label: "توان", tex: "x^{n}" },
  { label: "رادیکال", tex: "\\sqrt{x}" },
  { label: "حد", tex: "\\lim_{x \\to 0} f(x)" },
  { label: "انتگرال", tex: "\\int_{a}^{b} f(x)\\,dx" },
  { label: "مشتق", tex: "\\frac{dy}{dx}" },
  { label: "سیگما", tex: "\\sum_{i=1}^{n} i" },
  { label: "ماتریس", tex: "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}" },
  { label: "دستگاه", tex: "\\begin{cases} x + y = 1 \\\\ x - y = 0 \\end{cases}" },
];

const HELP_EXAMPLES = [
  ["تیتر", "# تیتر اصلی\n## تیتر بخش"],
  ["متن", "**پررنگ**، *مورب* و ~~خط‌خورده~~"],
  ["فهرست", "- مورد اول\n- مورد دوم\n\n1. مورد شماره‌دار"],
  ["کار", "- [ ] کار انجام‌نشده\n- [x] کار انجام‌شده"],
  ["نقل‌قول", "> یک جملهٔ ماندگار"],
  ["کد", "`کد کوتاه`\n\n```js\nconst a = 1;\n```"],
  ["پیوند", "[عنوان پیوند](https://example.com)"],
  ["پیوند به یادداشت", "[[مشتق و کاربردهایش]]"],
  ["فرمول درون‌خطی", "$E = mc^2$"],
  ["فرمول بلوکی", "$$\n\\int_0^1 x^2\\,dx = \\frac{1}{3}\n$$"],
  ["جدول", "| ستون | ستون |\n| --- | --- |\n| مقدار | مقدار |"],
];

// ---------- The block ----------

export const blocks = {
  notebook(options, api, memory) {
    const { el, icon } = api;
    const ic = (name) => {
      const node = api.svg(ICONS[name] ?? ICONS.book);
      node.classList.add("nb-ic");
      return node;
    };

    const ui = readUi();
    memory.view ??= ["write", "split", "preview"].includes(ui.view)
      ? ui.view
      : (window.matchMedia?.("(max-width: 700px)").matches ? "write" : "split");
    memory.filter ??= "all";
    memory.query ??= "";
    memory.sort ??= ui.sort === "title" ? "title" : "updated";
    memory.mobileSidebar ??= false;
    memory.popover ??= null;
    memory.focus ??= Boolean(ui.focus);
    memory.fontEditor ??= clampFont(ui.fontEditor, FONT_DEFAULT);
    memory.fontPreview ??= clampFont(ui.fontPreview, FONT_DEFAULT);
    if (memory.activeId === undefined) memory.activeId = ui.activeId ?? null;
    if (memory.activeId && !api.records(TYPE).some((note) => note.id === memory.activeId)) memory.activeId = null;

    let saveTimer = null;
    let previewFrame = 0;
    let searchTimer = 0;
    let root; // the node this closure paints
    let refs = {}; // live elements for partial updates
    const toast = (message, actionLabel, onAction) => api.toast(message, actionLabel, onAction);
    const appVersion = api.config?.version ?? APP_VERSION_FALLBACK;
    activeFlush = () => { if (root?.isConnected) flushSave(); };
    activePalette = () => { if (root?.isConnected) openPalette(); };
    activeFocusExit = () => { if (root?.isConnected && memory.focus) setFocus(false); };

    const notes = () => api.records(TYPE);
    const noteById = (id) => notes().find((note) => note.id === id);

    // ---------- App-level helpers shared by menus and the palette ----------

    function resolveNoteId(title) {
      const key = normTitle(title);
      if (!key) return null;
      const found = notes().find((note) => normTitle(note.title) === key);
      return found ? found.id : null;
    }

    const linkOptions = {
      resolveId: resolveNoteId,
      onNoteLink: (id, title) => {
        if (id) {
          if (id !== memory.activeId) selectNote(id);
          return;
        }
        // A broken link creates its missing note on click.
        createNote({ title: String(title ?? "").slice(0, 120), focus: "bodyStart" });
      },
    };

    function applyFonts() {
      // On the root element so dialogs (added to body) and the print sheet use the same sizes too.
      const style = document.documentElement.style;
      style.setProperty("--nb-editor-size", `${memory.fontEditor}px`);
      style.setProperty("--nb-preview-size", `${memory.fontPreview}px`);
    }

    function setFocus(on) {
      memory.focus = Boolean(on);
      writeUi({ focus: memory.focus });
      if (root) root.classList.toggle("is-focus", memory.focus);
    }

    function setView(key) {
      if (!["write", "split", "preview"].includes(key) || memory.view === key) return;
      const pending = capturePending();
      flushSave();
      memory.view = key;
      memory.pending = pending;
      writeUi({ view: key });
      paint();
    }

    function themeMode() {
      const mode = api.getMode() ?? "auto";
      return {
        mode,
        label: { auto: "پیروی از سیستم", light: "روشن", dark: "تیره" }[mode] ?? "پیروی از سیستم",
        icon: { auto: "auto", light: "sun", dark: "moon" }[mode] ?? "auto",
      };
    }

    function cycleThemeMode() {
      const next = { auto: "light", light: "dark", dark: "auto" }[api.getMode() ?? "auto"];
      if (memory.draft) { memory.pending = capturePending(); flushSave(); }
      api.setMode(next);
    }

    function focusSearch() {
      if (window.matchMedia?.("(max-width: 960px)").matches) memory.mobileSidebar = true;
      memory.pending = {
        listScroll: root?.querySelector(".note-list")?.scrollTop ?? 0,
        focus: { field: "search", start: 0, end: 0 },
      };
      paint();
    }

    function backlinksFor(target) {
      const key = normTitle(target?.title);
      if (!key) return [];
      const found = [];
      for (const note of notes()) {
        if (note.id === target.id) continue;
        const body = String(note.body ?? "");
        if (!body.includes("[[")) continue;
        if (extractWikiLinks(body).some((title) => normTitle(title) === key)) found.push(note);
      }
      return found.sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));
    }

    function renderBacklinks() {
      const box = refs.backlinks;
      if (!box) return;
      const active = noteById(memory.activeId);
      const items = active ? backlinksFor(active) : [];
      box.replaceChildren();
      box.hidden = !items.length;
      if (!items.length) return;
      const label = el("span.nb-backlinks-label", {}, ic("link"), "پیوندهای ورودی", el("b", {}, faNum(items.length)));
      const list = el("div.nb-backlinks-list", {}, items.map((note) => {
        const title = note.title?.trim() || "یادداشت بی‌نام";
        return el("button.nb-backlink", { type: "button", title: `رفتن به «${title}»`, onclick: () => selectNote(note.id) }, ic("note"), el("span", {}, title));
      }));
      box.append(label, list);
    }

    // Renaming a note updates [[Old title]] references in other notes, so links keep working.
    function rewriteLinks(oldTitle, newTitle) {
      const oldKey = normTitle(oldTitle);
      const nextLabel = String(newTitle ?? "").trim();
      if (!oldKey || !nextLabel || oldKey === normTitle(nextLabel)) return 0;
      let changed = 0;
      for (const item of notes()) {
        if (item.id === memory.activeId) continue;
        const body = String(item.body ?? "");
        if (!body.includes("[[")) continue;
        let touched = false;
        const nextBody = body.replace(/\[\[([^\[\]\n]{1,120})\]\]/g, (whole, inner) => {
          const label = inner.replace(/\s+/g, " ").trim();
          if (label && normTitle(label) === oldKey) { touched = true; return `[[${nextLabel}]]`; }
          return whole;
        });
        if (touched) {
          api.update(TYPE, item.id, { body: nextBody }, { quiet: true });
          changed += 1;
        }
      }
      return changed;
    }
    function ensureActive() {
      const all = notes();
      if (!all.length) { memory.activeId = null; return null; }
      let note = all.find((item) => item.id === memory.activeId);
      if (!note) {
        note = [...all].sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0))[0];
        memory.activeId = note.id;
        writeUi({ activeId: note.id });
      }
      return note;
    }

    function visibleNotes() {
      const query = (memory.query ?? "").trim().toLowerCase();
      let list = notes();
      if (memory.filter === "pinned") list = list.filter((note) => note.pinned);
      else if (memory.filter === "favorite") list = list.filter((note) => note.favorite);
      if (query) {
        list = list.filter((note) =>
          [note.title, note.tags, plainText(note.body, note.title)].some((value) => String(value ?? "").toLowerCase().includes(query)));
      }
      return [...list].sort((a, b) => {
        if (memory.sort === "title") return String(a.title ?? "").localeCompare(String(b.title ?? ""), "fa");
        const pin = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
        return pin || (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0);
      });
    }

    function draftOf(note) {
      if (memory.draft && memory.draft.id === note.id) return memory.draft;
      return { id: note.id, title: note.title ?? "", body: note.body ?? "", tags: note.tags ?? "" };
    }

    function capturePending() {
      const active = document.activeElement;
      const pending = { focus: null };
      const list = root?.querySelector(".note-list");
      if (list) pending.listScroll = list.scrollTop;
      const preview = root?.querySelector(".nb-preview-scroll");
      if (preview) pending.previewScroll = preview.scrollTop;
      if (active && root?.contains(active)) {
        if (active.matches(".title-input")) pending.focus = { field: "title", start: active.selectionStart ?? active.value.length, end: active.selectionEnd ?? active.value.length };
        else if (active.matches(".body-input")) pending.focus = { field: "body", start: active.selectionStart ?? active.value.length, end: active.selectionEnd ?? active.value.length, scrollTop: active.scrollTop };
        else if (active.matches(".tags-input")) pending.focus = { field: "tags", start: active.selectionStart ?? active.value.length, end: active.selectionEnd ?? active.value.length };
        else if (active.matches(".note-search-input")) pending.focus = { field: "search", start: active.selectionStart ?? active.value.length, end: active.selectionEnd ?? active.value.length };
      }
      return pending;
    }

    // Save the pending draft quietly: the editor DOM stays put, so typing and focus are never interrupted.
    function flushSave() {
      clearTimeout(saveTimer);
      saveTimer = null;
      const draft = memory.draft;
      if (!draft) return false;
      const note = noteById(draft.id);
      memory.draft = null;
      if (!note) return false;
      const previousTitle = note.title ?? "";
      const nextTitle = draft.title.trim() || "یادداشت بی‌نام";
      api.update(TYPE, note.id, {
        title: nextTitle,
        body: draft.body,
        tags: draft.tags.trim(),
        updatedAt: Date.now(),
      }, { quiet: true });
      if (normTitle(previousTitle) !== normTitle(nextTitle)) rewriteLinks(previousTitle, nextTitle);
      if (refs.status?.isConnected) {
        refs.status.classList.remove("is-writing");
        const label = refs.status.querySelector("span");
        if (label) label.textContent = "ذخیره شد";
      }
      if (refs.lastEdited?.isConnected) refs.lastEdited.textContent = "آخرین ویرایش لحظه‌ای پیش";
      // Re-sort and refresh the index without touching the open editor.
      refs.refreshList?.();
      renderBacklinks();
      return true;
    }

    function uniqueNoteId() {
      let id;
      do { id = `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`; } while (noteById(id));
      return id;
    }

    // preset: { title, body, tags, dailyKey, focus: "title" | "bodyStart" | "bodyEnd" }
    function createNote(preset = {}) {
      flushSave();
      const title = String(preset.title ?? "").trim();
      const body = String(preset.body ?? "");
      const tags = String(preset.tags ?? "").trim();
      const id = uniqueNoteId();
      memory.activeId = id;
      memory.filter = "all";
      memory.query = "";
      memory.sort = "updated";
      memory.mobileSidebar = false;
      memory.draft = null;
      memory.popover = null;
      const focusMap = {
        title: { field: "title", start: 0, end: title.length },
        bodyStart: { field: "body", start: 0, end: 0 },
        bodyEnd: { field: "body", start: body.length, end: body.length },
      };
      memory.pending = { focus: focusMap[preset.focus] ?? focusMap.title };
      writeUi({ activeId: id, sort: "updated" });
      const now = Date.now();
      const record = {
        id,
        // Empty on purpose: the placeholder is shown and typing starts a clean title.
        title,
        body,
        tags,
        pinned: false,
        favorite: false,
        createdAt: now,
        updatedAt: now,
      };
      if (preset.dailyKey) record.dailyKey = preset.dailyKey;
      api.add(TYPE, record);
      return id;
    }

    function selectNote(id) {
      if (id === memory.activeId) { memory.mobileSidebar = false; repaint(); return; }
      memory.mobileSidebar = false;
      memory.popover = null;
      flushSave();
      memory.activeId = id;
      writeUi({ activeId: id });
      paint();
    }

    function deleteNote(note) {
      if (!note) return;
      // Keep the latest typing inside the record so undo restores it too.
      flushSave();
      const ordered = visibleNotes();
      const index = ordered.findIndex((item) => item.id === note.id);
      const next = ordered[index + 1] ?? ordered[index - 1] ?? null;
      clearTimeout(saveTimer);
      saveTimer = null;
      memory.draft = null;
      memory.activeId = next?.id ?? null;
      memory.mobileSidebar = false;
      memory.popover = null;
      writeUi({ activeId: memory.activeId });
      api.remove(TYPE, note.id);
      toast("یادداشت حذف شد", "بازگردانی", () => {
        const current = noteById(note.id);
        memory.activeId = note.id;
        memory.filter = "all";
        memory.query = "";
        writeUi({ activeId: note.id });
        if (current) {
          api.update(TYPE, note.id, { updatedAt: Date.now() });
        } else {
          api.add(TYPE, note);
        }
      });
    }

    // ---------- Built-in dialogs ----------

    function openModal(title, ...body) {
      const closeButton = el("button.icon-button.nb-icon-btn", { type: "button", ariaLabel: "بستن", onclick: () => dialog.close() }, ic("close"));
      const dialog = el("dialog.nb-dialog", { onclose: () => dialog.remove() },
        el("header.nb-dialog-head", {}, el("h2", {}, title), closeButton),
        el("div.nb-dialog-body", {}, ...body));
      dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
      document.body.append(dialog);
      dialog.showModal();
      return dialog;
    }

    function openHelp() {
      const rows = HELP_EXAMPLES.map(([name, code]) =>
        el("div.help-row", {},
          el("div.help-name", {}, name),
          el("button.help-code", { type: "button", dir: "ltr", title: "برای کپی کلیک کن", onclick: async () => {
            const value = code.replace(/\\n/g, "\n");
            try { await navigator.clipboard.writeText(value); toast("نمونه در حافظه کپی شد"); }
            catch { toast("کپی خودکار ممکن نشد؛ متن را دستی انتخاب کن"); }
          } }, code)));
      openModal("راهنمای مارک‌داون و فرمول",
        el("p.nb-dialog-lead", {}, "برای نوشتن سریع‌تر، از نوار ابزار بالای ویرایشگر یا نمونه‌های زیر استفاده کن. روی هر نمونه بزن تا کپی شود."),
        el("div.help-list", {}, rows),
        el("div.nb-dialog-tip", {},
          ic("sparkle"),
          el("p", {}, "فرمول‌ها با KaTeX رندر می‌شوند: داخل متن بین دو $ و فرمول‌های بلند بین دو $$ قرار می‌گیرند. برای تایپ سریع، دکمهٔ Σ در نوار ابزار قالب آماده را وارد می‌کند.")));
    }

    function openFormula() {
      const grid = el("div.formula-grid", {}, FORMULAS.map((item) =>
        el("button.formula-card", { type: "button", onclick: () => { dialog.close(); requestAnimationFrame(() => insertFormula(item.tex)); } },
          el("span.formula-preview", { dir: "ltr", "aria-hidden": "true" }),
          el("span.formula-label", {}, item.label))));
      const dialog = openModal("درج فرمول ریاضی",
        el("p.nb-dialog-lead", {}, "یکی از قالب‌ها را انتخاب کن؛ فرمول در محل مکان‌نما درج می‌شود و می‌توانی آن را ویرایش کنی."),
        grid,
        el("div.nb-dialog-tip", {},
          ic("sparkle"),
          el("p", {}, "برای فرمول درون‌خطی از $...$ و برای فرمول بلوکی از $$...$$ استفاده کن. فرمول‌های بلوکی وسط‌چین و در عرض کامل نمایش داده می‌شوند.")));
      grid.querySelectorAll(".formula-preview").forEach((box, i) => {
        try { box.innerHTML = window.katex.renderToString(FORMULAS[i].tex, { displayMode: true, throwOnError: false, strict: "ignore" }); }
        catch { box.textContent = FORMULAS[i].tex; }
      });
    }

    function openTemplates() {
      const cards = TEMPLATES.map((template) =>
        el("button.template-card", {
          type: "button",
          onclick: () => { dialog.close(); requestAnimationFrame(() => createNote(template.make())); },
        },
          el("span.template-icon", {}, ic(template.icon)),
          el("span.template-text", {}, el("strong", {}, template.label), el("small", {}, template.hint))));
      const dialog = openModal("یادداشت تازه",
        el("p.nb-dialog-lead", {}, "یک قالب انتخاب کن؛ ساختار آمادهٔ آن در یادداشت تازه قرار می‌گیرد و می‌توانی آزادانه ویرایشش کنی."),
        el("div.template-grid", {}, cards),
        el("div.nb-dialog-tip", {}, ic("sparkle"),
          el("p", {}, "قالب‌ها فقط متن مارک‌داون‌اند؛ هر بخش را می‌توانی پاک، جابه‌جا یا بازنویسی کنی.")));
      return dialog;
    }

    function openTypography() {
      const controls = [];
      const makeRow = (key, label, hint) => {
        const output = el("output.type-value", {}, `${faNum(memory[key])} پیکسل`);
        const input = el("input.type-range", {
          type: "range", min: String(FONT_MIN), max: String(FONT_MAX), step: "0.5", value: String(memory[key]),
          ariaLabel: `${label} (${hint})`,
          oninput: (event) => {
            memory[key] = clampFont(event.target.value);
            output.textContent = `${faNum(memory[key])} پیکسل`;
            applyFonts();
            writeUi({ [key]: memory[key] });
          },
        });
        controls.push({ key, input, output });
        return el("div.type-row", {},
          el("div.type-row-head", {}, el("span.type-label", {}, label, el("small", {}, hint)), output),
          input);
      };
      const resetButton = el("button.nb-ghost-btn.nb-type-reset", { type: "button", onclick: () => {
        for (const control of controls) {
          memory[control.key] = FONT_DEFAULT;
          control.input.value = String(FONT_DEFAULT);
          control.output.textContent = `${faNum(FONT_DEFAULT)} پیکسل`;
        }
        applyFonts();
        writeUi({ fontEditor: FONT_DEFAULT, fontPreview: FONT_DEFAULT });
      } }, "بازنشانی به اندازهٔ پیش‌فرض");
      openModal("تنظیمات نوشتار",
        el("p.nb-dialog-lead", {}, "اندازهٔ قلم ویرایشگر و پیش‌نمایش را تنظیم کن؛ مقدارها در همین مرورگر ذخیره می‌شوند."),
        el("div.type-settings", {},
          makeRow("fontEditor", "قلم ویرایشگر", "متن خام مارک‌داون"),
          makeRow("fontPreview", "قلم پیش‌نمایش", "متن رندرشده")),
        el("div.type-sample", {},
          el("span.type-sample-tag", {}, "ویرایشگر"),
          el("p.type-sample-editor", {}, "نمونهٔ متن ویرایشگر؛ نوشتن آرام و روان در حاشیه."),
          el("span.type-sample-tag", {}, "پیش‌نمایش"),
          el("p.type-sample-preview", {}, "نمونهٔ متن پیش‌نمایش؛ خوانا و آرام.")),
        el("div.nb-dialog-footer", {}, resetButton));
    }

    function triggerImportMd() {
      refs.mdInput?.click();
    }

    function openMoreMenu() {
      const rows = [
        ["calendar", "یادداشت روزانهٔ امروز", "ساخت یا باز کردن یادداشت امروز", openDailyNote],
        ["template", "یادداشت تازه از قالب", "ساده، درسی، صورت‌جلسه و…", openTemplates],
        ["printer", "چاپ یا خروجی PDF", "چاپ همین یادداشت با قالب مناسب", printNote],
        ["download", "خروجی همهٔ یادداشت‌ها (md)", "یک فایل مارک‌داون از همهٔ یادداشت‌ها", exportAllMarkdown],
        ["upload", "ورود فایل‌های Markdown", "افزودن یک یا چند فایل ‎.md‎ به دفتر", triggerImportMd],
        ["type", "تنظیمات نوشتار", "اندازهٔ قلم ویرایشگر و پیش‌نمایش", openTypography],
        ["focus", "حالت تمرکز", "پنهان‌کردن فهرست و ابزارها برای نوشتن", () => setFocus(true)],
        ["book", "راهنمای Markdown و فرمول", "نمونه‌ها و قالب‌های آماده", openHelp],
      ];
      const dialog = openModal("کارهای بیشتر",
        el("div.menu-list", {}, rows.map(([iconName, label, hint, run]) =>
          el("button.menu-row", {
            type: "button",
            onclick: () => { dialog.close(); requestAnimationFrame(run); },
          },
            el("span.menu-row-icon", {}, ic(iconName)),
            el("span.menu-row-text", {}, el("strong", {}, label), el("small", {}, hint))))),
        el("div.nb-dialog-footnote", {}, `حاشیه · نسخهٔ ${faNum(appVersion)}`));
      return dialog;
    }

    function paletteItems() {
      const mode = themeMode();
      const commands = [
        { group: "فرمان‌ها", label: "یادداشت تازه", hint: "انتخاب قالب", icon: "plus", keywords: "جدید ساخت قالب new", run: openTemplates },
        { group: "فرمان‌ها", label: "یادداشت روزانهٔ امروز", hint: "بر اساس تاریخ شمسی", icon: "calendar", keywords: "روزانه امروز daily", run: openDailyNote },
        { group: "فرمان‌ها", label: "جست‌وجو در یادداشت‌ها", hint: "فوکوس روی کادر جست‌وجو", icon: "search", keywords: "جستجو فیلتر search", run: focusSearch },
        { group: "فرمان‌ها", label: "نمای نوشتن", hint: "فقط ویرایشگر", icon: "edit", keywords: "حالت نمایش write", run: () => setView("write") },
        { group: "فرمان‌ها", label: "نمای دونیمه", hint: "ویرایشگر و پیش‌نمایش کنار هم", icon: "split", keywords: "حالت نمایش split", run: () => setView("split") },
        { group: "فرمان‌ها", label: "نمای پیش‌نمایش", hint: "فقط متن رندرشده", icon: "eye", keywords: "حالت نمایش preview", run: () => setView("preview") },
        { group: "فرمان‌ها", label: memory.focus ? "خروج از حالت تمرکز" : "فعال‌سازی حالت تمرکز", hint: "پنهان‌کردن فهرست و ابزارها", icon: memory.focus ? "minimize" : "focus", keywords: "تمرکز focus", run: () => setFocus(!memory.focus) },
        { group: "فرمان‌ها", label: "درج فرمول ریاضی", hint: "۹ قالب آماده", icon: "sigma", keywords: "فرمول ریاضی math", run: openFormula },
        { group: "فرمان‌ها", label: "راهنمای Markdown و فرمول", hint: "نمونه‌های قابل کپی", icon: "book", keywords: "راهنما help راهنمای", run: openHelp },
        { group: "فرمان‌ها", label: "تغییر پوسته", hint: mode.label, icon: mode.icon, keywords: "پوسته تم روشن تیره خودکار theme", run: cycleThemeMode },
        { group: "فرمان‌ها", label: "دریافت نسخهٔ پشتیبان (JSON)", hint: "دانلود فایل پشتیبان", icon: "download", keywords: "بکاپ پشتیبان backup", run: downloadBackup },
        { group: "فرمان‌ها", label: "بازگردانی از پشتیبان", hint: "خواندن فایل JSON", icon: "upload", keywords: "restore import بازیابی", run: () => refs.fileInput?.click() },
        { group: "فرمان‌ها", label: "ورود فایل‌های Markdown", hint: "یک یا چند فایل md", icon: "upload", keywords: "import md ورود", run: triggerImportMd },
        { group: "فرمان‌ها", label: "خروجی این یادداشت (md)", hint: "دانلود فایل مارک‌داون", icon: "download", keywords: "export خروجی", run: exportMarkdown },
        { group: "فرمان‌ها", label: "خروجی همهٔ یادداشت‌ها (md)", hint: "یک فایل از همهٔ یادداشت‌ها", icon: "download", keywords: "export همهٔ خروجی", run: exportAllMarkdown },
        { group: "فرمان‌ها", label: "چاپ یا خروجی PDF", hint: "چاپ یادداشت فعلی", icon: "printer", keywords: "print pdf چاپ", run: printNote },
        { group: "فرمان‌ها", label: "تنظیمات نوشتار", hint: "اندازهٔ قلم‌ها", icon: "type", keywords: "فونت اندازه تنظیمات typography", run: openTypography },
      ];
      const noteItems = notes().map((note) => ({
        group: "یادداشت‌ها",
        label: note.title?.trim() || "یادداشت بی‌نام",
        hint: "رفتن به یادداشت",
        icon: "note",
        keywords: `یادداشت note ${note.tags ?? ""}`,
        run: () => selectNote(note.id),
      }));
      return [...commands, ...noteItems];
    }

    function openPalette() {
      if (document.querySelector("dialog.nb-palette")) return;
      const commands = paletteItems();
      for (const command of commands) {
        command.haystack = normSearch(`${command.label} ${command.hint ?? ""} ${command.keywords ?? ""}`);
      }
      let items = [];
      let active = 0;
      const input = el("input.palette-input", {
        type: "text", placeholder: "یک فرمان یا نام یادداشت را بنویس…", ariaLabel: "جست‌وجوی فرمان‌ها", autocomplete: "off", spellcheck: "false",
      });
      const list = el("div.palette-list", { role: "listbox", ariaLabel: "فرمان‌ها" });
      const dialog = el("dialog.nb-dialog.nb-palette", { onclose: () => dialog.remove(), ariaLabel: "پالت فرمان" },
        el("div.palette-head", {}, el("span.palette-icon", {}, ic("command")), input, el("kbd.palette-kbd", {}, "Esc")),
        list);
      dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
      document.body.append(dialog);
      dialog.showModal();

      function syncActive() {
        list.querySelectorAll(".palette-item").forEach((row, index) => {
          const on = index === active;
          row.classList.toggle("is-active", on);
          row.setAttribute("aria-selected", String(on));
          if (on) row.scrollIntoView({ block: "nearest" });
        });
      }
      function execute(item) {
        if (!item) return;
        dialog.close();
        item.run();
      }
      function render() {
        const query = normSearch(input.value);
        const tokens = query.split(" ").filter(Boolean);
        const matched = tokens.length ? commands.filter((command) => tokens.every((token) => command.haystack.includes(token))) : commands;
        const rank = (item) => {
          if (!tokens.length) return 0;
          const label = normSearch(item.label);
          if (label === query) return 0;
          if (label.startsWith(query)) return 1;
          if (label.includes(query)) return 2;
          if (tokens.every((token) => label.includes(token))) return 3;
          return 4;
        };
        const commandItems = matched.filter((item) => item.group === "فرمان‌ها").sort((a, b) => rank(a) - rank(b));
        const noteItems = matched.filter((item) => item.group !== "فرمان‌ها").sort((a, b) => rank(a) - rank(b));
        items = [...commandItems, ...noteItems];
        if (active >= items.length) active = Math.max(0, items.length - 1);
        list.replaceChildren();
        if (!items.length) {
          list.append(el("div.palette-empty", {}, "فرمانی با این عبارت پیدا نشد."));
          return;
        }
        let lastGroup = null;
        items.forEach((item, index) => {
          if (item.group !== lastGroup) {
            lastGroup = item.group;
            list.append(el("div.palette-section", {}, item.group));
          }
          list.append(el(`button.palette-item${index === active ? ".is-active" : ""}`, {
            type: "button", role: "option", ariaSelected: String(index === active), "data-index": String(index),
            onmousemove: () => { if (active !== index) { active = index; syncActive(); } },
            onclick: () => execute(item),
          }, ic(item.icon), el("span.palette-label", {}, item.label), item.hint ? el("span.palette-hint", {}, item.hint) : null));
        });
        syncActive();
      }
      input.addEventListener("input", () => { active = 0; render(); });
      input.addEventListener("keydown", (event) => {
        if (event.key === "ArrowDown") {
          event.preventDefault();
          if (items.length) { active = (active + 1) % items.length; syncActive(); }
          return;
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          if (items.length) { active = (active - 1 + items.length) % items.length; syncActive(); }
          return;
        }
        if (event.key === "Enter") {
          event.preventDefault();
          execute(items[active]);
        }
      });
      render();
      input.focus();
    }

    function exportMarkdown() {
      const note = ensureActive();
      if (!note) { toast("یادداشتی برای خروجی گرفتن وجود ندارد"); return; }
      const draft = draftOf(note);
      const title = draft.title.trim() || "یادداشت بی‌نام";
      const tags = splitTags(draft.tags);
      const front = `# ${title}\n\n` + (tags.length ? tags.map((tag) => `#${tag}`).join(" ") + "\n\n" : "");
      const body = stripTitleHeading(draft.body, title);
      downloadBlob(new Blob([front + body], { type: "text/markdown;charset=utf-8" }), `${title.replace(/[\\/:*?"<>|]/g, "-")}.md`);
      toast("فایل مارک‌داون آماده شد");
    }

    function exportAllMarkdown() {
      flushSave();
      const all = [...notes()].sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0));
      if (!all.length) { toast("یادداشتی برای خروجی گرفتن وجود ندارد"); return; }
      const parts = all.map((note) => {
        const title = (note.title ?? "").trim() || "یادداشت بی‌نام";
        const tags = splitTags(note.tags);
        const front = `# ${title}\n\n` + (tags.length ? tags.map((tag) => `#${tag}`).join(" ") + "\n\n" : "");
        return front + stripTitleHeading(note.body ?? "", title);
      });
      downloadBlob(new Blob([parts.join("\n\n---\n\n")], { type: "text/markdown;charset=utf-8" }), "hashiye-notes.md");
      toast(`${faNum(all.length)} یادداشت در یک فایل مارک‌داون آماده شد`);
    }

    function downloadBackup() {
      flushSave();
      downloadBlob(new Blob([api.exportData()], { type: "application/json" }), "hashiye-backup.json");
    }

    function importBackup(event) {
      const file = event.target.files?.[0];
      if (!file) return;
      file.text().then((text) => {
        try {
          const data = JSON.parse(text);
          if (!data?.records || !Array.isArray(data.records[TYPE])) throw new Error("bad backup");
          flushSave();
          memory.draft = null;
          memory.activeId = null;
          api.importData(text);
          toast("نسخهٔ پشتیبان بازگردانی شد");
        } catch {
          toast("این فایل پشتیبان معتبری از «حاشیه» نیست");
        }
      }).catch(() => toast("خواندن فایل ممکن نشد")).finally(() => { event.target.value = ""; });
    }

    // Import one or more .md files as new notes; existing notes are never overwritten.
    async function importMarkdownFiles(event) {
      const files = [...(event.target.files ?? [])];
      event.target.value = "";
      if (!files.length) return;
      flushSave();
      const created = [];
      let renamed = 0;
      let failed = 0;
      for (const file of files) {
        try {
          if (file.size > 2 * 1024 * 1024) { failed += 1; continue; }
          const text = await file.text();
          if (!text.trim()) { failed += 1; continue; }
          created.push({ file, text });
        } catch {
          failed += 1;
        }
      }
      if (created.length) {
        // Read the state only after the files are in, so nothing typed meanwhile is lost.
        flushSave();
        memory.draft = null;
        const state = JSON.parse(api.exportData());
        const list = Array.isArray(state.records?.[TYPE]) ? state.records[TYPE] : [];
        state.records[TYPE] = list;
        const takenTitles = new Set(list.map((note) => normTitle(note.title)));
        const takenIds = new Set(list.map((note) => note.id));
        const now = Date.now();
        const addedIds = [];
        created.forEach(({ file, text }, index) => {
          const heading = /^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/m.exec(text);
          const fromFile = String(file.name ?? "").replace(/\.[^.]+$/, "").trim();
          const base = String(heading?.[1] ?? fromFile ?? "").replace(/\s+/g, " ").trim().slice(0, 120) || "یادداشت بی‌نام";
          let title = base;
          let counter = 1;
          while (takenTitles.has(normTitle(title))) {
            counter += 1;
            title = `${base} (${faNum(counter)})`;
          }
          if (counter > 1) renamed += 1;
          takenTitles.add(normTitle(title));
          let id;
          do { id = `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`; } while (takenIds.has(id));
          takenIds.add(id);
          list.unshift({
            id, title, body: text, tags: "", pinned: false, favorite: false,
            createdAt: now + index, updatedAt: now + index,
          });
          addedIds.push(id);
        });
        memory.activeId = addedIds[0];
        memory.filter = "all";
        memory.query = "";
        memory.sort = "updated";
        memory.mobileSidebar = false;
        writeUi({ activeId: memory.activeId, sort: "updated" });
        api.importData(JSON.stringify(state));
      }
      const parts = [];
      if (created.length) parts.push(`${faNum(created.length)} یادداشت ساخته شد`);
      if (renamed) parts.push(`${faNum(renamed)} عنوان تکراری با شمارهٔ تازه ذخیره شد`);
      if (failed) parts.push(`${faNum(failed)} فایل خوانده نشد`);
      toast(parts.length ? parts.join("؛ ") : "فایلی برای ورود پیدا نشد");
    }

    function openDailyNote() {
      flushSave();
      const today = faToday();
      const existing = notes().find((note) => note.dailyKey === today.key)
        ?? notes().find((note) => normTitle(note.title) === normTitle(today.title));
      if (existing) {
        memory.filter = "all";
        memory.query = "";
        memory.mobileSidebar = false;
        if (existing.id === memory.activeId) {
          writeUi({ activeId: existing.id });
          paint();
        } else {
          selectNote(existing.id);
        }
        toast("یادداشت امروز باز شد");
        return;
      }
      createNote({ title: today.title, body: DAILY_BODY, tags: "روزانه", dailyKey: today.key, focus: "bodyEnd" });
      toast("یادداشت امروز ساخته شد");
    }

    // Builds a clean print sheet for the active note and opens the browser print dialog (Save as PDF).
    function printNote() {
      const note = ensureActive();
      if (!note) { toast("یادداشتی برای چاپ وجود ندارد"); return; }
      flushSave();
      const current = noteById(note.id) ?? note;
      const title = (current.title ?? "").trim() || "یادداشت بی‌نام";
      const body = stripTitleHeading(current.body ?? "", title);
      const sheet = document.createElement("article");
      sheet.className = "nb-print";
      sheet.dir = "rtl";
      const head = document.createElement("header");
      head.className = "nb-print-head";
      const heading = document.createElement("h1");
      heading.textContent = title;
      head.append(heading);
      const metaParts = [];
      const tags = splitTags(current.tags);
      if (tags.length) metaParts.push(tags.map((tag) => `#${tag}`).join("  "));
      metaParts.push(faToday().long);
      const meta = document.createElement("p");
      meta.className = "nb-print-meta";
      meta.textContent = metaParts.join(" · ");
      head.append(meta);
      sheet.append(head);
      const content = document.createElement("div");
      content.className = "preview nb-print-body";
      content.dir = "auto";
      if (String(body).trim()) {
        try {
          content.innerHTML = renderMarkdown(body);
          enhancePreview(content, { resolveId: resolveNoteId, highlight: false });
        } catch { content.textContent = body; }
      } else {
        const emptyLine = document.createElement("p");
        emptyLine.textContent = "این یادداشت هنوز متنی ندارد.";
        content.append(emptyLine);
      }
      sheet.append(content);
      document.body.append(sheet);
      const cleanup = () => { sheet.remove(); window.removeEventListener("afterprint", cleanup); };
      window.addEventListener("afterprint", cleanup);
      window.print();
      setTimeout(cleanup, 60000);
      toast("پنجرهٔ چاپ باز شد؛ می‌توانی «ذخیره به‌عنوان PDF» را انتخاب کنی");
    }

    // ---------- Editor commands ----------

    // Editing starts (or joins) a draft that autosave can persist.
    function activeDraft() {
      const note = ensureActive();
      if (!note) return null;
      if (!memory.draft || memory.draft.id !== note.id) {
        memory.draft = { id: note.id, title: note.title ?? "", body: note.body ?? "", tags: note.tags ?? "" };
      }
      return memory.draft;
    }

    function markChanged() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        saveTimer = null;
        flushSave();
      }, 750);
      if (refs.status) {
        refs.status.classList.add("is-writing");
        const label = refs.status.querySelector("span");
        if (label) label.textContent = "در حال نوشتن…";
      }
      if (memory.view !== "write") {
        cancelAnimationFrame(previewFrame);
        previewFrame = requestAnimationFrame(() => {
          const draft = activeDraft();
          if (!draft || !refs.preview || !refs.preview.isConnected) return;
          paintPreview(refs.preview, draft.body, draft.title, linkOptions);
        });
      }
    }

    function syncCounts(draft) {
      const words = wordCount(draft.body, draft.title);
      if (refs.words) refs.words.textContent = `${faNum(words)} واژه`;
      if (refs.readTime) refs.readTime.textContent = `${faNum(readingMinutes(words))} دقیقه مطالعه`;
      const titleEl = root.querySelector(`.note-item[data-id="${cssEscape(draft.id)}"] .note-title`);
      if (titleEl) titleEl.textContent = draft.title.trim() || "یادداشت بی‌نام";
      const excerptEl = root.querySelector(`.note-item[data-id="${cssEscape(draft.id)}"] .note-excerpt`);
      if (excerptEl) {
        const full = plainText(draft.body, draft.title);
        excerptEl.textContent = full ? full.slice(0, 96) + (full.length > 96 ? "…" : "") : "هنوز متنی نوشته نشده…";
      }
    }

    function applyEditorChange(event) {
      const draft = activeDraft();
      if (!draft) return;
      if (event?.target) draft.body = event.target.value;
      syncCounts(draft);
      markChanged();
    }

    function setEditorValue(textarea, value, start, end) {
      if (!textarea) return;
      textarea.value = value;
      textarea.focus({ preventScroll: true });
      textarea.setSelectionRange(start, end);
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
    }

    function wrapSelection(before, after, placeholder = "") {
      const input = root.querySelector(".body-input");
      if (!input) return;
      const { selectionStart: start, selectionEnd: end, value } = input;
      const selected = value.slice(start, end) || placeholder;
      const next = value.slice(0, start) + before + selected + after + value.slice(end);
      const cursor = start + before.length + selected.length + after.length;
      setEditorValue(input, next, cursor, cursor);
    }

    function prefixLines(prefixer, placeholder) {
      const input = root.querySelector(".body-input");
      if (!input) return;
      const { selectionStart: start, selectionEnd: end, value } = input;
      // Grow to whole lines.
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      let lineEnd = value.indexOf("\n", end);
      if (lineEnd < 0) lineEnd = value.length;
      const block = value.slice(lineStart, lineEnd) || placeholder;
      const lines = block.split("\n").map((line, index) => prefixer(line, index));
      const inserted = lines.join("\n");
      const next = value.slice(0, lineStart) + inserted + value.slice(lineEnd);
      setEditorValue(input, next, lineStart + inserted.length, lineStart + inserted.length);
    }

    function insertFormula(tex) {
      const input = root.querySelector(".body-input");
      if (!input) {
        // Preview-only mode: switch back to a writing view first.
        memory.view = "split";
        writeUi({ view: memory.view });
        paint();
      }
      const target = root.querySelector(".body-input");
      if (!target) return;
      const { selectionStart: start, selectionEnd: end, value } = target;
      const selected = value.slice(start, end).trim() || tex;
      const block = selected.includes("\\begin") || selected.length > 24;
      const before = block ? (start > 0 && value[start - 1] !== "\n" ? "\n\n" : "") + "$$\n" : "$";
      const after = block ? "\n$$" + (end < value.length && value[end] !== "\n" ? "\n\n" : "\n") : "$";
      const next = value.slice(0, start) + before + selected + after + value.slice(end);
      setEditorValue(target, next, start + before.length + selected.length, start + before.length + selected.length);
    }

    const COMMANDS = {
      bold: () => wrapSelection("**", "**", "متن پررنگ"),
      italic: () => wrapSelection("*", "*", "متن مورب"),
      heading: () => prefixLines((line) => line.replace(/^#{1,6}\s+/, "").trim() ? "## " + line.replace(/^#{1,6}\s+/, "") : "## تیتر بخش", "## تیتر بخش"),
      list: () => prefixLines((line) => "- " + line.replace(/^[-*]\s+/, ""), "- مورد تازه"),
      ordered: () => prefixLines((line, index) => `${index + 1}. ` + line.replace(/^\d+\.\s+/, ""), "مورد شماره‌دار"),
      task: () => prefixLines((line) => "- [ ] " + line.replace(/^- \[[ xX]\]\s+/, ""), "کار تازه"),
      quote: () => prefixLines((line) => "> " + line.replace(/^>\s?/, ""), "یک جملهٔ ماندگار"),
      code: () => {
        const input = root.querySelector(".body-input");
        if (!input) return;
        const { selectionStart: start, selectionEnd: end, value } = input;
        if (value.slice(start, end).includes("\n") || !value.slice(start, end)) {
          const selected = value.slice(start, end) || "// کد اینجا";
          const before = (start > 0 && value[start - 1] !== "\n" ? "\n\n" : "") + "```js\n";
          const after = "\n```" + (end < value.length && value[end] !== "\n" ? "\n\n" : "\n");
          const next = value.slice(0, start) + before + selected + after + value.slice(end);
          setEditorValue(input, next, start + before.length + selected.length, start + before.length + selected.length);
        } else wrapSelection("`", "`", "کد");
      },
      link: () => {
        const input = root.querySelector(".body-input");
        if (!input) return;
        const { selectionStart: start, selectionEnd: end, value } = input;
        const label = value.slice(start, end) || "عنوان پیوند";
        const snippet = `[${label}](https://)`;
        const next = value.slice(0, start) + snippet + value.slice(end);
        const urlStart = start + label.length + 3;
        setEditorValue(input, next, urlStart, urlStart + 8);
      },
      math: () => insertFormula("\\frac{a}{b}"),
    };

    // ---------- Views ----------

    function buildTopbar() {
      const mode = themeMode();
      const fileInput = el("input", { type: "file", accept: "application/json,.json", hidden: true, onchange: importBackup });
      const mdInput = el("input", { type: "file", accept: ".md,.markdown,.txt,text/markdown", multiple: true, hidden: true, onchange: importMarkdownFiles });
      refs.fileInput = fileInput;
      refs.mdInput = mdInput;
      return el("header.nb-topbar", {},
        el("div.nb-brand-wrap", {},
          el("button.nb-icon-btn.nb-menu-btn", { type: "button", ariaLabel: "باز و بسته کردن فهرست یادداشت‌ها", onclick: () => { memory.mobileSidebar = !memory.mobileSidebar; repaint({ keepSidebarScroll: true }); } }, ic("menu")),
          el("a.nb-brand", { href: "#/", ariaLabel: "حاشیه، صفحهٔ یادداشت‌ها" },
            el("span.nb-logo", {}, ic("book")),
            el("span.nb-brand-text", {}, el("strong", {}, "حاشیه"), el("small", {}, `دفتر یادداشت · نسخهٔ ${faNum(appVersion)}`))),
          el("span.nb-crumb", {}, el("span", {}, "میزکار"), ic("chevron"), el("b", {}, "یادداشت‌ها"))),
        el("div.nb-top-actions", {},
          el("span.nb-top-hint", {}, ic("shield"), "ذخیرهٔ خودکار روی همین مرورگر"),
          el("button.nb-icon-btn", { type: "button", ariaLabel: `پوسته: ${mode.label}`, title: `پوسته: ${mode.label} (کلیک برای تغییر)`, onclick: cycleThemeMode }, ic(mode.icon)),
          el("button.nb-icon-btn", { type: "button", ariaLabel: "دانلود نسخهٔ پشتیبان", title: "دانلود نسخهٔ پشتیبان", onclick: downloadBackup }, ic("download")),
          el("button.nb-ghost-btn.nb-import-btn", { type: "button", ariaLabel: "بازگردانی از فایل پشتیبان", title: "بازگردانی از فایل پشتیبان", onclick: () => fileInput.click() }, ic("upload"), el("span", {}, "بازگردانی")),
          el("button.nb-icon-btn", { type: "button", ariaLabel: "کارهای بیشتر", title: "کارهای بیشتر", onclick: openMoreMenu }, ic("more")),
          fileInput,
          mdInput,
          el("button.nb-primary-btn", { type: "button", ariaLabel: "یادداشت تازه", title: "یادداشت تازه (انتخاب قالب)", onclick: openTemplates }, ic("plus"), el("span", {}, "یادداشت تازه"))));
    }

    function buildSidebar() {
      const all = notes();
      const active = noteById(memory.activeId);
      const listEl = el("div.note-list", { role: "list" });
      const searchInput = el("input.note-search-input", {
        type: "search",
        placeholder: "جست‌وجو در عنوان، متن و برچسب‌ها…",
        ariaLabel: "جست‌وجو در یادداشت‌ها",
        value: memory.query ?? "",
        autocomplete: "off",
        oninput: (event) => {
          memory.query = event.target.value;
          if (clearSearch) clearSearch.hidden = !memory.query;
          clearTimeout(searchTimer);
          searchTimer = setTimeout(() => { refreshList(); }, 80);
        },
      });
      // Shown only while there is a query; toggled in place so typing never rebuilds the search box.
      const clearSearch = el("button.nb-clear-search", {
        type: "button", ariaLabel: "پاک کردن جست‌وجو", hidden: !memory.query,
        onclick: () => { memory.query = ""; searchInput.value = ""; clearSearch.hidden = true; refreshList(); searchInput.focus(); },
      }, ic("close"));
      const filters = [
        ["all", "همه", all.length],
        ["pinned", "نشان‌شده", all.filter((note) => note.pinned).length],
        ["favorite", "محبوب", all.filter((note) => note.favorite).length],
      ];
      const chips = el("div.nb-filters", { role: "tablist", ariaLabel: "فیلتر یادداشت‌ها" }, filters.map(([key, label, count]) =>
        el(`button.nb-filter${memory.filter === key ? ".is-active" : ""}`, {
          type: "button", role: "tab", ariaSelected: String(memory.filter === key),
          onclick: () => { memory.filter = key; repaint({ keepSidebarScroll: true }); },
        }, label, el("span", {}, faNum(count)))));

      const sortSelect = el("select.nb-sort", { ariaLabel: "ترتیب نمایش", onchange: (event) => {
        memory.sort = event.target.value;
        writeUi({ sort: memory.sort });
        refreshList();
      } },
        el("option", { value: "updated", selected: memory.sort === "updated" }, "آخرین ویرایش"),
        el("option", { value: "title", selected: memory.sort === "title" }, "الفبایی"));

      const sidebar = el(`aside.nb-sidebar${memory.mobileSidebar ? ".is-open" : ""}`, { ariaLabel: "فهرست یادداشت‌ها" },
        el("div.nb-side-head", {},
          el("div.nb-side-title", {}, el("span.nb-kicker", {}, "دفتر من"), el("h2", {}, "یادداشت‌ها"), el("span.nb-count", {}, faNum(all.length))),
          el("button.nb-icon-btn.nb-side-close", { type: "button", ariaLabel: "بستن فهرست", onclick: () => { memory.mobileSidebar = false; repaint(); } }, ic("close"))),
        el("label.nb-search", {}, ic("search"), searchInput, clearSearch),
        el("div.nb-filter-row", {}, chips, sortSelect),
        listEl,
        el("div.nb-side-foot", {},
          ic("shield"),
          el("p", {}, "یادداشت‌ها به‌صورت خودکار در همین مرورگر ذخیره می‌شوند. برای انتقال به دستگاه دیگر، از پشتیبان استفاده کن.")));

      function refreshList() {
        const list = visibleNotes();
        const emptySearch = memory.query.trim() || memory.filter !== "all";
        if (clearSearch) clearSearch.hidden = !memory.query;
        listEl.replaceChildren();
        if (!list.length) {
          listEl.append(el("div.nb-list-empty", {},
            el("span", {}, ic("search")),
            el("p", {}, emptySearch ? "یادداشتی با این ویژگی پیدا نشد." : "هنوز یادداشتی نداری."),
            emptySearch
              ? el("button.nb-text-btn", { type: "button", onclick: () => { memory.query = ""; memory.filter = "all"; memory.sort = "updated"; searchInput.value = ""; repaint(); } }, "پاک کردن فیلترها")
              : el("button.nb-text-btn", { type: "button", onclick: openTemplates }, "نوشتن اولین یادداشت")));
          return;
        }
        for (const note of list) {
          const current = note.id === memory.activeId;
          const tags = splitTags(note.tags);
          const plain = plainText(note.body, note.title);
          const excerpt = plain.slice(0, 96);
          const item = el(`button.note-item${current ? ".is-active" : ""}`, {
            type: "button", role: "listitem", "data-id": note.id, ariaCurrent: current ? "true" : null,
            onclick: () => selectNote(note.id),
          },
            el("span.note-item-top", {},
              el("span.note-title", {}, note.title?.trim() || "یادداشت بی‌نام"),
              el("span.note-flags", {},
                note.pinned ? el("span.note-flag.is-pin", { title: "نشان‌شده" }, ic("pin")) : null,
                note.favorite ? el("span.note-flag.is-fav", { title: "محبوب" }, ic("star")) : null)),
            el("span.note-excerpt", {}, excerpt || "هنوز متنی نوشته نشده…"),
            el("span.note-item-foot", {},
              el("span.note-date", {}, relativeTime(note.updatedAt)),
              el("span.note-tags", {}, tags.slice(0, 2).map((tag) => el("span.note-tag", {}, `#${tag}`)),
                tags.length > 2 ? el("span.note-tag.more", {}, `+${faNum(tags.length - 2)}`) : null)));
          if (plain.length > 96 && excerpt) item.querySelector(".note-excerpt").append("…");
          listEl.append(item);
        }
        const activeItem = listEl.querySelector(".note-item.is-active");
        if (activeItem && listEl.isConnected) {
          const top = activeItem.offsetTop;
          const bottom = top + activeItem.offsetHeight;
          if (top < listEl.scrollTop + 8) listEl.scrollTop = Math.max(0, top - 12);
          else if (bottom > listEl.scrollTop + listEl.clientHeight - 8) listEl.scrollTop = bottom - listEl.clientHeight + 12;
        }
      }

      refreshList();
      refs.listEl = listEl;
      refs.refreshList = refreshList;
      return sidebar;
    }

    function buildEditor(note) {
      const draft = draftOf(note);
      const words = wordCount(draft.body, draft.title);
      const tags = splitTags(draft.tags);
      const view = memory.view;
      const viewButtons = [
        ["write", "نوشتن", "edit"],
        ["split", "دونیمه", "split"],
        ["preview", "پیش‌نمایش", "eye"],
      ];

      const titleInput = el("input.title-input", {
        type: "text", value: draft.title, placeholder: "عنوان یادداشت…", ariaLabel: "عنوان یادداشت", autocomplete: "off", dir: "auto",
        oninput: (event) => {
          const current = activeDraft();
          if (!current) return;
          current.title = event.target.value;
          syncCounts(current);
          markChanged();
        },
      });
      const bodyInput = view !== "preview" ? el("textarea.body-input", {
        value: draft.body, placeholder: "اینجا بنویس…\n\nمی‌توانی از مارک‌داون، فرمول با $...$ یا $$...$$، جدول، فهرست کار و قطعه‌کد استفاده کنی.",
        ariaLabel: "متن یادداشت (مارک‌داون)", spellcheck: "false", dir: "auto",
        oninput: applyEditorChange,
        onkeydown: (event) => {
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
            event.preventDefault();
            if (flushSave()) toast("یادداشت ذخیره شد");
            else toast("همه‌چیز ذخیره شده است");
            return;
          }
          if ((event.ctrlKey || event.metaKey) && ["b", "i", "k"].includes(event.key.toLowerCase())) {
            event.preventDefault();
            const key = event.key.toLowerCase();
            COMMANDS[key === "b" ? "bold" : key === "i" ? "italic" : "link"]();
            return;
          }
          if (event.key === "Tab") {
            event.preventDefault();
            const input = event.target;
            const start = input.selectionStart;
            const end = input.selectionEnd;
            const value = input.value;
            const next = value.slice(0, start) + "  " + value.slice(end);
            setEditorValue(input, next, start + 2, start + 2);
          }
        },
      }) : null;
      const tagsPreview = el("span.nb-tags-preview", {}, tags.slice(0, 3).map((tag) => el("span", {}, tag)));
      const tagsInput = el("input.tags-input", {
        type: "text", value: draft.tags, placeholder: "برچسب‌ها را با ویرگول جدا کن؛ مثلاً: ریاضی، مرور", ariaLabel: "برچسب‌ها", dir: "auto",
        oninput: (event) => {
          const current = activeDraft();
          if (!current) return;
          current.tags = event.target.value;
          tagsPreview.replaceChildren(...splitTags(current.tags).slice(0, 3).map((tag) => el("span", {}, tag)));
          markChanged();
        },
      });

      const toolbarTools = [
        ["bold", "پررنگ (Ctrl+B)", "bold"],
        ["italic", "مورب (Ctrl+I)", "italic"],
        ["heading", "تیتر بخش", "heading"],
        ["list", "فهرست نقطه‌ای", "list"],
        ["ordered", "فهرست شماره‌دار", "ordered"],
        ["task", "چک‌لیست", "task"],
        ["quote", "نقل‌قول", "quote"],
        ["code", "قطعه‌کد", "code"],
        ["link", "پیوند (Ctrl+K)", "link"],
        ["math", "فرمول ریاضی", "sigma"],
      ];

      const formatBar = view !== "preview" ? el("div.format-bar", { role: "toolbar", ariaLabel: "ابزارهای قالب‌بندی" },
        el("div.format-group", {}, toolbarTools.map(([command, label, iconName]) =>
          el(`button.format-btn${command === "math" ? ".is-math" : ""}`, {
            type: "button", title: label, ariaLabel: label, onmousedown: (event) => event.preventDefault(),
            onclick: () => COMMANDS[command](),
          }, ic(iconName)))),
        el("span.format-sep"),
        el("button.format-text-btn", { type: "button", onmousedown: (event) => event.preventDefault(), onclick: openFormula }, ic("sigma"), "درج فرمول"),
        el("button.format-text-btn", { type: "button", onmousedown: (event) => event.preventDefault(), onclick: openHelp }, ic("book"), "راهنما")) : null;

      const preview = view !== "write" ? el("article.preview", { ariaLabel: "پیش‌نمایش یادداشت", dir: "auto" }) : null;

      // Non-quiet updates rebuild the screen, so remember focus and scroll first.
      const toggleFlag = (patch) => {
        memory.pending = capturePending();
        flushSave();
        api.update(TYPE, note.id, patch);
      };
      const pinButton = el(`button.nb-tool-btn${note.pinned ? ".is-on" : ""}`, {
        type: "button", ariaPressed: String(Boolean(note.pinned)), title: note.pinned ? "برداشتن نشان" : "نشان‌کردن یادداشت",
        onclick: () => toggleFlag({ pinned: !note.pinned }),
      }, ic("pin"), el("span", {}, "نشان"));
      const favButton = el(`button.nb-tool-btn${note.favorite ? ".is-fav" : ""}`, {
        type: "button", ariaPressed: String(Boolean(note.favorite)), title: note.favorite ? "برداشتن از محبوب‌ها" : "افزودن به محبوب‌ها",
        onclick: () => toggleFlag({ favorite: !note.favorite }),
      }, ic("star"), el("span", {}, "محبوب"));

      const status = el("div.nb-status", { title: "یادداشت‌ها به‌صورت خودکار ذخیره می‌شوند" }, el("i", {}), el("span", {}, "ذخیره شد"));
      refs = { ...refs, preview, words: null, readTime: null, lastEdited: null, status };

      const liveWord = el("span", {}, `${faNum(words)} واژه`);
      const liveRead = el("span", {}, `${faNum(readingMinutes(words))} دقیقه مطالعه`);
      const liveEdited = el("span", {}, "آخرین ویرایش " + relativeTime(note.updatedAt));
      const statusWords = el("div.nb-doc-stats", {},
        status,
        el("span.nb-dot-sep", {}, "·"),
        liveEdited,
        el("span.nb-dot-sep", {}, "·"),
        liveWord,
        el("span.nb-dot-sep", {}, "·"),
        liveRead);
      refs.words = liveWord;
      refs.readTime = liveRead;
      refs.lastEdited = liveEdited;

      const viewSwitch = el("div.nb-view-switch", { role: "tablist", ariaLabel: "حالت نمایش" }, viewButtons.map(([key, label, iconName]) =>
        el(`button${view === key ? ".is-active" : ""}`, {
          type: "button", role: "tab", "data-view": key, ariaSelected: String(view === key), title: label,
          onclick: () => setView(key),
        }, ic(iconName), el("span", {}, label))));

      const editorHead = el("div.nb-doc-head", {},
        el("div.nb-doc-head-top", {},
          viewSwitch,
          el("div.nb-doc-tools", {},
            el("button.nb-tool-btn", { type: "button", title: "خروجی مارک‌داون (.md)", onclick: exportMarkdown }, ic("download"), el("span", {}, "خروجی .md")),
            el("button.nb-tool-btn", { type: "button", title: "چاپ یا خروجی PDF", onclick: printNote }, ic("printer"), el("span", {}, "چاپ / PDF")),
            el("button.nb-tool-btn", { type: "button", title: "حالت تمرکز", ariaPressed: String(Boolean(memory.focus)), onclick: () => setFocus(!memory.focus) }, ic("focus"), el("span", {}, "تمرکز")),
            el("span.nb-tool-sep"),
            pinButton, favButton,
            el("span.nb-tool-sep"),
            el("button.nb-tool-btn.is-danger", { type: "button", title: "حذف یادداشت", onclick: () => deleteNote(note) }, ic("trash"), el("span", {}, "حذف")))),
        el("div.nb-doc-meta", {}, statusWords));

      const titleWrap = el("div.nb-title-wrap", {},
        titleInput,
        el("div.nb-title-flags", {},
          note.pinned ? el("span.nb-flag-chip", {}, ic("pin"), "نشان‌شده") : null,
          note.favorite ? el("span.nb-flag-chip.is-fav", {}, ic("star"), "محبوب") : null));

      const tagsWrap = el("label.nb-tags-row", {}, el("span.nb-hash", {}, "#"), tagsInput, tagsPreview);

      const panes = el(`div.nb-panes.is-${view}`, {},
        bodyInput ? el("section.nb-pane.nb-pane-editor", { "aria-label": "ویرایشگر" },
          formatBar,
          el("div.nb-editor-scroll", {}, bodyInput)) : null,
        preview ? el("section.nb-pane.nb-pane-preview", { "aria-label": "پیش‌نمایش" },
          view === "split" ? el("div.nb-pane-label", {}, ic("eye"), "پیش‌نمایش زنده") : null,
          el("div.nb-preview-scroll", {}, preview)) : null);

      const backlinks = el("section.nb-backlinks", { hidden: true, ariaLabel: "پیوندهای ورودی به این یادداشت" });
      refs.backlinks = backlinks;

      const article = el("main.nb-main", { "aria-label": "ویرایشگر یادداشت" },
        editorHead,
        el("div.nb-doc-body", {}, titleWrap, tagsWrap),
        panes,
        backlinks);

      // Fill initial preview and keep a reference for live updates.
      if (preview) paintPreview(preview, draft.body, draft.title, linkOptions);
      renderBacklinks();
      requestAnimationFrame(() => {
        const pending = memory.pending;
        if (pending && restorePending(pending)) memory.pending = null;
      });
      return article;
    }

    function buildEmpty() {
      return el("main.nb-main.nb-main-empty", {},
        el("div.nb-empty", {},
          el("span.nb-empty-art", {}, ic("book")),
          el("p.nb-kicker", {}, "دفتر خالی است"),
          el("h2", {}, "اولین یادداشتت را بنویس"),
          el("p", {}, "مارک‌داون، فرمول‌های ریاضی، جدول، چک‌لیست و قطعه‌کد از همان ابتدا آماده‌اند."),
          el("button.nb-primary-btn", { type: "button", onclick: openTemplates }, ic("plus"), "یادداشت تازه")));
    }

    function restorePending(pending) {
      if (!pending || !root || !root.isConnected) return false;
      const list = root.querySelector(".note-list");
      if (pending.listScroll != null && list) list.scrollTop = pending.listScroll;
      if (pending.previewScroll != null) {
        const preview = root.querySelector(".nb-preview-scroll");
        if (preview) preview.scrollTop = pending.previewScroll;
      }
      const focus = pending.focus;
      if (focus) {
        const selector = { title: ".title-input", body: ".body-input", tags: ".tags-input", search: ".note-search-input" }[focus.field];
        const field = selector && root.querySelector(selector);
        if (field) {
          field.focus({ preventScroll: true });
          try { field.setSelectionRange(focus.start, focus.end); } catch {}
          if (focus.scrollTop != null) field.scrollTop = focus.scrollTop;
        }
      }
      return true;
    }

    // Rebuild the block in place (note switches, filters, mobile drawer).
    function paint(extra = {}) {
      if (!root) return;
      const pending = memory.pending;
      root.replaceChildren();
      const active = ensureActive();
      refs = {};
      root.classList.toggle("is-focus", Boolean(memory.focus));
      applyFonts();
      if (memory.mobileSidebar) root.append(el("button.nb-scrim", { type: "button", ariaLabel: "بستن فهرست", onclick: () => { memory.mobileSidebar = false; repaint(); } }));
      root.append(buildTopbar());
      root.append(el("div.nb-body", {},
        buildSidebar(),
        active ? buildEditor(active) : buildEmpty()));
      root.append(el("button.nb-focus-exit", { type: "button", title: "خروج از حالت تمرکز (Esc)", onclick: () => setFocus(false) }, ic("minimize"), el("span", {}, "خروج از تمرکز"), el("kbd", {}, "Esc")));
      root.classList.toggle("has-drawer", Boolean(memory.mobileSidebar));
      if (pending) {
        requestAnimationFrame(() => { if (memory.pending === pending && restorePending(pending)) memory.pending = null; });
      }
    }

    function repaint(extra) {
      const pending = extra?.keepSidebarScroll ? { listScroll: root?.querySelector(".note-list")?.scrollTop ?? 0, focus: null } : memory.pending;
      memory.pending = pending;
      paint();
    }

    // Close popovers / mobile drawer with Escape.
    root = el("div.nb", { dir: "rtl" });
    paint();
    return root;
  },
};

// CSS lives in notebook.css (linked from index.html). Kept exported so the engine adds nothing stale.
export const css = "";

function cssEscape(value) {
  if (window.CSS?.escape) return window.CSS.escape(value);
  return String(value).replace(/["\\]/g, "\\$&");
}
