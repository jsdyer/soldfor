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
  const [a, b] = pair.map(([id]) => Number(examples[id][6]));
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
