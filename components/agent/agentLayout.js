/* GENERATED FILE — do not edit here.
   Canonical source: hayatibank.ru/components/agent/agentLayout.js
   Synced by hayatibank.ru/scripts/sync-agent-widget.mjs */
// Layout sync for the assistant dock (HB-AGENT-3 / HB-AGENT-5): keeps the
// orb/panel above the sticky footer, the consent banner and the site's own
// floating controls, and stops the mobile sheet at the header's bottom edge.
// All selectors come from the site's agent.config.js; heights are measured,
// never hardcoded.

export function createAgentLayout({
  root,
  headerSelector = '.topbar',
  footerSelector = '#footer-min-component',
  consentSelector = '.consent',
  floatingSelector = '',
}) {
  function syncViewport() {
    const vv = window.visualViewport;
    if (vv) root.style.setProperty('--agent-vv-height', `${Math.round(vv.height)}px`);
  }

  function syncLayout() {
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const mobile = vw <= 560;
    const orbSize = mobile ? 56 : 64;
    const rightMargin = mobile ? 12 : 18;
    const gap = mobile ? 12 : 16;

    // The mobile sheet starts at the bottom edge of the sticky header so the
    // header never covers the panel (and the close button stays clickable).
    const header = headerSelector ? document.querySelector(headerSelector) : null;
    const headerBottom = header ? Math.max(0, Math.min(vh, Math.ceil(header.getBoundingClientRect().bottom))) : 0;
    root.style.setProperty('--agent-top', `${headerBottom}px`);

    const footer = footerSelector ? document.querySelector(footerSelector) : null;
    const footerTop = footer ? footer.getBoundingClientRect().top : vh;
    let bottom = Math.max(0, vh - footerTop) + gap;
    let consentOffset = 0;

    function liftAbove(el, pad) {
      if (!el || (el.classList && el.classList.contains('is-gone'))) return;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      const orbLeft = vw - rightMargin - orbSize;
      const horizontalOverlap = r.right > orbLeft - 8 && r.left < vw;
      const verticalOverlap = r.bottom > vh - bottom - orbSize;
      if (horizontalOverlap && verticalOverlap) {
        const need = Math.max(0, Math.ceil(vh - r.top + pad));
        if (need > bottom) {
          bottom = need;
          consentOffset = Math.max(consentOffset, need);
        }
      }
    }

    if (consentSelector) document.querySelectorAll(consentSelector).forEach((el) => liftAbove(el, 10));
    if (floatingSelector) document.querySelectorAll(floatingSelector).forEach((el) => liftAbove(el, 10));

    root.style.setProperty('--agent-bottom', `${Math.round(bottom)}px`);
    root.style.setProperty('--agent-consent-offset', `${Math.round(consentOffset)}px`);
    syncViewport();
  }

  return { syncLayout, syncViewport };
}
