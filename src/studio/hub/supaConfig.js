/* [WEB-STUDIO 2026-10-31] Website shim of Bonsai's src/supaConfig.js for the ported Neo designers.
 * Same Supabase project and the same PUBLIC anon key the website already ships (src/App.js). The designers only read public
 * catalogue tables with it (finishes, door types, price groups); everything a customer saves goes through studio/customerAuth.js
 * with the customer's own session token. */
export const SUPA_URL = process.env.REACT_APP_SUPABASE_URL || 'https://api-new.the-closets.com';
export const SUPA_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlzcyI6InN1cGFiYXNlIiwiaWF0IjoxNzk1NzIwODExLCJleHAiOjIxMTEwODA4MTF9.0fCqHwtErSi6gzrmrCC4b0U0DPuo9f-hG788wwGkn2c';
export const SU = SUPA_URL;
export const SK = SUPA_KEY;
export const SUPA_HEADERS = Object.freeze({ apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY, 'Content-Type': 'application/json' });
export const H = SUPA_HEADERS;
export function supaFetch(path, opts = {}) {
  const url = String(path).startsWith('http') ? path : (SUPA_URL + path);
  return fetch(url, Object.assign({}, opts, { headers: Object.assign({ apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY }, opts.headers || {}) }));
}
