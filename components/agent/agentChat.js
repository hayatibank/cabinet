/* GENERATED FILE — do not edit here.
   Canonical source: hayatibank.ru/components/agent/agentChat.js
   Synced by hayatibank.ru/scripts/sync-agent-widget.mjs */
// Chat state + API flow for the assistant widget (HB-AGENT-5, extracted from
// AgentDock.js to keep every widget file <= ~250 lines).
// State lives in module scope (survives SPA navigation) and is shared by the
// dock only — no site code touches it.

import { AGENT_CONFIG } from './agent.config.js';
import { fetchAgentConfig, askAgent } from './agentApi.js';
import { agentT } from './agentStrings.js';

export const chat = {
  config: null,
  configLocale: '',
  loading: false,
  busy: false,
  locale: 'ru',
  history: [],   // { role:'user'|'assistant', content } sent to the API (last 10)
  messages: [],  // displayed bubbles: { role:'user'|'assistant'|'error', text }
};

export function t(key) {
  return agentT(chat.locale, key);
}

function errorText(result) {
  if (result && result.rateLimited) return t('rateLimited');
  return t('unavailable');
}

// Applies a fresh config and keeps the existing conversation (only the
// greeting bubble is re-localized).
export function applyConfig(cfg, locale) {
  const changed = Boolean(chat.config);
  chat.config = cfg;
  chat.configLocale = locale;
  if (chat.messages.length && chat.messages[0].greeting) {
    chat.messages[0] = { role: 'assistant', text: cfg.greeting || '', greeting: true };
    if (!cfg.greeting) chat.messages.shift();
  } else if (!chat.messages.length && cfg.greeting) {
    chat.messages.push({ role: 'assistant', text: cfg.greeting, greeting: true });
  }
  return changed;
}

// Fetches the config for the agent. isActive() lets the dock ignore the answer
// when the user already left the shown route. Returns true when a config was
// applied (the caller mounts/renders), false otherwise (no orb, no noise).
export function loadConfig(locale, isActive, onLoaded) {
  if (chat.loading) return;
  chat.loading = true;
  void fetchAgentConfig(AGENT_CONFIG.agentId, locale).then((cfg) => {
    chat.loading = false;
    if (!isActive()) return;
    if (!cfg) return;
    applyConfig(cfg, locale);
    if (typeof onLoaded === 'function') onLoaded();
  });
}

// Re-fetches after a locale switch without touching the chat history.
export function refreshLocale(locale, isActive, onDone) {
  chat.configLocale = locale;
  void fetchAgentConfig(AGENT_CONFIG.agentId, locale).then((cfg) => {
    if (!isActive()) return;
    if (!cfg) return;
    applyConfig(cfg, locale);
    onDone();
  });
}

async function finishAsk(userText, request, onChange) {
  const result = await request;
  chat.busy = false;
  if (!result.ok) {
    chat.messages.push({ role: 'error', text: errorText(result) });
    onChange();
    return;
  }
  chat.messages.push({ role: 'assistant', text: result.answer });
  chat.history.push({ role: 'user', content: userText }, { role: 'assistant', content: result.answer });
  if (chat.history.length > 20) chat.history = chat.history.slice(-20);
  onChange('answer');
}

export function sendText(question, onChange) {
  if (chat.busy || !chat.config) return;
  const text = String(question || '').trim();
  if (!text) return;
  chat.messages.push({ role: 'user', text });
  chat.busy = true;
  onChange();
  const history = chat.history.slice(-10);
  void finishAsk(text, askAgent({ agentId: AGENT_CONFIG.agentId, locale: chat.locale, question: text, history }), onChange);
}

export function sendChip(chip, onChange) {
  if (chat.busy || !chat.config || !chip) return;
  const label = chip.label;
  chat.messages.push({ role: 'user', text: label });
  chat.busy = true;
  onChange();
  const history = chat.history.slice(-10);
  void finishAsk(label, askAgent({ agentId: AGENT_CONFIG.agentId, locale: chat.locale, chipId: chip.id, history }), onChange);
}
