function setNoPool(v) {
  const c = C();
  if (dk()) {
    toast(LOCKMSG());
    return;
  }
  if (hasRecords(c)) {
    if (
      !confirm(
        rt(
          '方式を変更すると試合記録が消えます。続行しますか？',
          'Changing format clears match records. Continue?',
          '變更賽制會清除紀錄，繼續嗎？',
          'Changer de format efface les résultats. Continuer ?',
          'Cambiar el formato borra los resultados. ¿Continuar?',
        ),
      )
    )
      return;
    preSnap('nopool');
  }
  c.visitedDraw = false;
  c.minfo = {};
  c.noPool = v;
  c.poolChecks = {};
  c.pools = [];
  c.ps = {};
  c.de = {};
  c.dst = {};
  c.locked = false;
  c.tbo = [];
  c.pinfo = {};
  c.pst = {};
  c.ts = {};
  render();
}
function t1() {
  const c = C(),
    n = c.players.length;
  if (n < 2)
    return `<p class="mut">${L('先に「' + TABS()[0] + '」で2' + (isT() ? 'チーム' : '人') + '以上を登録し、「登録を反映」を押してください。', 'Register at least 2 ' + (isT() ? 'teams' : 'players') + ' in the ' + TABS()[0] + ' tab and press “Apply roster” first.')}</p>`;
  if (c.noPool)
    return (
      limitNote() +
      `<section><h2>${L('プールなし(直接トーナメント)', 'No pools (direct bracket)')}</h2><p>${L('プール戦は行わず、登録の順番(上から順)をシード順として、そのままトーナメントを作ります。「トーナメント表」タブへ進んでください。', 'No pool round. The roster order (top to bottom) is used as the seeding for the bracket. Continue in the Bracket tab.')}</p><button class="btn s" onclick="setNoPool(false)">${L('プール戦を行う方式に切り替える', 'Switch to pool play')}</button></section>`
    );
  if (!c.pools.length) {
    const d = c.poolCount || Math.max(1, Math.ceil(n / 7));
    return (
      cutPanel() +
      limitNote() +
      `<section><h2>${L('プール分け', 'Create pools')}</h2><p>${n}${isT() ? L('チーム。', ' teams. ') : L('人。', ' players. ')}${L('プール数を指定してください(目安は1プール5〜7' + (isT() ? 'チーム' : '人') + ')。同じ所属はなるべく別のプールになります。', 'Choose the number of pools (about 5–7 per pool). Entries from the same club are kept apart where possible.')}</p><div class="row"><input type="number" id="pc" min="1" max="${Math.floor(n / 2)}" value="${d}" style="width:5em;text-align:center"><button class="btn" onclick="mk()">${L('プール分けを作成', 'Create pools')}</button></div><div class="row"><button class="btn s" onclick="setNoPool(true)">${L('プールなしで直接トーナメントにする', 'Skip pools (direct bracket)')}</button></div></section>`
    );
  }
  const T = poolTotals();
  return (
    cutPanel() +
    limitNote() +
    lockBar(T) +
    progSec() +
    poolWarn(T) +
    viewBar() +
    c.pools.map((_, p) => poolHTML(p)).join('') +
    pstSec() +
    adjSec() +
    `<p><button class="btn d" ${c.locked || someChecked() ? 'disabled' : ''} onclick="rsP(this)">${L('プール分けをやり直す(得点は消えます)', 'Redo pool assignment (scores will be cleared)')}</button></p>` +
    printPanel()
  );
}
function poolWarn(T) {
  let h = '';
  if (T.pend)
    h += `<div class="warn" id="pw1">${L('同点で勝者が未選択の試合が ' + T.pend + ' 件あります。勝者を選ぶまで集計されません。', 'There are ' + T.pend + ' tied bout(s) without a chosen winner. They are not counted until a winner is chosen.')}</div>`;
  return `<div id="pw">${h}</div>`;
}
function updPoolWarn() {
  const e = $('#pw');
  if (!e) return;
  C().pools.forEach((_, p) => {
    const b = $('#poolCtl' + p);
    if (b) b.outerHTML = poolTools(p);
  });
  const T = poolTotals();
  e.outerHTML = poolWarn(T);
  const l = $('#lkb');
  if (l) l.outerHTML = lockBar(T);
}
function mk() {
  const c = C(),
    n = c.players.length,
    p = Math.max(1, Math.min(Math.floor(n / 2), Math.floor(+$('#pc').value) || 1)),
    q = Math.floor(n / p),
    r = n % p;
  if ((p * q * (q - 1)) / 2 + r * q > bounds.scores) return alert(tx36('limit') + ' (200000)');
  const cap = [...Array(p)].map((_, i) => q + (i < r ? 1 : 0)),
    pools = [...Array(p)].map(() => []);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / p),
      k = i % p,
      ord = [...Array(p).keys()];
    if (row % 2) ord.reverse();
    const cand = ord.slice(k).concat(ord.slice(0, k));
    const club = c.players[i].club,
      free = (x) => pools[x].length < cap[x],
      ok = (x) => free(x) && !(club && pools[x].some((id) => c.players[id].club === club));
    pools[cand.find(ok) ?? cand.find(free)].push(i);
  }
  c.visitedDraw = false;
  c.poolChecks = {};
  c.pools = pools;
  c.poolCount = p;
  c.ps = {};
  c.de = {};
  c.dst = {};
  c.locked = false;
  c.tbo = [];
  c.pinfo = {};
  c.pst = {};
  render();
}
function rsP(b) {
  if (b.dataset.s) {
    preSnap('redo');
    const c = C();
    c.poolChecks = {};
    c.pools = [];
    c.ps = {};
    c.de = {};
    c.dst = {};
    c.locked = false;
    c.tbo = [];
    c.pinfo = {};
    c.pst = {};
    c.ts = {};
    render();
  } else {
    b.dataset.s = 1;
    b.textContent = L('もう一度押すと本当にやり直します', 'Press again to confirm');
  }
}
const sin = (id, v, fn, dis) =>
  PR
    ? `<b class="sc">${esc(v)}</b>`
    : `<input class="sc ${oddScore(id, v) ? 'unusual' : ''}" type="text" inputmode="numeric" pattern="[0-9]*"  autocomplete="off" onkeydown="if(event.key.length===1&&!/[0-9]/.test(event.key))event.preventDefault()" data-id="${id}" value="${esc(v)}" ${dis ? 'disabled' : ''} onchange="${fn}">`;
function boutNames(p, a, b) {
  const c = C(),
    pl = c.pools[p],
    o = poolOutcome(p + ':' + a + '-' + b),
    wl = o && o.w === 0,
    wr = o && o.w === 1;
  return `<span class="${wl ? 'w' : ''}">${wl ? '✔ ' : ''}${a}. ${esc(pn(pl[a - 1]))}</span><span class="${wr ? 'w' : ''}">${b}. ${esc(pn(pl[b - 1]))}${wr ? ' ✔' : ''}</span>`;
}
function boutFlag(p, a, b) {
  if (PR) return '';
  const c = C(),
    pl = c.pools[p],
    v = c.ps[p + ':' + a + '-' + b] || ['', '', ''],
    o = poolOutcome(p + ':' + a + '-' + b);
  if (!o || !o.tie) return '';
  return `<div class="tie"><div class="tm">${L('同点です。勝者(優先権など)を選んでください', 'Tied. Choose the winner (e.g. priority).')}</div><div class="fl"><button class="pill ${v[2] === 0 ? 'on' : ''}" ${plock(p) ? 'disabled' : ''} onclick="fp(${p},${a},${b},0)">◀ ${esc(pn(pl[a - 1]))} ${L('の勝ち', 'wins')}</button><button class="pill ${v[2] === 1 ? 'on' : ''}" ${plock(p) ? 'disabled' : ''} onclick="fp(${p},${a},${b},1)">${esc(pn(pl[b - 1]))} ${L('の勝ち', 'wins')} ▶</button></div></div>`;
}
function boutClr(p, a, b) {
  const v = C().ps[p + ':' + a + '-' + b];
  if (PR || plock(p) || relayHas('p' + p + ':' + a + '-' + b) || !v || (v[0] === '' && v[1] === ''))
    return '';
  return `<button class="x" onclick="clrB(${p},${a},${b})" aria-label="clear">✕</button>`;
}
function boutNote(p, a, b) {
  if (PR) return '';
  const au = autoRes(p, a, b);
  if (!au) return '';
  const o = poolOutcome(p + ':' + a + '-' + b);
  if (au.t === 'void')
    return `<small class="mut">${L('失格のため、この試合は集計されません', 'Voided: a player was disqualified')}</small>`;
  if (o) return '';
  if (au.t === 'skip')
    return `<small class="mut">${L('棄権のため、この試合は集計されません', 'Not counted: a player withdrew')}</small>`;
  return `<small class="mut">${L('棄権による不戦勝: ', 'Forfeit win: ')}${esc(pn(C().pools[p][(au.w === 0 ? a : b) - 1]))} ${C().fsc}-0</small>`;
}
function boutHTML(p, a, b, idx) {
  const c = C(),
    v = c.ps[p + ':' + a + '-' + b] || ['', '', ''],
    id = p + '_' + a + '_' + b,
    au = autoRes(p, a, b),
    dz = plock(p) || !!(au && au.t === 'void');
  return `<div class="bt"><div class="bh"><span class="bno">${idx + 1}</span><div class="nm" id="bn${id}">${boutNames(p, a, b)}</div><span id="bc${id}">${boutClr(p, a, b)}</span></div><div class="in">${sin('p' + id + 'a', v[0], `sp(${p},${a},${b},0,sv(this))`, dz || relayHas('p' + p + ':' + a + '-' + b))}<b>-</b>${sin('p' + id + 'b', v[1], `sp(${p},${a},${b},1,sv(this))`, dz || relayHas('p' + p + ':' + a + '-' + b))}</div><div class="bnote" id="bw${id}">${boutNote(p, a, b)}</div>${isT() && !dz ? `<div class="row" style="justify-content:center;margin:6px 0 0"><button class="btn sm s" onclick="openTS('p',${p},${a},${b})">${L('リレー詳細(9試合)', 'Relay sheet (9 bouts)')}</button></div>` : ''}<div id="bf${id}">${boutFlag(p, a, b)}</div></div>`;
}
function poolHTML(p) {
  const c = C(),
    pl = c.pools[p],
    bo = getBouts(pl.length),
    inf = c.pinfo[p] || {};
  const head = `<h2>${L('プール', 'Pool ')}${p + 1}${L(' (' + pl.length + '人)', ' (' + pl.length + ')')}</h2><div class="row noprint"><label>${L('ピスト', 'Strip')} <input class="mi" value="${esc(inf.strip || '')}" oninput="pinf(${p},'strip',this.value)"></label><label>${L('審判', 'Referee')} <input class="mi" style="width:9em" value="${esc(inf.ref || '')}" oninput="pinf(${p},'ref',this.value)"></label></div><div class="chipk">${pl.map((id, i) => `<span>${i + 1}. ${esc(pn(id))}${stBadge(c.pst[id] || '')}${clubOf(id) ? ` <small>(${esc(clubOf(id))})</small>` : ''}</span>`).join('')}</div>`;
  const body =
    G.pv === 'mx'
      ? `<div id="ps${p}">${matrixHTML(p)}</div>`
      : bo.map(([a, b], i) => boutHTML(p, a, b, i)).join('') +
        `<div class="tw" id="ps${p}">${stHTML(p)}</div>`;
  return `<section>${head}${poolTools(p)}${body}</section>`;
}
function pinf(p, k, v) {
  return qSet('P' + p, k, v);
}
function bkey(p, i, j) {
  const ex = getBouts(C().pools[p].length).some(([a, b]) => a === i && b === j);
  return ex ? { key: p + ':' + i + '-' + j, flip: false } : { key: p + ':' + j + '-' + i, flip: true };
}
function matrixHTML(p, blank) {
  const c = C(),
    pl = c.pools[p],
    n = pl.length,
    st = poolStats(p),
    rk = [...st.rows].sort(cmpS);
  let h = `<div class="tw"><table class="tbl mx"><tr><th>#</th><th class="l">${PL()}</th>${pl.map((_, j) => `<th>${j + 1}</th>`).join('')}<th>V</th><th>${L('試合', 'M')}</th><th>${L('勝率', 'V/M')}</th><th>${L('得点', 'TS')}</th><th>${L('失点', 'TR')}</th><th>${L('得失点', 'Ind')}</th><th>${L('順位', 'Rank')}</th></tr>`;
  pl.forEach((id, i) => {
    h += `<tr class="${blank ? 'bl' : ''}"><td>${i + 1}</td><td class="l">${esc(pn(id))}${stBadge(c.pst[id] || '')}</td>`;
    for (let j = 0; j < n; j++) {
      if (i === j) {
        h += '<td class="dg"></td>';
        continue;
      }
      let txt = '';
      if (!blank) {
        const k = bkey(p, i + 1, j + 1),
          ab = k.key.split(':')[1].split('-').map(Number),
          au = autoRes(p, ab[0], ab[1]),
          o = poolOutcome(k.key);
        if (au && au.t === 'void') txt = '—';
        else if (o) {
          if (o.w < 0) txt = '?';
          else {
            const mine = k.flip ? o.y : o.x,
              win = (k.flip ? 1 : 0) === o.w;
            txt = (win ? 'V' : '') + mine;
          }
        } else if (au) {
          if (au.t === 'skip') txt = '—';
          else {
            const mine = k.flip ? au.y : au.x,
              win = (k.flip ? 1 : 0) === au.w;
            txt = (win ? 'V' : '') + mine;
          }
        }
      }
      h += `<td>${txt}</td>`;
    }
    const r = st.rows[i];
    h += blank
      ? '<td></td>'.repeat(7)
      : `<td>${r.V}</td><td>${r.M}</td><td>${r.ratio.toFixed(2)}</td><td>${r.TS}</td><td>${r.TR}</td><td>${r.ind > 0 ? '+' : ''}${r.ind}</td><td><b>${rk.indexOf(r) + 1}</b></td>`;
    h += '</tr>';
  });
  return (
    h +
    `</table></div>${blank ? '' : `<small>${L('V=勝ち(数字は自分の得点)/ ?=同点で勝者未選択', 'V = win (number is own score) / ? = tie without a chosen winner')}</small>`}`
  );
}
function lockBar(T) {
  const c = C(),
    ok = T.left === 0 && T.pend === 0;
  return `<section id="lkb"><h3>${L('予選の確定', 'Finalize pools')} · ${c.pools.filter((_, i) => plock(i)).length}/${c.pools.length}</h3>${c.locked ? `<p>🔒 ${L('予選は確定済みです。得点は変更できません。', 'Pools are finalized. Scores are locked.')}</p><button class="btn s" onclick="setLock(false)">${L('確定を解除して修正する', 'Unlock to edit')}</button>` : `<p class="mut">${ok ? L('すべての試合が入力済みです。確定すると得点が固定され、順位を確定したままトーナメント表に進めます。', 'All bouts are entered. Finalizing locks the scores so the bracket cannot change by accident.') : L('すべての試合を入力し、同点の勝者を選ぶと確定できます。', 'Enter every bout and choose winners for ties to finalize.')}</p><button class="btn" ${ok ? '' : 'disabled'} onclick="setLock(true)">${L('予選を確定する', 'Finalize pools')}</button>`}</section>`;
}
function unresolvedForfeit(D) {
  const m = allM(D).find((x) => x.doubleForfeit);
  if (!m) return '';
  return (
    mLabel(D, m) +
    ' — ' +
    pn(m.a) +
    ' / ' +
    pn(m.b) +
    ' — ' +
    safetyText(
      '両者が棄権または失格のため、結果を確定できません。トーナメント表で棄権・失格を記録した試合を確認し、入力を訂正してください。',
      'Both sides withdrew or were disqualified. Results cannot be locked. Review and correct the original entries in the bracket.',
      '雙方均棄權或失格，無法鎖定賽果。請回到淘汰賽表，核對並更正原比賽的紀錄。',
      'Les deux adversaires ont déclaré forfait ou ont été disqualifiés. Verrouillage impossible. Vérifiez et corrigez les saisies initiales dans le tableau.',
      'Ambas partes se retiraron o fueron descalificadas. No se pueden bloquear los resultados. Revise y corrija las entradas originales en el cuadro.',
    )
  );
}
function dlockBar(D) {
  const issue = unresolvedForfeit(D);
  if (issue && !C().dlock)
    return `<section class="noprint" id="dlb"><p class="warn" role="alert">${esc(issue)}</p><button class="btn" onclick="lockD(this)" disabled>🔒 ${L('結果を確定する', 'Lock the results')}</button></section>`;
  const c = C(),
    all = allM(D).filter((m) => !m.bye),
    dn = all.filter((m) => m.w !== undefined).length,
    fin = dn === all.length;
  return `<section class="noprint" id="dlb"><h3>🔒 ${L('結果の確定(ロック)', 'Lock the results')}</h3>${c.dlock ? `<p>${L('結果は確定済みです', 'The results are locked')} (${new Date(c.dlockAt).toLocaleString({ en: 'en-US', ja: 'ja-JP', 'zh-TW': 'zh-TW', fr: 'fr-FR', es: 'es-ES' }[G.lang] || 'en-US')})。${L('プール戦とトーナメントの得点・設定・順位は変更できません。', 'Pool and bracket scores, settings and rankings cannot be changed.')}</p><button class="btn d" onclick="unlockD(this)">${L('ロックを解除する', 'Unlock')}</button>` : `<p class="mut">${fin ? L('全試合が終わりました。確定すると、プール戦とトーナメントの得点・設定が固定され、誤って変更されなくなります。', 'All bouts are finished. Locking freezes pool and bracket scores and settings so they cannot be changed by accident.') : L(`まだ終わっていない試合が ${all.length - dn} 試合あります。確定すると、今の状態で固定されます。`, `${all.length - dn} bout(s) are not finished. Locking freezes things as they are.`)}</p><button class="btn" onclick="lockD(this)">🔒 ${L('結果を確定する', 'Lock the results')}</button>`}</section>`;
}
function lockD(b) {
  if (hasInvalidResults()) {
    toast(invalidResultMessage());
    return;
  }
  if (!deReady()) {
    toast(L('予選を確定する', 'Finalize pools'));
    return;
  }
  const D = deData(),
    issue = unresolvedForfeit(D);
  if (issue) {
    toast(issue);
    return;
  }
  const open = allM(D).filter((m) => !m.bye && m.w === undefined).length;
  if (open && !b.dataset.s) {
    b.dataset.s = 1;
    b.textContent = L(
      '未完了の試合があります。もう一度押すと確定します',
      'Unfinished bouts remain. Press again to lock',
    );
    return;
  }
  const c = C();
  c.dlock = true;
  c.dlockAt = Date.now();
  c.locked = true;
  closeTS();
  save();
  render();
  milestone('final');
  toast(L('結果を確定しました', 'Results locked'));
}
function unlockD(b) {
  if (!b.dataset.s) {
    b.dataset.s = 1;
    b.textContent = L(
      'もう一度押すと解除します(得点を変更できるようになります)',
      'Press again to unlock (scores become editable)',
    );
    return;
  }
  const c = C();
  c.dlock = false;
  c.dlockAt = 0;
  save();
  render();
  toast(
    L(
      'ロックを解除しました。プール戦のロックは「プール戦」タブで解除します',
      'Unlocked. Unlock the pools separately in the Pools tab',
    ),
  );
}
function setLock(v) {
  if (v && hasInvalidResults('pool')) {
    toast(invalidResultMessage());
    return;
  }
  if (v && (poolTotals().left || poolTotals().pend)) {
    toast(L('全試合を入力してください', 'Enter every bout and choose winners for ties to finalize.'));
    return;
  }
  if (!v && dk()) {
    toast(LOCKMSG());
    return;
  }
  if (!v && C().locked && !resetBracketForSettings()) {
    render();
    return;
  }
  C().poolChecks = {};
  C().locked = v;
  delete C().visitedDraw;
  save();
  resetHist();
  H.last = snap();
  render();
  if (v) milestone('pool');
}
function progHTML() {
  return C()
    .pools.map((_, p) => {
      const s = poolStats(p),
        ok = s.done === s.total;
      return `<span class="pg ${ok ? 'ok' : ''}">${L('プール', 'Pool ')}${p + 1}: ${s.done}/${s.total}${ok ? ' ✓' : ''}</span>`;
    })
    .join('');
}
function progSec() {
  return `<section class="noprint"><h3>${L('進行状況', 'Progress')}</h3><div class="pgs" id="prog">${progHTML()}</div></section>`;
}
function updProg() {
  const e = $('#prog');
  if (e) e.innerHTML = progHTML();
}
function viewBar() {
  return `<div class="row noprint"><button class="btn sm ${G.pv === 'mx' ? 's' : ''}" onclick="setPV('in')">${L('入力画面', 'Entry')}</button><button class="btn sm ${G.pv === 'mx' ? '' : 's'}" onclick="setPV('mx')">${L('表形式(プール記録表)', 'Sheet view')}</button></div>`;
}
function setPV(v) {
  G.pv = v;
  render();
}
function pstSec() {
  const c = C(),
    dis = c.locked || c.dlock,
    groups = c.noPool ? [c.players.map((_, i) => i)] : c.pools;
  return `<section class="noprint"><details ${Object.keys(c.pst).length ? 'open' : ''}><summary><b>${L('棄権・失格の処理', 'Withdrawals & disqualifications')}</b></summary><p class="mut"><small>${L('試合の途中で棄権・失格が出たときに選びます。棄権・失格した選手はトーナメントに進めず、順位は最後になります。', 'Use this when someone withdraws or is disqualified. They do not advance and are ranked last.')}</small></p>${dis ? `<p class="mut"><small>${L('予選の確定中は変更できません。確定を解除してください。', 'Unlock the pools to change this.')}</small></p>` : ''}
<ul class="mut" style="margin:4px 0 8px;padding-left:1.2em"><li><small><b>${L('棄権・不戦敗', 'Withdrew · forfeit')}</b>: ${L('それまでの結果は残し、残りの試合は相手の不戦勝にします。', 'Keeps results so far; the remaining bouts are forfeit wins for the opponents.')}</small></li><li><small><b>${L('棄権・集計なし', 'Withdrew · skip')}</b>: ${L('それまでの結果は残し、残りの試合は集計しません。', 'Keeps results so far; the remaining bouts are not counted.')}</small></li><li><small><b>${L('失格・全て無効', 'DQ · void all')}</b>: ${L('この選手との試合の結果をすべて無効にします。', 'Voids every bout involving this player.')}</small></li></ul>
<label class="mut">${L('不戦勝のスコア(相手に入る本数)', 'Forfeit score (touches given to the opponent)')} <input type="text" inputmode="numeric" value="${c.fsc}" style="width:4.5em;text-align:center" ${dis || someChecked() ? 'disabled' : ''} onchange="setFsc(this.value)"></label>
${groups.map((pl, p) => (c.noPool ? '' : `<h3 style="margin:10px 0 4px">${L('プール', 'Pool ')}${p + 1}</h3>`) + pl.map((id) => `<div class="row" style="margin:4px 0"><span style="flex:1;min-width:6em">${esc(pn(id))}</span><select style="width:10.5em" ${dis || (!c.noPool && plock(p)) ? 'disabled' : ''} onchange="setPst(${id},this.value)"><option value="">${L('通常', 'Active')}</option><option value="abf" ${c.pst[id] === 'abf' ? 'selected' : ''}>${L('棄権・不戦敗', 'Withdrew · forfeit')}</option><option value="abs" ${c.pst[id] === 'abs' ? 'selected' : ''}>${L('棄権・集計なし', 'Withdrew · skip')}</option><option value="dq" ${c.pst[id] === 'dq' ? 'selected' : ''}>${L('失格・全て無効', 'DQ · void all')}</option></select></div>`).join('')).join('')}</details></section>`;
}
function setPst(id, v) {
  const c = C();
  if (c.pools.some((pl, p) => pl.includes(id) && plock(p)) || c.locked || c.dlock) return;
  if (v) c.pst[id] = v;
  else delete c.pst[id];
  render();
}
function setFsc(v) {
  const c = C();
  if (c.locked || someChecked() || !isInt(v) || !Number.isInteger(+v) || +v < 1 || +v > scoreMax('pool')) {
    render();
    return;
  }
  c.fsc = Math.max(1, Math.floor(+v) || 5);
  save();
  renderLater();
}
function adjSec() {
  const c = C(),
    has = someChecked() || Object.values(c.ps).some((v) => v && (v[0] !== '' || v[1] !== ''));
  return `<section class="noprint"><details><summary><b>${L('プールを手動で調整', 'Adjust pools manually')}</b></summary>${
    has || c.locked
      ? `<p class="mut">${L('得点が入力されたあとは調整できません。', 'Pools cannot be adjusted once scores have been entered.')}</p>`
      : `<p class="mut">${isT() ? L('チームごとに所属プールを選んで移動できます(各プールは2チーム以上)。', 'Move a team by choosing a pool (each pool needs at least 2 teams).') : L('選手ごとに所属プールを選んで移動できます(各プールは2人以上)。', 'Move a player by choosing a pool (each pool needs at least 2 players).')}</p>` +
        c.pools
          .flatMap((pl, p) => pl.map((id) => ({ id, p })))
          .sort((x, y) => x.id - y.id)
          .map(
            ({ id, p }) =>
              `<div class="row" style="margin:4px 0"><span style="flex:1">${id + 1}. ${esc(pn(id))}</span><select onchange="mvPool(${id},+this.value)">${c.pools.map((_, q) => `<option value="${q}" ${q === p ? 'selected' : ''}>${L('プール', 'Pool ')}${q + 1}</option>`).join('')}</select></div>`,
          )
          .join('')
  }</details></section>`;
}
function mvPool(id, to) {
  const c = C(),
    from = c.pools.findIndex((pl) => pl.includes(id));
  if (someChecked() || lk()) return;
  if (from < 0 || from === to) return;
  if (c.pools[from].length <= 2) {
    toast(L('各プールは2人以上必要です', 'Each pool needs at least 2 players'));
    render();
    return;
  }
  c.pools[from] = c.pools[from].filter((x) => x !== id);
  c.pools[to].push(id);
  c.pools[to].sort((x, y) => x - y);
  c.de = {};
  c.dst = {};
  save();
  render();
}
function sp(p, a, b, i, val) {
  if (plock(p) || dk() || !C().pools[p] || !validScore(val, scoreMax('pool'))) return;
  if (relayHas('p' + p + ':' + a + '-' + b)) {
    toast(relayMessage());
    renderLater();
    return;
  }
  const c = C(),
    k = p + ':' + a + '-' + b,
    v = (c.ps[k] || ['', '', '']).slice();
  if (c.ps[k] && c.ps[k][i] === val) return;
  v[i] = val;
  const o = outcome(v);
  if (!o || !o.tie) v[2] = '';
  c.ps[k] = v;
  save();
  refBout(p, a, b);
  $('#ps' + p).innerHTML = stHTML(p);
  updPoolWarn();
  updProg();
}
function fp(p, a, b, f) {
  if (plock(p) || !C().pools[p]) return;
  const c = C(),
    k = p + ':' + a + '-' + b,
    v = (c.ps[k] || ['', '', '']).slice();
  v[2] = v[2] === f ? '' : f;
  c.ps[k] = v;
  save();
  refBout(p, a, b);
  $('#ps' + p).innerHTML = stHTML(p);
  updPoolWarn();
  updProg();
}
function clrB(p, a, b) {
  if (plock(p) || !C().pools[p]) return;
  const c = C();
  if (relayHas('p' + p + ':' + a + '-' + b)) {
    toast(relayMessage());
    return;
  }
  delete c.ps[p + ':' + a + '-' + b];
  save();
  const id = p + '_' + a + '_' + b;
  ['a', 'b'].forEach((x) => {
    const e = document.querySelector('[data-id="p' + id + x + '"]');
    if (e) {
      e.dataset.previous = e.value = '';
      e.classList.remove('unusual');
    }
  });
  refBout(p, a, b);
  $('#ps' + p).innerHTML = stHTML(p);
  updPoolWarn();
  updProg();
}
function refBout(p, a, b) {
  const id = p + '_' + a + '_' + b;
  $('#bn' + id).innerHTML = boutNames(p, a, b);
  $('#bf' + id).innerHTML = boutFlag(p, a, b);
  $('#bc' + id).innerHTML = boutClr(p, a, b);
  const w = $('#bw' + id);
  if (w) w.innerHTML = boutNote(p, a, b);
}
function stHTML(p) {
  const { rows, done, pend, total } = poolStats(p),
    rk = [...rows].sort(cmpS);
  return (
    `<table class="tbl"><tr><th>No</th><th class="l">${NM()}</th><th>V</th><th>${L('試合', 'M')}</th><th>${L('勝率', 'V/M')}</th><th>${L('得点', 'TS')}</th><th>${L('失点', 'TR')}</th><th>${L('得失点', 'Ind')}</th><th>${L('順位', 'Rank')}</th></tr>` +
    rows
      .map(
        (r) =>
          `<tr><td>${r.k}</td><td class="l">${esc(pn(r.id))}${stBadge(r.st)}</td><td>${r.V}</td><td>${r.M}</td><td>${r.ratio.toFixed(2)}</td><td>${r.TS}</td><td>${r.TR}</td><td>${r.ind > 0 ? '+' : ''}${r.ind}</td><td><b>${rk.indexOf(r) + 1}</b></td></tr>`,
      )
      .join('') +
    `</table><small>${done}/${total}${L(' 試合入力済み', ' bouts counted')}${pend ? L(`(同点・勝者未選択 ${pend} 件)`, ` (${pend} tie(s) need a winner)`) : ''}</small>`
  );
}
/* ---------- 3 bracket ---------- */
