/* /webapp/cabinet/subscriptionsUI.js v1.2.1 */

import { API_URL, CACHE_BUST } from '../js/config.js';
import { getSession } from '../js/session.js';

const PRODUCT_INFO = {
  'report-platform': { price: '199 ₽/мес', serviceUrl: 'https://finst.hayatibank.ru/' },
  'money': { price: '299 ₽/мес', serviceUrl: 'https://money.hayatibank.ru/' },
  'report-platform-annual': { price: '1 990 ₽/год', serviceUrl: 'https://finst.hayatibank.ru/' },
  'money-annual': { price: '2 990 ₽/год', serviceUrl: 'https://money.hayatibank.ru/' }
};

const SUB_STATUSES = ['active', 'expired'];

let subActiveTab = 'active';
let cachedSubscriptions = [];

function t(key, fallback) {
  return window.i18n?.t?.(key) || fallback;
}

function statusBadge(status) {
  if (status === 'active') return `<span class="sub-status sub-status-active" data-i18n="subscriptions.status.active">${t('subscriptions.status.active', 'Active')}</span>`;
  if (status === 'expired') return `<span class="sub-status sub-status-expired" data-i18n="subscriptions.status.expired">${t('subscriptions.status.expired', 'Expired')}</span>`;
  return `<span class="sub-status sub-status-pending" data-i18n="subscriptions.status.pending">${t('subscriptions.status.pending', 'Pending')}</span>`;
}

function toSubStatus(sub) {
  if (!sub.active) return 'expired';
  if (sub.expiresAt && new Date(sub.expiresAt) < new Date()) return 'expired';
  return 'active';
}

function formatDate(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleDateString('ru-RU', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

function mapSub(productId, raw) {
  // productId = ключ сервиса; raw.productId = что реально купили (месяц или год)
  const info = PRODUCT_INFO[raw.productId] || PRODUCT_INFO[productId] || { price: '-', serviceUrl: 'https://hayatibank.ru/pricing' };
  return {
    productId,
    nameKey: `subscriptions.product.${productId}`,
    price: info.price,
    status: toSubStatus(raw),
    startDate: formatDate(raw.startedAt),
    endDate: formatDate(raw.expiresAt),
    autoRenew: !!raw.autoRenew,
    serviceUrl: info.serviceUrl
  };
}

function card(sub) {
  return `
    <div class="sub-card" data-product-id="${sub.productId}">
      <div class="sub-card-header">
        <span class="sub-name">${t(sub.nameKey)}</span>
        ${statusBadge(sub.status)}
      </div>
      <div class="sub-card-body">
        <div class="sub-row">
          <span class="sub-label" data-i18n="subscriptions.price">${t('subscriptions.price', 'Price')}</span>
          <span class="sub-value">${sub.price}</span>
        </div>
        <div class="sub-row">
          <span class="sub-label" data-i18n="subscriptions.period">${t('subscriptions.period', 'Period')}</span>
          <span class="sub-value">${sub.startDate} — ${sub.endDate}</span>
        </div>
        <div class="sub-row">
          <span class="sub-label" data-i18n="subscriptions.autoRenew">${t('subscriptions.autoRenew', 'Auto-renew')}</span>
          <span class="sub-value">${sub.autoRenew ? t('subscriptions.yes', 'Yes') : t('subscriptions.no', 'No')}</span>
        </div>
      </div>
      ${sub.status === 'active' ? `
        <div class="sub-card-actions">
          <a href="${sub.serviceUrl}" target="_blank" class="btn btn-primary btn-small sub-service-btn" data-product-id="${sub.productId}">
            <span data-i18n="subscriptions.goToService">${t('subscriptions.goToService', 'Go to service')}</span>
          </a>
          <button class="btn btn-secondary btn-small sub-cancel-btn" data-product-id="${sub.productId}">
            <span data-i18n="subscriptions.cancel">${t('subscriptions.cancel', 'Cancel')}</span>
          </button>
        </div>
      ` : `
        <div class="sub-card-actions">
          <button class="btn btn-primary btn-small sub-renew-btn" data-product-id="${sub.productId}">
            <span data-i18n="subscriptions.renew">${t('subscriptions.renew', 'Renew')}</span>
          </button>
        </div>
      `}
    </div>
  `;
}

function renderSubList() {
  const items = cachedSubscriptions.filter(s => s.status === subActiveTab);
  const list = document.getElementById('subList');
  if (!list) return;

  if (items.length === 0) {
    list.innerHTML = `
      <div class="sub-empty">
        <p data-i18n="subscriptions.empty">${t('subscriptions.empty', 'No subscriptions')}</p>
        <p class="sub-empty-hint" data-i18n="subscriptions.emptyHint">${t('subscriptions.emptyHint', 'Subscribe to a service on the Pricing page')}</p>
      </div>
    `;
    return;
  }

  list.innerHTML = `<div class="sub-grid">${items.map(card).join('')}</div>`;

  list.querySelectorAll('.sub-cancel-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      alert(t('subscriptions.cancelStub', 'Cancel subscription — feature in development'));
    });
  });

  list.querySelectorAll('.sub-renew-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      window.open('https://hayatibank.ru/pricing', '_blank');
    });
  });
}

function setSubTab(tab) {
  subActiveTab = tab;
  document.querySelectorAll('.sub-tab').forEach(el => {
    el.classList.toggle('active', el.dataset.tab === tab);
  });
  renderSubList();
}

async function fetchSubscriptions() {
  const session = getSession();
  const token = session?.authToken;
  if (!token) return [];

  try {
    const response = await fetch(`${API_URL}/api/me/subscription`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) return [];
    const json = await response.json();
    if (!json.ok || !json.subscription) return [];
    return Object.entries(json.subscription).map(([productId, raw]) => mapSub(productId, raw));
  } catch (err) {
    console.warn('Failed to fetch subscriptions:', err);
    return [];
  }
}

export async function renderSubscriptions() {
  const container = document.getElementById('subscriptionsSection');
  if (!container) return;

  cachedSubscriptions = await fetchSubscriptions();

  container.innerHTML = `
    <h3 class="section-heading" data-i18n="subscriptions.title">${t('subscriptions.title', 'Subscriptions')}</h3>
    <div class="section-tabs">
      ${SUB_STATUSES.map(s => `
        <button class="sub-tab section-tab ${s === subActiveTab ? 'active' : ''}" data-tab="${s}">
          ${s === 'active' ? t('subscriptions.active', 'Active') : t('subscriptions.expired', 'Expired')}
        </button>
      `).join('')}
    </div>
    <div class="section-scroll" id="subList">
      ${cachedSubscriptions.filter(s => s.status === subActiveTab).length > 0
        ? `<div class="sub-grid">${cachedSubscriptions.filter(s => s.status === subActiveTab).map(card).join('')}</div>`
        : `<div class="sub-empty"><p data-i18n="subscriptions.empty">${t('subscriptions.empty', 'No subscriptions')}</p></div>`
      }
    </div>
  `;

  container.querySelectorAll('.sub-tab').forEach(el => {
    el.addEventListener('click', () => setSubTab(el.dataset.tab));
  });

  container.querySelectorAll('.sub-cancel-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      alert(t('subscriptions.cancelStub', 'Cancel subscription — feature in development'));
    });
  });

  container.querySelectorAll('.sub-renew-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      window.open('https://hayatibank.ru/pricing', '_blank');
    });
  });
}
