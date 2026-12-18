function rankTable(D) {
  const R = D.R,
    np = C().noPool,
    same = (a, b) => !np && a.ratio === b.ratio && a.ind === b.ind && a.TS === b.TS && a.st === b.st,
    tb = !PR && !np && !dk();
  const grp = R.map((r, i) => {
    let s0 = i,
      e = i;
    while (s0 > 0 && same(R[s0 - 1], r)) s0--;
    while (e < R.length - 1 && same(R[e + 1], r)) e++;
    return [s0, e];
  });
  return (
    `<table class="tbl"><tr><th>${L('順位', 'Rank')}</th><th class="l">${NM()}</th><th class="l">${L('所属', 'Club')}</th><th>${L('プール', 'Pool')}</th><th>${L('勝率', 'V/M')}</th><th>${L('得失点', 'Ind')}</th><th>${L('得点', 'TS')}</th><th>${L('進出状況', 'Status')}</th>${tb ? '<th></th>' : ''}</tr>` +
    R.map((r, i) => {
      const bye = D.Q.slice(0, D.seedCount).some((q) => q.id === r.id),
        [g0, g1] = grp[i],
        tie = g1 > g0;
      return `<tr class="${D.inQ.has(r.id) ? '' : 'out'}"><td><b>${r.rank}</b>${tie ? '<small>=</small>' : ''}</td><td class="l">${esc(pn(r.id))}</td><td class="l">${esc(clubOf(r.id))}</td><td>${r.p < 0 ? '—' : r.p + 1}</td><td>${r.ratio.toFixed(2)}</td><td>${r.ind > 0 ? '+' : ''}${r.ind}</td><td>${r.TS}</td><td>${r.st || D.status[r.id] ? stLabel(r.st || D.status[r.id]) : bye ? L('シード', 'Seed') : D.inQ.has(r.id) ? '✓' : '✗'}</td>${tb ? `<td>${tie ? `${i === g0 ? `<button class="x tbtn" onclick="tbDraw(${r.id})" aria-label="draw" title="${L('抽選', 'Draw')}">🎲</button>` : ''}<button class="x tbtn" ${i === g0 ? 'disabled' : ''} onclick="tbMove(${r.id},-1)" aria-label="up">▲</button><button class="x tbtn" ${i === g1 ? 'disabled' : ''} onclick="tbMove(${r.id},1)" aria-label="down">▼</button>` : ''}</td>` : ''}</tr>`;
    }).join('') +
    '</table>'
  );
}
function tieGroupsOf(R) {
  const same = (a, b) => a.ratio === b.ratio && a.ind === b.ind && a.TS === b.TS && a.st === b.st,
    g = [];
  let i = 0;
  while (i < R.length) {
    let j = i;
    while (j + 1 < R.length && same(R[i], R[j + 1])) j++;
    if (j > i) g.push(R.slice(i, j + 1).map((r) => r.id));
    i = j + 1;
  }
  return g;
}
function shuf(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function tbDraw(id) {
  if (dk()) return;
  const c = C(),
    g = tieGroupsOf(ranking()).find((x) => x.includes(id));
  if (!g) return;
  c.tbo.push(shuf(g));
  if (c.tbo.length > 60) c.tbo.shift();
  save();
  render();
  toast(L('抽選しました', 'Drawn'));
}
function tbDrawAll() {
  if (dk()) return;
  const c = C(),
    gs = tieGroupsOf(ranking());
  if (!gs.length) return;
  gs.forEach((g) => c.tbo.push(shuf(g)));
  while (c.tbo.length > 60) c.tbo.shift();
  save();
  render();
  toast(L('同率をすべて抽選しました', 'All ties drawn'));
}
function tbMove(id, dir) {
  if (dk()) return;
  const c = C(),
    R = ranking(),
    same = (a, b) => a.ratio === b.ratio && a.ind === b.ind && a.TS === b.TS && a.st === b.st,
    i = R.findIndex((r) => r.id === id);
  if (i < 0) return;
  let s0 = i,
    e = i;
  while (s0 > 0 && same(R[s0 - 1], R[i])) s0--;
  while (e < R.length - 1 && same(R[e + 1], R[i])) e++;
  const ids = R.slice(s0, e + 1).map((r) => r.id),
    a = ids.indexOf(id),
    b = a + dir;
  if (b < 0 || b >= ids.length) return;
  [ids[a], ids[b]] = [ids[b], ids[a]];
  c.tbo.push(ids);
  if (c.tbo.length > 60) c.tbo.shift();
  save();
  render();
}
/* ---------- 4 results ---------- */
const mems = (id) => (C().players[id].m || []).filter(Boolean).join('・');
function medal(p) {
  return p === 1 ? '🥇' : p === 2 ? '🥈' : p === 3 ? '🥉' : '';
}
function rankHeading() {
  return C().noPool ? L('シード', 'Seed') : L('プール順位', 'Pool rank');
}
function finalTable(D) {
  const { P, done } = placements(D);
  const list = finalList(D, P);

  return {
    done,
    html:
      `<table class="tbl"><tr><th>${L('順位', 'Place')}</th><th class="l">${NM()}</th><th class="l">${L('所属', 'Club')}</th>${isT() ? `<th class="l">${L('メンバー', 'Members')}</th>` : ''}<th>${rankHeading()}</th></tr>` +
      list
        .map(
          (x) =>
            `<tr><td><b>${x.label}</b> <span class="medal">${medal(x.pl)}</span></td><td class="l">${esc(pn(x.r.id))}</td><td class="l">${esc(clubOf(x.r.id))}</td>${isT() ? `<td class="l">${esc(mems(x.r.id))}</td>` : ''}<td>${x.r.rank}</td></tr>`,
        )
        .join('') +
      '</table>',
  };
}
