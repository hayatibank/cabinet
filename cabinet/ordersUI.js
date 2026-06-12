/* /webapp/cabinet/ordersUI.js v1.0.0 */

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
  }
];

function t(key, fallback) {
  return window.i18n?.t?.(key) || fallback;
}

export function renderOrders() {
  const container = document.getElementById('ordersSection');
  if (!container) return;

  const statusBadge = (status) => {
    const map = {
      paid: { cls: 'order-status-paid', key: 'orders.status.paid' },
      pending: { cls: 'order-status-pending', key: 'orders.status.pending' },
      failed: { cls: 'order-status-failed', key: 'orders.status.failed' },
      refunded: { cls: 'order-status-refunded', key: 'orders.status.refunded' },
      cancelled: { cls: 'order-status-cancelled', key: 'orders.status.cancelled' }
    };
    const entry = map[status] || map.pending;
    return `<span class="order-status ${entry.cls}" data-i18n="${entry.key}">${t(entry.key, status)}</span>`;
  };

  const card = (order) => `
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

  if (STUB_ORDERS.length === 0) {
    container.innerHTML = `
      <h3 class="section-heading" data-i18n="orders.title">${t('orders.title', '📦 Orders')}</h3>
      <div class="order-empty">
        <p data-i18n="orders.empty">${t('orders.empty', 'No orders yet')}</p>
        <p class="order-empty-hint" data-i18n="orders.emptyHint">${t('orders.emptyHint', 'Your purchase history will appear here')}</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <h3 class="section-heading" data-i18n="orders.title">${t('orders.title', '📦 Orders')}</h3>
    <div class="order-list">${STUB_ORDERS.map(card).join('')}</div>
  `;
}
