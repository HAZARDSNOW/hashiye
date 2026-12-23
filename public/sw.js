// Service worker for «حاشیه» 1.2 — makes the notebook installable and usable offline.
// It only caches the app's own static files (HTML, CSS, JS, fonts, icons, vendor libraries).
// Notes, settings and history stay in localStorage under the page's own origin; the worker
// never reads or stores them.

const VERSION = "1.2.0";
const CACHE_PREFIX = "hashiye-static-";
const CACHE = `${CACHE_PREFIX}${VERSION}`;

// Everything the app needs to boot and work offline, relative to this worker's scope.
const PRECACHE = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "theme.css",
  "notebook.css",
  "features.css",
  "app.config.js",
  "custom.js",
  "features/text.js",
  "features/history.js",
  "features/graph.js",
  "features/backup.js",
  "features/pwa.js",
  "engine/app.js",
  "engine/blocks.js",
  "engine/core.js",
  "engine/engine.css",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
  "fonts/vazirmatn-arabic.woff2",
  "fonts/vazirmatn-latin.woff2",
  "vendor/marked/marked.min.js",
  "vendor/purify.min.js",
  "vendor/katex/katex.min.js",
  "vendor/katex/katex.min.css",
  "vendor/katex/fonts/KaTeX_AMS-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2",
  "vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2",
  "vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Main-Bold.woff2",
  "vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2",
  "vendor/katex/fonts/KaTeX_Main-Italic.woff2",
  "vendor/katex/fonts/KaTeX_Main-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2",
  "vendor/katex/fonts/KaTeX_Math-Italic.woff2",
  "vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2",
  "vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2",
  "vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Script-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Size1-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Size2-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Size3-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Size4-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2",
  "vendor/highlight/highlight.min.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // One by one so a single missing file never throws away the whole precache.
    await Promise.all(PRECACHE.map(async (path) => {
      try {
        await cache.add(new Request(path, { cache: "reload" }));
      } catch (error) {
        console.warn("[حاشیه] پیش‌بارگذاری ناموفق:", path, error);
      }
    }));
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // Drop caches from older versions so stale files never linger.
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE)
      .map((key) => caches.delete(key)));
    if (self.registration.navigationPreload) {
      try { await self.registration.navigationPreload.disable(); } catch {}
    }
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || typeof data !== "object") return;
  if (data.type === "SKIP_WAITING") self.skipWaiting();
  if (data.type === "GET_VERSION" && event.ports?.[0]) {
    event.ports[0].postMessage({ version: VERSION, cache: CACHE });
  }
});

function offlineShell() {
  const html = `<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>حاشیه</title>
<body style="font-family:Tahoma,sans-serif;display:grid;place-items:center;height:100vh;margin:0;background:#f3eee4;color:#20251f">
<div style="text-align:center;max-width:26rem;padding:1.5rem">
<h1 style="font-size:1.3rem">حاشیه در دسترس نیست</h1>
<p style="line-height:2;color:#5c6159">این صفحه هنوز روی این مرورگر ذخیره نشده است. یک بار با اینترنت بازش کن تا برای استفادهٔ آفلاین آماده شود.</p>
</div></body></html>`;
  return new Response(html, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

async function fromCacheFirst(event, request, cacheKey) {
  const cache = await caches.open(CACHE);
  const key = cacheKey || request;
  const cached = await cache.match(key, { ignoreSearch: true });
  // Always revalidate in the background (stale-while-revalidate) so a new version lands on the next load.
  const network = fetch(request).then(async (response) => {
    if (response && response.ok && response.type === "basic") {
      await cache.put(key, response.clone());
    }
    return response;
  }).catch(() => null);
  if (cached) {
    event.waitUntil(network.then(() => undefined, () => undefined));
    return cached;
  }
  const fresh = await network;
  if (fresh) return fresh;
  if (request.mode === "navigate") {
    const shell = await cache.match("index.html") || await cache.match("./");
    if (shell) return shell;
    return offlineShell();
  }
  return new Response("", { status: 504, statusText: "offline" });
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Never intercept the worker's own script, so updates are picked up immediately.
  if (url.pathname.endsWith("/sw.js")) return;

  if (request.mode === "navigate") {
    // Any route in the scope is the single-page app: serve the cached index.html.
    const indexKey = new URL("index.html", self.registration.scope).href;
    event.respondWith(fromCacheFirst(event, request, indexKey));
    return;
  }
  event.respondWith(fromCacheFirst(event, request));
});
