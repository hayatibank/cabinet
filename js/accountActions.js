/* /webapp/js/accountActions.js v1.1.0 */
// Purpose: account actions (logout, delete account) for cabinet runtime.

import { getAuth, EmailAuthProvider, reauthenticateWithCredential } from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js';
import { clearSession, getSession, getCurrentChatId } from './session.js';
import { showAuthScreen, showLoadingScreen, showScreen } from './ui.js';
import { deleteUserAccount, deleteTelegramSession } from './api.js';

const LOGOUT_API_URL = 'https://api.hayatibank.ru/api/logout';

export async function logout() {
  try {
    const chatId = getCurrentChatId();
    const session = getSession(chatId);

    clearSession(chatId);

    const auth = getAuth();
    await auth.signOut();

    try {
      await fetch(LOGOUT_API_URL, {
        method: 'POST',
        credentials: 'include'
      });
    } catch (err) {
      console.warn('[logout] Server session clear failed:', err?.message || err);
    }

    if (session && session.uid && chatId) {
      try {
        await deleteTelegramSession(chatId, session.uid, session.authToken);
      } catch (err) {
        console.warn('[logout] Failed to delete telegram session:', err?.message || err);
      }
    }

    showAuthScreen('login');
  } catch (err) {
    console.error('[logout] Error:', err);
    clearSession(getCurrentChatId());
    location.reload();
  }
}

function t(key, fallback = '') {
  try {
    return window.i18n.t(key);
  } catch (_e) {
    return fallback;
  }
}

// Password prompt modal (returns the password or null).
function promptDeletePassword() {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;';
    const box = document.createElement('div');
    box.style.cssText = 'width:min(380px,100%);background:#1b211c;color:#edf2f0;border:1px solid #6f7d72;border-radius:12px;padding:18px;font-family:inherit;box-shadow:0 12px 40px rgba(0,0,0,.45);';
    const title = document.createElement('div');
    title.textContent = t('auth.delete.password.title', 'Confirm your password');
    title.style.cssText = 'font-size:16px;font-weight:600;margin-bottom:8px;';
    const hint = document.createElement('div');
    hint.textContent = t('auth.delete.password.hint', 'Enter your password to confirm account deletion.');
    hint.style.cssText = 'font-size:13px;opacity:.85;margin-bottom:10px;';
    const input = document.createElement('input');
    input.type = 'password';
    input.autocomplete = 'current-password';
    input.id = 'deleteAccountPasswordInput';
    input.setAttribute('aria-label', t('auth.delete.password.label', 'Password'));
    input.placeholder = t('auth.delete.password.placeholder', 'Password');
    input.style.cssText = 'width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #6f7d72;background:#111611;color:#edf2f0;font-size:14px;margin-bottom:12px;';
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;';
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.textContent = t('auth.delete.password.cancel', 'Cancel');
    cancelBtn.style.cssText = 'padding:8px 14px;border-radius:8px;border:1px solid #6f7d72;background:transparent;color:#edf2f0;cursor:pointer;';
    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.textContent = t('auth.delete.password.confirm', 'Delete account');
    okBtn.style.cssText = 'padding:8px 14px;border-radius:8px;border:1px solid #b3453f;background:#7a2622;color:#fff;cursor:pointer;';
    row.appendChild(cancelBtn);
    row.appendChild(okBtn);
    box.appendChild(title);
    box.appendChild(hint);
    box.appendChild(input);
    box.appendChild(row);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      document.removeEventListener('keydown', onKey);
      overlay.remove();
      resolve(value);
    };
    const onKey = (ev) => {
      if (ev.key === 'Escape') finish(null);
      if (ev.key === 'Enter') finish(input.value || null);
    };
    cancelBtn.addEventListener('click', () => finish(null));
    okBtn.addEventListener('click', () => finish(input.value || null));
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) finish(null);
    });
    document.addEventListener('keydown', onKey);
    setTimeout(() => input.focus(), 30);
  });
}

function deleteErrorMessage(result) {
  if (!result) return t('auth.error.deleteFailed');
  if (result.status === 401 && result.code === 'REAUTH_REQUIRED') {
    return t('auth.delete.error.reauthRequired');
  }
  if (result.status === 409) {
    if (result.code === 'ADMIN_ROLE') return t('auth.delete.error.blockedAdmin');
    if (result.code === 'SHARED_ACCOUNT_OWNER') return t('auth.delete.error.blockedShared');
    if (result.code === 'NON_ZERO_BALANCE') return t('auth.delete.error.blockedBalance');
  }
  if (result.status === 410 || result.code === 'ACCOUNT_DELETED') {
    return t('auth.delete.error.accountDeleted');
  }
  return t('auth.error.deleteFailed');
}

export async function deleteAccount() {
  try {
    const confirmed = confirm(
      `${t('auth.delete.confirm.title')}\n\n` +
      `${t('auth.delete.confirm.question')}\n\n` +
      `${t('auth.delete.confirm.warning')}\n` +
      `${t('auth.delete.confirm.point1')}\n` +
      `${t('auth.delete.confirm.point2')}\n` +
      `${t('auth.delete.confirm.point3')}\n\n` +
      `${t('auth.delete.confirm.continue')}`
    );

    if (!confirmed) return false;

    const chatId = getCurrentChatId();
    const session = getSession(chatId);
    if (!session) {
      alert(t('auth.error.noSession'));
      showAuthScreen('login');
      return false;
    }

    const password = await promptDeletePassword();
    if (!password) return false;

    // Fresh sign-in: server requires auth_time <= 5 minutes.
    const auth = getAuth();
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      alert(t('auth.error.noSession'));
      return false;
    }

    try {
      const credential = EmailAuthProvider.credential(currentUser.email, password);
      await reauthenticateWithCredential(currentUser, credential);
    } catch (reauthErr) {
      const code = String(reauthErr?.code || '');
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential' || code === 'auth/invalid-login-credentials') {
        alert(t('auth.delete.error.wrongPassword'));
      } else if (code === 'auth/too-many-requests') {
        alert(t('auth.delete.error.tooManyAttempts'));
      } else {
        alert(t('auth.error.deleteFailed'));
      }
      return false;
    }

    showLoadingScreen(t('auth.delete.loading'));
    const freshToken = await currentUser.getIdToken(true);
    const result = await deleteUserAccount(freshToken);

    if (!result.ok) {
      showScreen('cabinetScreen');
      alert(deleteErrorMessage(result));
      return false;
    }

    const { uid } = session;
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith('hayati_session_')) continue;
      const sessionStr = localStorage.getItem(key);
      if (!sessionStr) continue;
      try {
        const sess = JSON.parse(sessionStr);
        if (sess.uid === uid) keysToRemove.push(key);
      } catch (_e) {
        // ignore malformed session entry
      }
    }

    keysToRemove.forEach((key) => localStorage.removeItem(key));
    localStorage.removeItem('hayati_session');
    localStorage.removeItem('hayati_current_chat');

    try {
      await auth.signOut();
    } catch (_e) {
      // server user is already deleted
    }

    alert(t('auth.delete.success'));
    showAuthScreen('login');
    return true;
  } catch (err) {
    console.error('[deleteAccount] Error:', err);
    try {
      showScreen('cabinetScreen');
    } catch (_e) {
      // ignore restore errors
    }
    alert(t('auth.error.deleteFailed'));
    return false;
  }
}

window.logout = logout;
window.deleteAccount = deleteAccount;
