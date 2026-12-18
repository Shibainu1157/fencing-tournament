const nmx = (x) => (x === 'bye' ? 'BYE' : x === undefined ? L('未定', 'TBD') : esc(pn(x)));
function mLabel(D, m) {
  const k = String(m.key);
  if (k === 'b') return L('3位決定戦', 'Bronze bout');
  if (k.startsWith('rb')) return L('3位決定(復活戦)', 'Third place (rep.)') + (k === 'rb1' ? ' B' : ' A');
  if (k.startsWith('rp')) return L('復活戦', 'Repechage') + (k[2] === '1' ? ' B' : ' A');
  const [r, i] = k.split('-').map(Number);
  return rname(D.size / 2 ** r) + ' ' + (i + 1);
}
function qItems() {
  const c = C(),
    it = [];
  c.pools.forEach((pl, p) => {
    const s = poolStats(p),
      inf = c.pinfo[p] || {};
    it.push({
      t: 'pool',
      key: 'P' + p,
      p,
      done: s.done >= s.total && !s.pend,
      st: inf.st || '',
      strip: inf.strip || '',
      ref: inf.ref || '',
      time: '',
      title: L('プール', 'Pool ') + (p + 1),
      names: pl.map(pn),
      prog: s.done + '/' + s.total,
    });
  });
  if (deReady() && (c.pools.length || c.noPool)) {
    const D = deData();
    allM(D).forEach((m) => {
      if (m.bye) return;
      const mi = c.minfo[m.key] || {};
      it.push({
        t: 'de',
        key: m.key,
        m,
        done: m.w !== undefined,
        live: !!m.live,
        st: mi.st || '',
        strip: mi.strip || '',
        ref: mi.ref || '',
        time: mi.time || '',
        title: mLabel(D, m),
      });
    });
  }
  return it;
}
function whoText(x) {
  return x.t === 'pool' ? x.names.map(esc).join(' / ') : nmx(x.m.a) + ' <small>vs</small> ' + nmx(x.m.b);
}

function qCard(x) {
  const c = C(),
    N = c.nstrip || 4,
    sel = `<select class="qs" onchange="qSet('${x.key}','strip',this.value)"><option value="">${L('ピスト未定', 'No strip')}</option>${Array.from({ length: Math.max(N, +x.strip || 0) }, (_, i) => `<option value="${i + 1}" ${String(x.strip) === String(i + 1) ? 'selected' : ''}>${L('ピスト', 'Strip ')}${i + 1}</option>`).join('')}</select>`;
  const stl = x.st === 'running' ? L('試合中', 'In progress') : L('待機', 'Waiting');
  let score = '';
  if (x.t === 'de' && x.live) {
    const v = deVal(x.key, x.m.a, x.m.b);
    score = `<div class="in" style="margin:8px 0 0">${sin('q' + x.key + 'a', v[0], `sdq('${x.key}',0,sv(this))`, deBlocked() || relayHas('d' + x.key))}<b>-</b>${sin('q' + x.key + 'b', v[1], `sdq('${x.key}',1,sv(this))`, deBlocked() || relayHas('d' + x.key))}</div>${x.m.tie ? `<div class="fl" style="margin-top:6px"><button class="pill ${v[2] === 0 ? 'on' : ''}" ${dk() ? 'disabled' : ''} onclick="fdq('${x.key}',0)">◀ ${esc(pn(x.m.a))}${L(' の勝ち', ' wins')}</button><button class="pill ${v[2] === 1 ? 'on' : ''}" ${dk() ? 'disabled' : ''} onclick="fdq('${x.key}',1)">${esc(pn(x.m.b))}${L(' の勝ち', ' wins')} ▶</button></div>` : ''}`;
  } else if (x.t === 'pool')
    score = `<p class="mut" style="margin:6px 0 0"><small>${L('進行 ', 'Progress ')}${x.prog}</small> <button class="btn sm s" onclick="setTab(1)">${L('プールを開く', 'Open pool')}</button></p>`;
  const btns =
    x.st === 'running'
      ? `<button class="btn sm s" onclick="qSt('${x.key}','')">${L('待機に戻す', 'Back to waiting')}</button>`
      : `<button class="btn sm" onclick="qSt('${x.key}','running')">${L('試合開始', 'Start')}</button>`;
  return `<div class="qi ${x.st || 'wait'}"><div class="qh"><b>${esc(x.title)}</b><span class="pg ${x.st === 'running' ? 'ok' : ''}">${stl}</span></div><div class="qw">${whoText(x)}</div><div class="row" style="margin:6px 0 0">${sel}<input class="mi mref" placeholder="${L('審判', 'Referee')}" value="${esc(x.ref)}" oninput="qSet('${x.key}','ref',this.value)">${x.t === 'de' ? `<input type="time" class="mi mtime" value="${esc(x.time)}" oninput="qSet('${x.key}','time',this.value)">` : ''}</div>${score}<div class="row" style="margin:8px 0 0">${btns}</div></div>`;
}
function qDone(x) {
  const v = x.t === 'de' ? deVal(x.key, x.m.a, x.m.b) : null;
  return `<div class="row" style="margin:4px 0;justify-content:space-between"><span>${esc(x.title)}: ${whoText(x)}</span><b>${v && v[0] !== '' && v[1] !== '' ? esc(v[0]) + '-' + esc(v[1]) : x.t === 'pool' ? x.prog : ''}</b></div>`;
}
function tS() {
  const c = C();
  if (!c.pools.length && !c.noPool)
    return `<p class="mut">${L('先に「プール戦」でプール分け(または「プールなし」)を選んでください。', 'Create the pools (or choose “no pools”) in the Pools tab first.')}</p>`;
  const it = qItems(),
    act = it.filter((x) => !x.done && x.st),
    wait = it.filter((x) => !x.done && !x.st && (x.t === 'pool' || x.live)),
    tbd = it.filter((x) => !x.done && x.t === 'de' && !x.live && !x.st),
    done = it.filter((x) => x.done);
  return `<section><div class="row" style="justify-content:space-between"><h2>${L('ピスト', 'Strip')}</h2><button class="btn sm" onclick="showBracket()">↩ ${L('トーナメント表に戻る', 'Back to bracket')}</button></div><div class="row"><label>${L('使えるピスト数', 'Strips available')} <input type="number" min="1" max="30" value="${c.nstrip || 4}" style="width:4.5em;text-align:center" onchange="setNstrip(this.value)"></label><button class="btn s" onclick="qAuto()">${L('空きピストに自動で割り当て', 'Auto-assign free strips')}</button></div>
</section>
<section><h2>${L('進行中', 'In progress')} (${act.length})</h2>${act.length ? act.map(qCard).join('') : `<p class="mut">${rt('試合中の対戦はありません。', 'No bouts in progress.', '沒有進行中的比賽。', 'Aucun match en cours.', 'No hay asaltos en curso.')}</p>`}</section>
<section><h2>${L('次の試合(待機中)', 'Up next')} (${wait.length})</h2>${wait.length ? wait.map(qCard).join('') : `<p class="mut">${L('待機中の試合はありません。', 'No matches are waiting.')}</p>`}</section>
<section><p class="mut" style="margin-top:0">${L('対戦相手が決まるのを待つ試合: ', 'Waiting for opponents: ')}${tbd.length}</p><details><summary><b>${L('終了した試合', 'Finished')} (${done.length})</b></summary>${done.map(qDone).join('') || `<p class="mut">—</p>`}</details></section>
<section class="noprint"><h3>${L('大画面表示・共有', 'Big screen & sharing')}</h3><div class="row"><button class="btn s" onclick="openBoard('bracket')">${L('トーナメント表を大きく表示', 'Show the bracket')}</button><button class="btn s" onclick="openBoard('results')">${L('最終順位を大きく表示', 'Show the standings')}</button></div>
<div class="row"><button class="btn s sm" onclick="openTab('bracket')">${L('別タブ: トーナメント表', 'New tab: bracket')}</button><button class="btn s sm" onclick="openTab('results')">${L('別タブ: 最終順位', 'New tab: standings')}</button></div><p class="mut"><small>${L('「別タブ」は、同じ端末の別のタブやプロジェクター用の画面に出すための表示用ページです。入力が自動で反映されます。', 'A “new tab” is a display-only page for a second tab or a projector on the same device. It updates automatically.')}</small></p></section>`;
}
function setNstrip(v) {
  C().nstrip = Math.max(1, Math.min(30, Math.floor(+v) || 4));
  save();
  renderLater();
}
function refKey(v) {
  return String(v || '')
    .normalize('NFKC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase();
}
function refBusy(key, ref) {
  if (!refKey(ref)) return false;
  const old = G.cur;
  try {
    for (let i = 0; i < G.cats.length; i++) {
      G.cur = i;
      if (
        qItems().some(
          (x) =>
            !(i === old && x.key === key) &&
            !x.done &&
            ['running'].includes(x.st) &&
            refKey(x.ref) === refKey(ref),
        )
      )
        return true;
    }
    return false;
  } finally {
    G.cur = old;
  }
}
function qSet(key, f, v) {
  const c = C(),
    x = qItems().find((x) => x.key === key),
    active = ['running'].includes(x?.st),
    ref = f === 'ref' ? v : x?.ref;
  if (((f === 'st' && ['running'].includes(v)) || (f === 'ref' && active)) && refBusy(key, ref)) {
    toast(
      safetyText(
        '審判は他の試合に割り当て済みです。',
        'Referee is busy with another bout.',
        '裁判正在執行其他比賽。',
        'Cet arbitre est déjà occupé.',
        'El árbitro está ocupado en otro combate.',
      ),
    );
    renderLater();
    return false;
  }
  if (f === 'strip') {
    v = String(v ?? '').trim();
    if (/^\d+$/.test(v)) v = String(+v);
  }
  if (f === 'strip' && v && !x?.done && reservedStrips(key).has(String(v))) {
    toast(
      safetyText(
        'そのピストは割り当て済みです。',
        'That strip is already assigned.',
        '該劍道已分配。',
        'Cette piste est déjà attribuée.',
        'Esa pista ya está asignada.',
      ),
    );
    renderLater();
    return false;
  }
  if (/^P\d+$/.test(key)) {
    const p = +key.slice(1);
    c.pinfo[p] = Object.assign({}, c.pinfo[p], { [f]: v });
  } else c.minfo[key] = Object.assign({}, c.minfo[key], { [f]: v });
  save();
}
function qSt(key, v) {
  qSet(key, 'st', v);
  render();
}

function reservedStrips(exclude) {
  const old = G.cur,
    used = new Set();
  try {
    for (let i = 0; i < G.cats.length; i++) {
      G.cur = i;
      for (const x of qItems())
        if (!x.done && x.strip && !(i === old && x.key === exclude))
          used.add(/^\d+$/.test(String(x.strip).trim()) ? String(+x.strip) : String(x.strip).trim());
    }
  } finally {
    G.cur = old;
  }
  return used;
}
function qAuto() {
  const c = C(),
    N = c.nstrip || 4,
    it = qItems(),
    used = reservedStrips(),
    free = [];
  for (let i = 1; i <= N; i++) if (!used.has(String(i))) free.push(i);
  let n = 0;
  it.filter((x) => !x.done && !x.st && !x.strip && (x.t === 'pool' || x.live)).forEach((x) => {
    if (!free.length) return;
    qSet(x.key, 'strip', String(free.shift()));
    n++;
  });
  render();
  toast(L(n + '件に割り当てました', n + ' assigned'));
}
function sdq(key, i, val) {
  const m0 = findM(key),
    b = m0 && (m0.w !== undefined) + '|' + m0.tie;
  sd(key, i, val);
  const m = findM(key);
  if (m && (m.w !== undefined) + '|' + m.tie !== b) render();
}
function fdq(key, i) {
  fd(key, i);
  render();
}
/* ---- big-screen boards ---- */
