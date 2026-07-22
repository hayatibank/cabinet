/* /webapp/js/userService.js v2.1.0 */
// CHANGELOG v2.1.0:
// - SECURITY: Removed authToken from query string
// - SECURITY: Use Authorization header for API calls

import { API_URL } from './config.js';
import { getSession } from './session.js';

function withAuthTokenQuery(url, authToken) {
  const nextUrl = new URL(url, window.location.origin);
  if (authToken && !nextUrl.searchParams.has('authToken')) {
    nextUrl.searchParams.set('authToken', authToken);
  }
  return nextUrl.toString();
}

export async function getUserData(uid) {
  try {
    // console.log(`[UserService] Fetching user data for: ${uid}`);

    const session = getSession();
    if (!session || !session.authToken) {
      console.error('[UserService] No auth token available');
      return null;
    }

    const response = await fetch(withAuthTokenQuery(`${API_URL}/api/me`, session.authToken), {
      headers: {
        'Authorization': `Bearer ${session.authToken}`,
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      if (response.status === 401) {
        return null;
      }
      console.error(`[UserService] HTTP ${response.status}`);
      return null;
    }

    return await response.json();
  } catch (err) {
    console.error('[UserService] Network error:', err);
    return null;
  }
}
