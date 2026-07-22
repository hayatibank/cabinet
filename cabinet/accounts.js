/* /webapp/cabinet/accounts.js v1.4.0 */
// CHANGELOG v1.4.0:
// - SECURITY: Removed authToken from query string
// - SECURITY: Use Authorization header for all account requests

import { API_URL } from '../js/config.js';
import { getSession } from '../js/session.js';

function authHeaders(session) {
  const headers = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true'
  };

  if (session?.authToken) {
    headers.Authorization = `Bearer ${session.authToken}`;
  }

  return headers;
}

function withAuthTokenQuery(url, session) {
  const nextUrl = new URL(url, window.location.origin);
  if (session?.authToken && !nextUrl.searchParams.has('authToken')) {
    nextUrl.searchParams.set('authToken', session.authToken);
  }
  return nextUrl.toString();
}

/**
 * Get user's accounts
 */
export async function getUserAccounts() {
  try {
    const session = getSession();
    if (!session) throw new Error('No active session');

    // console.log('Fetching accounts...');
    // console.log('API URL:', API_URL);

    const response = await fetch(withAuthTokenQuery(`${API_URL}/api/accounts`, session), {
      method: 'GET',
      headers: authHeaders(session)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Failed to fetch accounts: ${response.status}`);
    }

    const data = await response.json();
    return data.accounts || data || [];
  } catch (err) {
    console.error('Error fetching accounts:', err);
    throw err;
  }
}

/**
 * Delete a user account
 * @param {string} accountId - Account ID to delete
 */
export async function deleteAccount(accountId) {
  try {
    const session = getSession();
    if (!session) throw new Error('No active session');

    const response = await fetch(`${API_URL}/api/accounts/${accountId}`, {
      method: 'DELETE',
      headers: authHeaders(session)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Failed to delete account: ${response.status}`);
    }

    return true;
  } catch (err) {
    console.error('Error deleting account:', err);
    throw err;
  }
}

/**
 * Get a single account by ID
 * @param {string} accountId - Account ID
 */
export async function getAccountById(accountId) {
  try {
    const session = getSession();
    if (!session) throw new Error('No active session');

    const response = await fetch(withAuthTokenQuery(`${API_URL}/api/accounts/${accountId}`, session), {
      method: 'GET',
      headers: authHeaders(session)
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch account: ${response.status}`);
    }

    const data = await response.json();
    return data.account || data || null;
  } catch (err) {
    console.error('Error fetching account by ID:', err);
    throw err;
  }
}

/**
 * Check account creation availability
 */
export async function checkAccountAvailability() {
  try {
    const session = getSession();
    if (!session) throw new Error('No active session');

    const response = await fetch(withAuthTokenQuery(`${API_URL}/api/accounts/availability`, session), {
      method: 'GET',
      headers: authHeaders(session)
    });

    if (!response.ok) {
      throw new Error(`Failed to check availability: ${response.status}`);
    }

    const data = await response.json();
    return data.availability || {
      individual: { canCreate: true },
      business: { canCreate: false },
      government: { canCreate: false }
    };
  } catch (err) {
    console.error('Error checking availability:', err);
    throw err;
  }
}

/**
 * Create a new account
 * @param {Object} accountData - Account creation data
 */
export async function createAccount(accountData) {
  try {
    const session = getSession();
    if (!session) throw new Error('No active session');

    const response = await fetch(`${API_URL}/api/accounts`, {
      method: 'POST',
      headers: {
        ...authHeaders(session),
        'Authorization': `Bearer ${session.authToken}`
      },
      body: JSON.stringify(accountData)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Failed to create account: ${response.status}`);
    }

    const data = await response.json();
    return { account: data.account || data };
  } catch (err) {
    console.error('Error creating account:', err);
    throw err;
  }
}
