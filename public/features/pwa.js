// PWA glue for «حاشیه»: service worker registration, update prompt, install prompt and
// the online/offline state shown as a small pill in the top bar.
// The service worker only caches app files; notes stay in localStorage as before.

const state = {
  online: typeof navigator !== "undefined" ? navigator.onLine !== false : true,
  supported: typeof navigator !== "undefined" && "serviceWorker" in navigator,
  ready: false,
  updateReady: false,
  installAvailable: false,
  installed: false,
};

let inited = false;
let listener = null;
let registration = null;
let installPrompt = null;
let wantReload = false;
let reloading = false;

function notify() {
  try { listener?.(state); } catch {}
}

export function initPwa() {
  if (inited) return;
  inited = true;

  state.installed = Boolean(
    (typeof window !== "undefined" && window.matchMedia?.("(display-mode: standalone)").matches)
    || window.navigator.standalone === true,
  );

  window.addEventListener("online", () => { state.online = true; notify(); });
  window.addEventListener("offline", () => { state.online = false; notify(); });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    state.installAvailable = true;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    state.installAvailable = false;
    state.installed = true;
    notify();
  });

  if (state.supported && /^https?:$/.test(location.protocol)) {
    if (document.readyState === "complete") registerWorker();
    else window.addEventListener("load", registerWorker, { once: true });
  }
}

async function registerWorker() {
  try {
    const swUrl = new URL("sw.js", document.baseURI);
    const scope = new URL("./", document.baseURI).pathname;
    registration = await navigator.serviceWorker.register(swUrl, { scope });
    state.ready = true;
    if (registration.waiting && navigator.serviceWorker.controller) markUpdateReady();

    registration.addEventListener("updatefound", () => {
      const incoming = registration.installing;
      if (!incoming) return;
      incoming.addEventListener("statechange", () => {
        // An installed worker with an existing controller means an update is waiting.
        if (incoming.state === "installed" && navigator.serviceWorker.controller) markUpdateReady();
      });
    });

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!wantReload || reloading) return;
      reloading = true;
      location.reload();
    });

    // Installed PWAs stay open for days: check for a new version whenever the tab wakes up.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && registration) registration.update().catch(() => {});
    });
  } catch (error) {
    console.warn("ثبت Service Worker ممکن نشد:", error);
  }
}

function markUpdateReady() {
  if (state.updateReady) return;
  state.updateReady = true;
  notify();
}

export function applyUpdate() {
  const waiting = registration?.waiting ?? null;
  if (!registration) {
    location.reload();
    return;
  }
  wantReload = true;
  if (waiting) {
    waiting.postMessage({ type: "SKIP_WAITING" });
    // If the worker was already activating, the controllerchange handler reloads the page.
    setTimeout(() => { if (!reloading) location.reload(); }, 1800);
  } else {
    registration.update().then(() => location.reload()).catch(() => location.reload());
  }
  state.updateReady = false;
  notify();
}

export async function promptInstall() {
  if (!installPrompt) return false;
  try {
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    installPrompt = null;
    state.installAvailable = false;
    notify();
    return choice?.outcome === "accepted";
  } catch {
    installPrompt = null;
    state.installAvailable = false;
    notify();
    return false;
  }
}

export const pwa = {
  state,
  init: initPwa,
  applyUpdate,
  promptInstall,
  // Only the live notebook keeps a listener; a repaint replaces the previous one.
  subscribe(fn) { listener = typeof fn === "function" ? fn : null; },
};
