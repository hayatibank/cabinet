// webapp/js/config.js
// Firebase configuration and API URL

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyB5CJlw23KPmN5HbY6S9gQKbUgb41_RxMw",
  authDomain: "tms-test-nlyynt.firebaseapp.com",
  databaseURL: "https://tms-test-nlyynt.firebaseio.com",
  projectId: "tms-test-nlyynt",
  storageBucket: "tms-test-nlyynt.appspot.com",
  messagingSenderId: "1036707590928",
  appId: "1:1036707590928:web:3519c03e00297347d0eb95",
  measurementId: "G-BYXEPGS2LM"
};

// Main backend API (canonical)
export const API_URL = 'https://api.hayatibank.ru';

// Canonical preferences sync endpoint (shared across apps)
export const PREFERENCES_API_URL = 'https://api.hayatibank.ru/api/preferences';

// Cache-busting version — bump on every deploy (format: YYYYMMDD+letter)
export const CACHE_BUST = '20260701e';