/* /webapp/cabinet/accountsUI.js v2.4.0 */
// CHANGELOG v2.4.0:
// - ADDED: Check availability before showing Create Account button
// - Button hidden if all account types are unavailable
// CHANGELOG v2.3.1:
// - FIXED: Syntax error - removed extra closing braces on lines 89-90
// CHANGELOG v2.3.0:
// - ADDED: Graceful degradation - show cabinet even if accounts fail to load
// - ADDED: Retry button on error
// - IMPROVED: Error message UX
// CHANGELOG v2.2.2:
// - REMOVED: waitForI18n() - no longer needed
// - ASSUMED: i18n is always ready (guaranteed by app.js)

import { getUserAccounts, deleteAccount } from './accounts.js';
import { showCreateAccountForm } from './createAccount.js';
import { CACHE_BUST } from '../js/config.js';

function setCabinetScreenMode(mode) {
  const cabinetScreen = document.getElementById('cabinetScreen');
  if (!cabinetScreen) return;
  cabinetScreen.classList.remove('cabinet-screen-picker', 'cabinet-screen-in-account');
  cabinetScreen.classList.add(mode === 'in-account' ? 'cabinet-screen-in-account' : 'cabinet-screen-picker');
}

/**
 * Render accounts list in cabinet
 */
export async function renderAccountsList() {
  const t = window.i18n.t.bind(window.i18n);
  const container = document.querySelector('.cabinet-content');
  setCabinetScreenMode('picker');

  if (!container) {
    console.error('Cabinet content container not found');
    return;
  }

  try {
    // console.log('Loading accounts...');

    const accounts = await getUserAccounts();

    if (accounts.length === 0) {
      container.innerHTML = `
        <div class="no-accounts">
          <p data-i18n="cabinet.noAccounts">${t('cabinet.noAccounts')}</p>
          <p class="subtitle" data-i18n="cabinet.noAccountsSubtitle">${t('cabinet.noAccountsSubtitle')}</p>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="accounts-list">
          ${accounts.map(acc => renderAccountCard(acc)).join('')}
        </div>
      `;

      attachAccountListeners();
    }

    // console.log(`Rendered ${accounts.length} accounts`);

  } catch (err) {
    console.error('Error rendering accounts:', err);

    // Graceful degradation: show error message but keep cabinet functional
    const container = document.querySelector('.cabinet-content');

    if (container) {
      container.innerHTML = `
        <div class="accounts-error">
          <p data-i18n="cabinet.errorLoadingAccounts">${t('cabinet.errorLoadingAccounts')}</p>
          <button onclick="location.reload()" class="btn btn-secondary" data-i18n="common.retry">
            ${t('common.retry', 'Retry')}
          </button>
        </div>
      `;
    }
  }
}

/**
 * Render a single account card
 * @param {Object} account - Account data
 * @returns {string} HTML string
 */
function renderAccountCard(account) {
  const t = window.i18n.t.bind(window.i18n);
  const accountType = account.accountType || 'unknown';
  const displayName = account.displayName || account.name || account.nickName || t('cabinet.account.unnamed');
  const currency = account.currency || 'USD';
  const balance = account.balance != null ? Number(account.balance).toLocaleString() : '...';

  const typeLabels = {
    individual: t('cabinet.accountType.individual', 'Individual'),
    business: t('cabinet.accountType.business', 'Business'),
    government: t('cabinet.accountType.government', 'Government'),
  };

  const typeIcon = {
    individual: '👤',
    business: '🏢',
    government: '🏛️',
  };

  const typeLabel = typeLabels[accountType] || accountType;
  const icon = typeIcon[accountType] || '📁';

  return `
    <div class="account-card" data-account-id="${account.id || account.accountId}" data-account-type="${accountType}">
      <div class="account-card-header">
        <span class="account-icon">${icon}</span>
        <div class="account-info">
          <span class="account-type">${typeLabel}</span>
          <h3>${displayName}</h3>
        </div>
      </div>
      <div class="account-card-body">
        <div class="account-balance">
          <span class="balance-amount">${currency} ${balance}</span>
        </div>
      </div>
      <div class="account-card-actions">
        <button class="btn btn-primary btn-enter-account" data-account-id="${account.id || account.accountId}">
          <span data-i18n="cabinet.enterAccount">${t('cabinet.enterAccount')}</span>
        </button>
        <button class="btn btn-ghost btn-edit-account" data-account-id="${account.id || account.accountId}">
          ✏️
        </button>
        <button class="btn btn-ghost btn-danger btn-delete-account" data-account-id="${account.id || account.accountId}">
          🗑️
        </button>
      </div>
    </div>
  `;
}

/**
 * Attach event listeners to account cards
 */
function attachAccountListeners() {
  document.querySelectorAll('.btn-enter-account').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const accountId = e.currentTarget.dataset.accountId;
      handleEnterAccount(accountId, e.currentTarget);
    });
  });

  document.querySelectorAll('.btn-edit-account').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const accountId = e.currentTarget.dataset.accountId;
      handleEditAccount(accountId);
    });
  });

  document.querySelectorAll('.btn-delete-account').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const accountId = e.currentTarget.dataset.accountId;
      handleDeleteAccount(accountId);
    });
  });
}

function handleEditAccount(accountId) {
  const t = window.i18n.t.bind(window.i18n);
  alert(t('cabinet.account.editPlaceholder'));
}

async function handleDeleteAccount(accountId) {
  const t = window.i18n.t.bind(window.i18n);
  
  try {
    const confirmed = confirm(t('cabinet.account.deleteConfirm'));
    if (!confirmed) return;
    
    // console.log(`Deleting account: ${accountId}`);
    await deleteAccount(accountId);
    alert(t('cabinet.accountDeleted'));
    await renderAccountsList();
  } catch (err) {
    console.error('Error deleting account:', err);
    alert(t('cabinet.createAccount.error'));
  }
}

function handleEnterAccount(accountId, buttonEl) {
  if (buttonEl?.classList.contains('loading')) return;

  if (buttonEl) {
    buttonEl.disabled = true;
    buttonEl.classList.add('loading');
    buttonEl.setAttribute('aria-busy', 'true');
  }

  // console.log(`[accounts] entering account: ${accountId}`);

  import('../accountDashboard/accountNavigation.js').then(module => {
    module.showAccountDashboard(accountId);
  }).catch(err => {
    if (buttonEl) {
      buttonEl.disabled = false;
      buttonEl.classList.remove('loading');
      buttonEl.setAttribute('aria-busy', 'false');
    }
    const t = window.i18n.t.bind(window.i18n);
    console.error('[accounts] error loading account navigation:', err);
    alert(t('cabinet.errorLoadingAccounts'));
  });
}

export async function showCreateAccountButton() {
  const t = window.i18n.t.bind(window.i18n);
  const actionsContainer = document.querySelector('.cabinet-actions');
  
  if (!actionsContainer || actionsContainer.querySelector('.btn-create-account')) {
    return;
  }
  
  let canCreateAnything = false;
  try {
    const { checkAccountAvailability } = await import('./accounts.js');
    const availability = await checkAccountAvailability();
    
    canCreateAnything = 
      availability.individual.canCreate ||
      availability.business.canCreate ||
      availability.government.canCreate;
    
    // console.log('Account creation availability:', canCreateAnything);
  } catch (err) {
    console.error('Failed to check availability:', err);
    canCreateAnything = true;
  }
  
  if (canCreateAnything) {
    actionsContainer.innerHTML = `
      <button class="btn btn-primary btn-create-account">
        <span data-i18n="cabinet.createAccount">${t('cabinet.createAccount')}</span>
      </button>
      <button onclick="showProfileMenu()" class="btn btn-ghost">
        <span data-i18n="cabinet.settings">${t('cabinet.settings')}</span>
      </button>
      <button onclick="logout()" class="btn btn-ghost">
        <span data-i18n="auth.logout.button">${t('auth.logout.button')}</span>
      </button>
    `;
    
    const createBtn = actionsContainer.querySelector('.btn-create-account');
    if (createBtn) {
      createBtn.onclick = showCreateAccountForm;
    }
  } else {
    actionsContainer.innerHTML = `
      <button onclick="showProfileMenu()" class="btn btn-ghost">
        <span data-i18n="cabinet.settings">${t('cabinet.settings')}</span>
      </button>
      <button onclick="logout()" class="btn btn-ghost">
        <span data-i18n="auth.logout.button">${t('auth.logout.button')}</span>
      </button>
    `;
    
    // console.log('Create account button hidden (no available types)');
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('cabinetReady', async (event) => {
    // console.log('Cabinet ready:', event.detail);
    showCreateAccountButton();
    const navigation = await import(`../accountDashboard/accountNavigation.js?v=${CACHE_BUST}`);
    const restored = await navigation.restoreActiveAccountView();
    if (!restored) {
      await renderAccountsList();
    }

    try {
      const { renderSubscriptions } = await import(`./subscriptionsUI.js?v=${CACHE_BUST}`);
      await renderSubscriptions();
    } catch (err) {
      console.warn('Failed to render subscriptions:', err);
    }

    try {
      const { renderOrders } = await import(`./ordersUI.js?v=${CACHE_BUST}`);
      await renderOrders();
    } catch (err) {
      console.warn('Failed to render orders:', err);
    }
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('languageChanged', async () => {
    const cabinetScreen = document.getElementById('cabinetScreen');
    if (!cabinetScreen || cabinetScreen.classList.contains('hidden')) return;

    if (document.querySelector('.create-account-form')) {
      await showCreateAccountForm();
      return;
    }

    await showCreateAccountButton();
    if (window.currentAccountId) {
      const navigation = await import(`../accountDashboard/accountNavigation.js?v=${CACHE_BUST}`);
      const restored = await navigation.restoreActiveAccountView();
      if (restored) return;
    }
    await renderAccountsList();

    try {
      const { renderSubscriptions } = await import(`./subscriptionsUI.js?v=${CACHE_BUST}`);
      await renderSubscriptions();
    } catch (err) {
      console.warn('Failed to re-render subscriptions:', err);
    }

    try {
      const { renderOrders } = await import(`./ordersUI.js?v=${CACHE_BUST}`);
      await renderOrders();
    } catch (err) {
      console.warn('Failed to re-render orders:', err);
    }
  });
}
