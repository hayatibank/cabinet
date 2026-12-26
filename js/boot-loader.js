/* js/boot-loader.js — cabinet.hayatibank.ru boot loader glue for the shared hb3d
 * loader.
 *
 * Same standard as hayatibank.ru / finance / rko / invest: the pre-JS critical
 * ring (#bootRing in index.html <head>) stays on screen while own modules load,
 * then this fixed opaque package page loader takes over right before the app
 * boots, with real stages and percentage.
 *
 * The import specifier MUST match the HbLoader import used by the cabinet
 * inline spinners (js/components/hb3dSpinner.js, ?v=20261226b) so the browser
 * keeps ONE module instance.
 *
 * Stages follow the real boot in app.js DOMContentLoaded:
 *   i18n    — window.i18n.init() + updatePage
 *   boot    — Telegram setup + Firebase init + token/session monitors
 *   session — session restore (/api/me), token check, getUserData
 *   render  — first real screen (showCabinet / showAuthScreen via js/ui.js)
 *
 * Weights are measured on 5 loads with 250 ms mocked API latency
 * (harness: coder/tools/cabinet-loader-weights.cjs).
 */
import { create } from "../css/hb3d/hb3d-loader.js?v=20261226b";

/* Weights measured 2026-12-26: 5 runs x 250 ms mocked API latency (harness
 * coder/tools/cabinet-loader-weights.cjs, evidence/cabinet-boot-loader/weights.json):
 * medians i18n 210.0ms / boot 2.8ms / session 683.4ms / render 0.2ms
 * (sum 896.4ms) -> 23.4 / 0.3 / 76.2 / 0.0 -> rounded to 23 / 1 / 75 / 1. */
export const BOOT_STAGES = [
  { name: "i18n", weight: 23 },
  { name: "boot", weight: 1 },
  { name: "session", weight: 75 },
  { name: "render", weight: 1 }
];

const LABELS = {
  ru: {
    i18n: "Подготовка интерфейса",
    boot: "Загрузка приложения",
    session: "Проверка сессии",
    render: "Отрисовка"
  },
  en: {
    i18n: "Preparing interface",
    boot: "Loading app",
    session: "Checking session",
    render: "Rendering"
  }
};

const ERROR_STRINGS = {
  ru: { errorTitle: "Не удалось загрузить", errorText: "Проверьте связь и попробуйте снова.", retryLabel: "Повторить" },
  en: { errorTitle: "Load failed", errorText: "Check the connection and try again.", retryLabel: "Retry" }
};

export function bootStageLabels(lang) {
  return LABELS[lang] || LABELS.ru;
}

let finished = false;
let booted = false;
let ctrl = null;
let host = null;
let steps = [];
let startedAt = 0;
let errorStrings = ERROR_STRINGS.ru;

export function createBootLoader({ lang = "ru" } = {}) {
  booted = true;
  errorStrings = ERROR_STRINGS[lang] || ERROR_STRINGS.ru;
  document.documentElement.classList.add("cabinet-booting");
  host = document.createElement("div");
  host.className = "cabinet-boot-loader";
  host.setAttribute("aria-busy", "true");
  host.setAttribute("role", "progressbar");
  host.setAttribute("aria-valuemin", "0");
  host.setAttribute("aria-valuemax", "100");
  document.body.appendChild(host);
  ctrl = create(host, {
    variant: "page",
    stages: BOOT_STAGES,
    labels: bootStageLabels(lang),
    ...errorStrings,
    minShowMs: 150,
    minVisibleMs: 400,
    creepCap: 0.9
  });
  steps = [];
  startedAt = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
  window.__cabinetBoot = { steps, startedAt, stages: BOOT_STAGES };
  return boot;
}

export const boot = {
  step(name) {
    if (finished) return;
    const at = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    steps.push({ name, at });
    ctrl && ctrl.step(name);
  },
  async done() {
    if (finished) return;
    finished = true;
    steps.push({ name: "done", at: (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now() });
    if (host) host.setAttribute("aria-busy", "false");
    if (ctrl) {
      await ctrl.done();
      ctrl.destroy();
    }
    if (host) host.remove();
    document.documentElement.classList.remove("cabinet-booting");
  },
  fail(error, onRetry) {
    if (finished) return;
    finished = true;
    document.documentElement.classList.remove("cabinet-booting");
    if (host) host.setAttribute("aria-busy", "false");
    if (ctrl) ctrl.fail({ message: errorStrings.errorText }, onRetry);
  }
};
