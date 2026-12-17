import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config.js';

const headers = { apikey: SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' };
export const LABELS = { food_pantry: 'Food pantry', soup_kitchen: 'Soup kitchen', farmers_market: 'Farmers market', snap_center: 'SNAP center' };
const COLS = 'name,category,address,borough,zip,hours_text,phone,website';

async function query(params) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/food_places?${new URLSearchParams(params)}`, { headers });
  if (!res.ok) throw new Error(`Could not load places (${res.status})`);
  return res.json();
}

export const loadPlaces = (borough) => query({ select: COLS, borough: `eq.${borough}`, order: 'name', limit: '500' });

// A 5-digit term searches by ZIP; anything else searches names.
export function searchPlaces(term) {
  const t = term.trim();
  if (/^\d{5}$/.test(t)) return query({ select: COLS, zip: `eq.${t}`, order: 'name', limit: '500' });
  const safe = t.replace(/[^\p{L}\p{N} '&.-]/gu, '').slice(0, 60);
  if (safe.length < 2) return Promise.resolve([]);
  return query({ select: COLS, name: `ilike.*${safe}*`, order: 'name', limit: '500' });
}

// Submissions are held for review. The browser cannot read them back.
export async function submitPlace(data) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/food_place_submissions`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'return=minimal' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Submission failed (${res.status})`);
}
