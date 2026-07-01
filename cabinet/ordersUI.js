/* /webapp/cabinet/ordersUI.js v2.1.0 */

import { API_URL } from '../js/config.js';
import { getSession } from '../js/session.js';

const ORDER_TABS = [
  { key: 'active', i18n: 'orders.tab.active', label: 'Active', filter: (o) => o.status === 'paid' },
  { key: 'inactive', i18n: 'orders.tab.inactive', label: 'Inactive', filter: (o) => ['refunded', 'cancelled', 'pending', 'failed'].includes(o.status) }
];

let orderActiveTab = 'active';
let cachedOrders = [];

function t(key, fallback) {
  return window.i18n?.t?.(key) || fallback;
}

const STATUS_MAP = {
  paid: { cls: 'order-status-paid', key: 'orders.status.paid' },
  pending: { cls: 'order-status-pending', key: 'orders.status.pending' },
  failed: { cls: 'order-status-failed', key: 'orders.status.failed' },
  refunded: { cls: 'order-status-refunded', key: 'orders.status.refunded' },
  cancelled: { cls: 'order-status-cancelled', key: 'orders.status.cancelled' }
};

function statusBadge(status) {
  const entry = STATUS_MAP[status] || STATUS_MAP.pending;
  return `<span class="order-status ${entry.cls}" data-i18n="${entry.key}">${t(entry.key, status)}</span>`;
}

function formatDate(ts) {
  if (!ts) return '-';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString('ru-RU', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function formatAmount(amount) {
  if (amount == null) return '-';
  return Number(amount).toLocaleString('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0 });
}

function card(order) {
  const nameKey = order.productId === 'report-db' ? 'orders.product.finreport-db-setup' : 'orders.product.' + order.productId;
  return `
    <div class="order-card" data-order-id="${order.orderId}">
      <div class="order-card-header">
        <span class="order-name">${t(nameKey, order.productTitle || order.productId)}</span>
        ${statusBadge(order.status)}
      </div>
      <div class="order-card-body">
        <div class="order-row">
          <span class="order-label" data-i18n="orders.id">${t('orders.id', 'Order')}</span>
          <span class="order-value order-mono">${order.orderId}</span>
        </div>
        <div class="order-row">
          <span class="order-label" data-i18n="orders.amount">${t('orders.amount', 'Amount')}</span>
          <span class="order-value">${formatAmount(order.paidAmount || order.amount)}</span>
        </div>
        <div class="order-row">
          <span class="order-label" data-i18n="orders.date">${t('orders.date', 'Date')}</span>
          <span class="order-value">${formatDate(order.createdAt || order.paidAt)}</span>
        </div>
        <div class="order-row">
          <span class="order-label" data-i18n="orders.method">${t('orders.method', 'Payment method')}</span>
          <span class="order-value">${order.paymentMethod || 'YooKassa'}</span>
        </div>
      </div>
    </div>
  `;
}

function currentTab() {
  return ORDER_TABS.find(t => t.key === orderActiveTab) || ORDER_TABS[0];
}

function filteredOrders() {
  return cachedOrders.filter(currentTab().filter);
}

function renderOrderList() {
  const list = document.getElementById('orderList');
  if (!list) return;

  const items = filteredOrders();

  if (items.length === 0) {
    list.innerHTML = `
      <div class="order-empty">
        <p data-i18n="orders.emptyTab">${t('orders.emptyTab', 'No orders in this status')}</p>
      </div>
    `;
    return;
  }

  list.innerHTML = `<div class="order-grid">${items.map(card).join('')}</div>`;
}

function setOrderTab(tab) {
  orderActiveTab = tab;
  document.querySelectorAll('.order-tab').forEach(el => {
    el.classList.toggle('active', el.dataset.tab === tab);
  });
  renderOrderList();
}

async function fetchOrders() {
  const session = getSession();
  const token = session?.authToken;
  if (!token) return [];

  try {
    const response = await fetch(`${API_URL}/api/me/orders`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) return [];
    const json = await response.json();
    return json.orders || [];
  } catch (err) {
    console.warn('Failed to fetch orders:', err);
    return [];
  }
}

export async function renderOrders() {
  const container = document.getElementById('ordersSection');
  if (!container) return;

  cachedOrders = await fetchOrders();

  container.innerHTML = `
    <h3 class="section-heading" data-i18n="orders.title">${t('orders.title', 'Orders')}</h3>
    <div class="section-tabs">
      ${ORDER_TABS.map(({ key, i18n: i18nKey, label }) => `
        <button class="order-tab section-tab ${key === orderActiveTab ? 'active' : ''}" data-tab="${key}">
          ${t(i18nKey, label)}
        </button>
      `).join('')}
    </div>
    <div class="section-scroll" id="orderList">
      ${filteredOrders().length > 0
        ? `<div class="order-grid">${filteredOrders().map(card).join('')}</div>`
        : `<div class="order-empty"><p data-i18n="orders.emptyTab">${t('orders.emptyTab', 'No orders in this status')}</p></div>`
      }
    </div>
  `;

  container.querySelectorAll('.order-tab').forEach(el => {
    el.addEventListener('click', () => setOrderTab(el.dataset.tab));
  });
}
