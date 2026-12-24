export const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
export function index(rows) {
  return rows.map((r) => ({ r, text: norm([r[0], r[3], r[4]].join(' ')) }));
}
export function select(rows, q, place, order) {
  const terms = norm(q).split(' ');
  const result = rows
    .filter(
      ({ r, text }) =>
        (!place || place === r[2]) && terms.every((t) => text.includes(t)),
    )
    .map((v) => v.r);
  if (order === 'low' || order === 'high')
    result.sort(
      (a, b) => (order === 'low' ? 1 : -1) * (Number(a[6]) - Number(b[6])),
    );
  return result;
}
export function high(pair, examples) {
  return higherLot(pair.map(([id]) => examples[id]));
}
export function higherLot(rows) {
  const [a, b] = rows.map((r) => Number(r[6]));
  if (a === b) throw Error('Equal prices cannot be scored');
  return a > b ? 0 : 1;
}
export function shuffle(deck, rng = Math.random) {
  const next = deck.flat().slice();
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor((i + 1) * rng());
    [next[i], next[j]] = [next[j], next[i]];
  }
  return deck.map((_, i) => next.slice(i * 2, i * 2 + 2));
}
export function dollars(v) {
  if (Number(v) < 0) return 'Review source (' + v + ')';
  const [integer, frac] = String(v).split('.');
  return (
    '$' +
    Number(integer).toLocaleString('en-CA') +
    (frac ? '.' + frac.padEnd(2, '0') : '')
  );
}

// Keep the precision of source amounts, including fractional cents.
export function difference(a, b) {
  const parts = [a, b].map((v) => String(v).split('.'));
  const places = Math.max(...parts.map(([, f]) => f?.length ?? 0));
  const [x, y] = parts.map(([whole, f = '']) =>
    BigInt(whole + f.padEnd(places, '0')),
  );
  const digits = String(x > y ? x - y : y - x).padStart(places + 1, '0');
  return places
    ? digits.slice(0, -places) + '.' + digits.slice(-places)
    : digits;
}

export const mentionsContract = (r) => /contract/i.test(r[4]);
export function playable(r) {
  return (
    !r[8] &&
    r[4] !== 'Text withheld' &&
    !mentionsContract(r) &&
    Number(r[5]) >= 0 &&
    Number(r[6]) > 0
  );
}

// Stop early while filtering a large archive. Build the full pool only on click.
export function canPlay(rows) {
  const first = rows.find(playable);
  return (
    !!first &&
    rows.some((r) => Number(r[6]) !== Number(first[6]) && playable(r))
  );
}

export function drawPair(rows, rng = Math.random) {
  const pool = rows.filter(playable);
  if (pool.length < 2) return null;
  const sample = (items) => items[Math.floor(rng() * items.length)];
  const a = sample(pool);
  const b = sample(pool.filter((r) => Number(r[6]) !== Number(a[6])));
  return b ? [a, b] : null;
}

// A challenge uses two public IDs with their closing years. Never accept a
// filename, title, price, or score from the URL.
export function pairParams(pair) {
  const [a, b] = pair.map((r) => r[1].slice(0, 4) + '-' + r[0]);
  return { view: 'challenge', a, b };
}

export function challengeKeys(params, years) {
  return ['a', 'b'].map((k) => {
    const match = /^(\d{4})-([A-Za-z0-9]+)$/.exec(params.get(k));
    if (!match || !years.includes(match[1])) throw Error('Invalid lot');
    return match.slice(1);
  });
}

export function resolvePair(keys, files) {
  const pair = keys.map(
    ([, id], pos) => files[pos].find(({ r }) => r[0] === id)?.r,
  );
  if (pair.some((r) => !r || !playable(r)) || !canPlay(pair))
    throw Error('Unavailable pair');
  return pair;
}

export function scaleFor(rows) {
  const max = rows.reduce((n, r) => Math.max(n, Number(r[5]), Number(r[6])), 0);
  return {
    max,
    percent: (v) => (max && Number(v) >= 0 ? (Number(v) / max) * 100 : 0),
  };
}
