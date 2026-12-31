/* GENERATED FILE — do not edit here.
   Canonical source: hayatibank.ru/components/agent/agentApi.js
   Synced by hayatibank.ru/scripts/sync-agent-widget.mjs */
// Public agent API client for the assistant widget (HB-AGENT-3 / HB-AGENT-5).
// Talks ONLY to https://api.hayatibank.ru/api/agent/* (never function URLs),
// no credentials. Config fails or enabled:false -> null (no orb, no console noise).

import { AGENT_CONFIG } from './agent.config.js';

const API_BASE = 'https://api.hayatibank.ru';
export const AGENT_ID = AGENT_CONFIG.agentId;

export async function fetchAgentConfig(agentId, locale) {
  const id = agentId || AGENT_ID;
  try {
    const url = `${API_BASE}/api/agent/config?agent=${encodeURIComponent(id)}&locale=${encodeURIComponent(locale)}`;
    const r = await fetch(url, { headers: { Accept: 'application/json' }, credentials: 'omit' });
    if (!r.ok) return null;
    const data = await r.json();
    if (!data || data.ok !== true || data.enabled !== true) return null;
    const chips = Array.isArray(data.chips)
      ? data.chips.filter((c) => c && c.id && typeof c.label === 'string' && c.label)
      : [];
    return {
      name: typeof data.name === 'string' ? data.name : '',
      greeting: typeof data.greeting === 'string' ? data.greeting : '',
      chips,
    };
  } catch (_) {
    return null;
  }
}

// Returns { ok:true, known, answer } or { ok:false, rateLimited? }.
export async function askAgent({ agentId, locale, question, chipId, history }) {
  const id = agentId || AGENT_ID;
  const payload = { agent: id, locale };
  if (question !== undefined && question !== null) payload.question = question;
  if (chipId !== undefined && chipId !== null) payload.chipId = chipId;
  if (Array.isArray(history) && history.length) payload.history = history;
  let r;
  try {
    r = await fetch(`${API_BASE}/api/agent/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'omit',
      body: JSON.stringify(payload),
    });
  } catch (_) {
    return { ok: false };
  }
  if (r.status === 429) return { ok: false, rateLimited: true };
  let data = null;
  try { data = await r.json(); } catch (_) { data = null; }
  if (!r.ok || !data || data.ok !== true) return { ok: false, errorKind: data && data.errorKind };
  return {
    ok: true,
    known: data.known === true,
    answer: typeof data.answer === 'string' ? data.answer : '',
  };
}
