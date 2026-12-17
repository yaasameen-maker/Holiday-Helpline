import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config.js';

const headers = { apikey: SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' };
const LABELS = { food_pantry: 'Food pantry', soup_kitchen: 'Soup kitchen', farmers_market: 'Farmers market', snap_center: 'SNAP center' };

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}

export async function loadPlaces(borough) {
  const q = new URLSearchParams({ select: 'name,category,address,zip,hours_text,phone', borough: `eq.${borough}`, order: 'name', limit: '60' });
  const res = await fetch(`${SUPABASE_URL}/rest/v1/food_places?${q}`, { headers });
  if (!res.ok) throw new Error(`Could not load places (${res.status})`);
  return res.json();
}

export function renderPlaces(target, rows) {
  target.replaceChildren(...rows.map((p) => {
    const li = el('li');
    li.append(el('strong', p.name), ` (${LABELS[p.category] ?? p.category}) `, `${p.address}, ${p.zip}. `,
      p.hours_text || 'Hours not listed. Call ahead.', p.phone ? ` Phone: ${p.phone}` : '');
    return li;
  }));
  if (rows.length === 0) target.append(el('li', 'No places listed yet for this borough.'));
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
