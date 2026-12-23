import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const data = JSON.parse(
  readFileSync(new URL('../web/records.json', import.meta.url), 'utf8'),
);

import { index, select, high, dollars, shuffle } from '../web/model.mjs';
const config = JSON.parse(
  readFileSync(new URL('../web/presets.json', import.meta.url)),
);
const year = (y) =>
  JSON.parse(
    readFileSync(new URL('../web/sales/' + y + '.json', import.meta.url)),
  );
test('all references are retained and searchable', () => {
  let raw = 0,
    display = 0;
  const ids = new Set();
  for (const y of Object.keys(data.years)) {
    const records = year(y);
    display += records.length;
    assert.equal(records.length, data.years[y]);
    for (const row of records) {
      raw += row[7].length;
      ids.add(row[0]);
      assert.ok(row[1].startsWith(y));
    }
  }
  assert.deepEqual([raw, ids.size, display], [275827, 272081, 272097]);
  assert.equal(data.count, display);
  const rows = index(year('2025'));
  assert.equal(select(rows, 'canoe', '', 'high').length, 6);
  assert.equal(select(rows, 'pictou canoe', 'NS', 'low')[0][6], '500');
  const extra = index([
    ['X', '2026-01-01', 'BC', 'Town', 'Café dish', '25', '60', [], false],
  ]);
  assert.equal(select(extra, 'cafe', 'BC', 'recent').length, 1);
});
test('each pair can be verified and scored', () => {
  const rows = year('2025');
  for (const pair of config.rounds) {
    assert.ok([0, 1].includes(high(pair, data.examples)));
    for (const [k, art] of pair) {
      assert.deepEqual(
        data.examples[k],
        rows.find((r) => r[0] === k),
      );
      assert.ok(
        readFileSync(new URL('../web/art/' + art + '.svg', import.meta.url))
          .length > 0,
      );
    }
  }
  assert.equal(high(config.rounds[0], data.examples), 1);
  assert.equal(shuffle(config.rounds, () => 0.25).length, config.rounds.length);
  assert.equal(dollars('117.5'), '$117.50');
  assert.equal(dollars('1200.0004'), '$1,200.0004');
  assert.match(dollars('-1'), /Review/);
});
