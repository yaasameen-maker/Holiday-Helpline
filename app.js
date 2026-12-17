import { isoDaysAgo, isZip, countsByZip, percentile, riskSignal, coldAlertsForNyc } from './lib.js';

const SODA = 'https://data.cityofnewyork.us/resource';
const DATASETS = {
  evictions: '6z8x-wfk4',   // Evictions
  violations: 'wvxf-dwi5',  // Housing Maintenance Code Violations
  shelter: 'k46n-sa2m',     // DHS Daily Report
};

async function soda(id, params) {
  const url = `${SODA}/${id}.json?${new URLSearchParams(params)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`NYC Open Data request failed (${res.status})`);
  return res.json();
}

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// ---- ZIP signal -----------------------------------------------------------

let zipStatsPromise;
function loadZipStats() {
  zipStatsPromise ??= (async () => {
    const since = `${isoDaysAgo(365)}T00:00:00`;
    const [ev, vi] = await Promise.all([
      soda(DATASETS.evictions, {
        $select: 'eviction_zip, count(*) as n',
        $where: `executed_date > '${since}' AND residential_commercial_ind = 'Residential'`,
        $group: 'eviction_zip',
        $limit: '1000',
      }),
      soda(DATASETS.violations, {
        $select: 'zip, count(*) as n',
        $where: `class = 'C' AND inspectiondate > '${since}'`,
        $group: 'zip',
        $limit: '1000',
      }),
    ]);
    return { evictions: countsByZip(ev, 'eviction_zip'), violations: countsByZip(vi, 'zip') };
  })();
  return zipStatsPromise;
}

function renderResult(zip, stats) {
  const evCount = stats.evictions.get(zip) ?? 0;
  const viCount = stats.violations.get(zip) ?? 0;
  const { level, score } = riskSignal(percentile(stats.evictions, zip), percentile(stats.violations, zip));

  const box = document.getElementById('result');
  box.replaceChildren();
  const head = el('p');
  head.append(`ZIP ${zip}: `, el('span', `${level} housing-stress signal`, `badge ${level}`), ` (${score}/100 vs other NYC ZIPs)`);
  box.append(
    head,
    el('p', `Residential evictions in the last 12 months: ${evCount}`),
    el('p', `Serious (Class C) housing violations in the last 12 months: ${viCount}`),
    el('p', 'If you or someone you know is facing eviction, call 311 and ask about Right to Counsel. Giving options are below.', 'muted'),
  );
  box.classList.remove('hidden');
}

document.getElementById('zip-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const zip = document.getElementById('zip').value.trim();
  const err = document.getElementById('zip-error');
  const result = document.getElementById('result');
  err.classList.add('hidden');
  if (!isZip(zip)) {
    err.textContent = 'Enter a 5-digit NYC ZIP code.';
    err.classList.remove('hidden');
    result.classList.add('hidden');
    return;
  }
  try {
    renderResult(zip, await loadZipStats());
  } catch (e) {
    err.textContent = 'Could not load NYC data right now. Please try again.';
    err.classList.remove('hidden');
  }
});

// ---- Citywide shelter census ----------------------------------------------

async function loadShelter() {
  const target = document.getElementById('shelter');
  try {
    const [row] = await soda(DATASETS.shelter, { $order: 'date_of_census DESC', $limit: '1' });
    const total = Number(row.total_individuals_in_shelter).toLocaleString();
    const date = String(row.date_of_census).slice(0, 10);
    target.textContent = `${total} people in the DHS shelter system on ${date}.`;
  } catch {
    target.textContent = 'Shelter numbers are unavailable right now.';
  }
}

// ---- Cold-night trigger ----------------------------------------------------

async function loadColdAlerts() {
  const section = document.getElementById('cold');
  try {
    const res = await fetch('https://api.weather.gov/alerts/active?area=NY', {
      headers: { Accept: 'application/geo+json' },
    });
    if (!res.ok) return;
    const alerts = coldAlertsForNyc(await res.json());
    if (alerts.length === 0) return;
    section.replaceChildren(
      el('h2', 'Cold alert in effect'),
      ...alerts.map((a) => el('p', a.headline || a.event)),
      el('p', 'If you see someone outside in the cold, call 311. Donating to the groups below helps them respond tonight.'),
    );
    section.classList.remove('hidden');
  } catch {
    /* Weather is optional; the rest of the page still works. */
  }
}

// ---- Giving list -----------------------------------------------------------

function safeUrl(u) {
  try {
    const parsed = new URL(u);
    return parsed.protocol === 'https:' ? parsed.href : null;
  } catch {
    return null;
  }
}

async function loadOrgs() {
  const data = await (await fetch('data/orgs.json')).json();
  for (const group of ['housing', 'food']) {
    const list = document.getElementById(`orgs-${group}`);
    for (const org of data[group] ?? []) {
      const li = el('li');
      const href = safeUrl(org.url);
      const name = href ? Object.assign(el('a', org.name), { href, rel: 'noopener' }) : el('strong', org.name);
      li.append(name, ` (EIN ${org.ein}): ${org.why}`);
      list.append(li);
    }
  }
}

loadShelter();
loadColdAlerts();
loadOrgs();
