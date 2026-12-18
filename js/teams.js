const TORD = [
  ['C', 'Z'],
  ['A', 'Y'],
  ['B', 'X'],
  ['A', 'Z'],
  ['C', 'X'],
  ['B', 'Y'],
  ['A', 'X'],
  ['B', 'Z'],
  ['C', 'Y'],
];
let TS = null;
const tsKey = (t) => (t.t === 'p' ? 'p' + t.p + ':' + t.a + '-' + t.b : 'd' + t.key);
function tsTeams(t) {
  const c = C();
  if (t.t === 'p') {
    const pl = c.pools[t.p];
    return [pl[t.a - 1], pl[t.b - 1]];
  }
  const m = findM(t.key);
  return m ? [m.a, m.b] : [];
}
const tsNew = () => ({
  b: Array.from({ length: 9 }, () => ['', '']),
  sub: [
    { who: '', at: 2 },
    { who: '', at: 2 },
  ],
});
function tsGet() {
  const d = relayRecord(tsKey(TS));
  if (!d) return tsNew();
  const n = tsNew();
  return Object.assign(n, d, { sub: d.sub || n.sub });
}
function tsEdit() {
  const c = C(),
    k = tsKey(TS);
  if (!relayRecord(k)) c.ts[k] = tsNew();
  const d = c.ts[k];
  if (!d.sub) d.sub = tsNew().sub;
  if (!d.t) d.t = tsTeams(TS);
  return d;
}
function fid(T, letter, side, i, d) {
  const k = (side ? 'XYZ' : 'ABC').indexOf(letter),
    sb = d && d.sub && d.sub[side],
    rsv = !!(sb && sb.who === letter && i + 1 >= (+sb.at || 99));
  return { name: (rsv ? (T.m || [])[3] : (T.m || [])[k]) || '', rsv };
}
function tsSums(bs) {
  let x = 0,
    y = 0;
  const cum = bs.map((r) => {
    x += isInt(r[0]) ? +r[0] : 0;
    y += isInt(r[1]) ? +r[1] : 0;
    return [x, y];
  });
  return { cum, L: x, R: y };
}
function openTS(kind, x, a, b) {
  const t = kind === 'p' ? { t: 'p', p: x, a, b } : { t: 'd', key: x };
  if (kind === 'p' && (plock(x) || dk())) return;
  if (kind === 'd' && !deReady()) return;
  const ids = tsTeams(t);
  if (ids[0] == null || ids[1] == null || ids[0] === 'bye' || ids[1] === 'bye') return;
  TS = t;
  let d = $('#tsm');
  if (!d) {
    d = document.createElement('div');
    d.id = 'tsm';
    d.className = 'modal';
    d.onclick = (e) => {
      if (e.target === d) closeTS();
    };
    document.body.appendChild(d);
  }
  document.body.style.overflow = 'hidden';
  drawTS();
}
function closeTS() {
  const d = $('#tsm');
  if (d) d.remove();
  document.body.style.overflow = '';
  TS = null;
}
function drawTS() {
  if (!TS) return;
  const c = C(),
    [i1, i2] = tsTeams(TS),
    T = [c.players[i1], c.players[i2]],
    d = tsGet(),
    S = tsSums(d.b);
  const dz = relayEditBlocked() ? 'disabled' : '';
  const lab = (side, letter, i) => {
    const f = fid(T[side], letter, side, i, d);
    return letter + ' ' + esc(f.name) + (f.rsv ? '<small class="mut">(' + L('補', 'sub') + ')</small>' : '');
  };
  const subRow = (side) => {
    const sb = d.sub[side];
    return `<div class="row" style="margin:6px 0"><b>${esc(T[side].name)}</b><span>${L('交代', 'Sub')}</span><select ${dz} onchange="tsSub(${side},'who',this.value)"><option value="">${L('なし', 'none')}</option>${[...(side ? 'XYZ' : 'ABC')].map((l) => `<option value="${l}" ${sb.who === l ? 'selected' : ''}>${l}</option>`).join('')}</select><span>${L('を補欠', '→ reserve')} ${esc((T[side].m || [])[3] || L('(未入力)', '(no name)'))} ${L('に、', 'from relay')}</span><select ${dz} onchange="tsSub(${side},'at',this.value)">${[2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<option value="${n}" ${+sb.at === n ? 'selected' : ''}>${n}</option>`).join('')}</select><span>${L('リレー目から', '')}</span></div>`;
  };
  $('#tsm').innerHTML =
    `<div class="mbox"><h3>${esc(T[0].name)} vs ${esc(T[1].name)}</h3><p class="mut"><small>${L('各リレーの得点を入力します。9リレーすべての両側の得点入力後に試合結果へ反映します。目標は5・10…45です。', 'Enter touches for both sides in all 9 relays. The match score is recorded only when all 9 relays are entered (targets 5, 10 … 45).')}</small></p>
<div class="tw"><table class="tbl"><tr><th>#</th><th class="l">${esc(T[0].name)}</th><th></th><th></th><th class="l">${esc(T[1].name)}</th><th>${L('累計', 'Total')}</th></tr>` +
    TORD.map(
      ([a, b], i) =>
        `<tr><td>${i + 1}<br><small>${5 * (i + 1)}</small></td><td class="l">${lab(0, a, i)}</td><td><input class="sc tsi" type="text" autocomplete="off" inputmode="numeric" min="0" step="1" onkeydown="if(['-','+','.','e','E',','].includes(event.key))event.preventDefault()" data-id="ts${i}a" ${dz} value="${esc(d.b[i][0])}" onchange="tsIn(${i},0,sv(this))"></td><td><input class="sc tsi" type="text" autocomplete="off" inputmode="numeric" min="0" step="1" onkeydown="if(['-','+','.','e','E',','].includes(event.key))event.preventDefault()" data-id="ts${i}b" ${dz} value="${esc(d.b[i][1])}" onchange="tsIn(${i},1,sv(this))"></td><td class="l">${lab(1, b, i)}</td><td id="tc${i}">${S.cum[i][0]}-${S.cum[i][1]}</td></tr>`,
    ).join('') +
    `</table></div><p><b id="tt">${L('合計', 'Total')} ${S.L} - ${S.R}</b> <small id="relayProgress">${relayProgress(d)}</small></p>${subRow(0)}${subRow(1)}<div class="row"><button class="btn" onclick="closeTS()">${L('閉じる', 'Close')}</button><button class="btn s sm" onclick="printOneSheet()">${L('この対戦の記録用紙を印刷', 'Print this sheet')}</button><button class="btn d sm" ${dz} onclick="tsClear()">${L('リレー記録を消す', 'Clear relay sheet')}</button></div></div>`;
}
function tsSub(side, f, v) {
  if (relayEditBlocked()) return;
  const d = tsEdit();
  d.sub[side][f] = f === 'at' ? +v : v;
  save();
  drawTS();
}
function relayComplete(d) {
  return d.b.length === 9 && d.b.every((r) => isInt(r[0]) && isInt(r[1]));
}
function relayProgress(d) {
  const n = d.b.filter((r) => isInt(r[0]) && isInt(r[1])).length;
  return (
    n +
    '/9 · ' +
    (n === 9
      ? safetyText('入力完了', 'Entered', '已輸入', 'Saisi', 'Introducido')
      : safetyText(
          '試合中・結果未確定',
          'In progress · result pending',
          '進行中・結果未確認',
          'En cours · résultat en attente',
          'En curso · resultado pendiente',
        ))
  );
}
function syncRelayResult(t, d) {
  const c = C(),
    pool = t.t === 'p',
    key = pool ? t.p + ':' + t.a + '-' + t.b : t.key,
    store = pool ? c.ps : c.de,
    old = store[key];
  if (!d || !relayComplete(d)) {
    delete store[key];
    return;
  }
  const S = tsSums(d.b),
    x = String(S.L),
    y = String(S.R),
    flag = old?.[0] === x && old?.[1] === y ? (old[2] ?? '') : '';
  store[key] = [x, y, flag, ...(pool ? [] : [tsTeams(t).join('|')])];
}
function tsIn(i, side, val) {
  if (
    relayEditBlocked() ||
    !Number.isInteger(i) ||
    i < 0 ||
    i > 8 ||
    ![0, 1].includes(side) ||
    !validScore(val, 45)
  )
    return;
  const current = tsGet(),
    next = current.b.map((r) => r.slice());
  next[i][side] = val;
  const S = tsSums(next);
  if (S.cum.some((r, j) => r.some((v) => v > 5 * (j + 1)))) {
    toast(
      safetyText(
        '累計得点がリレーの上限を超えています。',
        'Cumulative score exceeds the relay target.',
        '累計得分超過接力上限。',
        'Le total dépasse la limite du relais.',
        'El total supera el límite del relevo.',
      ),
    );
    drawTS();
    return;
  }
  const before = TS.t === 'd' ? bracketBefore() : null;
  const d = tsEdit();
  d.b = next;
  syncRelayResult(TS, d);
  if (before && !bracketReconcile(before)) {
    drawTS();
    render();
    return;
  }
  save();
  render();
  d.b.forEach((_, j) => {
    const e = $('#tc' + j);
    if (e) e.textContent = S.cum[j][0] + '-' + S.cum[j][1];
  });
  const t = $('#tt');
  if (t) t.textContent = L('合計', 'Total') + ' ' + S.L + ' - ' + S.R;
  const p = $('#relayProgress');
  if (p) p.textContent = relayProgress(d);
}
function tsClear() {
  if (relayEditBlocked()) return;
  const c = C(),
    k = tsKey(TS);
  if (!relayRecord(k)) return;
  const before = TS.t === 'd' ? bracketBefore() : null;
  delete c.ts[k];
  syncRelayResult(TS, null);
  if (before && !bracketReconcile(before)) {
    drawTS();
    render();
    return;
  }
  save();
  render();
  drawTS();
}
function memberStats() {
  const c = C(),
    m = {};
  const live = new Map(
    allM(deData())
      .filter((m) => m.live)
      .map((m) => ['d' + m.key, m.a + '|' + m.b]),
  );
  Object.entries(c.ts || {}).forEach(([k, d]) => {
    if (!d || !d.b || !d.t || (k.startsWith('p') ? !relayRecord(k) : live.get(k) !== d.t.join('|'))) return;
    const T = [c.players[d.t[0]], c.players[d.t[1]]];
    if (!T[0] || !T[1]) return;
    d.b.forEach((r, i) => {
      if (!isInt(r[0]) || !isInt(r[1])) return;
      const x = +r[0],
        y = +r[1];
      [
        [0, TORD[i][0], x, y],
        [1, TORD[i][1], y, x],
      ].forEach(([side, letter, a, b]) => {
        const f = fid(T[side], letter, side, i, d),
          nm = f.name || letter,
          id = d.t[side],
          key = id + '|' + nm + (f.rsv ? '*' : '');
        const e =
          m[key] ||
          (m[key] = { team: id, tname: T[side].name, name: nm, rsv: f.rsv, rel: 0, win: 0, TS: 0, TR: 0 });
        e.rel++;
        if (a > b) e.win++;
        e.TS += a;
        e.TR += b;
      });
    });
  });
  return Object.values(m).sort(
    (p, q) => p.team - q.team || p.rsv - q.rsv || String(p.name).localeCompare(String(q.name), 'ja'),
  );
}
function memberHTML() {
  const rows = memberStats();
  if (!rows.length) return '';
  return (
    `<section><h2>${L('メンバー別成績(リレー記録から)', 'Fencer stats (from relay sheets)')}</h2><div class="tw"><table class="tbl"><tr><th class="l">${L('チーム', 'Team')}</th><th class="l">${L('選手', 'Fencer')}</th><th>${L('出場', 'Relays')}</th><th>${L('勝', 'Won')}</th><th>${L('得点', 'TS')}</th><th>${L('失点', 'TR')}</th><th>${L('得失点', 'Ind')}</th></tr>` +
    rows
      .map(
        (e) =>
          `<tr><td class="l">${esc(e.tname)}</td><td class="l">${esc(e.name)}${e.rsv ? ' <small class="mut">(' + L('補欠', 'reserve') + ')</small>' : ''}</td><td>${e.rel}</td><td>${e.win}</td><td>${e.TS}</td><td>${e.TR}</td><td>${e.TS - e.TR > 0 ? '+' : ''}${e.TS - e.TR}</td></tr>`,
      )
      .join('') +
    '</table></div></section>'
  );
}
function tsPage(id1, id2, title, info, d, first) {
  const c = C(),
    T1 = id1 == null ? null : c.players[id1],
    T2 = id2 == null ? null : c.players[id2],
    S = d ? tsSums(d.b) : null;
  const nm = (T, letter, side, i) => {
    if (!T) return letter;
    const f = fid(T, letter, side, i, d);
    return esc(letter + ' ' + f.name) + (f.rsv && d ? '(補)' : '');
  };
  return (
    `<div class="tsp ${first ? '' : 'pgb'}"><h2>${esc(title)}</h2><p><b>${T1 ? esc(T1.name) : '__________'}</b> vs <b>${T2 ? esc(T2.name) : '__________'}</b></p><p>${L('ピスト', 'Strip')} ${esc(info.strip || '_____')} · ${L('審判', 'Referee')} ${esc(info.ref || '__________')} · ${L('開始', 'Start')} ${esc(info.time || '_____')}</p>
<table class="tbl"><tr><th>#</th><th class="l">${T1 ? esc(T1.name) : L('チーム1', 'Team 1')}</th><th>${L('得点', 'Pts')}</th><th>${L('得点', 'Pts')}</th><th class="l">${T2 ? esc(T2.name) : L('チーム2', 'Team 2')}</th><th>${L('累計', 'Total')}</th><th>${L('目標', 'Goal')}</th></tr>` +
    TORD.map(
      ([a, b], i) =>
        `<tr class="bl"><td>${i + 1}</td><td class="l">${nm(T1, a, 0, i)}</td><td>${d ? esc(d.b[i][0]) : ''}</td><td>${d ? esc(d.b[i][1]) : ''}</td><td class="l">${nm(T2, b, 1, i)}</td><td>${S && (d.b[i][0] !== '' || d.b[i][1] !== '') ? S.cum[i][0] + '-' + S.cum[i][1] : ''}</td><td>${5 * (i + 1)}</td></tr>`,
    ).join('') +
    `</table><p>${L('交代', 'Substitution')}: ________________ / ________________</p><p>${L('合計', 'Total')}: ______ - ______ &nbsp; ${L('勝者', 'Winner')}: ____________ &nbsp; ${L('署名', 'Sign')}: ____________</p></div>`
  );
}
function printHTML(html) {
  const el = $('#pa');
  el.innerHTML = html;
  document.body.style.removeProperty('--pz');
  document.body.classList.add('pall');
  setPaper();
  setTimeout(() => window.print(), 50);
}
function printTeamSheets() {
  const c = C(),
    pages = [];
  c.pools.forEach((pl, p) =>
    getBouts(pl.length).forEach(([a, b], i) =>
      pages.push([pl[a - 1], pl[b - 1], L('プール', 'Pool ') + (p + 1) + ' #' + (i + 1), c.pinfo[p] || {}]),
    ),
  );
  if (c.pools.length || c.noPool) {
    const D = deData();
    [
      ...D.rounds.flatMap((ms, r) => ms.map((m, i) => [m, rname(D.size / 2 ** r) + ' ' + (i + 1)])),
      ...(D.bm ? [[D.bm, L('3位決定戦', 'Bronze bout')]] : []),
    ].forEach(([m, t]) => {
      if (m.bye) return;
      pages.push([
        m.a === undefined || m.a === 'bye' ? null : m.a,
        m.b === undefined || m.b === 'bye' ? null : m.b,
        t,
        Object.assign({}, c.minfo[m.key] || {}),
      ]);
    });
  }
  PR = true;
  let h;
  try {
    h =
      `<h1 class="ph">${esc(G.title || '')} — ${esc(catName(c, G.cur))}</h1><small>${L('団体戦 記録用紙', 'Team match sheets')}</small>` +
      pages.map((x, n) => tsPage(x[0], x[1], x[2], x[3], null, n === 0)).join('');
  } finally {
    PR = false;
  }
  printHTML(h);
}
function printOneSheet() {
  if (!TS) return;
  const c = C(),
    ids = tsTeams(TS),
    d = tsGet(),
    info = TS.t === 'p' ? c.pinfo[TS.p] || {} : c.minfo[TS.key] || {};
  PR = true;
  let h;
  try {
    h = tsPage(ids[0], ids[1], L('対戦記録', 'Match sheet'), info, d, true);
  } finally {
    PR = false;
  }
  printHTML(h);
}
