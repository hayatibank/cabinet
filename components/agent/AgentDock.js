/* GENERATED FILE — do not edit here.
   Canonical source: hayatibank.ru/components/agent/AgentDock.js
   Synced by hayatibank.ru/scripts/sync-agent-widget.mjs */
// Assistant widget dock (HB-AGENT-3 / HB-AGENT-5). Site-independent: agentId,
// routes, layout selectors and palette come from the site's agent.config.js;
// UI strings live in agentStrings.js; chat state in agentChat.js.
//
// syncAgentWidget({ path, locale }) is called by the site on every route/locale
// change. The orb mounts only while path is in AGENT_CONFIG.routes, unmounts
// elsewhere (destroying the orb stops its animation loop) and the in-memory
// conversation survives SPA navigation.

import { AGENT_CONFIG } from './agent.config.js';
import { AGENT_WIDGET_VERSION } from './agentStrings.js?v=w0721cfa2';
import { chat, t, loadConfig, refreshLocale, sendText, sendChip } from './agentChat.js?v=w0721cfa2';
import { createAgentOrb } from './AgentOrb.js?v=w0721cfa2';
import { createAgentPanel } from './AgentPanel.js?v=w0721cfa2';
import { createAgentLayout } from './agentLayout.js?v=w0721cfa2';

export const AGENT_ROUTES = AGENT_CONFIG.routes;

const ui = {
  currentPath: '',
  mounted: false,
  mounting: false,
  open: false,
  root: null,
  layout: null,
  orb: null,
  panel: null,
  onKeydown: null,
  cleanups: [],
};

function isActiveRoute() {
  return AGENT_CONFIG.routes.includes(ui.currentPath);
}

function onChange(effect) {
  render();
  if (effect === 'answer' && ui.orb) ui.orb.setState('answer');
}

function syncLayout() {
  if (ui.mounted && ui.layout) ui.layout.syncLayout();
}

function syncViewport() {
  if (ui.mounted && ui.layout) ui.layout.syncViewport();
}

// Finds the site's stylesheet link (normally in <head>); creates one only if
// the site has none. Returns null when the stylesheet is already loaded.
function pendingStylesheet() {
  let link = document.querySelector('link[href*="/css/agent.css"]');
  if (link && link.sheet) return null;
  if (!link) {
    link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `/css/agent.css?v=${AGENT_WIDGET_VERSION}`;
    document.head.appendChild(link);
  }
  return link;
}

// Never insert the dock DOM before its stylesheet is ready: an unstyled panel
// would flash on screen for a frame (seen on cabinet / rko before the links
// were added to their <head>).
function ensureMounted() {
  if (ui.mounted || ui.mounting || !chat.config) return;
  const pending = pendingStylesheet();
  if (pending) {
    ui.mounting = true;
    let settled = false;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      ui.mounting = false;
      pending.removeEventListener('load', onLoad);
      pending.removeEventListener('error', onError);
      // Never mount without styles: an unstyled dock would flash on screen.
      if (ok) mountDock();
    };
    const onLoad = () => done(true);
    const onError = () => done(false);
    pending.addEventListener('load', onLoad);
    pending.addEventListener('error', onError);
    return;
  }
  mountDock();
}

function mountDock() {
  if (ui.mounted || !chat.config) return;
  const root = document.createElement('div');
  root.className = 'agent-dock';
  const orb = createAgentOrb({
    label: chat.config.name || t('panelLabel'),
    palette: AGENT_CONFIG.palette,
    agentId: AGENT_CONFIG.agentId,
  });
  const panel = createAgentPanel({
    onClose: closePanel,
    onSubmit: (text) => sendText(text, onChange),
    onChip: (chip) => sendChip(chip, onChange),
  });
  root.append(orb.el, panel.el);
  document.body.appendChild(root);
  ui.root = root;
  ui.orb = orb;
  ui.panel = panel;
  ui.layout = createAgentLayout({
    root,
    headerSelector: AGENT_CONFIG.headerSelector,
    footerSelector: AGENT_CONFIG.footerSelector,
    consentSelector: AGENT_CONFIG.consentSelector,
    floatingSelector: AGENT_CONFIG.floatingSelector,
  });
  ui.mounted = true;
  orb.el.addEventListener('click', togglePanel);
  ui.onKeydown = (event) => {
    if (event.key === 'Escape' && ui.open) {
      event.preventDefault();
      closePanel();
    }
  };
  document.addEventListener('keydown', ui.onKeydown);
  if (!chat.messages.length && chat.config.greeting) {
    chat.messages.push({ role: 'assistant', text: chat.config.greeting, greeting: true });
  }
  // Layout follows the footer/header heights and the consent banner.
  window.addEventListener('resize', syncLayout);
  const vv = window.visualViewport;
  if (vv) {
    vv.addEventListener('resize', syncViewport);
    vv.addEventListener('scroll', syncViewport);
  }
  let ro = null;
  if (window.ResizeObserver) {
    ro = new ResizeObserver(() => syncLayout());
    [AGENT_CONFIG.footerSelector, AGENT_CONFIG.headerSelector].forEach((sel) => {
      const el = sel ? document.querySelector(sel) : null;
      if (el) ro.observe(el);
    });
  }
  const mo = new MutationObserver(() => syncLayout());
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  ui.cleanups = [
    () => window.removeEventListener('resize', syncLayout),
    () => {
      if (vv) {
        vv.removeEventListener('resize', syncViewport);
        vv.removeEventListener('scroll', syncViewport);
      }
    },
    () => { if (ro) ro.disconnect(); },
    () => mo.disconnect(),
  ];
  render();
  syncLayout();
}

function unmount() {
  if (!ui.mounted) return;
  if (ui.orb) ui.orb.destroy();
  if (ui.onKeydown) document.removeEventListener('keydown', ui.onKeydown);
  for (const fn of ui.cleanups) {
    try { fn(); } catch (_) { /* ignore */ }
  }
  ui.cleanups = [];
  if (ui.root && ui.root.parentNode) ui.root.parentNode.removeChild(ui.root);
  ui.mounted = false;
  ui.open = false;
  ui.root = null;
  ui.layout = null;
  ui.orb = null;
  ui.panel = null;
  ui.onKeydown = null;
}

function render() {
  if (!ui.mounted) return;
  const label = (chat.config && chat.config.name) || t('panelLabel');
  if (ui.orb) {
    ui.orb.el.setAttribute('aria-label', label);
    ui.orb.el.title = label;
  }
  if (ui.panel) {
    ui.panel.update({
      config: chat.config,
      t,
      messages: chat.messages,
      busy: chat.busy,
      open: ui.open,
      chips: (chat.config && chat.config.chips) || [],
    });
  }
  if (ui.root) ui.root.classList.toggle('is-open', ui.open);
  if (ui.orb) ui.orb.setState(chat.busy ? 'thinking' : 'idle');
  syncLayout();
}

function openPanel() {
  ui.open = true;
  // Close an open footer dropdown through its own trigger so a site menu can
  // never end up underneath the mobile sheet.
  document.querySelectorAll('.footer-dropdown.open .footer-dropdown-trigger').forEach((trigger) => {
    try { trigger.click(); } catch (_) { /* ignore */ }
  });
  render();
  if (ui.panel) ui.panel.focusInput();
}

function closePanel() {
  ui.open = false;
  render();
  if (ui.orb) ui.orb.el.focus();
}

function togglePanel() {
  if (ui.open) closePanel();
  else openPanel();
}

export function syncAgentWidget(ctx) {
  const raw = String((ctx && ctx.path) || '/');
  ui.currentPath = raw.length > 1 ? raw.replace(/\/+$/, '') : raw;
  if (!isActiveRoute()) {
    unmount();
    return;
  }
  const loc = ctx && ctx.locale === 'en' ? 'en' : 'ru';
  const localeChanged = Boolean(chat.configLocale) && loc !== chat.configLocale;
  chat.locale = loc;
  if (!chat.config) {
    if (!chat.loading) loadConfig(loc, isActiveRoute, () => { ensureMounted(); render(); });
    return;
  }
  if (localeChanged) {
    refreshLocale(loc, isActiveRoute, () => { ensureMounted(); render(); });
  }
  ensureMounted();
  render();
}
