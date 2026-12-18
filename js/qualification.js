function allPresent() {
  const c = C();
  if (dk() || hasRecords(c)) return;
  if (
    attendanceCounts().absent &&
    !confirm(
      rt(
        '欠場者も含めて全員参加にしますか？',
        'Include absent entrants too?',
        '也要將缺席者設為出席嗎？',
        'Inclure aussi les absents ?',
        '¿Incluir también a los ausentes?',
      ),
    )
  )
    return;
  for (const p of c.roster)
    if (p.name.trim()) {
      p.attendance = 'present';
      p.ab = false;
      p.checkAt = Date.now();
    }
  c.attendanceFinalized = false;
  save();
  render();
}
function limitSelect(k, disabled) {
  const v = scoreMax(k),
    choices = [...new Set([5, 10, 15, 20, v])].sort((a, b) => a - b);
  return `<label>${TABS()[k === 'pool' ? 1 : 2]} <select onchange="setScoreLimit('${k}',this)" ${disabled ? 'disabled' : ''}>${choices.map((n) => `<option ${v === n ? 'selected' : ''}>${n}</option>`).join('')}<option value="custom">${rt('その他', 'Custom', '其他', 'Autre', 'Otro')} (1–99)</option></select></label>`;
}
function oddScore(id, v) {
  return !isT() && +v > (id.startsWith('p') ? 5 : 15);
}
function limitNote() {
  return isT()
    ? ''
    : `<div class="row noprint"><button class="btn s sm" onclick="setTab(7)">${TABS()[7]} · ${rt('得点上限', 'Score limits', '得分上限', 'Limites de score', 'Límites de puntuación')} ${C().noPool ? '' : scoreMax('pool') + ' / '}${scoreMax('de')}</button><small>${rt('オレンジ色の得点は入力値を再確認してください。', 'Double-check scores in orange.', '請核對橙色得分。', 'Vérifiez les scores en orange.', 'Verifique las puntuaciones en naranja.')}</small></div>`;
}
function plock(p) {
  return lk() || !!C().poolChecks?.[p];
}
function someChecked() {
  return C().pools.some((_, i) => plock(i));
}
function completePool(p) {
  const s = poolStats(p);
  return s.total === s.done && !s.pend && !hasInvalidResults('pool', p);
}
function poolTools(p) {
  const fixed = plock(p),
    s = poolStats(p);
  return `<div class="row noprint" id="poolCtl${p}"><b>${fixed ? '🔒 ' : ''}${s.done}/${s.total}</b><button class="btn sm ${fixed ? 's' : ''}" onclick="checkPool(${p})" ${dk() || (!fixed && !completePool(p)) ? 'disabled' : ''}>${fixed ? rt('確定解除', 'Unlock pool', '解除確認', 'Déverrouiller', 'Desbloquear') : rt('このプールを確定', 'Finalize pool', '確認本組', 'Valider la poule', 'Finalizar poule')}</button><button class="btn sm s" onclick="printReport(1,${p})">${L('印刷', 'Print')}</button></div>`;
}
function checkPool(p) {
  const c = C();
  if (dk() || !c.pools[p]) return;
  if (plock(p)) {
    if (
      !confirm(
        rt(
          'プールの確定を解除しますか？ 予選得点は残ります。',
          'Unlock this pool and retain its scores?',
          '解除確認並保留得分？',
          'Déverrouiller et garder les scores ?',
          '¿Desbloquear y conservar los resultados?',
        ),
      )
    )
      return;
    if (c.locked) {
      if (!resetBracketForSettings()) return;
      c.poolChecks = Object.fromEntries(c.pools.map((_, i) => [i, true]));
      c.locked = false;
      delete c.visitedDraw;
    }
    delete c.poolChecks[p];
  } else {
    if (!completePool(p)) return;
    if (c.pools.every((_, i) => i === p || plock(i))) {
      setLock(true);
      return;
    }
    if (!c.poolChecks || typeof c.poolChecks !== 'object') c.poolChecks = {};
    c.poolChecks[p] = Date.now();
  }
  save();
  resetHist();
  H.last = snap();
  render();
  snapPut('stage', 'partial');
}
function qualTitle() {
  return rt('予選順位', 'Pool standings', '分組排名', 'Classement des poules', 'Clasificación de poules');
}
function cutPanel() {
  const c = C(),
    n = c.players.length;
  return `<section class="noprint"><div class="row"><label>${L('予選カット率', 'Pool cut rate')} <input type="number" min="0" max="90" value="${c.cut}" style="width:5em;text-align:center" ${dk() ? 'disabled' : ''} onchange="setCut(this.value)"> %</label><label>${L('または進出人数', 'or advancing players')} <input type="number" min="0" max="${n}" value="${c.cutN || ''}" placeholder="—" style="width:5em;text-align:center" ${dk() ? 'disabled' : ''} onchange="setCutN(this.value)"></label><button class="btn s sm" ${G.tab === 8 ? 'hidden' : ''} onclick="setTab(8)">${qualTitle()}</button></div></section>`;
}
function qualData() {
  const c = C(),
    rows = ranking(),
    active = rows.filter((r) => !r.st),
    n = active.length,
    quota = Math.max(Math.min(2, n), Math.min(n, c.cutN || n - Math.floor((n * c.cut) / 100))),
    final = deReady(),
    D = final ? deData() : null;
  const pending = active.filter((r) => !plock(r.p)).length,
    stats = c.pools.map((_, p) => poolStats(p));
  let i = 0,
    prev = null;
  rows.sort((a, b) => Number(!!a.st) - Number(!!b.st) || Number(plock(b.p)) - Number(plock(a.p)));
  for (const r of rows) {
    r.tone = '';
    r.rank = '—';
    if (r.st) {
      r.status = stLabel(r.st);
      continue;
    }
    if (!plock(r.p)) {
      const s = stats[r.p];
      r.status =
        s.done === s.total
          ? rt('未確定', 'Unconfirmed', '未確認', 'À valider', 'Sin confirmar')
          : s.done || s.pend || Object.keys(c.ps).some((k) => k.startsWith(r.p + ':'))
            ? L('試合中', 'In progress')
            : rt('未開始', 'Not started', '未開始', 'Non commencé', 'Sin comenzar');
      continue;
    }
    i++;
    r.rank = prev && prev.ratio === r.ratio && prev.ind === r.ind && prev.TS === r.TS ? prev.rank : i;
    prev = r;
    if (final) {
      const ok = D.inQ.has(r.id);
      r.tone = ok ? 'advance' : 'drop';
      r.status = ok
        ? rt('予選通過', 'Advanced', '晉級', 'Qualifié', 'Clasificado')
        : rt('予選敗退', 'Eliminated', '淘汰', 'Éliminé', 'Eliminado');
    } else if (r.rank + pending <= quota) {
      r.tone = 'advance';
      r.status = rt(
        '通過見込み',
        'Possible Advance',
        '有望晉級',
        'Qualification probable',
        'Posible clasificación',
      );
    } else if (r.rank > quota) {
      r.tone = 'drop';
      r.status = rt(
        '敗退の可能性',
        'Possible Elimination',
        '可能淘汰',
        'Élimination possible',
        'Posible eliminación',
      );
    } else {
      r.tone = 'bubble';
      r.status = rt('通過境界', 'On the Bubble', '晉級邊緣', 'À la limite', 'En el límite');
    }
  }
  return { rows, quota, D, n };
}
function qualTable() {
  const c = C(),
    { rows, quota, D, n } = qualData();
  return `<p>${L('プール', 'Pool ')} ${c.pools.filter((_, i) => plock(i)).length}/${c.pools.length} · ${D ? rt('通過', 'Advanced', '晉級', 'Qualifiés', 'Clasificados') + ' ' + D.kept + ' / ' + rt('敗退', 'Eliminated', '淘汰', 'Éliminés', 'Eliminados') + ' ' + (n - D.kept) + (D.kept > quota ? rt('（同順位を含む）', ' (including ties)', '（含同名次）', ' (ex æquo inclus)', ' (incluye empates)') : '') : rt('暫定・確定プールのみ集計　通過枠', 'Provisional · finalized pools only · places', '暫定・僅計已確認組・名額', 'Provisoire · poules validées · places', 'Provisional · solo poules confirmadas · plazas') + ' ' + quota}</p>
 <div class="tw"><table class="tbl qual"><thead><tr>${[L('順位', 'Rank'), NM(), L('所属', 'Club'), L('状態', 'Status'), L('プール', 'Pool '), L('勝率', 'V/M'), L('勝数', 'Wins') + '/' + L('試合数', 'Bouts'), 'TS', 'TR', '+/−'].map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r, j) => `<tr class="${D && j === D.kept ? 'edge' : ''}"><td>${r.rank}</td><td class="l">${esc(pn(r.id))}</td><td>${esc(clubOf(r.id))}</td><td class="${r.tone}">${r.status}</td><td>${r.p + 1}</td><td>${r.ratio.toFixed(3)}</td><td>${r.V}/${r.M}</td><td>${r.TS}</td><td>${r.TR}</td><td>${r.ind}</td></tr>`).join('')}</tbody></table></div>`;
}
function qualScreen() {
  const c = C();
  return !c.pools.length
    ? `<p>${c.noPool ? L('プールなし(直接トーナメント)', 'No pools (direct to bracket)') : TABS()[1]}</p>`
    : `${G.tab === 8 ? cutPanel() : ''}<section><h2>${qualTitle()}</h2>${qualTable()}<button class="btn sm s" onclick="printReport(8)">${L('印刷', 'Print')}</button></section>`;
}
