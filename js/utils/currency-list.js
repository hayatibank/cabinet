// utils/currency-list.js — Shared currency-list module (canonical for all hayatibank.ru subdomains)
// Canonical copy lives in blank.hayatibank.ru/utils/, sync into each consumer's own utils/ before deploy.
// Usage:
//   import { getCurrencyList } from "../utils/currency-list.js";
//   const codes = await getCurrencyList(); // ["AED","CNY",...] sorted uppercase, or fallback
const CACHE_KEY = "hb_currency_list_v1";
const TTL_MS = 60 * 60 * 1000; // 1h
const RATES_API = "https://api.hayatibank.ru/api/money/exchange-rates";
const FALLBACK_CODES = ["RUB", "USD", "EUR", "AED", "GBP", "CNY"];

export async function getCurrencyList() {
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    if (cached && Array.isArray(cached.codes) && (Date.now() - cached.fetchedAtMs) < TTL_MS) {
      return cached.codes;
    }
  } catch (_e) { /* fall through to fetch */ }

  try {
    const response = await fetch(RATES_API, {
      credentials: "omit",
      signal: AbortSignal.timeout(8000)
    });
    const data = await response.json();
    const codes = Object.keys(data?.rates || {}).map((c) => c.toUpperCase()).sort();
    if (!codes.length) return FALLBACK_CODES.slice();
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ codes, fetchedAtMs: Date.now() }));
    } catch (_e) { /* sessionStorage full or unavailable - non-fatal, just skip caching */ }
    return codes;
  } catch (_e) {
    return FALLBACK_CODES.slice();
  }
}
