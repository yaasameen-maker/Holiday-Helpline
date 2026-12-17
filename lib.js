// Pure helpers (no DOM, no network) so they can be unit-tested with Node.

/** ISO date (YYYY-MM-DD) N days before `now`. */
export function isoDaysAgo(days, now = new Date()) {
  return new Date(now.getTime() - days * 86400000).toISOString().slice(0, 10);
}

/** Valid NYC-style 5-digit ZIP. */
export function isZip(value) {
  return /^\d{5}$/.test(String(value).trim());
}

/**
 * Turn rows like [{zip:'11213', n:'12'}, ...] into a Map(zip -> count).
 */
export function countsByZip(rows, zipKey) {
  const out = new Map();
  for (const r of rows) {
    const z = r[zipKey];
    if (z) out.set(String(z), Number(r.n) || 0);
  }
  return out;
}

/**
 * Percentile rank (0-100) of `zip` among all ZIPs in `counts`.
 * A ZIP missing from the map has zero events, so it ranks at or near 0.
 */
export function percentile(counts, zip) {
  const values = [...counts.values()];
  if (values.length === 0) return 0;
  const mine = counts.get(zip) ?? 0;
  const below = values.filter((v) => v < mine).length;
  const equal = values.filter((v) => v === mine).length;
  return Math.round(((below + 0.5 * equal) / values.length) * 100);
}

/**
 * Combine two percentiles into a simple 3-level signal.
 * This is a relative signal vs other ZIPs, NOT a prediction for any household.
 */
export function riskSignal(evictionPct, violationPct) {
  const score = Math.round((evictionPct + violationPct) / 2);
  const level = score >= 67 ? 'High' : score >= 34 ? 'Elevated' : 'Lower';
  return { score, level };
}

const COLD_EVENTS = [
  'extreme cold warning',
  'cold weather advisory',
  'wind chill warning',
  'wind chill advisory',
  'freeze warning',
  'hard freeze warning',
  'winter storm warning',
  'winter weather advisory',
];

const NYC_AREA_WORDS = ['new york', 'kings', 'bronx', 'queens', 'richmond', 'manhattan', 'brooklyn', 'staten'];

/**
 * Given the NWS /alerts/active GeoJSON, return alerts that are cold-related
 * and mention a NYC borough/county in their area description.
 */
export function coldAlertsForNyc(geojson) {
  const features = geojson?.features ?? [];
  return features
    .map((f) => f.properties ?? {})
    .filter((p) => COLD_EVENTS.includes(String(p.event || '').toLowerCase()))
    .filter((p) => {
      const area = String(p.areaDesc || '').toLowerCase();
      return NYC_AREA_WORDS.some((w) => area.includes(w));
    })
    .map((p) => ({ event: p.event, headline: p.headline, ends: p.ends || p.expires }));
}
