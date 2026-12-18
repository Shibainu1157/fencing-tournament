// Only public columns and calculated scores leave the organizer page.
function gridStatuses() {
  const q = qualData();
  return new Map(
    q.rows.map((r) => [
      r.id,
      r.tone === 'advance'
        ? q.D
          ? 'advance'
          : 'possible'
        : r.tone === 'drop'
          ? q.D
            ? 'drop'
            : 'risk'
          : r.tone,
    ]),
  );
}
function gridData(p, statuses) {
  const c = C(),
    inf = c.pinfo[p] || {},
    stats = poolStats(p);
  let prev = null;
  [...stats.rows]
    .filter((r) => !r.st && r.M)
    .sort(cmpS)
    .forEach((r, i) => {
      r.rank = prev && prev.ratio === r.ratio && prev.ind === r.ind && prev.TS === r.TS ? prev.rank : i + 1;
      prev = r;
    });
  const rows = stats.rows.map((r) => ({
    name: pn(r.id),
    club: clubOf(r.id),
    v: r.V,
    m: r.M,
    ts: r.TS,
    tr: r.TR,
    rank: r.rank,
    st: r.st || undefined,
    status: statuses?.get(r.id) || undefined,
  }));
  let started = false;
  const bouts = getBouts(rows.length).map(([a, b]) => {
    const key = p + ':' + a + '-' + b,
      au = autoRes(p, a, b),
      o = poolOutcome(key),
      v = c.ps[key];
    if (v && (v[0] !== '' || v[1] !== '')) started = true;
    const z = au?.t === 'void' ? null : o || au;
    return [
      a - 1,
      b - 1,
      z?.x ?? null,
      z?.y ?? null,
      z?.w ?? -1,
      z?.t === 'ff' ? 'f' : z?.t === 'skip' || au?.t === 'void' ? 'x' : z?.w === -1 ? '?' : '',
    ];
  });
  return {
    p,
    rows,
    bouts,
    strip: inf.strip || '',
    ref: inf.ref || '',
    time: inf.time || '',
    done: stats.done,
    state: plock(p)
      ? 'fixed'
      : stats.done === stats.total
        ? 'pending'
        : started || stats.done
          ? 'live'
          : 'idle',
  };
}
function gridGroups() {
  const statuses = gridStatuses();
  return C().pools.map((_, p) => gridData(p, statuses));
}
function hostGrid(p) {
  const html = PoolGrid.table(
    gridData(p),
    G.lang,
    PR || G.pv !== 'stand' ? 'grid' : 'stand',
    !PR && !plock(p) && !dk(),
  );
  return PR ? html.replace(/<button [^>]*>/g, '<span>').replaceAll('</button>', '</span>') : html;
}
function refreshSheet(p) {
  const el = $('#ps' + p);
  if (!el) return;
  if (G.pv === 'in') {
    el.innerHTML = stHTML(p);
    filterGrids();
  } else {
    const x = el.querySelector('.pg-scroll')?.scrollLeft || 0;
    el.innerHTML = hostGrid(p);
    el.querySelector('.pg-scroll').scrollLeft = x;
    filterGrids();
  }
  const ctl = $('#poolCtl' + p);
  if (ctl) ctl.outerHTML = poolTools(p);
}
function editGrid(p, idx, card) {
  if (plock(p) || dk() || G.tab !== 1) return;
  const pairs = getBouts(C().pools[p].length),
    [a, b] = pairs[idx];
  const el = $('#pgEditor' + p);
  el.innerHTML =
    '<div class="pg-focus"><button type="button" class="btn sm s" onclick="this.parentNode.remove()">' +
    PoolGrid.tr('close', G.lang) +
    '</button>' +
    boutHTML(p, a, b, idx) +
    '</div>';
  el.scrollIntoView({ block: 'nearest' });
  el.querySelector('input:not(:disabled)')?.focus({ preventScroll: true });
}
function filterGrids() {
  const q = $('#pgSearch')?.value.trim() || '';
  let count = 0;
  document.querySelectorAll('[data-host-pool]').forEach((s) => {
    const p = +s.dataset.hostPool;
    const matches = C().pools[p].map((id) => PoolGrid.match(C().players[id], q));
    s.hidden = !matches.some(Boolean);
    if (!s.hidden) count++;
    s.querySelectorAll('[data-row]').forEach((el) =>
      el.classList.toggle('found', !!q && matches[+el.dataset.row]),
    );
  });
  if ($('#pgNone')) $('#pgNone').hidden = !!count;
}
PoolGrid.bind(document.getElementById('app'), (p) => gridData(p, gridStatuses()), editGrid);
