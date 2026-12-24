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
import {
  index,
  select,
  shuffle,
  dollars,
  higherLot,
  difference,
  scaleFor,
  canPlay,
  playable,
  drawPair,
  pairParams,
  challengeKeys,
  resolvePair,
  mentionsContract,
} from './model.mjs';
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
  const art = new Map(cfg.rounds.flat().map(([id, name]) => [id, name]));
  let challenge = null,
    matches = [],
    classicPick = null;
  const pair = () => challenge ?? deck[i].map(([key]) => data.examples[key]);

  function priceBar(r, scale, showMinimum) {
    const track = el('span', 'track');
    track.setAttribute('aria-hidden', 'true');
    const bar = el('span', 'bar');
    bar.style.width = scale.percent(r[6]) + '%';
    track.append(bar);
    if (showMinimum && Number(r[5]) >= 0) {
      const tick = el('i', 'bidKey');
      tick.style.left = scale.percent(r[5]) + '%';
      track.append(tick);
    }
    return track;
  }

  function focusGame() {
    const next = answered ? $('advance') : $('lots').firstChild;
    next.focus({ preventScroll: true });
    $('app').scrollIntoView({ block: 'start' });
  }

  function draw() {
    answered = false;
    $('lots').replaceChildren();
    $('proof').replaceChildren();
    $('round').textContent = challenge
      ? 'Single challenge'
      : 'Round ' + (i + 1) + ' of ' + deck.length;
    $('score').textContent = 'Score ' + score + ' / ' + deck.length;
    $('score').hidden = !!challenge;
    $('classic').hidden = !challenge;
    $('classic').textContent = 'Back to the ' + deck.length + ' rounds';
    $('result').textContent = 'Choose a lot to reveal both prices.';
    $('advance').hidden = true;
    pair().forEach((r, pos) => {
      const choice = pos ? 'B' : 'A',
        box = action('', () => reveal(pos), 'lot');
      const heading = el('span', 'top');
      heading.append(el('b', '', 'Lot ' + choice), el('span', '', place(r)));
      let picture;
      if (art.has(r[0])) {
        picture = el('img');
        picture.src = './art/' + art.get(r[0]) + '.svg';
        picture.alt = '';
      } else {
        picture = el('span', 'ticket', r[1].slice(0, 4));
        picture.append(el('span', '', r[0]));
      }
      box.append(
        heading,
        picture,
        el('strong', '', r[4]),
        el('em', '', 'Choose ' + choice),
      );
      $('lots').append(box);
    });
    if (!challenge && classicPick !== null) reveal(classicPick, true);
  }

  function findSales(r, term) {
    q.value = term;
    yr.value = r[1].slice(0, 4);
    page = 1;
    sort.value = 'recent';
    view(true);
    load('');
    focusResults();
  }

  function reveal(pick, restoring = false) {
    if (answered) return;
    answered = true;
    const lots = pair();
    const winner = higherLot(lots),
      right = winner === pick;
    if (!challenge) {
      classicPick = pick;
      if (right && !restoring) score++;
    }
    const final = !challenge && i === deck.length - 1;
    $('score').textContent = 'Score ' + score + ' / ' + deck.length;
    const gap = difference(lots[0][6], lots[1][6]);
    $('result').textContent =
      (right ? 'You got it! ' : 'The other lot won. ') +
      'Lot ' +
      (winner ? 'B' : 'A') +
      ' sold for ' +
      dollars(gap) +
      ' more.' +
      (final ? ' Final score ' + score + ' / ' + deck.length + '.' : '');
    $('advance').hidden = false;
    $('advance').textContent = challenge
      ? matches.length
        ? 'Back to results →'
        : 'Search all sales →'
      : final
        ? 'Remix the lots ↻'
        : 'Next pair →';
    const scale = scaleFor(lots);
    lots.forEach((r, pos) => {
      const b = $('lots').children[pos];
      b.disabled = true;
      if (winner === pos) b.classList.add('winner');
      if (pick === pos) b.querySelector('b').append(' · You');
      b.lastChild.textContent =
        dollars(r[6]) + (winner === pos ? ' · Higher' : '');
      b.append(priceBar(r, scale, false));
      const info = el('div'),
        line = el('div', 'flow');
      info.append(
        el('b', '', 'Lot ' + (pos ? 'B' : 'A') + ' · Minimum ' + dollars(r[5])),
        el('p', 'note', r[1] + ' · ' + r[0]),
      );
      const related = cfg.related?.[art.get(r[0])];
      if (related)
        line.append(
          action(
            'Search “' + related + '”',
            () => findSales(r, related),
            'btn',
          ),
        );
      line.append(action('Find in archive', () => findSales(r, r[0])));
      refs(line, r);
      info.append(line);
      $('proof').append(info);
    });
    if (!restoring) {
      $('advance').focus({ preventScroll: true });
      $('answer').scrollIntoView({ block: 'nearest' });
    }
  }
  $('advance').onclick = () => {
    if (challenge) {
      $('browse').click();
      $('browse').focus({ preventScroll: true });
      return;
    }
    classicPick = null;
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
    focusGame();
  };
  function view(search) {
    active = search;
    $('challengeStatus').hidden = true;
    $('game').hidden = search;
    $('archive').hidden = !search;
    $('play').setAttribute('aria-pressed', !search);
    $('browse').setAttribute('aria-pressed', search);
    if (!search) route(challenge ? pairParams(challenge) : { view: 'game' });
  }

  function setPair(next) {
    challenge = next;
    draw();
    view(false);
    focusGame();
  }
  $('classic').onclick = () => setPair(null);
  $('drawPair').onclick = () => {
    if (!loading && canPlay(matches)) setPair(drawPair(matches));
  };
  share(
    $('challenge'),
    () =>
      location.origin +
      location.pathname +
      '#' +
      new URLSearchParams(pairParams(pair())),
  );

  async function openChallenge(selection) {
    const id = ++request;
    active = false;
    $('archive').hidden = true;
    $('game').hidden = true;
    $('challengeStatus').hidden = false;
    $('challengeStatus').textContent = 'Finding both lots…';
    try {
      const keys = challengeKeys(selection, years);
      const files = await Promise.all(keys.map(([year]) => yearRows(year)));
      if (id !== request) return;
      challenge = resolvePair(keys, files);
      draw();
      view(false);
    } catch {
      if (id !== request) return;
      challenge = null;
      draw();
      view(false);
      $('challengeStatus').hidden = false;
      $('challengeStatus').textContent =
        'That challenge could not be loaded. Try the regular game instead.';
    }
  }
  function sale(r, scale) {
    const d = el('details'),
      s = el('summary');
    s.append(
      el('strong', '', r[4]),
      el('b', '', dollars(r[6])),
      el('small', '', place(r) + ' · ' + r[1] + ' · Minimum ' + dollars(r[5])),
      priceBar(r, scale, true),
    );
    if (mentionsContract(r))
      s.append(
        el('small', 'warning', 'Contract mentioned · Check terms in source'),
      );
    if (r[8]) s.append(el('small', 'warning', 'Multiple versions of this ID'));
    d.append(s);
    if (playable(r)) {
      const caption =
        Number(r[5]) === Number(r[6])
          ? 'Sold at the minimum bid'
          : dollars(difference(r[6], r[5])) +
            (Number(r[6]) > Number(r[5])
              ? ' above the minimum bid'
              : ' below the minimum bid');
      const lens = el('div', 'lens');
      const localScale = scaleFor([r]);
      const labels = el('div', 'row');
      labels.append(
        el('span', '', '$0'),
        el('span', '', dollars(localScale.max)),
      );
      lens.append(
        el('strong', '', caption),
        priceBar(r, localScale, true),
        labels,
      );
      d.append(lens);
    }
    d.append(el('p', '', 'Sale / contract ' + r[0] + ' · Whole lot in CAD'));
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
    matches = select(rows, q.value, region.value, sort.value);
    const pages = Math.max(1, Math.ceil(matches.length / step));
    page = Math.max(1, Math.min(page, pages));
    $('summary').textContent =
      count(matches.length) +
      (matches.length === 1 ? ' record' : ' records') +
      ' · ' +
      (yr.value === 'all' ? 'All years' : yr.value) +
      (region.value ? ' · ' + region.value : '') +
      (q.value.trim() ? ' · “' + q.value.trim() + '”' : '');
    const visible = matches.slice((page - 1) * step, page * step);
    const scale = scaleFor(visible);
    $('comparison').hidden = !visible.length;
    $('range').textContent = 'This page · $0 to ' + dollars(scale.max);
    const available = canPlay(matches);
    $('drawPair').disabled = !available;
    $('drawHint').textContent = available
      ? 'Guess between two random lots from all matches.'
      : 'Try a broader search for two different prices on eligible lots.';
    $('sales').replaceChildren(...visible.map((r) => sale(r, scale)));
    if (!matches.length)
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
    if (focus) focusResults();
  }
  function focusResults() {
    $('summary').tabIndex = -1;
    $('summary').focus({ preventScroll: true });
    $('summary').scrollIntoView();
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
    $('comparison').hidden = true;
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
  q.value = (p.get('q') || '').slice(0, q.maxLength);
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
    $('app').scrollIntoView({ block: 'start' });
  };
  $('play').onclick = () => {
    if (!$('challengeStatus').hidden) request++;
    view(false);
    $('app').scrollIntoView({ block: 'start' });
  };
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
  q.onkeydown = (event) => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      focusResults();
    }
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
  // A pasted challenge may be a fragment change in the current tab.
  window.addEventListener('hashchange', () => {
    const next = params();
    if (next.get('view') === 'challenge') openChallenge(next);
  });
  if (p.get('view') === 'challenge') openChallenge(p);
  else {
    view(isArchive);
    if (isArchive) load(p.get('place'));
  }
});
