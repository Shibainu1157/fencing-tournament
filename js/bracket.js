const rname = (cnt) =>
  cnt === 2
    ? L('決勝', 'Final')
    : cnt === 4
      ? L('準決勝', 'Semifinals')
      : cnt === 8
        ? L('準々決勝', 'Quarterfinals')
        : L('ベスト' + cnt, 'Round of ' + cnt);
function nmHTML(x) {
  return x === 'bye'
    ? `<i class="mut">BYE</i>`
    : x === undefined
      ? `<i class="mut">${L('未定', 'TBD')}</i>`
      : `<span class="sd">${RK[x] ?? ''}</span>${esc(pn(x))}`;
}
function flagBtn(m, i) {
  const v = deVal(m.key, m.a, m.b);
  if (!m.tie) {
    if (i === 0 && m.live && !PR && !deBlocked() && !relayHas('d' + m.key) && (v[0] !== '' || v[1] !== ''))
      return `<button class="x" onclick="clrM('${m.key}')" aria-label="clear">✕</button>`;
    return '';
  }
  if (PR) return v[2] === i ? '✔' : '';
  return `<button class="pill ${v[2] === i ? 'on' : ''}" ${deBlocked() ? 'disabled' : ''} onclick="fd('${m.key}',${i})">${L('勝', 'Win')}</button>`;
}
function mcRows(m) {
  const v = deVal(m.key, m.a, m.b);
  return (
    [m.a, m.b]
      .map((x, i) => {
        const isW = m.w !== undefined && x !== undefined && x !== 'bye' && x === m.w,
          st = matchStatus(m, x);
        return `<div class="r ${isW ? 'w' : ''}" id="r${i}-${m.key}"><span class="nm">${nmHTML(x)}${isW && m.forfeit && !m.doubleForfeit ? ` <small>${safetyText('不戦勝', 'Walkover', '不戰而勝', 'Victoire par forfait', 'Victoria por retirada')}</small>` : ''}${st ? ` <small class="bad">(${st === 'dq' ? 'DQ' : L('棄権', 'Withdrawn')})</small>` : ''}</span>${m.live ? sin('d' + m.key + i, v[i], `sd('${m.key}',${i},sv(this))`, deBlocked() || relayHas('d' + m.key)) : ''}<span class="fx" id="f${i}-${m.key}">${flagBtn(m, i)}</span></div>`;
      })
      .join('') + cardExtra(m)
  );
}
function deStatusControls(m) {
  if (PR || deBlocked() || (!m.forfeit && !(m.live && m.w === undefined))) return '';
  return `<div class="mt"><small class="mut">${L('棄権・失格', 'Withdrawal / DQ')}:</small>${[m.a, m.b]
    .filter((id) => Number.isInteger(id) && C().players[id])
    .map(
      (id) =>
        `<label class="mi">${esc(pn(id))} <select class="mi" ${(id === m.a ? m.fromA : m.fromB) ? 'disabled' : ''} onchange="setDStatus('${m.key}',${id},this.value)"><option value="" ${!matchStatus(m, id) ? 'selected' : ''}>${L('通常', 'Active')}</option><option value="wd" ${matchStatus(m, id) === 'wd' ? 'selected' : ''}>${L('棄権', 'Withdrawn')}</option><option value="dq" ${matchStatus(m, id) === 'dq' ? 'selected' : ''}>${L('失格', 'DQ')}</option></select></label>`,
    )
    .join('')}</div>`;
}
function setDStatus(key, id, v) {
  if (deBlocked() || !['', 'wd', 'dq'].includes(v)) return;
  const m = findM(key),
    c = C();
  if (
    !m ||
    ![m.a, m.b].includes(id) ||
    (id === m.a ? m.fromA : m.fromB) ||
    (!m.forfeit && (!m.live || m.w !== undefined))
  ) {
    render();
    return;
  }
  const before = bracketBefore(),
    k = statusKey(key, m.a, m.b, id);
  c.dst = c.dst || {};
  delete c.dst[id];
  if (v) c.dst[k] = v;
  else delete c.dst[k];
  if (!bracketReconcile(before)) {
    render();
    return;
  }
  save();
  render();
}
const sig = (m) => [m.a, m.b, m.live ? 1 : 0, m.bye ? 1 : 0, m.da, m.db, m.w === undefined ? 0 : 1].join('|');
function metaRow(m) {
  if (m.bye) return '';
  const mi = C().minfo[m.key] || {};
  if (G.meta && !PR)
    return `<div class="mt"><input class="mi mstrip" type="number" min="1" placeholder="${L('ピスト', 'Strip')}" value="${esc(mi.strip || '')}" oninput="mi_('${m.key}','strip',this.value)"><input class="mi mref" placeholder="${L('審判', 'Referee')}" value="${esc(mi.ref || '')}" oninput="mi_('${m.key}','ref',this.value)"><input type="time" class="mi mtime" value="${esc(mi.time || '')}" oninput="mi_('${m.key}','time',this.value)"></div>`;
  return mi.ref || mi.time || mi.strip
    ? `<div class="mtl">${mi.strip ? L('ピスト', 'Strip') + ' ' + esc(mi.strip) + ' ' : ''}${mi.time ? '🕒 ' + esc(mi.time) + ' ' : ''}${mi.ref ? L('審判', 'Ref') + ' ' + esc(mi.ref) : ''}</div>`
    : '';
}
function cardExtra(m) {
  let h = metaRow(m);
  if (isT() && m.live && !PR && deReady())
    h += `<div class="tsr"><button class="btn sm s" onclick="openTS('d','${m.key}')">${L('リレー詳細(9試合)', 'Relay sheet (9 bouts)')}</button></div>`;
  return h;
}
function mi_(key, k, v) {
  return qSet(key, k, v);
}
function rpHTML(D) {
  if (!D.rp) return '';
  const first = C().rpMode === 'first';
  let h = `<h2>${L('敗者復活戦', 'Repechage')}</h2><p class="mut"><small>${first ? L('各側(上側・下側)の1回戦で負けた選手全員で勝ち抜き戦を行い、その勝者が同じ側の準決勝の敗者と3位を争います。', 'Everyone who lost in the first round on each side plays a knockout; its winner meets that side’s semifinal loser for third place.') : L('決勝に進んだ選手に敗れた選手が、早いラウンドで負けた順に戦い、勝ち残った選手が準決勝の敗者と3位を争います。', 'Players beaten by a finalist fight in order of the round they lost; the survivor meets the semifinal loser for third place.')}</small></p>`;
  D.rp.forEach((x, si) => {
    h += `<section><h3>${si ? L('下側', 'Lower half') : L('上側', 'Upper half')}${!first && x.F !== undefined ? L('(決勝進出: ', '(finalist: ') + esc(pn(x.F)) + ')' : ''}</h3>`;
    if (!first && x.F === undefined)
      h += `<p class="mut"><small>${L('準決勝が終わると表示されます。', 'Shown once the semifinal is decided.')}</small></p>`;
    else if (first && !x.ready)
      h += `<p class="mut"><small>${L('この側の1回戦がすべて終了すると組み合わせが確定します。', 'The repechage tableau is generated after all first-round bouts on this side are complete.')}</small></p>`;
    else {
      let b = '';
      if (first)
        b += `<p class="mut"><small>${L('対象(1回戦の敗者): ', 'Entrants (first-round losers): ')}${x.ent.length ? x.ent.map((i) => (i === undefined ? L('未定', 'TBD') : esc(pn(i)))).join(' / ') : L('なし', 'none')}</small></p>`;
      x.ms
        .filter((m) => !m.bye)
        .forEach((m, i) => {
          b += `<div><small class="mut">${first ? L('復活戦 第' + ((m.rd || 0) + 1) + 'ラウンド', 'Repechage round ' + ((m.rd || 0) + 1)) : L('復活戦 ', 'Repechage ') + (i + 1)}</small>${mcard(m)}</div>`;
        });
      b += x.bz
        ? `<div><small class="mut">${L('3位決定(復活戦の勝者 vs 準決勝の敗者)', 'Third place (repechage winner vs semifinal loser)')}</small>${mcard(x.bz)}</div>`
        : `<p class="mut"><small>${L('対象の選手がいないため、準決勝の敗者がそのまま3位です。', 'No eligible players, so the semifinal loser takes third place.')}</small></p>`;
      h += `<div class="rpl">${b}</div>`;
    }
    h += '</section>';
  });
  return h;
}
function listHTML(D) {
  const c = C(),
    rows = [];
  D.rounds.forEach((ms, r) =>
    ms.forEach((m, i) => {
      if (!m.bye) rows.push([rname(D.size / 2 ** r), i + 1, m]);
    }),
  );
  if (D.bm && !D.bm.bye) rows.push([L('3位決定戦', 'Bronze bout'), 1, D.bm]);
  if (D.rp)
    D.rp.forEach((x, si) => {
      x.ms
        .filter((m) => !m.bye)
        .forEach((m, i) => rows.push([L('復活戦', 'Repechage') + (si ? ' B' : ' A'), i + 1, m]));
      if (x.bz) rows.push([L('3位決定(復活)', 'Third place') + (si ? ' B' : ' A'), 1, x.bz]);
    });
  const nm = (x) => (x === 'bye' ? 'BYE' : x === undefined ? L('未定', 'TBD') : esc(pn(x)));
  return (
    `<table class="tbl"><tr><th>${L('ラウンド', 'Round')}</th><th>#</th><th class="l">${L('対戦', 'Match')}</th><th>${L('結果', 'Score')}</th><th>${L('ピスト', 'Strip')}</th><th>${L('審判', 'Referee')}</th><th>${L('開始', 'Start')}</th></tr>` +
    rows
      .map(([rn, i, m]) => {
        const mi = c.minfo[m.key] || {},
          v = deVal(m.key, m.a, m.b);
        return `<tr><td>${rn}</td><td>${i}</td><td class="l">${nm(m.a)} vs ${nm(m.b)}</td><td>${v[0] !== '' && v[1] !== '' ? esc(v[0]) + '-' + esc(v[1]) : ''}</td><td>${esc(mi.strip || '')}</td><td>${esc(mi.ref || '')}</td><td>${esc(mi.time || '')}</td></tr>`;
      })
      .join('') +
    '</table>'
  );
}
function mcard(m) {
  return `<div class="mc" id="mc-${m.key}" data-sig="${sig(m)}">${mcRows(m)}${deStatusControls(m)}</div>`;
}
function bracketHTML(D, z) {
  let h = `<div class="brw"><div class="br" style="--z:${z}">`;
  D.rounds.forEach((ms, r) => {
    h += `<div class="col ${r < D.nr - 1 ? 'nx' : ''} ${r > 0 ? 'pv' : ''}"><h4>${rname(D.size / 2 ** r)}</h4><div class="ms">${ms.map((m) => `<div class="mw">${mcard(m)}</div>`).join('')}</div></div>`;
  });
  if (D.bm)
    h += `<div class="col"><h4>${L('3位決定戦', 'Bronze bout')}</h4><div class="ms"><div class="mw">${mcard(D.bm)}</div></div></div>`;
  return h + '</div></div>';
}
function paintBracket() {
  const D = deData(),
    all = allM(D);
  // Keep the focused score inputs intact when a result changes.
  const progress = $('#mainContent #deProgress');
  if (progress) {
    progress.outerHTML = bracketProgress(D, poolTotals());
    const lock = $('#mainContent #dlb');
    if (lock) lock.outerHTML = dlockBar(D);
  }
  all.forEach((m) => {
    const el = document.getElementById('mc-' + m.key);
    if (!el) return;
    if (el.dataset.sig !== sig(m)) {
      el.innerHTML = mcRows(m) + deStatusControls(m);
      el.dataset.sig = sig(m);
      return;
    }
    [m.a, m.b].forEach((x, i) => {
      const r = document.getElementById('r' + i + '-' + m.key);
      if (r) r.classList.toggle('w', m.w !== undefined && x !== undefined && x !== 'bye' && x === m.w);
      const f = document.getElementById('f' + i + '-' + m.key);
      if (f) f.innerHTML = flagBtn(m, i);
    });
  });
}
