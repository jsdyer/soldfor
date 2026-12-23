import {
  $,
  count,
  el,
  link,
  action,
  options,
  params,
  route,
  share,
  start,
  getFile,
} from './ui.mjs';
import { index, select, high, shuffle, dollars } from './model.mjs';
start((data, cfg) => {
  const p = params(),
    years = Object.keys(data.years).sort().reverse(),
    cache = new Map(),
    isArchive = p.get('view') === 'sales';
  const q = $('term'),
    yr = $('year'),
    region = $('region'),
    sort = $('order'),
    step = cfg.pageSize;
  let deck = cfg.rounds,
    i = 0,
    score = 0,
    answered = false,
    active = false,
    request = 0;
  let rows = [],
    loading = false,
    page = Number.parseInt(p.get('page'), 10) || 1;
  const place = (r) => (r[3] || 'Town not listed') + ', ' + r[2];
  function refs(container, r) {
    for (const [idx, num] of r[7]) {
      const file = data.sources[idx];
      container.append(link(file.url, 'CSV row ' + count(num) + ' · ZIP'));
    }
  }
  function draw() {
    answered = false;
    $('lots').replaceChildren();
    $('proof').replaceChildren();
    $('round').textContent = 'Round ' + (i + 1) + ' of ' + deck.length;
    $('score').textContent = 'Score ' + score + ' / ' + deck.length;
    $('result').textContent = 'Choose a lot to reveal both prices.';
    $('advance').hidden = true;
    deck[i].forEach(([key, art], pos) => {
      const r = data.examples[key],
        choice = pos ? 'B' : 'A',
        box = action('', () => reveal(pos), 'lot');
      const heading = el('span', 'top');
      heading.append(el('b', '', 'Lot ' + choice), place(r));
      const picture = el('img');
      picture.src = './art/' + art + '.svg';
      picture.alt = '';
      box.append(
        heading,
        picture,
        el('strong', '', r[4]),
        el('em', '', 'Choose ' + choice),
      );
      $('lots').append(box);
    });
  }
  function reveal(pick) {
    if (answered) return;
    answered = true;
    const winner = high(deck[i], data.examples),
      right = winner === pick;
    if (right) score++;
    const final = i === deck.length - 1;
    $('score').textContent = 'Score ' + score + ' / ' + deck.length;
    const amounts = deck[i].map(([k]) => Number(data.examples[k][6]));
    const gap = Math.round(Math.abs(amounts[0] - amounts[1]) * 100) / 100;
    $('result').textContent =
      (right ? 'You got it! ' : 'The other lot won. ') +
      'Lot ' +
      (winner ? 'B' : 'A') +
      ' sold for ' +
      dollars(gap) +
      ' more.' +
      (final ? ' Final score ' + score + ' / ' + deck.length + '.' : '');
    $('advance').hidden = false;
    $('advance').textContent = final ? 'Remix the lots ↻' : 'Next pair →';
    deck[i].forEach(([key], pos) => {
      const r = data.examples[key],
        b = $('lots').children[pos];
      b.disabled = true;
      if (winner === pos) b.classList.add('winner');
      b.lastChild.textContent =
        dollars(r[6]) + (winner === pos ? ' · Higher' : '');
      const info = el('div'),
        line = el('div', 'flow');
      info.append(
        el('b', '', 'Lot ' + (pos ? 'B' : 'A') + ' · Minimum ' + dollars(r[5])),
        el('p', 'note', r[1] + ' · ' + r[0]),
      );
      refs(line, r);
      line.append(
        action('Find in archive', () => {
          q.value = r[0];
          yr.value = r[1].slice(0, 4);
          page = 1;
          sort.value = 'recent';
          view(true);
          load('');
          q.focus();
        }),
      );
      info.append(line);
      $('proof').append(info);
    });
    $('advance').focus({ preventScroll: true });
  }
  $('advance').onclick = () => {
    i++;
    if (i >= deck.length) {
      i = score = 0;
      const candidate = shuffle(deck);
      deck = candidate.every(
        (pair) =>
          Number(data.examples[pair[0][0]][6]) !==
          Number(data.examples[pair[1][0]][6]),
      )
        ? candidate
        : cfg.rounds;
    }
    draw();
    $('lots').firstChild.focus({ preventScroll: true });
    $('game').scrollIntoView({ block: 'nearest' });
  };
  function view(search) {
    active = search;
    $('game').hidden = search;
    $('archive').hidden = !search;
    $('play').setAttribute('aria-pressed', !search);
    $('browse').setAttribute('aria-pressed', search);
    if (!search) route({ view: 'game' });
  }
  function sale(r) {
    const d = el('details'),
      s = el('summary');
    s.append(
      el('strong', '', r[4]),
      el('b', '', dollars(r[6])),
      el('small', '', place(r) + ' · ' + r[1] + ' · Minimum ' + dollars(r[5])),
    );
    d.append(s, el('p', '', 'Sale / contract ' + r[0] + ' · Whole lot in CAD'));
    if (r[8])
      d.append(
        el(
          'p',
          '',
          'This ID has different entries. Check the original files before comparing or adding amounts.',
        ),
      );
    const line = el('div', 'flow');
    refs(line, r);
    d.append(line);
    return d;
  }
  function render(focus = false) {
    if (!active || loading) return;
    const filtered = select(rows, q.value, region.value, sort.value),
      pages = Math.max(1, Math.ceil(filtered.length / step));
    page = Math.max(1, Math.min(page, pages));
    $('summary').textContent =
      count(filtered.length) +
      (filtered.length === 1 ? ' record' : ' records') +
      ' · ' +
      (yr.value === 'all' ? 'All years' : yr.value);
    $('sales').replaceChildren(
      ...filtered.slice((page - 1) * step, page * step).map(sale),
    );
    if (!filtered.length)
      $('sales').append(
        el(
          'p',
          'bad',
          'No matching sales here. Try a shorter word, a different year or clear the filters.',
        ),
      );
    $('pages').hidden = pages === 1;
    $('number').textContent = count(page) + ' / ' + count(pages);
    $('prev').disabled = page === 1;
    $('next').disabled = page >= pages;
    for (const b of $('presets').children)
      b.setAttribute('aria-pressed', q.value === b.textContent);
    route({
      view: 'sales',
      year: yr.value,
      q: q.value,
      place: region.value,
      sort: sort.value,
      page,
    });
    if (focus) {
      $('summary').tabIndex = -1;
      $('summary').focus({ preventScroll: true });
      $('summary').scrollIntoView();
    }
  }
  async function yearRows(y) {
    if (!cache.has(y))
      cache.set(
        y,
        getFile('sales/' + y + '.json')
          .then((res) => {
            if (res.length !== data.years[y])
              throw Error('Unexpected record count');
            return index(res);
          })
          .catch((err) => {
            cache.delete(y);
            throw err;
          }),
      );
    return cache.get(y);
  }
  async function load(place) {
    const id = ++request;
    loading = true;
    region.disabled = $('copy').disabled = true;
    $('summary').textContent = 'Loading the selected years…';
    $('error').hidden = true;
    $('pages').hidden = true;
    $('sales').replaceChildren();
    try {
      const files = yr.value === 'all' ? years : [yr.value];
      const found = await Promise.all(files.map(yearRows));
      if (id !== request) return;
      rows = found.flat();
      const regions = [...new Set(rows.map((m) => m.r[2]))].sort();
      options(region, [['', 'All locations'], ...regions.map((k) => [k, k])]);
      region.value = regions.includes(place) ? place : '';
      region.disabled = $('copy').disabled = loading = false;
      render();
    } catch (error) {
      if (id !== request) return;
      $('summary').textContent = 'Sales unavailable';
      $('error').hidden = false;
      $('error').replaceChildren(
        'Could not load this selection. ',
        action('Try again', () => load(place), 'btn'),
      );
    }
  }
  options(yr, [...years.map((y) => [y, y]), ['all', 'All years']]);
  yr.value = [...years, 'all'].includes(p.get('year'))
    ? p.get('year')
    : years[0];
  if (['low', 'high'].includes(p.get('sort'))) sort.value = p.get('sort');
  q.value = p.get('q') || '';
  for (const t of cfg.searches)
    $('presets').append(
      action(t, () => {
        q.value = t;
        page = 1;
        render();
      }),
    );
  $('browse').onclick = () => {
    view(true);
    if (!rows.length || loading) load(region.value);
    else render();
  };
  $('play').onclick = () => view(false);
  $('clear').onclick = () => {
    page = 1;
    q.value = region.value = '';
    sort.value = 'recent';
    render();
    q.focus();
  };
  yr.onchange = () => {
    page = 1;
    load(region.value);
  };
  q.oninput =
    sort.onchange =
    region.onchange =
      () => {
        page = 1;
        render();
      };
  $('next').onclick = () => {
    page++;
    render(true);
  };
  $('prev').onclick = () => {
    page--;
    render(true);
  };
  share($('copy'));
  draw();
  view(isArchive);
  if (isArchive) load(p.get('place'));
});
