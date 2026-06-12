/* /webapp/cabinet/ordersUI.js v1.1.0 */

const STUB_ORDERS = [
  {
    orderId: 'ORD-20260601-001',
    productId: 'finreport-db-setup',
    nameKey: 'orders.product.finreport-db-setup',
    nameFallback: 'FinReport DB Setup',
    amount: '19 990 ₽',
    status: 'paid',
    createdAt: '2026-06-01 14:23',
    paymentMethod: 'YooKassa'
  },
  {
    orderId: 'ORD-20260515-002',
    productId: 'finreport-platform',
    nameKey: 'orders.product.finreport-platform',
    nameFallback: 'FinReport Platform',
    amount: '199 ₽',
    status: 'paid',
    createdAt: '2026-05-15 09:10',
    paymentMethod: 'YooKassa'
  },
  {
    orderId: 'ORD-20260515-003',
    productId: 'hayati-money',
    nameKey: 'orders.product.hayati-money',
    nameFallback: 'Hayati Money',
    amount: '299 ₽',
    status: 'refunded',
    createdAt: '2026-05-15 09:12',
    paymentMethod: 'YooKassa'
  },
  {
    orderId: 'ORD-20260510-004',
    productId: 'finreport-db-setup',
    nameKey: 'orders.product.finreport-db-setup',
    nameFallback: 'FinReport DB Setup',
    amount: '19 990 ₽',
    status: 'cancelled',
    createdAt: '2026-05-10 11:00',
    paymentMethod: 'YooKassa'
  },
  {
    orderId: 'ORD-20260420-005',
    productId: 'hayati-money',
    nameKey: 'orders.product.hayati-money',
    nameFallback: 'Hayati Money',
    amount: '299 ₽',
    status: 'paid',
    createdAt: '2026-04-20 08:30',
    paymentMethod: 'YooKassa'
  }
];

const ORDER_TABS = [
  { key: 'all', i18n: 'orders.tab.all', label: 'All' },
  { key: 'paid', i18n: 'orders.tab.paid', label: 'Paid' },
  { key: 'refunded', i18n: 'orders.tab.refunded', label: 'Refunded' },
  { key: 'cancelled', i18n: 'orders.tab.cancelled', label: 'Cancelled' },
  { key: 'pending', i18n: 'orders.tab.pending', label: 'Pending' },
  { key: 'failed', i18n: 'orders.tab.failed', label: 'Failed' }
];

let orderActiveTab = 'all';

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

function card(order) {
  return `
    <div class="order-card" data-order-id="${order.orderId}">
      <div class="order-card-header">
        <span class="order-name">${t(order.nameKey, order.nameFallback)}</span>
        ${statusBadge(order.status)}
      </div>
      <div class="order-card-body">
        <div class="order-row">
          <span class="order-label" data-i18n="orders.id">${t('orders.id', 'Order')}</span>
          <span class="order-value order-mono">${order.orderId}</span>
        </div>
        <div class="order-row">
          <span class="order-label" data-i18n="orders.amount">${t('orders.amount', 'Amount')}</span>
          <span class="order-value">${order.amount}</span>
        </div>
        <div class="order-row">
          <span class="order-label" data-i18n="orders.date">${t('orders.date', 'Date')}</span>
          <span class="order-value">${order.createdAt}</span>
        </div>
        <div class="order-row">
          <span class="order-label" data-i18n="orders.method">${t('orders.method', 'Payment method')}</span>
          <span class="order-value">${order.paymentMethod}</span>
        </div>
      </div>
    </div>
  `;
}

function filteredOrders(tab) {
  return tab === 'all' ? STUB_ORDERS : STUB_ORDERS.filter(o => o.status === tab);
}

function renderOrderList() {
  const list = document.getElementById('orderList');
  if (!list) return;

  const items = filteredOrders(orderActiveTab);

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

export function renderOrders() {
  const container = document.getElementById('ordersSection');
  if (!container) return;

  container.innerHTML = `
    <h3 class="section-heading" data-i18n="orders.title">${t('orders.title', '📦 Orders')}</h3>
    <div class="section-tabs">
      ${ORDER_TABS.map(({ key, i18n: i18nKey, label }) => `
        <button class="order-tab section-tab ${key === orderActiveTab ? 'active' : ''}" data-tab="${key}">
          ${t(i18nKey, label)}
        </button>
      `).join('')}
    </div>
    <div class="section-scroll" id="orderList">
      <div class="order-grid">${filteredOrders(orderActiveTab).map(card).join('')}</div>
    </div>
  `;

  container.querySelectorAll('.order-tab').forEach(el => {
    el.addEventListener('click', () => setOrderTab(el.dataset.tab));
  });
}
