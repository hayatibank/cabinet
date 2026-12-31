/* /webapp/app.js v3.4.1 */
// CHANGELOG v3.4.1:
// - FIXED: Removed alerts (silent session handling)
// - FIXED: Infinite reload loop prevention
// - All session management now silent (no user notifications)
// CHANGELOG v3.4.0:
// - ADDED: Session monitoring (checks every minute)
// - ADDED: Visibility monitor (checks when page becomes visible)
// - Auto-redirect to login when session expires
// CHANGELOG v3.3.0:
// - ADDED: Firebase duplicate init protection
// - ADDED: Clear stale auth state on startup (prevents multi-account conflicts)
// - ADDED: Graceful auth error handling (auto-cleanup IndexedDB)
// - FIXED: Session expired/conflict detection with auto-reload
// CHANGELOG v3.2.0:
// - FIXED: Removed experimentalForceLongPolling (causes offline issues)
// - Firestore now uses default WebSocket connection
// CHANGELOG v3.1.1:
// - ADDED: Try-catch fallback for getUserData() (Firestore offline handling)
// - Cabinet now shows even if Firestore is offline
// CHANGELOG v3.1.0:
// - ADDED: getUserData() to fetch full user data from Firestore
// - FIXED: showCabinet() now receives full userData (including hayatiId)
// - User data now loaded before cabinet display
// CHANGELOG v3.0.3:
// - FIXED: Explicit updatePage() call after i18n init with 50ms delay
// - ADDED: Wait for DOM to be fully ready before first translation update

// ==================== STEP 1: LOAD I18N FIRST ====================
import './js/i18n-manager.js?v=20261226b';
import './js/components/languageSwitcher.js?v=20261226b';
import './js/components/investTopbarControls.js?v=20261226b';

// ==================== STEP 2: FIREBASE IMPORTS ====================
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js';
import { getAuth, signInWithCustomToken } from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js';
import { initializeFirestore, CACHE_SIZE_UNLIMITED } from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js';

import { FIREBASE_CONFIG } from './js/config.js?v=20261226b';
import { getSession, saveSession, getCurrentChatId, listAllSessions } from './js/session.js?v=20261226b';
import { showLoadingScreen, showAuthScreen, showCabinet } from './js/ui.js?v=20261226b';
import { createBootLoader, boot } from './js/boot-loader.js?v=20261226b';
import { setupTokenInterceptor, setupPeriodicTokenCheck, setupBackgroundTokenRefresh, ensureFreshToken } from './js/tokenManager.js?v=20261226b';
import { getUserData } from './js/userService.js?v=20261226b';
import { setupSessionMonitor, setupVisibilityMonitor } from './js/sessionMonitor.js?v=20261226b';
import { setupPreferencesCloudSync, refreshPreferencesCloudSync } from './js/settings/preferencesCloudSync.js?v=20261226b';
import './js/accountActions.js?v=20261226b';
import './cabinet/accountsUI.js?v=20261226b';
import { claimHYC } from './HayatiCoin/hycService.js?v=20261226b';
import { syncAgentWidget } from './components/agent/AgentDock.js?v=w1a520ed0';

// Assistant orb (HB-AGENT-5): shown on the cabinet main screen only; public
// mode only (the widget never sends credentials or user data). Follows the
// cabinet language switch via the languageChanged event.
function syncCabinetAgentWidget() {
  try {
    const lang = window.i18n && typeof window.i18n.getCurrentLanguage === 'function' ? window.i18n.getCurrentLanguage() : 'ru';
    syncAgentWidget({ path: '/', locale: lang });
  } catch (_e) { /* the widget must never break the cabinet */ }
}
window.addEventListener('languageChanged', syncCabinetAgentWidget);
const ME_API_URL = 'https://api.hayatibank.ru/api/me';
const B24_WIDGET_STATE_KEY = 'cabinetB24WidgetHidden';
const B24_TOGGLE_DELAY_MS = 115000;
let isB24WidgetHidden = localStorage.getItem(B24_WIDGET_STATE_KEY) === '1';
let b24ToggleTimer = null;

function b24Ui(key, fallback) {
  return window.i18n?.t?.(key) || fallback;
}

function applyBitrixWidgetHiddenState(hidden) {
  document.body.classList.toggle('b24-widget-hidden', !!hidden);
}

function updateBitrixToggleLabel() {
  const btn = document.getElementById('b24ToggleBtn');
  if (!btn) return;
  btn.textContent = isB24WidgetHidden
    ? b24Ui('cabinet.widget_show', 'Show chat')
    : b24Ui('cabinet.widget_hide', 'Hide chat');
}

function initBitrixWidgetToggle() {
  const existingBtn = document.getElementById('b24ToggleBtn');

  if (b24ToggleTimer) {
    window.clearTimeout(b24ToggleTimer);
    b24ToggleTimer = null;
  }

  isB24WidgetHidden = false;
  localStorage.setItem(B24_WIDGET_STATE_KEY, '0');
  applyBitrixWidgetHiddenState(false);
  if (existingBtn) existingBtn.remove();
}

function setupMobileTopbarAutoHide() {
  const topbar = document.querySelector('.topbar');
  if (!topbar) return;

  const mq = window.matchMedia('(max-width: 900px)');
  let lastY = Math.max(0, window.scrollY || 0);
  let hidden = false;
  let rafScheduled = false;
  let lastToggleAt = 0;
  let downAccum = 0;
  let upAccum = 0;

  const setHidden = (nextHidden) => {
    if (hidden === nextHidden) return;
    const now = performance.now();
    if (now - lastToggleAt < 220) return;
    hidden = nextHidden;
    lastToggleAt = now;
    document.body.classList.toggle('mobile-topbar-hidden', hidden);
  };

  const processScroll = () => {
    rafScheduled = false;
    if (!mq.matches) {
      setHidden(false);
      lastY = Math.max(0, window.scrollY || 0);
      downAccum = 0;
      upAccum = 0;
      return;
    }

    const y = Math.max(0, window.scrollY || 0);
    const delta = y - lastY;
    const nearTop = y < 24;

    if (nearTop) {
      setHidden(false);
      downAccum = 0;
      upAccum = 0;
      lastY = y;
      return;
    }

    if (delta > 0) {
      downAccum += delta;
      upAccum = 0;
    } else if (delta < 0) {
      upAccum += Math.abs(delta);
      downAccum = 0;
    }

    if (!hidden && y > 96 && downAccum > 26) {
      setHidden(true);
      downAccum = 0;
      upAccum = 0;
    } else if (hidden && upAccum > 14) {
      setHidden(false);
      downAccum = 0;
      upAccum = 0;
    }

    lastY = y;
  };

  const onScroll = () => {
    if (rafScheduled) return;
    rafScheduled = true;
    requestAnimationFrame(processScroll);
  };

  const onMediaChange = () => {
    if (!mq.matches) {
      setHidden(false);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', onMediaChange);
  } else if (typeof mq.addListener === 'function') {
    mq.addListener(onMediaChange);
  }
}

const topbar = document.querySelector('.topbar');
const headerRailLeft = document.querySelector('.header-rail-left');
const headerRailRight = document.querySelector('.header-rail-right');
const headerRailTrackLeft = document.querySelector('.header-rail-track-left');
const headerRailTrackRight = document.querySelector('.header-rail-track-right');
let headerRailObserver = null;
let headerRailMeasureFrame = 0;

function requestHeaderRailModeUpdate() {
  if (headerRailMeasureFrame) cancelAnimationFrame(headerRailMeasureFrame);
  headerRailMeasureFrame = requestAnimationFrame(() => {
    headerRailMeasureFrame = 0;
    updateHeaderRailMode();
  });
}

function hasWrappedChildren(track) {
  if (!(track instanceof HTMLElement)) return false;
  const children = Array.from(track.children).filter((node) => node instanceof HTMLElement);
  if (children.length < 2) return false;
  const baseTop = children[0].offsetTop;
  return children.some((child) => Math.abs(child.offsetTop - baseTop) > 4);
}

function updateHeaderRailMode() {
  if (!document.body || !(topbar instanceof HTMLElement)) return;
  const isMobile = window.innerWidth <= 900;
  if (isMobile) {
    document.body.classList.remove('header-rails-active');
    return;
  }

  const leftOverflow =
    headerRailLeft instanceof HTMLElement &&
    headerRailTrackLeft instanceof HTMLElement &&
    headerRailTrackLeft.scrollWidth - headerRailLeft.clientWidth > 4;
  const rightOverflow =
    headerRailRight instanceof HTMLElement &&
    headerRailTrackRight instanceof HTMLElement &&
    headerRailTrackRight.scrollWidth - headerRailRight.clientWidth > 4;
  const leftWrapped = hasWrappedChildren(headerRailTrackLeft);
  const rightWrapped = hasWrappedChildren(headerRailTrackRight);
  const crampedTopbar = topbar.scrollHeight - topbar.clientHeight > 4 || topbar.getBoundingClientRect().height > 98;

  const shouldEnable = Boolean(leftOverflow || rightOverflow || leftWrapped || rightWrapped || crampedTopbar);
  document.body.classList.toggle('header-rails-active', shouldEnable);
}

function initAdaptiveHeaderRails() {
  requestHeaderRailModeUpdate();
  window.addEventListener('resize', requestHeaderRailModeUpdate, { passive: true });
  window.addEventListener('load', requestHeaderRailModeUpdate, { passive: true });

  if (typeof ResizeObserver === 'function' && topbar instanceof HTMLElement) {
    headerRailObserver?.disconnect();
    headerRailObserver = new ResizeObserver(() => {
      requestHeaderRailModeUpdate();
    });
    headerRailObserver.observe(topbar);
    if (headerRailLeft instanceof HTMLElement) headerRailObserver.observe(headerRailLeft);
    if (headerRailRight instanceof HTMLElement) headerRailObserver.observe(headerRailRight);
  }
}

async function restoreSessionFromServerCookie(auth) {
  try {
    const hostname = String(window.location.hostname || '').toLowerCase();
    const isFirstPartyZone =
      hostname === 'hayatibank.ru' ||
      hostname.endsWith('.hayatibank.ru') ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1';
    const localSession = getSession();
    const bearerToken = String(localSession?.authToken || '');

    if (!isFirstPartyZone) return null;

    const headers = {};
    if (bearerToken) headers.Authorization = `Bearer ${bearerToken}`;

    const response = await fetch(ME_API_URL, {
      method: 'GET',
      credentials: 'include',
      headers
    });

    if (!response.ok) return null;

    const payload = await response.json().catch(() => null);
    const customToken = payload?.customToken || '';
    const serverUser = payload?.user || null;
    if (!customToken || !serverUser?.uid) return null;

    const userCredential = await signInWithCustomToken(auth, customToken);
    const user = userCredential.user;
    const idToken = await user.getIdToken(true);
    const chatId = getCurrentChatId();

    saveSession({
      authToken: idToken,
      tokenExpiry: Date.now() + (60 * 60 * 1000),
      uid: user.uid,
      email: user.email || serverUser.email || ''
    }, chatId);

    return { uid: user.uid, email: user.email || serverUser.email || '' };
  } catch (error) {
    console.warn('[app] restoreSessionFromServerCookie failed:', error?.message || error);
    return null;
  }
}

// Pre-JS critical ring in <head>/#bootRing hands over to the fixed package page
// loader right before the app boots (same spinner as hayatibank.ru/finance/rko).
document.documentElement.classList.add('cabinet-booted');
document.getElementById('bootRing')?.remove();
createBootLoader({
  lang: (() => {
    try {
      const prefs = JSON.parse(localStorage.getItem('hayati_prefs_v1') || 'null');
      const raw = String((prefs && prefs.language) || localStorage.getItem('hb_lang') || localStorage.getItem('hayati_lang') || 'ru').toLowerCase();
      return raw === 'en' ? 'en' : 'ru';
    } catch (_e) {
      return 'ru';
    }
  })()
});

// ==================== INITIALIZATION ====================
window.addEventListener('DOMContentLoaded', async () => {
  boot.step('i18n');
  try {
    setupMobileTopbarAutoHide();
    initAdaptiveHeaderRails();

    // ==================== STEP 1: I18N (CRITICAL FIRST) ====================
    
    if (!window.i18n) {
      throw new Error('i18n manager not found');
    }
    
    await window.i18n.init();
    
    await new Promise(resolve => setTimeout(resolve, 50));
    
    window.i18n.updatePage();
    initBitrixWidgetToggle();
    window.addEventListener('resize', initBitrixWidgetToggle);
    window.addEventListener('languageChanged', updateBitrixToggleLabel);
    
    // ==================== STEP 2: TELEGRAM SETUP ====================
    
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
      
      tg.setHeaderColor('#0f172a');
      tg.setBackgroundColor('#0f172a');
      
    }
    
    boot.step('boot');
    // ==================== STEP 3: FIREBASE INIT ====================
    
    let app;
    try {
      app = initializeApp(FIREBASE_CONFIG);
    } catch (err) {
      if (err.code === 'app/duplicate-app') {
        const { getApp } = await import('https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js');
        app = getApp();
      } else {
        throw err;
      }
    }
    
    const auth = getAuth(app);
    
    try {
      await auth.signOut();
    } catch (cleanupErr) {
    }
    
    const db = initializeFirestore(app, {
      cacheSizeBytes: CACHE_SIZE_UNLIMITED
    });
    
    
    // ==================== STEP 4: TOKEN MANAGEMENT ====================
    
    setupTokenInterceptor();
    setupPeriodicTokenCheck();
    setupBackgroundTokenRefresh();
    setupSessionMonitor();
    setupVisibilityMonitor();
    setupPreferencesCloudSync(auth);
    
    // ==================== STEP 5: UNIFIED AUTH MODE ====================
    
    // ==================== STEP 6: SHOW LOADING SCREEN ====================
    
    showLoadingScreen(window.i18n.t('common.loading'));
    
    boot.step('session');
    // ==================== STEP 7: SESSION CHECK ====================
    
    const chatId = getCurrentChatId();
    
    const session = getSession(chatId);
    
    if (session) {
      
      const freshToken = await ensureFreshToken(chatId);

      if (!freshToken) {
        const restored = await restoreSessionFromServerCookie(auth);
        if (restored?.uid) {
          let userData;
          try {
            userData = await getUserData(restored.uid);
          } catch (err) {
            console.warn('[Restored Session] Could not fetch user data, using minimal data:', err.message);
            userData = null;
          }
          showCabinet(userData || restored);
          syncCabinetAgentWidget();
          refreshPreferencesCloudSync();
        } else {
          showAuthScreen('login');
        }
      } else {
        await claimHYC('app_login');

        let userData;
        try {
          userData = await getUserData(session.uid);
        } catch (err) {
          console.warn('[Session] Could not fetch user data, using minimal data:', err.message);
          userData = null;
        }

        showCabinet(userData || { uid: session.uid, email: session.email });
        syncCabinetAgentWidget();
        refreshPreferencesCloudSync();
      }
    } else {
      
      const restored = await restoreSessionFromServerCookie(auth);
      if (restored?.uid) {
        let userData;
        try {
          userData = await getUserData(restored.uid);
        } catch (err) {
          console.warn('[Restored Session] Could not fetch user data, using minimal data:', err.message);
          userData = null;
        }
        showCabinet(userData || restored);
        syncCabinetAgentWidget();
        refreshPreferencesCloudSync();
        return;
      }
      
      showAuthScreen('login');
    }
    
    sessionStorage.removeItem('firebase_cleanup_attempted');
    
  } catch (err) {
    console.error('CRITICAL ERROR during initialization:', err);
    
    if (err.code && err.code.startsWith('auth/')) {
      
      const cleanupAttempted = sessionStorage.getItem('firebase_cleanup_attempted');
      if (cleanupAttempted) {
        console.error('Cleanup already attempted, showing login instead');
        sessionStorage.removeItem('firebase_cleanup_attempted');
        showAuthScreen('login');
        return;
      }
      
      sessionStorage.setItem('firebase_cleanup_attempted', 'true');
      
      try {
        localStorage.clear();
        const databases = await indexedDB.databases();
        databases.forEach(db => {
          if (db.name?.includes('firebase')) {
            indexedDB.deleteDatabase(db.name);
          }
        });
      } catch (cleanErr) {
        console.error('Cleanup failed:', cleanErr);
      }
      
      window.location.reload();
      return;
    }
    
    alert(`Initialization failed: ${err.message}\n\nPlease refresh the page.`);
    
    showAuthScreen('login');
  }
});


