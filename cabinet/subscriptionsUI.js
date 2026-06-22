/* /webapp/cabinet/subscriptionsUI.js v1.1.0 */

const STUB_SUBSCRIPTIONS = [
  {
    productId: 'finreport-platform',
    nameKey: 'subscriptions.product.finreport-platform',
    price: '199 ₽/мес',
    status: 'active',
    startDate: '2026-05-01',
    endDate: '2026-06-01',
    autoRenew: true,
    serviceUrl: 'https://finst.hayatibank.ru/'
  },
  {
    productId: 'hayati-money',
    nameKey: 'subscriptions.product.hayati-money',
    price: '299 ₽/мес',
    status: 'active',
    startDate: '2026-04-20',
    endDate: '2026-05-20',
    autoRenew: true,
    serviceUrl: 'https://money.hayatibank.ru/'
  }
];

const SUB_STATUSES = ['active', 'expired'];

let subActiveTab = 'active';

function t(key, fallback) {
  return window.i18n?.t?.(key) || fallback;
}

function statusBadge(status) {
  if (status === 'active') return `<span class="sub-status sub-status-active" data-i18n="subscriptions.status.active">${t('subscriptions.status.active', 'Active')}</span>`;
  if (status === 'expired') return `<span class="sub-status sub-status-expired" data-i18n="subscriptions.status.expired">${t('subscriptions.status.expired', 'Expired')}</span>`;
  return `<span class="sub-status sub-status-pending" data-i18n="subscriptions.status.pending">${t('subscriptions.status.pending', 'Pending')}</span>`;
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
  const items = STUB_SUBSCRIPTIONS.filter(s => s.status === subActiveTab);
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

export function renderSubscriptions() {
  const container = document.getElementById('subscriptionsSection');
  if (!container) return;

  container.innerHTML = `
    <h3 class="section-heading" data-i18n="subscriptions.title">${t('subscriptions.title', '📋 Subscriptions')}</h3>
    <div class="section-tabs">
      ${SUB_STATUSES.map(s => `
        <button class="sub-tab section-tab ${s === subActiveTab ? 'active' : ''}" data-tab="${s}">
          ${s === 'active' ? t('subscriptions.active', 'Active') : t('subscriptions.expired', 'Expired')}
        </button>
      `).join('')}
    </div>
    <div class="section-scroll" id="subList">
      <div class="sub-grid">${STUB_SUBSCRIPTIONS.filter(s => s.status === subActiveTab).map(card).join('')}</div>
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
