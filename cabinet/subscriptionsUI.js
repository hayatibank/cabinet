/* /webapp/cabinet/subscriptionsUI.js v1.0.0 */

const STUB_SUBSCRIPTIONS = [
  {
    productId: 'finreport-platform',
    nameKey: 'subscriptions.product.finreport-platform',
    nameFallback: 'FinReport Platform',
    price: '199 ₽/мес',
    status: 'active',
    startDate: '2026-05-01',
    endDate: '2026-06-01',
    autoRenew: true
  },
  {
    productId: 'hayati-money',
    nameKey: 'subscriptions.product.hayati-money',
    nameFallback: 'Hayati Money',
    price: '299 ₽/мес',
    status: 'expired',
    startDate: '2026-03-15',
    endDate: '2026-04-15',
    autoRenew: false
  }
];

function t(key, fallback) {
  return window.i18n?.t?.(key) || fallback;
}

export function renderSubscriptions() {
  const container = document.getElementById('subscriptionsSection');
  if (!container) return;

  const active = STUB_SUBSCRIPTIONS.filter(s => s.status === 'active');
  const expired = STUB_SUBSCRIPTIONS.filter(s => s.status === 'expired');

  const statusBadge = (status) => {
    if (status === 'active') return `<span class="sub-status sub-status-active" data-i18n="subscriptions.status.active">${t('subscriptions.status.active', 'Active')}</span>`;
    if (status === 'expired') return `<span class="sub-status sub-status-expired" data-i18n="subscriptions.status.expired">${t('subscriptions.status.expired', 'Expired')}</span>`;
    return `<span class="sub-status sub-status-pending" data-i18n="subscriptions.status.pending">${t('subscriptions.status.pending', 'Pending')}</span>`;
  };

  const card = (sub) => `
    <div class="sub-card" data-product-id="${sub.productId}">
      <div class="sub-card-header">
        <span class="sub-name">${t(sub.nameKey, sub.nameFallback)}</span>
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

  container.innerHTML = `
    <h3 class="section-heading" data-i18n="subscriptions.title">${t('subscriptions.title', '📋 Subscriptions')}</h3>
    ${active.length > 0 ? `
      <div class="sub-group">
        <h4 class="sub-group-title" data-i18n="subscriptions.active">${t('subscriptions.active', 'Active')}</h4>
        <div class="sub-list">${active.map(card).join('')}</div>
      </div>
    ` : ''}
    ${expired.length > 0 ? `
      <div class="sub-group">
        <h4 class="sub-group-title" data-i18n="subscriptions.expired">${t('subscriptions.expired', 'Expired')}</h4>
        <div class="sub-list">${expired.map(card).join('')}</div>
      </div>
    ` : ''}
    ${active.length === 0 && expired.length === 0 ? `
      <div class="sub-empty">
        <p data-i18n="subscriptions.empty">${t('subscriptions.empty', 'No subscriptions')}</p>
        <p class="sub-empty-hint" data-i18n="subscriptions.emptyHint">${t('subscriptions.emptyHint', 'Subscribe to a service on the Pricing page')}</p>
      </div>
    ` : ''}
  `;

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
