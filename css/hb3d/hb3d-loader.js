/* GENERATED - DO NOT EDIT, source: styles/green-gold-brand-3d v1.3.0 */
/*
 * green-gold-brand-3d — unified loader (determinate ring gauge)
 * Package: green-gold-brand-3d | Author: opencode/minimax-m3.1-flash | Project Coder | 2026-10-31
 * Vanilla ES module, no dependencies. Requires tokens.css + hb3d-loader.css.
 *
 * API: HbLoader.create(container, { variant, stages, labels, ... }) ->
 *       { step(name), set(percent), done(), fail(error, onRetry), destroy() }
 */

const NS = "http://www.w3.org/2000/svg";
const R = 52;
const CIRC = 2 * Math.PI * R;
const DEFS_ID = "hb3dLoaderDefs";
const GRAD_ID = "hb3dLoaderArcGrad";

const DEFAULTS = {
  variant: "page",
  stages: [],
  labels: {},
  title: "",
  errorTitle: "",
  errorText: "",
  retryLabel: "",
  minShowMs: 150,
  minVisibleMs: 400,
  creepTauMs: 900,
  creepCap: 0.9,
  fadeMs: 200
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function ensureDefs(doc) {
  if (doc.getElementById(DEFS_ID)) return;
  const svg = doc.createElementNS(NS, "svg");
  svg.setAttribute("id", DEFS_ID);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.setAttribute("focusable", "false");
  svg.style.position = "absolute";
  svg.style.width = "0";
  svg.style.height = "0";
  svg.style.overflow = "hidden";
  const defs = doc.createElementNS(NS, "defs");
  const grad = doc.createElementNS(NS, "linearGradient");
  grad.setAttribute("id", GRAD_ID);
  grad.setAttribute("x1", "0");
  grad.setAttribute("y1", "0");
  grad.setAttribute("x2", "0");
  grad.setAttribute("y2", "1");
  [["hb3d-loader-stop--1", "0%"], ["hb3d-loader-stop--2", "48%"], ["hb3d-loader-stop--3", "100%"]].forEach(([cls, off]) => {
    const stop = doc.createElementNS(NS, "stop");
    stop.setAttribute("offset", off);
    stop.setAttribute("class", cls);
    grad.appendChild(stop);
  });
  defs.appendChild(grad);
  svg.appendChild(defs);
  (doc.body || doc.documentElement).appendChild(svg);
}

function ringMarkup() {
  return `
    <div class="hb3d-loader__ring">
      <svg class="hb3d-loader__svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
        <circle class="hb3d-loader__track" cx="60" cy="60" r="${R}"></circle>
        <circle class="hb3d-loader__sweep" cx="60" cy="60" r="${R}"></circle>
        <circle class="hb3d-loader__arc" cx="60" cy="60" r="${R}"></circle>
        <circle class="hb3d-loader__head" cx="60" cy="8" r="4"></circle>
      </svg>
      <span class="hb3d-loader__core" aria-hidden="true"></span>
      <span class="hb3d-loader__value" data-hb3d-loader-value></span>
    </div>`;
}

function buildMarkup(variant, options = {}) {
  if (variant === "bar") {
    return `<div class="hb3d-loader__bar"><i class="hb3d-loader__bar-fill" data-hb3d-loader-bar></i></div>`;
  }
  const ring = ringMarkup();
  if (options.compact) return ring;
  return `
    ${ring}
    <div class="hb3d-loader__text">
      <b class="hb3d-loader__title" data-hb3d-loader-title></b>
      <span class="hb3d-loader__stage" data-hb3d-loader-stage aria-live="polite"></span>
    </div>
    <div class="hb3d-loader__actions" data-hb3d-loader-actions hidden>
      <button type="button" class="hb3d-btn hb3d-btn--secondary hb3d-btn--sm" data-hb3d-loader-retry></button>
    </div>`;
}

/* markup-only helper: lets other modules render the very same loader
   without a second implementation (used by the lead modal). */
export function markup(variant = "page", options = {}) {
  return buildMarkup(variant, options);
}

export function create(container, options = {}) {
  if (!container) return null;
  const opts = { ...DEFAULTS, ...options };
  /* the bar variant is a fixed hairline: it is always on screen, so it must
     always fade out (the page variant stays invisible for fast loads). */
  if (opts.variant === "bar") opts.alwaysVisible = true;
  const doc = container.ownerDocument || document;
  const stages = (Array.isArray(opts.stages) ? opts.stages : [])
    .map((s) => ({ name: String(s?.name || ""), weight: Number(s?.weight) > 0 ? Number(s.weight) : 0 }))
    .filter((s) => s.name);
  const totalWeight = stages.reduce((sum, s) => sum + s.weight, 0) || 100;

  ensureDefs(doc);

  let el = container.classList && container.classList.contains("hb3d-loader")
    ? container
    : container.querySelector(".hb3d-loader");
  if (!el) {
    el = doc.createElement("div");
    el.className = `hb3d-loader hb3d-loader--${opts.variant}`;
    el.setAttribute("role", "progressbar");
    el.setAttribute("aria-valuemin", "0");
    el.setAttribute("aria-valuemax", "100");
    el.setAttribute("aria-valuenow", "0");
    el.innerHTML = buildMarkup(opts.variant);
    container.appendChild(el);
  }
  el.classList.add(`hb3d-loader--${opts.variant}`);
  el.setAttribute("role", "progressbar");
  el.setAttribute("aria-valuemin", "0");
  el.setAttribute("aria-valuemax", "100");
  if (!el.hasAttribute("aria-valuenow")) el.setAttribute("aria-valuenow", "0");

  const valueEl = el.querySelector("[data-hb3d-loader-value]");
  const titleEl = el.querySelector("[data-hb3d-loader-title]");
  const stageEl = el.querySelector("[data-hb3d-loader-stage]");
  const actionsEl = el.querySelector("[data-hb3d-loader-actions]");
  const retryEl = el.querySelector("[data-hb3d-loader-retry]");
  const barEl = el.querySelector("[data-hb3d-loader-bar]");
  const arcEl = el.querySelector(".hb3d-loader__arc");
  const headEl = el.querySelector(".hb3d-loader__head");

  const t0 = nowMs();
  let stageIndex = -1;
  let stageStart = t0;
  let percent = 0;
  let shownAt = null;
  let rafId = 0;
  let lastAria = -1;
  let state = "loading";
  let destroyed = false;
  let retryHandler = null;

  function nowMs() {
    return (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
  }

  function computePercent(at) {
    if (!stages.length) return percent;
    let completed = 0;
    for (let i = 0; i < stageIndex; i++) completed += stages[i].weight;
    let current = 0;
    if (stageIndex >= 0 && stageIndex < stages.length) {
      const elapsed = Math.max(0, at - stageStart);
      const creep = Math.min(opts.creepCap, 1 - Math.exp(-elapsed / opts.creepTauMs));
      current = stages[stageIndex].weight * creep;
    }
    return clamp(((completed + current) / totalWeight) * 100, 0, 99);
  }

  function paint(value) {
    percent = Math.max(percent, clamp(value, 0, 100));
    const ratio = percent / 100;
    el.style.setProperty("--hb3d-loader-progress", String(ratio));
    el.classList.toggle("has-progress", percent >= 1);
    el.classList.toggle("is-indeterminate", percent < 1);
    if (valueEl) valueEl.textContent = `${Math.floor(percent)}%`;
    if (barEl) barEl.style.setProperty("--hb3d-loader-progress", String(ratio));
    if (headEl) {
      const angle = (ratio * 360 - 90) * (Math.PI / 180);
      headEl.setAttribute("cx", String(60 + R * Math.cos(angle)));
      headEl.setAttribute("cy", String(60 + R * Math.sin(angle)));
    }
    const ariaStep = Math.floor(percent / 5) * 5;
    if (ariaStep !== lastAria) {
      lastAria = ariaStep;
      el.setAttribute("aria-valuenow", String(ariaStep));
    }
  }

  function reveal(at) {
    if (shownAt !== null) return;
    if (at - t0 < opts.minShowMs) return;
    shownAt = at;
    el.classList.add("is-revealed");
    /* the reveal animation (forwards fill) outranks class-based opacity,
       so it must be dropped once the loader is on screen - otherwise the
       is-leaving fade can never win. Without JS the animation stays and
       keeps the loader visible as the no-JS fallback. */
    el.style.animation = "none";
  }

  function tick() {
    rafId = 0;
    if (destroyed || state !== "loading") return;
    const at = nowMs();
    reveal(at);
    paint(computePercent(at));
    rafId = requestAnimationFrame(tick);
  }

  function setStageText(name) {
    if (!stageEl) return;
    const label = opts.labels[name];
    stageEl.textContent = label ? String(label) : "";
  }

  function start() {
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  function step(name) {
    if (destroyed) return controller;
    const key = String(name || "");
    const idx = stages.findIndex((s) => s.name === key);
    if (idx >= 0) {
      stageIndex = idx;
      stageStart = nowMs();
      setStageText(key);
    }
    start();
    return controller;
  }

  function set(value) {
    if (destroyed) return controller;
    const at = nowMs();
    reveal(at);
    paint(Number(value) || 0);
    start();
    return controller;
  }

  function done() {
    if (destroyed || state !== "loading") return Promise.resolve(controller);
    state = "done";
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    const at = nowMs();
    reveal(at);
    const neverShown = shownAt === null && !opts.alwaysVisible;
    paint(100);
    el.setAttribute("data-hb3d-loader-state", "done");
    el.classList.add("is-done");
    if (neverShown) {
      // fast load: the loader was never shown -> no fade, no delay
      el.classList.remove("is-done");
      return Promise.resolve(controller);
    }
    const visibleFor = shownAt === null ? 0 : at - shownAt;
    const wait = opts.alwaysVisible ? 0 : Math.max(0, opts.minVisibleMs - visibleFor);
    return new Promise((resolve) => {
      window.setTimeout(() => {
        if (destroyed) { resolve(controller); return; }
        el.classList.add("is-leaving");
        window.setTimeout(() => {
          if (!destroyed) el.classList.remove("is-done", "is-leaving", "is-revealed");
          resolve(controller);
        }, opts.fadeMs);
      }, wait);
    });
  }

  function fail(error, onRetry) {
    if (destroyed) return controller;
    state = "error";
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    reveal(nowMs());
    if (shownAt === null) {
      // the error must be visible even if the load failed in < 150 ms
      shownAt = nowMs();
      el.classList.add("is-revealed");
      el.style.animation = "none";
    }
    el.setAttribute("data-hb3d-loader-state", "error");
    el.classList.add("is-error");
    if (titleEl && opts.errorTitle) titleEl.textContent = String(opts.errorTitle);
    if (stageEl) {
      const message = error && error.message ? String(error.message) : (opts.errorText ? String(opts.errorText) : "");
      stageEl.textContent = message;
    }
    if (actionsEl) actionsEl.hidden = false;
    if (retryEl) {
      retryEl.textContent = String(opts.retryLabel || "");
      retryEl.onclick = () => {
        if (typeof onRetry === "function") onRetry();
      };
    }
    retryHandler = typeof onRetry === "function" ? onRetry : null;
    return controller;
  }

  function destroy() {
    destroyed = true;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (retryEl) retryEl.onclick = null;
    retryHandler = null;
  }

  const controller = { step, set, done, fail, destroy, get el() { return el; }, get percent() { return percent; }, get state() { return state; } };

  el.setAttribute("data-hb3d-loader-state", "loading");
  if (titleEl && opts.title) titleEl.textContent = String(opts.title);
  paint(0);
  start();

  return controller;
}

export const HbLoader = { create, RADIUS: R, CIRCUMFERENCE: CIRC };

export default HbLoader;
