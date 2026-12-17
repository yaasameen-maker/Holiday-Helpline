import test from 'node:test';
import assert from 'node:assert/strict';
import { isoDaysAgo, isZip, countsByZip, percentile, riskSignal, coldAlertsForNyc } from '../lib.js';

test('isoDaysAgo', () => {
  assert.equal(isoDaysAgo(1, new Date('2026-12-16T12:00:00Z')), '2026-12-15');
  assert.equal(isoDaysAgo(365, new Date('2026-12-16T12:00:00Z')), '2025-12-16');
});

test('isZip', () => {
  assert.equal(isZip('11213'), true);
  assert.equal(isZip(' 11213 '), true);
  assert.equal(isZip('1121'), false);
  assert.equal(isZip('abcde'), false);
  assert.equal(isZip('112133'), false);
});

test('countsByZip skips rows without a zip and coerces counts', () => {
  const m = countsByZip([{ zip: '10001', n: '5' }, { n: '9' }, { zip: '10002', n: 'x' }], 'zip');
  assert.deepEqual([...m], [['10001', 5], ['10002', 0]]);
});

test('percentile ranks higher counts higher, missing zip ranks low', () => {
  const counts = new Map([['a', 1], ['b', 5], ['c', 10], ['d', 20]]);
  assert.ok(percentile(counts, 'd') > percentile(counts, 'b'));
  assert.ok(percentile(counts, 'zzz') < percentile(counts, 'b'));
  assert.equal(percentile(new Map(), 'a'), 0);
});

test('riskSignal levels', () => {
  assert.equal(riskSignal(90, 80).level, 'High');
  assert.equal(riskSignal(50, 40).level, 'Elevated');
  assert.equal(riskSignal(10, 20).level, 'Lower');
});

test('coldAlertsForNyc keeps cold events that mention NYC, drops the rest', () => {
  const geo = {
    features: [
      { properties: { event: 'Extreme Cold Warning', areaDesc: 'Bronx; Kings; Queens', headline: 'cold!' } },
      { properties: { event: 'Extreme Cold Warning', areaDesc: 'Erie; Niagara', headline: 'far away' } },
      { properties: { event: 'Flood Watch', areaDesc: 'Bronx', headline: 'wet' } },
    ],
  };
  const out = coldAlertsForNyc(geo);
  assert.equal(out.length, 1);
  assert.equal(out[0].headline, 'cold!');
  assert.deepEqual(coldAlertsForNyc(null), []);
});
