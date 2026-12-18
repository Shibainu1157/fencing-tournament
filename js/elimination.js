function findM(key) {
  const D = deData();
  return allM(D).find((m) => m.key === key);
}
function bracketBefore() {
  const c = C();
  return {
    de: JSON.parse(JSON.stringify(c.de)),
    ts: JSON.parse(JSON.stringify(c.ts)),
    dst: { ...c.dst },
    minfo: JSON.parse(JSON.stringify(c.minfo)),
    pairs: new Map(allM(deData()).map((m) => [m.key, m.live ? m.a + '|' + m.b : null])),
  };
}
function bracketReconcile(before) {
  const c = C(),
    matches = allM(deData()),
    active = new Set(matches.flatMap((m) => [m.a, m.b].map((id) => statusKey(m.key, m.a, m.b, id))));
  const invalid = Object.keys(c.dst || {}).filter((k) => k.includes('|') && !active.has(k));
  const now = new Map(matches.map((m) => [m.key, m.live ? m.a + '|' + m.b : null])),
    changed = new Set(
      [...before.pairs.keys(), ...now.keys()].filter((k) => before.pairs.get(k) !== now.get(k)),
    ),
    stale = [...changed].filter((k) => c.de[k] || c.ts['d' + k]);
  const affected = new Set([...stale, ...invalid.map((k) => k.split('|')[0])]).size;
  if (
    affected &&
    !confirm(
      safetyText(
        '変更の影響を受ける ' +
          affected +
          ' 試合の得点・リレー記録・棄権・失格を取り消します。続行しますか？',
        'Clear scores, relay sheets and withdrawal/DQ records for ' + affected + ' affected bout(s)?',
        '將清除 ' + affected + ' 場受影響比賽的得分、接力、棄權與失格紀錄。繼續？',
        'Effacer les scores, relais, abandons et disqualifications de ' +
          affected +
          ' assaut(s) concerné(s) ?',
        '¿Borrar marcadores, relevos, retiradas y descalificaciones de ' +
          affected +
          ' combate(s) afectado(s)?',
      ),
    )
  ) {
    Object.assign(c, { de: before.de, ts: before.ts, dst: before.dst, minfo: before.minfo });
    return false;
  }
  for (const k of invalid) delete c.dst[k];
  for (const k of changed) {
    delete c.de[k];
    delete c.ts['d' + k];
    delete c.minfo[k];
  }
  return true;
}
function sd(key, i, val) {
  if (deBlocked() || !validScore(val, scoreMax('de'))) return;
  if (relayHas('d' + key)) {
    toast(relayMessage());
    renderLater();
    return;
  }
  const c = C(),
    m = findM(key);
  if (!m?.live) return;
  const cur = deVal(key, m.a, m.b);
  if (cur[i] === val) return;
  const before = bracketBefore();
  const v = cur.slice(0, 3);
  v[i] = val;
  const o = outcome(v);
  if (!o || !o.tie) v[2] = '';
  v[3] = m.a + '|' + m.b;
  c.de[key] = v;
  if (!bracketReconcile(before)) {
    render();
    return;
  }
  save();
  paintBracket();
}
function fd(key, i) {
  if (deBlocked()) return;
  const c = C(),
    m = findM(key);
  if (!m?.live || !m.tie || ![0, 1].includes(i)) return;
  const before = bracketBefore();
  const v = deVal(key, m.a, m.b).slice(0, 3);
  v[2] = v[2] === i ? '' : i;
  v[3] = m.a + '|' + m.b;
  c.de[key] = v;
  if (!bracketReconcile(before)) {
    render();
    return;
  }
  save();
  paintBracket();
}
function clrM(key) {
  if (deBlocked()) return;
  const c = C();
  if (relayHas('d' + key)) {
    toast(relayMessage());
    return;
  }
  const before = bracketBefore();
  delete c.de[key];
  if (!bracketReconcile(before)) {
    render();
    return;
  }
  save();
  const el = document.getElementById('mc-' + key);
  if (el) el.dataset.sig = '';
  paintBracket();
}
function resetBracketForSettings() {
  const c = C(),
    count =
      Object.keys(c.minfo || {}).length +
      Object.keys(c.dst || {}).length +
      Object.keys(c.de).length +
      Object.keys(c.ts).filter((k) => k.startsWith('d')).length;
  if (
    count &&
    !confirm(
      safetyText(
        'トーナメントの設定変更により既存の得点、ピスト・審判・時刻の割り当てとリレー記録を消去します。続行しますか？',
        'Changing bracket settings clears existing bracket scores, assignments and relay sheets. Continue?',
        '變更淘汰賽設定將清除現有得分、安排及接力記錄。繼續？',
        'Modifier le tableau efface les scores, les affectations et les relais existants. Continuer ?',
        'Cambiar la configuración elimina marcadores, asignaciones y relevos existentes. ¿Continuar?',
      ),
    )
  )
    return false;
  if (count) preSnap('reset');
  c.de = {};
  c.dst = {};
  for (const k of Object.keys(c.ts)) if (k.startsWith('d')) delete c.ts[k];
  c.minfo = {};
  c.dst = {};
  return true;
}
function tg(id, on) {
  if (dk()) return;
  const c = C();
  if (c.seeds.includes(id) === on) return;
  if (!resetBracketForSettings()) {
    render();
    return;
  }
  c.seeds = c.seeds.filter((x) => x !== id);
  if (on) c.seeds.push(id);
  render();
}
function rkTitle() {
  return C().noPool
    ? L('シード順(登録順)', 'Seeding (roster order)')
    : L('予選総合順位', 'Overall pool ranking');
}
function setRp(v) {
  if (dk()) return;
  v = v === 'first' ? 'first' : 'finalist';
  if (C().rpMode === v) return;
  if (!resetBracketForSettings()) {
    render();
    return;
  }
  C().rpMode = v;
  render();
}
function setThird(v) {
  if (dk() || C().third === v) return;
  if (!resetBracketForSettings()) {
    render();
    return;
  }
  C().third = v;
  render();
}
function setCutN(v) {
  if (dk()) return;
  const c = C(),
    n = Math.max(0, Math.floor(+v) || 0);
  if (c.cutN === n) return;
  if (!resetBracketForSettings()) {
    render();
    return;
  }
  c.cutN = n;
  if (n) c.cut = 0;
  save();
  renderLater();
}
function setCut(v) {
  if (dk()) return;
  const c = C(),
    n = Math.max(0, Math.min(90, Math.floor(+v) || 0));
  if (c.cut === n && !c.cutN) return;
  if (!resetBracketForSettings()) {
    render();
    return;
  }
  c.cut = n;
  c.cutN = 0;
  save();
  renderLater();
}
function zoom(d) {
  G.z = Math.max(0.25, Math.min(2, Math.round((G.z + d) * 100) / 100));
  applyZ();
}
function applyZ() {
  const e = $('.br');
  if (e) e.style.setProperty('--z', G.z);
  save();
}
function zoomFit() {
  const e = $('.br'),
    w = $('.brw');
  if (!e) return;
  e.style.setProperty('--z', 1);
  const nat = e.scrollWidth,
    av = w.clientWidth - 26;
  G.z = Math.max(0.25, Math.min(1.5, Math.round((av / nat) * 100) / 100));
  applyZ();
}
function bracketProgress(D, T) {
  const c = C();
  const all = allM(D).filter((m) => !m.bye),
    dn = all.filter((m) => m.w !== undefined).length;
  return `<section class="noprint" id="deProgress" aria-live="polite"><h3>${L('進行状況', 'Progress')}</h3><div class="pgs"><span class="pg ${dn === all.length ? 'ok' : ''}">${L('トーナメント', 'Bracket')}: ${dn}/${all.length}${L(' 試合終了', ' bouts done')}</span></div>${!c.noPool && !c.locked && !T.left && !T.pend ? `<p class="mut" style="margin:8px 0 0"><small>${L('プール戦は全試合入力済みです。「プール戦」タブで「予選を確定」すると、得点を固定できます。', 'All pool bouts are entered. Use “Finalize pools” in the Pools tab to lock the scores.')}</small></p>` : ''}</section>`;
}
function t2() {
  const c = C();
  if (!c.pools.length && !c.noPool)
    return `<p class="mut">${L('先にプール分けを作成し、プール戦の得点を入力してください。', 'Create the pools and enter the pool scores first.')}</p>`;
  if (!c.noPool && !deReady())
    return qualScreen() + `<button class="btn" onclick="setTab(1)">${TABS()[1]}</button>`;
  const D = deData(),
    n = D.n,
    T = poolTotals();
  let h = limitNote();
  if (c.noPool) h += pstSec();
  h += bracketProgress(D, T);

  h += dlockBar(D);
  h += `<section><h2>${L('トーナメントの設定', 'Bracket settings')}</h2>${placementControl(c)}<div class="row"><label>${L('予選カット率', 'Pool cut rate')} <input type="number" min="0" max="90" value="${c.cut}" style="width:5em;text-align:center" ${dk() ? 'disabled' : ''} onchange="setCut(this.value)"> %</label><label>${L('または進出人数', 'or advancing players')} <input type="number" min="0" max="${n}" value="${c.cutN || ''}" placeholder="—" style="width:5em;text-align:center" ${dk() ? 'disabled' : ''} onchange="setCutN(this.value)"></label><label>${L('3位の決め方', 'Third place')} <select ${dk() ? 'disabled' : ''} onchange="setThird(this.value)"><option value="bronze" ${c.third === 'bronze' ? 'selected' : ''}>${L('3位決定戦', 'Bronze bout')}</option>${isT() ? '' : `<option value="repechage" ${c.third === 'repechage' ? 'selected' : ''}>${L('敗者復活戦', 'Repechage')}</option>`}<option value="none" ${c.third === 'none' ? 'selected' : ''}>${L('行わない(準決勝の敗者は両方3位)', 'None (both semifinal losers are 3rd)')}</option></select></label>${c.third === 'repechage' ? `<label>${L('復活戦の方式', 'Repechage style')} <select ${dk() ? 'disabled' : ''} onchange="setRp(this.value)"><option value="finalist" ${c.rpMode !== 'first' ? 'selected' : ''}>${L('決勝進出者に敗れた選手', 'Beaten by a finalist')}</option><option value="first" ${c.rpMode === 'first' ? 'selected' : ''}>${L('1回戦の敗者全員', 'All first-round losers')}</option></select></label>` : ''}</div>${c.third === 'repechage' ? `<p class="mut"><small>${D.nr >= 3 ? (c.rpMode === 'first' ? L('各側で1回戦に負けた選手全員が勝ち抜き戦を行い、その勝者が準決勝の敗者と3位を争います(3位は2人)。ベスト8以上で行われます。', 'Everyone who lost in the first round on each side plays a knockout; its winner meets the semifinal loser for third place (two bronze medals). Needs a bracket of 8 or more.') : L('決勝に進んだ選手に敗れた選手が敗者復活戦を戦い、その勝者が準決勝の敗者と3位を争います(3位は2人)。ベスト8以上のトーナメントで行われます。', 'Players beaten by a finalist fight a repechage; its winner then meets the semifinal loser for third place (two bronze medals). Needs a bracket of 8 or more.')) : L('人数が少ないため敗者復活戦は行われません(準決勝の敗者がそのまま3位)。', 'Too few entrants for a repechage; both semifinal losers are 3rd.')}</small></p>` : ''}
<small>${L(`${n}${isT() ? 'チーム' : '人'}中 ${D.kept}${isT() ? 'チーム' : '人'}が進出します。`, `${D.kept} of ${n} ${isT() ? 'teams' : 'players'} advance. `)}${L('進出人数を入れると、カット率より優先されます。カット率やシードを変えると、トーナメントの得点は消えます。', 'A number of advancing players takes priority over the cut rate. Changing the cut rate or byes clears the bracket scores.')}</small></section>`;
  h += `<section><h2>${L('1回戦シード(BYE)の選手を指定', 'Choose first-round byes')}</h2><p class="mut">${L(`予選上位から自動で1回戦免除(BYE)が割り当てられます。今回の進出は${D.kept}人で、BYE枠は${D.byes}個です。ここでチェックした進出者は、BYE枠に優先して入ります(複数なら予選順位順)。`, `Byes go automatically to the top pool finishers. With ${D.kept} advancing there are ${D.byes} bye slot(s). Players checked here get byes first (in pool-rank order if several).`)}</p>`;
  if (D.byes) {
    h += `<div class="chk">${D.E.slice(0, D.kept)
      .map(
        (r) =>
          `<label><input type="checkbox" ${c.seeds.includes(r.id) ? 'checked' : ''} ${dk() ? 'disabled' : ''} onchange="tg(${r.id},this.checked)">${esc(pn(r.id))} <small>&nbsp;(${c.noPool ? L('シード', 'seed ') : L('予選', 'pool ')}${r.rank}${L('位', '')})</small></label>`,
      )
      .join('')}</div>`;
    if (D.over > 0)
      h += `<p style="color:var(--bad)"><small>${L(`BYE枠を${D.over}人分超えています。予選順位の低い方から無視されます。`, `${D.over} more player(s) are checked than there are bye slots; the lowest pool ranks are ignored.`)}</small></p>`;
  } else
    h += `<small>${L('進出人数がちょうど2のべき乗のため、BYE枠はありません。カット率を変えると枠ができます。', 'The number of qualifiers is a power of 2, so there are no byes. Change the cut rate to create bye slots.')}</small>`;
  h += '</section>';
  h += `<section><h2>${rkTitle()}</h2><p class="mut noprint" ${c.noPool ? 'hidden' : ''}><small>${L('勝率・得失点・得点がすべて同じ選手には「=」と▲▼が出ます。抽選や直接対決の結果に合わせて順位を決めてください。', 'Players equal on V/M, indicator and TS get “=” and ▲▼ buttons. Use them to set the order by draw or head-to-head.')}</small></p><p class="noprint" ${tieGroupsOf(D.R).length && !c.noPool && !dk() ? '' : 'hidden'}><button class="btn sm s" onclick="tbDrawAll()">🎲 ${L('同率をすべて抽選', 'Draw all ties')}</button></p><div class="tw">${rankTable(D)}</div></section>`;
  h += `<h2>${L('トーナメント表', 'Bracket')}</h2><div class="zc noprint"><button class="btn sm" onclick="zoom(-.1)">－</button><button class="btn sm" onclick="zoom(.1)">＋</button><button class="btn sm s" onclick="G.z=1;applyZ()">${L('倍率リセット', 'Reset zoom')}</button><button class="btn sm s" onclick="zoomFit()">${L('幅に合わせる', 'Fit width')}</button><button class="btn sm ${G.meta ? '' : 's'}" onclick="G.meta=!G.meta;render()">${L('審判・開始時間', 'Referee / time')}</button></div><p class="mut noprint"><small>${L('左右にスクロールして各ラウンドを確認できます。点数を入れると勝者が次のラウンドへ進みます。同点のときは「勝」ボタンで勝者を選びます。', 'Scroll sideways to see every round. Enter scores and the winner advances. If tied, choose the winner with the “Win” button.')}</small></p>`;
  h +=
    bracketHTML(D, G.z) +
    rpHTML(D) +
    `<section class="noprint"><details><summary><b>${L('試合一覧(審判・開始時間)', 'Match list (referee / start time)')}</b></summary><div class="tw">${listHTML(D)}</div></details></section>` +
    printPanel();
  return h;
}
