// Knowledge graph: «نقشهٔ ارتباط یادداشت‌ها».
// A light force-directed layout rendered as SVG (no library). Notes are nodes, [[wiki links]]
// are directed edges. Positions are cached in memory so returning to the map keeps the layout,
// and the simulation stops as soon as it settles so idle interaction costs nothing.

import { displayTitle, extractWikiLinks, normSearch, normTitle } from "./text.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const ALPHA_MIN = 0.02;
const MAX_LABEL = 20;

function s(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value != null) node.setAttribute(key, String(value));
  }
  return node;
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function shortTitle(title) {
  const text = displayTitle(title);
  return text.length > MAX_LABEL ? `${text.slice(0, MAX_LABEL - 1)}…` : text;
}

// ctx: { el, ic, notes(), openNote(id), toast(message), state }  — state is memory.graph
export function createGraphView(ctx) {
  const { el, ic, notes, openNote, toast } = ctx;
  const state = ctx.state ?? (ctx.state = {});
  state.positions ??= {};
  if (!("showIsolated" in state)) state.showIsolated = true;
  state.query ??= "";
  state.selectedId ??= null;

  let width = 800;
  let height = 600;
  let nodes = [];
  let edges = [];
  let nodeById = new Map();
  let adjacency = new Map();
  let brokenLinks = new Map(); // noteId -> [labels]
  let signature = "";
  let visible = false;
  let destroyed = false;
  let raf = 0;
  let running = false;
  let alpha = 0;
  let remainingTicks = 0;
  let userMovedView = false;
  let hoverId = null;
  let cardNode = null;
  const view = { k: 1, tx: 0, ty: 0 };

  const nodeViews = new Map();
  const edgeViews = [];

  // ---------- Shell ----------

  const searchInput = el("input.nb-g-search-input", {
    type: "search",
    placeholder: "جست‌وجوی یادداشت در نقشه…",
    ariaLabel: "جست‌وجوی یادداشت در نقشه",
    autocomplete: "off",
    value: state.query,
  });
  const clearSearch = el("button.nb-g-clear", { type: "button", ariaLabel: "پاک کردن جست‌وجو", hidden: !state.query }, ic("close"));
  const isolatedToggle = el("button.nb-g-toggle", { type: "button", ariaPressed: "false" });
  const resetButton = el("button.nb-g-action", { type: "button", title: "بازگشت به نمای کلی", onclick: () => resetView() }, ic("focus"), el("span", {}, "نمای کلی"));
  const stats = el("p.nb-g-stats", {}, "");

  const toolbar = el("div.nb-g-toolbar", {},
    el("div.nb-g-bar", {},
      el("label.nb-g-search", {}, ic("search"), searchInput, clearSearch),
      el("div.nb-g-actions", {}, isolatedToggle, resetButton)),
    stats);

  const svg = s("svg", { class: "nb-g-svg", role: "application", "aria-label": "نقشهٔ ارتباط یادداشت‌ها" });
  svg.setAttribute("tabindex", "-1");
  const viewport = s("g", { class: "nb-g-viewport" });
  const edgeLayer = s("g", { class: "nb-g-edges" });
  const nodeLayer = s("g", { class: "nb-g-nodes" });
  viewport.append(edgeLayer, nodeLayer);
  svg.append(viewport);

  const zoomIn = el("button.nb-g-zoom", { type: "button", ariaLabel: "بزرگ‌نمایی", title: "بزرگ‌نمایی", onclick: () => zoomBy(1.25) }, "+");
  const zoomOut = el("button.nb-g-zoom", { type: "button", ariaLabel: "کوچک‌نمایی", title: "کوچک‌نمایی", onclick: () => zoomBy(0.8) }, "−");
  const zoomBox = el("div.nb-g-zoom-box", {}, zoomIn, zoomOut);
  const hint = el("p.nb-g-hint", {}, "با کشیدن پس‌زمینه جابه‌جا کن، با چرخ ماوس یا دو انگشت بزرگ‌نمایی کن؛ گره‌ها را هم می‌توانی جابه‌جا کنی.");

  const card = el("aside.nb-g-card", { hidden: true, ariaLabel: "جزئیات یادداشت در نقشه" });
  const emptyNote = el("div.nb-g-empty", { hidden: true });
  const stage = el("div.nb-g-stage", {}, svg, zoomBox, hint, card, emptyNote);
  const node = el("section.nb-graph", { ariaLabel: "نقشهٔ ارتباط یادداشت‌ها" }, toolbar, stage);

  // ---------- Building the model ----------

  function computeSignature(list) {
    return list.map((note) => `${note.id}\u0001${note.title ?? ""}\u0001${note.tags ?? ""}\u0001${extractWikiLinks(note.body).join("\u0002")}`).join("\u0003");
  }

  function buildData() {
    const list = notes();
    signature = computeSignature(list);
    const previous = new Map(nodes.map((item) => [item.id, item]));
    const byTitle = new Map();
    for (const note of list) {
      const key = normTitle(note.title);
      if (key && !byTitle.has(key)) byTitle.set(key, note.id);
    }
    nodes = list.map((note) => {
      const old = previous.get(note.id);
      const cached = state.positions[note.id];
      return {
        id: note.id,
        title: displayTitle(note.title),
        search: normSearch(`${note.title ?? ""} ${note.tags ?? ""}`),
        x: old ? old.x : cached ? cached.x : null,
        y: old ? old.y : cached ? cached.y : null,
        vx: 0, vy: 0, fixed: false,
        inDeg: 0, outDeg: 0, deg: 0, r: 12, matches: true,
      };
    });
    nodeById = new Map(nodes.map((item) => [item.id, item]));
    edges = [];
    brokenLinks = new Map();
    const seen = new Set();
    for (const note of list) {
      const source = nodeById.get(note.id);
      for (const label of extractWikiLinks(note.body)) {
        const targetId = byTitle.get(normTitle(label));
        if (!targetId) {
          const missing = brokenLinks.get(note.id) ?? [];
          if (!missing.includes(label)) missing.push(label);
          brokenLinks.set(note.id, missing);
          continue;
        }
        if (targetId === note.id) continue;
        const key = `${note.id}>${targetId}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const target = nodeById.get(targetId);
        if (!source || !target) continue;
        edges.push({ id: key, source, target, curve: 14 });
        source.outDeg += 1;
        target.inDeg += 1;
      }
    }
    adjacency = new Map();
    for (const item of nodes) {
      item.deg = item.inDeg + item.outDeg;
      item.r = 12 + Math.min(11, item.deg * 1.8);
      adjacency.set(item.id, { in: [], out: [], neighbors: new Set() });
    }
    for (const edge of edges) {
      adjacency.get(edge.source.id).out.push(edge);
      adjacency.get(edge.target.id).in.push(edge);
      adjacency.get(edge.source.id).neighbors.add(edge.target.id);
      adjacency.get(edge.target.id).neighbors.add(edge.source.id);
    }
    // Drop cached positions of notes that no longer exist.
    for (const id of Object.keys(state.positions)) {
      if (!nodeById.has(id)) delete state.positions[id];
    }
    if (!nodes.some((item) => item.x != null && item.y != null)) {
      seedPositions();
    } else {
      for (const item of nodes) {
        if (item.x == null || item.y == null) {
          const seed = seedPositions();
          const fallback = seed.get(item.id);
          if (fallback) { item.x = fallback.x; item.y = fallback.y; }
        }
      }
    }
  }

  function seedPositions() {
    const cx = 0, cy = 0;
    const ring = 260;
    const map = new Map();
    nodes.forEach((item, index) => {
      if (item.x != null && item.y != null) return;
      const angle = index * 2.399963;
      const radius = ring * Math.sqrt((index + 1) / Math.max(1, nodes.length));
      item.x = cx + Math.cos(angle) * radius;
      item.y = cy + Math.sin(angle) * radius;
      map.set(item.id, { x: item.x, y: item.y });
    });
    return map;
  }

  // ---------- Rendering ----------

  function renderGraph() {
    edgeLayer.replaceChildren();
    nodeLayer.replaceChildren();
    nodeViews.clear();
    edgeViews.length = 0;
    for (const edge of edges) {
      const path = s("path", { class: "nb-g-edge", "data-source": edge.source.id, "data-target": edge.target.id });
      const arrow = s("polygon", { class: "nb-g-arrow" });
      edgeLayer.append(path, arrow);
      edgeViews.push({ path, arrow, edge });
    }
    for (const item of nodes) {
      const g = s("g", {
        class: `nb-g-node${item.deg === 0 ? " is-isolated" : ""}`,
        "data-id": item.id,
        tabindex: "0",
        role: "button",
        "aria-label": `${item.title}، ${item.deg === 0 ? "بدون ارتباط" : `${item.deg} پیوند`}`,
      });
      const hit = s("circle", { class: "nb-g-node-hit", r: item.r + 9 });
      const dot = s("circle", { class: "nb-g-node-dot", r: item.r });
      const title = s("text", { class: "nb-g-node-title", y: item.r + 14, "text-anchor": "middle" });
      title.textContent = shortTitle(item.title);
      const count = s("text", { class: "nb-g-node-count", y: item.r + 27, "text-anchor": "middle" });
      count.textContent = item.deg === 0 ? "بدون ارتباط" : `${item.deg.toLocaleString("fa-IR")} پیوند`;
      g.append(hit, dot, title, count);
      g.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse" && !dragState.active) setHover(item.id); });
      g.addEventListener("pointerleave", () => { if (hoverId === item.id) setHover(null); });
      g.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        selectNode(item.id, { center: false });
        openNote(item.id);
      });
      nodeLayer.append(g);
      nodeViews.set(item.id, { g, hit, dot, title, count, node: item });
    }
    applyPositions();
    applySearch();
    applyFilter();
    applyHighlight();
    renderCard();
    updateEmpty();
  }

  function updateEmpty() {
    const isEmpty = nodes.length === 0;
    emptyNote.hidden = !isEmpty;
    if (isEmpty) {
      emptyNote.replaceChildren(
        el("span.nb-g-empty-art", {}, ic("graph")),
        el("strong", {}, "هنوز یادداشتی برای نقشه‌کشی نیست"),
        el("p", {}, "چند یادداشت بنویس و آن‌ها را با [[عنوان یادداشت]] به هم پیوند بده تا نقشهٔ ارتباط‌ها اینجا ساخته شود."),
      );
    }
    hint.hidden = isEmpty;
    zoomBox.hidden = isEmpty;
  }

  function applyView() {
    viewport.setAttribute("transform", `translate(${view.tx.toFixed(2)} ${view.ty.toFixed(2)}) scale(${view.k.toFixed(4)})`);
  }

  function applyPositions() {
    for (const item of nodes) {
      const nodeView = nodeViews.get(item.id);
      if (!nodeView) continue;
      nodeView.g.setAttribute("transform", `translate(${item.x.toFixed(1)} ${item.y.toFixed(1)})`);
    }
    for (const edgeView of edgeViews) {
      const { source, target, curve } = edgeView.edge;
      const dx = target.x - source.x;
      const dy = target.y - source.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len, uy = dy / len;
      const startX = source.x + ux * (source.r + 3);
      const startY = source.y + uy * (source.r + 3);
      const endX = target.x - ux * (target.r + 7);
      const endY = target.y - uy * (target.r + 7);
      const controlX = (startX + endX) / 2 - uy * curve;
      const controlY = (startY + endY) / 2 + ux * curve;
      edgeView.path.setAttribute("d", `M${startX.toFixed(1)} ${startY.toFixed(1)} Q${controlX.toFixed(1)} ${controlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`);
      // Arrow head aligned with the curve tangent at the target.
      const tx = endX - controlX;
      const ty = endY - controlY;
      const tl = Math.hypot(tx, ty) || 1;
      const ax = tx / tl, ay = ty / tl;
      const px = -ay, py = ax;
      const tipX = endX + ax * 5, tipY = endY + ay * 5;
      const baseX = endX - ax * 3, baseY = endY - ay * 3;
      edgeView.arrow.setAttribute("points", `${tipX.toFixed(1)},${tipY.toFixed(1)} ${(baseX + px * 4).toFixed(1)},${(baseY + py * 4).toFixed(1)} ${(baseX - px * 4).toFixed(1)},${(baseY - py * 4).toFixed(1)}`);
    }
  }

  // ---------- Highlighting, search and filters ----------

  function activeId() {
    return hoverId ?? state.selectedId;
  }

  function applyHighlight() {
    const focus = activeId();
    const info = focus ? adjacency.get(focus) : null;
    const neighbors = info?.neighbors ?? null;
    for (const [id, nodeView] of nodeViews) {
      const on = id === focus;
      nodeView.g.classList.toggle("is-selected", id === state.selectedId);
      nodeView.g.classList.toggle("is-hover", id === focus && id !== state.selectedId);
      nodeView.g.classList.toggle("is-neighbor", Boolean(neighbors?.has(id)));
      const dim = Boolean(focus) && !on && !neighbors?.has(id);
      nodeView.g.classList.toggle("is-focus-faded", dim);
    }
    for (const edgeView of edgeViews) {
      const { source, target } = edgeView.edge;
      const out = Boolean(focus) && source.id === focus;
      const incoming = Boolean(focus) && target.id === focus;
      const faint = Boolean(focus) && !out && !incoming;
      edgeView.path.classList.toggle("is-out", out);
      edgeView.path.classList.toggle("is-in", incoming);
      edgeView.path.classList.toggle("is-faded", faint);
      edgeView.arrow.classList.toggle("is-out", out);
      edgeView.arrow.classList.toggle("is-in", incoming);
      edgeView.arrow.classList.toggle("is-faded", faint);
    }
  }

  function refreshStats() {
    const query = normSearch(state.query);
    const totalEdges = edges.length;
    const isolated = nodes.filter((item) => item.deg === 0);
    const hiddenIsolated = state.showIsolated ? 0 : isolated.length;
    const brokenCount = [...brokenLinks.values()].reduce((total, list) => total + list.length, 0);
    const parts = [`${nodes.length.toLocaleString("fa-IR")} یادداشت`, `${totalEdges.toLocaleString("fa-IR")} پیوند`];
    if (isolated.length) parts.push(`${isolated.length.toLocaleString("fa-IR")} بدون ارتباط${hiddenIsolated ? " (پنهان)" : ""}`);
    if (brokenCount) parts.push(`${brokenCount.toLocaleString("fa-IR")} پیوند شکسته`);
    if (query) {
      const matches = nodes.filter((item) => item.matches).length;
      parts.push(`${matches.toLocaleString("fa-IR")} نتیجه`);
    }
    stats.textContent = parts.join(" · ");
    isolatedToggle.replaceChildren(
      ic("unlink"),
      el("span", {}, `یادداشت‌های بدون ارتباط${isolated.length ? ` (${isolated.length.toLocaleString("fa-IR")})` : ""}`),
    );
    isolatedToggle.setAttribute("aria-pressed", String(state.showIsolated));
    isolatedToggle.classList.toggle("is-on", state.showIsolated);
  }

  function applySearch() {
    const query = normSearch(state.query);
    for (const item of nodes) item.matches = !query || item.search.includes(query);
    for (const [id, nodeView] of nodeViews) {
      nodeView.g.classList.toggle("is-dim", !nodeView.node.matches);
    }
    for (const edgeView of edgeViews) {
      const dim = !edgeView.edge.source.matches || !edgeView.edge.target.matches;
      edgeView.path.classList.toggle("is-search-faded", Boolean(query) && dim);
      edgeView.arrow.classList.toggle("is-search-faded", Boolean(query) && dim);
    }
    if (clearSearch) clearSearch.hidden = !state.query;
    refreshStats();
  }

  function applyFilter() {
    for (const [id, nodeView] of nodeViews) {
      const hide = !state.showIsolated && nodeView.node.deg === 0;
      nodeView.g.classList.toggle("is-hidden", hide);
    }
    refreshStats();
  }

  function setHover(id) {
    if (hoverId === id) return;
    hoverId = id;
    applyHighlight();
    renderCard();
  }

  function selectNode(id, { center = false } = {}) {
    state.selectedId = id && nodeById.has(id) ? id : null;
    applyHighlight();
    renderCard();
    if (center && state.selectedId) centerOnNode(state.selectedId);
  }

  // ---------- Info card ----------

  function renderCard() {
    const id = hoverId ?? state.selectedId;
    const item = id ? nodeById.get(id) : null;
    if (!item) {
      card.hidden = true;
      card.replaceChildren();
      cardNode = null;
      return;
    }
    card.hidden = false;
    cardNode = item.id;
    const info = adjacency.get(item.id);
    const titleOf = (noteId) => {
      const target = nodeById.get(noteId);
      return target ? shortTitle(target.title) : "";
    };
    const chip = (noteId) => {
      const button = el("button.nb-g-chip", {
        type: "button",
        onclick: () => selectNode(noteId, { center: true }),
      }, titleOf(noteId));
      return button;
    };
    const outgoing = info.out.map((edge) => edge.target.id);
    const incoming = info.in.map((edge) => edge.source.id);
    const broken = brokenLinks.get(item.id) ?? [];
    const rows = [];
    rows.push(el("header.nb-g-card-head", {},
      el("strong", {}, item.title),
      el("button.nb-icon-btn.nb-g-card-close", {
        type: "button", ariaLabel: "بستن جزئیات", title: "بستن جزئیات",
        onclick: () => { hoverId = null; selectNode(null); },
      }, ic("close"))));
    rows.push(el("div.nb-g-card-badges", {},
      el("span.nb-g-badge.is-out", {}, `${outgoing.length.toLocaleString("fa-IR")} خروجی`),
      el("span.nb-g-badge.is-in", {}, `${incoming.length.toLocaleString("fa-IR")} ورودی`),
      el("span.nb-g-badge.is-total", {}, `${item.deg.toLocaleString("fa-IR")} کل`)));
    if (outgoing.length) {
      rows.push(el("div.nb-g-card-block", {},
        el("span.nb-g-card-label", {}, ic("arrowOut"), "پیوند به"),
        el("div.nb-g-chips", {}, outgoing.map(chip))));
    }
    if (incoming.length) {
      rows.push(el("div.nb-g-card-block", {},
        el("span.nb-g-card-label", {}, ic("arrowIn"), "ارجاع از"),
        el("div.nb-g-chips", {}, incoming.map(chip))));
    }
    if (broken.length) {
      rows.push(el("div.nb-g-card-block", {},
        el("span.nb-g-card-label", {}, ic("unlink"), "پیوندهای شکسته"),
        el("div.nb-g-chips", {}, broken.map((label) => el("span.nb-g-chip.is-broken", {}, `[[${label}]]`)))));
    }
    if (!outgoing.length && !incoming.length) {
      rows.push(el("p.nb-g-card-empty", {}, "این یادداشت هنوز به یادداشت دیگری پیوند ندارد. برای ساختن پیوند، در متن آن چیزی مانند [[عنوان یادداشت]] بنویس."));
    }
    rows.push(el("div.nb-g-card-actions", {},
      el("button.nb-primary-btn.nb-g-open", { type: "button", onclick: () => { const target = item.id; openNote(target); } }, ic("edit"), el("span", {}, "باز کردن یادداشت"))));
    card.replaceChildren(...rows);
  }

  // ---------- Simulation ----------

  function graphCenter() {
    return { x: 0, y: 0 };
  }

  function wake(newAlpha = 0.45, ticks = 380) {
    if (destroyed || !visible) return;
    alpha = Math.max(alpha, newAlpha);
    remainingTicks = Math.max(remainingTicks, ticks);
    if (!running) {
      running = true;
      raf = requestAnimationFrame(step);
    }
  }

  function tick() {
    const count = nodes.length;
    if (!count) return;
    const k = Math.sqrt(Math.max(120000, width * height) / Math.max(1, count)) * 0.62;
    const kk = k * k;
    const cutoff = k * 2.6;
    const cutoff2 = cutoff * cutoff;
    const center = graphCenter();
    for (const item of nodes) { item.fx = 0; item.fy = 0; }
    for (let i = 0; i < count; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < count; j++) {
        const b = nodes[j];
        let dx = a.x - b.x;
        let dy = a.y - b.y;
        let d2 = dx * dx + dy * dy;
        if (d2 > cutoff2) {
          // Far pairs still push slightly so disconnected components stay apart.
          const fallback = 0.02 * kk / Math.max(d2, cutoff2);
          a.fx += dx * fallback; a.fy += dy * fallback;
          b.fx -= dx * fallback; b.fy -= dy * fallback;
          continue;
        }
        if (d2 < 1) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 1; }
        const d = Math.sqrt(d2);
        const force = kk / d;
        const fx = (dx / d) * force;
        const fy = (dy / d) * force;
        a.fx += fx; a.fy += fy;
        b.fx -= fx; b.fy -= fy;
      }
    }
    for (const edge of edges) {
      const a = edge.source, b = edge.target;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const force = (d * d) / k;
      const fx = (dx / d) * force, fy = (dy / d) * force;
      a.fx += fx; a.fy += fy;
      b.fx -= fx; b.fy -= fy;
    }
    for (const item of nodes) {
      item.fx += (center.x - item.x) * k * 0.012;
      item.fy += (center.y - item.y) * k * 0.012;
    }
    const cap = 2 + 26 * alpha;
    const damping = 0.42;
    for (const item of nodes) {
      if (item.fixed) { item.vx = 0; item.vy = 0; continue; }
      item.vx = (item.vx + item.fx * 0.016) * damping;
      item.vy = (item.vy + item.fy * 0.016) * damping;
      item.x += clamp(item.vx, -cap, cap) * alpha;
      item.y += clamp(item.vy, -cap, cap) * alpha;
    }
    alpha *= 0.982;
  }

  function step() {
    raf = 0;
    if (!visible || destroyed) { running = false; return; }
    const count = nodes.length;
    const perFrame = count > 320 ? 1 : count > 140 ? 2 : 4;
    let frame = 0;
    while (frame < perFrame && remainingTicks > 0 && alpha > ALPHA_MIN) {
      tick();
      remainingTicks -= 1;
      frame += 1;
    }
    applyPositions();
    if (remainingTicks > 0 && alpha > ALPHA_MIN) {
      raf = requestAnimationFrame(step);
    } else {
      running = false;
      savePositions();
      if (!userMovedView) fit({ silent: true });
    }
  }

  function savePositions() {
    for (const item of nodes) {
      state.positions[item.id] = { x: Math.round(item.x * 10) / 10, y: Math.round(item.y * 10) / 10 };
    }
  }

  function stopSimulation() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    running = false;
    savePositions();
  }

  // ---------- View: fit / zoom / pan ----------

  function visibleNodes() {
    return nodes.filter((item) => state.showIsolated || item.deg > 0);
  }

  function fit({ silent = false } = {}) {
    const list = visibleNodes();
    if (!list.length || !width || !height) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const item of list) {
      const halfLabel = Math.min(70, Math.max(26, item.title.length * 3.1));
      minX = Math.min(minX, item.x - Math.max(item.r, halfLabel));
      maxX = Math.max(maxX, item.x + Math.max(item.r, halfLabel));
      minY = Math.min(minY, item.y - item.r - 6);
      maxY = Math.max(maxY, item.y + item.r + 32);
    }
    const boxW = Math.max(120, maxX - minX);
    const boxH = Math.max(120, maxY - minY);
    const pad = 46;
    const k = clamp(Math.min((width - pad * 2) / boxW, (height - pad * 2) / boxH), 0.2, 1.5);
    view.k = k;
    view.tx = width / 2 - ((minX + maxX) / 2) * k;
    view.ty = height / 2 - ((minY + maxY) / 2) * k;
    applyView();
    if (!silent) userMovedView = false;
  }

  function zoomBy(factor, anchorX = width / 2, anchorY = height / 2) {
    const next = clamp(view.k * factor, 0.2, 3.5);
    view.tx = anchorX - ((anchorX - view.tx) / view.k) * next;
    view.ty = anchorY - ((anchorY - view.ty) / view.k) * next;
    view.k = next;
    userMovedView = true;
    applyView();
  }

  function centerOnNode(id) {
    const item = nodeById.get(id);
    if (!item) return;
    const k = clamp(Math.max(view.k, 1), 0.6, 2.2);
    view.k = k;
    view.tx = width / 2 - item.x * k;
    view.ty = height / 2 - item.y * k;
    userMovedView = true;
    applyView();
  }

  function resetView() {
    state.query = "";
    searchInput.value = "";
    state.showIsolated = true;
    applySearch();
    applyFilter();
    hoverId = null;
    applyHighlight();
    renderCard();
    userMovedView = false;
    fit();
  }

  // ---------- Pointer interaction (pan, pinch, node drag, click) ----------

  const pointers = new Map();
  const dragState = { active: false, id: null, moved: false, startX: 0, startY: 0, pointerId: null };
  let pinchState = null;
  let panState = null;

  function svgPoint(event) {
    const rect = svg.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function toGraph(point) {
    return { x: (point.x - view.tx) / view.k, y: (point.y - view.ty) / view.k };
  }

  svg.addEventListener("wheel", (event) => {
    event.preventDefault();
    const point = svgPoint(event);
    const factor = Math.exp(-event.deltaY * (event.deltaMode === 1 ? 0.02 : 0.0015));
    zoomBy(factor, point.x, point.y);
  }, { passive: false });

  svg.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    const point = svgPoint(event);
    pointers.set(event.pointerId, point);
    svg.setPointerCapture?.(event.pointerId);
    if (pointers.size === 2) {
      dragState.active = false;
      panState = null;
      const [a, b] = [...pointers.values()];
      pinchState = {
        distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        midX: (a.x + b.x) / 2, midY: (a.y + b.y) / 2,
        k: view.k, tx: view.tx, ty: view.ty,
      };
      return;
    }
    if (pointers.size > 2) return;
    const nodeEl = event.target.closest?.(".nb-g-node");
    if (nodeEl) {
      const id = nodeEl.getAttribute("data-id");
      const item = nodeById.get(id);
      if (!item) return;
      dragState.active = true;
      dragState.id = id;
      dragState.moved = false;
      dragState.pointerId = event.pointerId;
      dragState.startX = point.x;
      dragState.startY = point.y;
      item.fixed = true;
      setHover(null);
      event.preventDefault();
      return;
    }
    panState = { pointerId: event.pointerId, startX: point.x, startY: point.y, tx: view.tx, ty: view.ty, moved: false };
    event.preventDefault();
  });

  svg.addEventListener("pointermove", (event) => {
    const point = svgPoint(event);
    if (pointers.has(event.pointerId)) pointers.set(event.pointerId, point);
    if (pinchState && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const midX = (a.x + b.x) / 2, midY = (a.y + b.y) / 2;
      const ratio = clamp(distance / pinchState.distance, 0.2, 5);
      const nextK = clamp(pinchState.k * ratio, 0.2, 3.5);
      const graphMidX = (pinchState.midX - pinchState.tx) / pinchState.k;
      const graphMidY = (pinchState.midY - pinchState.ty) / pinchState.k;
      view.k = nextK;
      view.tx = midX - graphMidX * nextK;
      view.ty = midY - graphMidY * nextK;
      userMovedView = true;
      applyView();
      event.preventDefault();
      return;
    }
    if (dragState.active && event.pointerId === dragState.pointerId) {
      const item = nodeById.get(dragState.id);
      if (!item) return;
      if (!dragState.moved && Math.hypot(point.x - dragState.startX, point.y - dragState.startY) > 5) dragState.moved = true;
      const graphPoint = toGraph(point);
      item.x = graphPoint.x;
      item.y = graphPoint.y;
      item.vx = 0; item.vy = 0;
      applyPositions();
      wake(0.32, 160);
      event.preventDefault();
      return;
    }
    if (panState && event.pointerId === panState.pointerId) {
      const dx = point.x - panState.startX;
      const dy = point.y - panState.startY;
      if (Math.hypot(dx, dy) > 3) panState.moved = true;
      view.tx = panState.tx + dx;
      view.ty = panState.ty + dy;
      userMovedView = true;
      applyView();
      event.preventDefault();
    }
  });

  function endPointer(event) {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinchState = null;
    if (dragState.active && event.pointerId === dragState.pointerId) {
      const item = nodeById.get(dragState.id);
      const clicked = !dragState.moved;
      const id = dragState.id;
      dragState.active = false;
      dragState.id = null;
      dragState.pointerId = null;
      if (item) {
        item.fixed = false;
        state.positions[id] = { x: Math.round(item.x * 10) / 10, y: Math.round(item.y * 10) / 10 };
      }
      if (clicked) {
        // Per spec, clicking a node opens its note; the selection is kept for the next visit.
        state.selectedId = id;
        hoverId = null;
        openNote(id);
      } else {
        wake(0.22, 120);
      }
      return;
    }
    if (panState && event.pointerId === panState.pointerId) {
      panState = null;
    }
  }
  svg.addEventListener("pointerup", endPointer);
  svg.addEventListener("pointercancel", endPointer);

  // ---------- Search + filter controls ----------

  let searchTimer = 0;
  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(applySearch, 70);
  });
  clearSearch.addEventListener("click", () => {
    state.query = "";
    searchInput.value = "";
    applySearch();
    searchInput.focus();
  });
  isolatedToggle.addEventListener("click", () => {
    state.showIsolated = !state.showIsolated;
    applyFilter();
    applyHighlight();
  });

  // ---------- Resize ----------

  const observer = typeof ResizeObserver === "function"
    ? new ResizeObserver(() => { resize(true); })
    : null;

  function resize(refit) {
    const rect = stage.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width));
    const h = Math.max(200, Math.round(rect.height));
    if (w === width && h === height) return;
    width = w;
    height = h;
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    // Keep the whole map framed while the layout settles; manual pan/zoom is left alone.
    if (refit && !userMovedView) fit({ silent: true });
  }

  // ---------- Lifecycle ----------

  // Rebuilds the model when the notes (or their links) changed. Returns true when rebuilt.
  function refresh(force = false) {
    const next = computeSignature(notes());
    if (!force && next === signature) {
      // Notes unchanged: keep the DOM, just refresh the cheap parts (no flicker).
      applySearch();
      applyHighlight();
      renderCard();
      return false;
    }
    buildData();
    renderGraph();
    resize(false);
    if (!nodes.length) return true;
    userMovedView = false;
    fit({ silent: true });
    const fresh = nodes.some((item) => !state.positions[item.id]);
    wake(fresh ? 0.5 : 0.28, fresh ? 380 : 200);
    return true;
  }

  return {
    node,
    show() {
      if (destroyed) return;
      visible = true;
      if (observer) observer.observe(stage);
      resize(true);
      refresh(!signature);
      if (!nodes.length) return;
      if (!running) {
        if (!userMovedView) fit({ silent: true });
        wake(0.2, 90);
      }
    },
    hide() {
      visible = false;
      stopSimulation();
      if (observer) observer.disconnect();
    },
    destroy() {
      destroyed = true;
      visible = false;
      stopSimulation();
      clearTimeout(searchTimer);
      if (observer) observer.disconnect();
    },
    refresh,
    selectNode,
    centerOnNode,
    resetView,
    get selectedId() { return state.selectedId; },
    set selectedId(value) { state.selectedId = value; },
  };
}
