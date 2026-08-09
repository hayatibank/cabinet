// js/finstReportCurrency.js — cabinet financial-report currency (users/{uid}/preferences/finst)
// Reads/writes via /api/preferences (cabinet codebase). Two entry points:
//   1. Settings block: initFinstCurrencySettings() populates #finstCurrencySelect + warning modal on change
//   2. Forced prompt at individual-account entry: ensureReportCurrencyForAccount(account)
// Reuses the cabinet .modal shell (css/components/modal.css) for both modals.

import { API_URL, PREFERENCES_API_URL } from './config.js';
import { getSession } from './session.js';

const PREFS_STORAGE_KEY = 'hayati_prefs_v1';
const CURRENCIES_FS_PATH = 'referenceBooksCabinet/currencies/items';
const CURRENCIES_CACHE_KEY = 'hb_fiat_currencies_v1';
const CURRENCIES_TTL_MS = 60 * 60 * 1000; // 1h
const FALLBACK_CURRENCIES = [
  { code: 'AED', name: { ru: 'Дирхам ОАЭ', en: 'UAE Dirham' } },
  { code: 'CNY', name: { ru: 'Юань', en: 'Chinese Yuan' } },
  { code: 'EUR', name: { ru: 'Евро', en: 'Euro' } },
  { code: 'GBP', name: { ru: 'Фунт стерлингов', en: 'British Pound' } },
  { code: 'RUB', name: { ru: 'Рубль', en: 'Russian Ruble' } },
  { code: 'USD', name: { ru: 'Доллар США', en: 'US Dollar' } }
];

let finstCurrencyState = null;
let prompting = false;

export function getFinstCurrency() {
  return finstCurrencyState?.localCurrency || '';
}

function t(key) {
  return window.i18n?.t?.(key) || key;
}

function currentLang() {
  return window.i18n?.currentLang || 'ru';
}

function readGlobalCurrency() {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const ccy = String(parsed.currency || 'usd').toUpperCase();
    return ccy;
  } catch (_e) {
    return 'USD';
  }
}

function buildHeaders(authToken, includeJson = false) {
  const headers = {
    'ngrok-skip-browser-warning': 'true'
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

export async function fetchFinstPreferences() {
  try {
    const session = getSession();
    const response = await fetch(PREFERENCES_API_URL, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: buildHeaders(session?.authToken)
    });
    if (!response.ok) return null;
    const payload = await response.json().catch(() => null);
    if (!payload || payload.ok === false) return null;
    return payload.finst || null;
  } catch (_error) {
    return null;
  }
}

// Fiat-only currency reference, 1:1 with money.hayatibank.ru local-currency picker.
// Source: cabinet Firestore proxy POST /api/firestore/get on the PUBLIC
// referenceBooksCabinet/currencies/items collection — same docs as the money API
// endpoint, but NOT gated by a Money subscription. Documents: [{ id, code, type, status, name: { ru, en } }].
// Filtered to status === "active" && type !== "crypto" (mirrors money endpoint).
// RAW data (code + name map) is cached in sessionStorage;
// labels are localized at render time via currencyLabel() using currentLang().
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function currencyLabel(c) {
  const code = String(c?.code || '').toUpperCase();
  const lang = currentLang();
  const name = (c?.name && typeof c.name === 'object')
    ? (c.name[lang] || c.name.en || '')
    : (typeof c?.name === 'string' ? c.name : '');
  return `${code} — ${name || code}`;
}

async function fetchFiatCurrencies() {
  const cacheKey = CURRENCIES_CACHE_KEY;
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
    if (cached && Array.isArray(cached.items) && (Date.now() - cached.fetchedAtMs) < CURRENCIES_TTL_MS) {
      return cached.items;
    }
  } catch (_e) { /* fall through to fetch */ }

  try {
    const session = getSession();
    const response = await fetch(`${API_URL}/api/firestore/get`, {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
      headers: buildHeaders(session?.authToken, true),
      body: JSON.stringify({ path: CURRENCIES_FS_PATH, authToken: session?.authToken })
    });
    const payload = await response.json().catch(() => null);
    const raw = Array.isArray(payload?.documents) ? payload.documents : [];
    const items = raw
      .filter((c) => c && c.code && c.status === 'active' && c.type !== 'crypto')
      .map((c) => ({ code: String(c.code).toUpperCase(), name: c.name }))
      .sort((a, b) => a.code.localeCompare(b.code));
    if (!items.length) return FALLBACK_CURRENCIES.slice();
    try {
      sessionStorage.setItem(cacheKey, JSON.stringify({ items, fetchedAtMs: Date.now() }));
    } catch (_e) { /* sessionStorage full or unavailable - non-fatal, just skip caching */ }
    return items;
  } catch (_e) {
    return FALLBACK_CURRENCIES.slice();
  }
}

export async function saveFinstPreferences(finst) {
  try {
    const session = getSession();
    const response = await fetch(PREFERENCES_API_URL, {
      method: 'PUT',
      credentials: 'include',
      cache: 'no-store',
      headers: buildHeaders(session?.authToken, true),
      body: JSON.stringify({ finst })
    });
    return response.ok;
  } catch (_error) {
    return false;
  }
}

function guessCurrencyFromLocale() {
  try {
    const region = (navigator.language || 'en-US').split('-')[1] || '';
    const map = {
      US: 'USD', GB: 'GBP', EU: 'EUR', DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR',
      AE: 'AED', SA: 'SAR', QA: 'QAR', CN: 'CNY', TR: 'TRY', RU: 'RUB', UA: 'UAH',
      IN: 'INR', JP: 'JPY', CH: 'CHF', KZ: 'KZT', TH: 'THB', SG: 'SGD', MY: 'MYR',
      ID: 'IDR', PH: 'PHP', KR: 'KRW', BR: 'BRL', MX: 'MXN', CA: 'CAD', AU: 'AUD'
    };
    return map[region.toUpperCase()] || '';
  } catch (_e) {
    return '';
  }
}

function lockBodyScroll(lock) {
  document.body.style.overflow = lock ? 'hidden' : '';
}

// Forced prompt (no cancel path — one-time, low-friction choice). Reuses cabinet .modal shell.
export function showReportCurrencyPrompt({ lang, currentCurrency, currencies }) {
  return new Promise((resolve) => {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal';
    backdrop.id = 'finstCurrencyPrompt';
    backdrop.innerHTML = `
      <div class="modal-overlay"></div>
      <div class="modal-content finst-prompt">
        <div class="modal-header">
          <h3>${t('finst.currency.promptTitle')}</h3>
        </div>
        <div class="modal-body">
          <div class="setting-group">
            <select id="finstCurrencySelectPrompt" class="setting-select">
              <option value="" disabled selected hidden></option>
              ${(currencies || []).map((c) => `<option value="${escapeHtml(c.code)}">${escapeHtml(currencyLabel(c))}</option>`).join('')}
            </select>
          </div>
          <div class="btn-center">
            <button type="button" class="btn btn-primary" id="finstCurrencySavePrompt">${t('finst.currency.save')}</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    lockBodyScroll(true);

    const select = backdrop.querySelector('#finstCurrencySelectPrompt');
    const codes = (currencies || []).map((c) => c.code);
    const preselect = (currentCurrency && codes.includes(currentCurrency))
      ? currentCurrency
      : guessCurrencyFromLocale();
    if (preselect && codes.includes(preselect)) {
      select.value = preselect;
    } else if (codes && codes.length) {
      select.value = codes[0];
    }

    const close = () => {
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
      lockBodyScroll(false);
    };
    const onSave = () => {
      const value = select.value;
      if (!value) return;
      close();
      resolve(value);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') e.stopPropagation();
      if (e.key === 'Enter' && document.activeElement === select) onSave();
    };
    backdrop.querySelector('#finstCurrencySavePrompt').addEventListener('click', onSave);
    document.addEventListener('keydown', onKey);
    select.focus();
  });
}

// Warning modal shown on EVERY currency change — no silent updates. Text mirrors the spec.
export function showChangeCurrencyWarning({ from, to }) {
  return new Promise((resolve) => {
    const body = t('settings.finst.changeBody')
      .replace('{from}', from || '—')
      .replace('{to}', to || '');

    const backdrop = document.createElement('div');
    backdrop.className = 'modal';
    backdrop.id = 'finstChangeCurrencyModal';
    backdrop.innerHTML = `
      <div class="modal-overlay" data-finst-warn-overlay></div>
      <div class="modal-content">
        <div class="modal-header">
          <h3>${t('settings.finst.changeTitle')}</h3>
          <button type="button" class="btn-close" data-finst-warn-close>×</button>
        </div>
        <div class="modal-body">
          <p class="setting-description">${body}</p>
          <div class="btn-group btn-group-stretch">
            <button type="button" class="btn btn-secondary" data-finst-warn-cancel>${t('settings.finst.cancel')}</button>
            <button type="button" class="btn btn-primary" data-finst-warn-confirm>${t('settings.finst.confirmChange')}</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    lockBodyScroll(true);

    const close = (result) => {
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
      lockBodyScroll(false);
      resolve(result);
    };
    backdrop.querySelector('[data-finst-warn-confirm]').addEventListener('click', () => close(true));
    backdrop.querySelector('[data-finst-warn-cancel]').addEventListener('click', () => close(false));
    backdrop.querySelector('[data-finst-warn-close]').addEventListener('click', () => close(false));
    backdrop.querySelector('[data-finst-warn-overlay]').addEventListener('click', () => close(false));
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close(false);
      }
    };
    document.addEventListener('keydown', onKey);
  });
}

// Forced prompt at individual-account entry. No-op for non-individual accounts.
export async function ensureReportCurrencyForAccount(account) {
  if (!account || account.type !== 'individual') return;
  if (prompting) return;
  if (finstCurrencyState) return;

  prompting = true;
  try {
    const finst = await fetchFinstPreferences();
    if (finst && finst.localCurrency) {
      finstCurrencyState = finst;
      return;
    }

    const currencies = await fetchFiatCurrencies();
    const selected = await showReportCurrencyPrompt({
      lang: currentLang(),
      currentCurrency: readGlobalCurrency(),
      currencies
    });
    if (selected) {
      const saved = await saveFinstPreferences({
        useLocalCurrency: true,
        localCurrency: selected,
        updatedAtMs: Date.now()
      });
      if (saved) {
        finstCurrencyState = { useLocalCurrency: true, localCurrency: selected };
      }
    }
  } finally {
    prompting = false;
  }
}

// Settings block: populate select on load, bind Change button → warning modal → PUT → refresh.
export async function initFinstCurrencySettings() {
  const select = document.getElementById('finstCurrencySelect');
  const changeBtn = document.getElementById('finstCurrencyChangeBtn');
  if (!select || !changeBtn) return;

  await populateFinstCurrencySelect(select);

  changeBtn.addEventListener('click', async () => {
    const from = select.dataset.current || '';
    const to = select.value;
    if (!to || to === from) return;

    const confirmed = await showChangeCurrencyWarning({ from, to });
    if (!confirmed) return;

    const saved = await saveFinstPreferences({
      useLocalCurrency: true,
      localCurrency: to,
      updatedAtMs: Date.now()
    });
    if (saved) {
      select.dataset.current = to;
      finstCurrencyState = { useLocalCurrency: true, localCurrency: to };
    } else {
      select.value = from || '';
    }
  });
}

async function populateFinstCurrencySelect(select) {
  const currencies = await fetchFiatCurrencies();
  const codes = currencies.map((c) => c.code);
  select.innerHTML = '';

  const notSet = document.createElement('option');
  notSet.value = '';
  notSet.textContent = t('settings.finst.notSet');
  select.appendChild(notSet);

  for (const item of currencies) {
    const opt = document.createElement('option');
    opt.value = item.code;
    opt.textContent = currencyLabel(item);
    select.appendChild(opt);
  }

  const finst = await fetchFinstPreferences();
  const current = finst?.localCurrency || '';
  if (current && codes.includes(current)) {
    select.value = current;
  } else {
    select.value = '';
  }
  select.dataset.current = select.value;
}

// Auto-init the settings block when the module is loaded as a page script.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => { initFinstCurrencySettings(); });
} else {
  initFinstCurrencySettings();
}

// Re-populate the settings currency select when the UI language changes or i18n
// becomes ready (boot-time populate may run before i18n initializes), so option
// labels ("EUR — Euro" / "EUR — Евро") follow the active language.
function refreshFinstCurrencySelect() {
  const select = document.getElementById('finstCurrencySelect');
  if (select) populateFinstCurrencySelect(select);
}
window.addEventListener('languageChanged', refreshFinstCurrencySelect);
window.addEventListener('i18nReady', refreshFinstCurrencySelect);
