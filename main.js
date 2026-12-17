import { loadPlaces, searchPlaces, submitPlace, LABELS } from './places.js';

const BOROUGHS = ['Bronx', 'Brooklyn', 'Manhattan', 'Queens', 'Staten Island'];
const COUNTS = { Bronx: 459, Brooklyn: 642, Manhattan: 629, Queens: 403, 'Staten Island': 101 }; // snapshot, Dec 16, 2026
const PAGE = 24;
const $ = (id) => document.getElementById(id);
function el(tag, text, cls) { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; }
const safeHttps = (u) => { try { const p = new URL(u); return p.protocol === 'https:' ? p.href : null; } catch { return null; } };

// ---- Tabs ----
const tabs = [...document.querySelectorAll('[role=tab]')];
function select(tab) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')).hidden = !on;
  }
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => select(t));
  t.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); select(n); }
  });
});

document.getElementById('to-shop')?.addEventListener('click', (e) => { e.preventDefault(); select(document.getElementById('tab-shop')); document.getElementById('tab-shop').focus(); });

// ---- Food directory ----
let rows = [], shown = 0;
const list = $('places'), count = $('count'), more = $('more');

function card(p) {
  const li = el('li', undefined, 'place');
  li.append(el('h3', p.name), el('p', LABELS[p.category] ?? p.category, 'kind'), el('p', `${p.address}, ${p.borough} ${p.zip}`),
    el('p', p.hours_text || 'Hours not listed. Call ahead.', 'muted'));
  if (p.phone) { const a = el('a', p.phone); a.href = `tel:${p.phone.replace(/[^\d+]/g, '')}`; const w = el('p'); w.append(a); li.append(w); }
  const site = p.website && safeHttps(p.website);
  if (site) { const a = el('a', 'Website'); a.href = site; a.rel = 'noopener'; const w = el('p'); w.append(a); li.append(w); }
  return li;
}
function render() {
  const next = rows.slice(shown, shown + PAGE);
  list.append(...next.map(card));
  shown += next.length;
  more.hidden = shown >= rows.length;
}
function show(result, label) {
  rows = result; shown = 0; list.replaceChildren();
  count.textContent = result.length ? `${result.length} places found${label ? ` in ${label}` : ''}` : 'No places found. Try another borough, or call 311.';
  render();
}
async function run(fn, label) {
  count.textContent = 'Loading…';
  try { show(await fn(), label); }
  catch { list.replaceChildren(); more.hidden = true; count.textContent = 'Could not load places right now. Please try again, or call 311.'; }
}

const bWrap = $('borough-buttons');
for (const b of BOROUGHS) {
  const btn = el('button', b); btn.type = 'button'; btn.setAttribute('aria-pressed', 'false');
  btn.addEventListener('click', () => {
    bWrap.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === btn)));
    run(() => loadPlaces(b), b);
  });
  bWrap.append(btn);
  $('p-b').append(el('option', b));
}
more.addEventListener('click', render);
$('search-form').addEventListener('submit', (e) => {
  e.preventDefault();
  bWrap.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', 'false'));
  run(() => searchPlaces($('q').value), '');
});
bWrap.firstElementChild.click(); // start on the Bronx

// ---- Add a place ----
const clean = (v) => { const s = String(v ?? '').trim(); return s === '' ? null : s; };
$('place-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target), status = $('place-status');
  if (f.get('website_url')) return; // honeypot
  const website = clean(f.get('website'));
  if (website && !/^https:\/\//.test(website)) { status.textContent = 'Website must start with https://'; return; }
  try {
    await submitPlace({
      name: clean(f.get('name')), category: f.get('category'), address: clean(f.get('address')),
      borough: f.get('borough'), zip: clean(f.get('zip')), hours_text: clean(f.get('hours_text')),
      phone: clean(f.get('phone')), website, notes: clean(f.get('notes')),
      confirmed_public: f.get('confirmed_public') === 'on',
    });
    e.target.reset();
    status.textContent = 'Thank you. We will review this before it appears.';
  } catch {
    status.textContent = 'Could not send that. Check the fields (5-digit ZIP, https:// website) and try again.';
  }
});

// ---- Borough bars (snapshot) ----
const max = Math.max(...Object.values(COUNTS));
for (const [b, n] of Object.entries(COUNTS)) {
  const li = el('li'), bar = el('span', undefined, 'bar'); bar.style.width = `${Math.round((n / max) * 100)}%`;
  li.append(el('strong', b), bar, el('span', String(n), 'n'));
  $('bars').append(li);
}

// ---- Live shelter census ----
(async () => {
  try {
    const url = 'https://data.cityofnewyork.us/resource/k46n-sa2m.json?' + new URLSearchParams({ $order: 'date_of_census DESC', $limit: '1' });
    const [r] = await (await fetch(url)).json();
    $('stat-shelter').textContent = Number(r.total_individuals_in_shelter).toLocaleString();
    $('stat-shelter-note').textContent = `people slept in city shelters on ${String(r.date_of_census).slice(0, 10)}`;
  } catch {
    $('stat-shelter').textContent = '';
    $('stat-shelter-note').textContent = 'Shelter numbers are unavailable right now. For a bed, call 311.';
  }
})();
