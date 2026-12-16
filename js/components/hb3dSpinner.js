/* hb3d spinner upgrade — presentation only.
 *
 * The cabinet legacy markup renders a plain `.spinner` ring (cyan conic
 * gradient). This module swaps the inside of every `.spinner` for the
 * sales-style hb3d loader (determinate ring gauge + live percentage).
 *
 * The business JS is untouched: it still creates, shows and hides the same
 * `.spinner` element — only its content changes. Spinners that appear later
 * (account navigation, dashboard, offering zone, financial report) are picked
 * up by the MutationObserver.
 */
import { create, markup } from "../../css/hb3d/hb3d-loader.js?v=20261216c";

const MARK = "data-hb3d-spinner";
const STAGES = [{ name: "load", weight: 100 }];

/* One stage with the full weight: the loader creeps from 0 to creepCap (90%)
 * and parks there while the real work is still running — exactly the sales
 * behaviour. The readout is a number, so no i18n string is needed. */
function mountSpinner(el) {
  if (!el || el.hasAttribute(MARK)) return null;
  el.setAttribute(MARK, "1");
  el.classList.add("hb3d-spinner-host");
  el.textContent = "";

  const host = document.createElement("div");
  host.className = "hb3d-loader hb3d-loader--inline";
  host.innerHTML = markup("inline", { compact: true });
  el.appendChild(host);

  const loader = create(host, {
    variant: "inline",
    stages: STAGES,
    labels: {},
    minShowMs: 0,
    minVisibleMs: 0,
    fadeMs: 0,
    creepCap: 0.9
  });
  loader.step("load");
  return loader;
}

function isSpinner(node) {
  return !!(node && node.nodeType === 1 && node.matches && node.matches(".spinner"));
}

function scan(root) {
  if (!root || !root.querySelectorAll) return;
  if (isSpinner(root)) mountSpinner(root);
  root.querySelectorAll(".spinner").forEach(mountSpinner);
}

function boot() {
  scan(document);
  if (window.__hb3dSpinnerObserver) return;
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (isSpinner(node)) {
          mountSpinner(node);
        } else {
          scan(node);
        }
      }
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  window.__hb3dSpinnerObserver = observer;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}

export { mountSpinner, scan };
