import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const data = JSON.parse(
  readFileSync(new URL('../web/records.json', import.meta.url), 'utf8'),
);

import {
  index,
  select,
  high,
  dollars,
  shuffle,
  canPlay,
  playable,
  higherLot,
  drawPair,
  pairParams,
  challengeKeys,
  resolvePair,
  difference,
  scaleFor,
} from '../web/model.mjs';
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

test('original lots and custom searches can be shared without the search or solution', () => {
  const rows = index(year(2025));
  const canoes = select(rows, 'canoe', '', 'low');
  const pair = drawPair(canoes, () => 0);
  assert.deepEqual(
    pair.map((r) => r[6]),
    ['27', '49'],
  );
  const params = new URLSearchParams(pairParams(pair));
  assert.equal(
    params.toString(),
    'view=challenge&a=2025-R5VA0019219&b=2025-R5MO0017378',
  );
  const keys = challengeKeys(params, ['2025']);
  assert.deepEqual(resolvePair(keys, [rows, rows]), pair);
  assert.throws(() => resolvePair(keys, [rows, []]));
  assert.throws(() => resolvePair([keys[0], keys[0]], [rows, rows]));
  assert.throws(() => challengeKeys(params, ['2024']));
  params.set('b', '2025-../out');
  assert.throws(() => challengeKeys(params, ['2025']));
  const other = select(rows, 'helicopter', '', 'recent');
  assert.equal(canPlay(other), true);
  assert.equal(canPlay(select(rows, 'canoe', 'NS', 'recent')), false);
  for (const [id, art] of config.rounds.flat()) {
    assert.ok(playable(data.examples[id]));
    assert.ok(
      select(rows, config.related[art], '', 'recent').some((r) => r[0] === id),
    );
  }
});

test('no misleading pairs for a tie, hidden title, contract or uncertain source', () => {
  const example = data.examples.R5HA0020062;
  const other = data.examples.R5HA0018808;
  const rejected = [
    [4, 'Text withheld'],
    [4, 'Period CONTRACT'],
    [5, '-1'],
    [6, '0'],
    [8, true],
  ].map(([k, v]) => {
    const row = other.slice();
    row[k] = v;
    return row;
  });
  const tied = other.slice();
  tied[6] = '115.00';
  for (const rows of [[], [example], [example, tied], [example, ...rejected]]) {
    assert.equal(canPlay(rows), false);
    assert.equal(drawPair(rows), null);
  }
  assert.throws(() => higherLot([example, tied]));
  assert.deepEqual(
    drawPair([example, ...rejected, other], () => 0),
    [example, other],
  );
});

test('bid marks and sold bars share zero and the larger endpoint, retaining exact gaps', () => {
  const rows = config.rounds[0].map(([id]) => data.examples[id]);
  const scale = scaleFor(rows);
  assert.equal(scale.max, 500);
  assert.equal(scale.percent(0), 0);
  assert.equal(scale.percent('115'), 23);
  assert.equal(scale.percent('500'), 100);
  assert.equal(scaleFor([]).percent(10), 0);
  assert.equal(
    scaleFor([[null, null, null, null, null, '120', '100']]).max,
    120,
  );
  assert.equal(difference('500', '115'), '385');
  assert.equal(difference('1.05', '1.10004'), '0.05004');
  assert.equal(difference('2000000000000', '0.00001'), '1999999999999.99999');
});
