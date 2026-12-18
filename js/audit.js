let auditOwner = null,
  auditPrevious = new Map(),
  auditAction = '';
function auditSnapshot() {
  const out = new Map();
  G.cats.forEach((c, ci) => {
    const category = c.name || L('カテゴリー', 'Category ') + (ci + 1),
      name = (id) => c.players[id]?.name || '',
      add = (stage, k, ids, v, relay) => {
        if (!Array.isArray(v)) return;
        const score = [String(v[0] ?? ''), String(v[1] ?? ''), v[2] === 0 || v[2] === 1 ? v[2] : ''];
        if (score.every((x) => x === '')) return;
        const match = String(k),
          key = JSON.stringify([c.id, stage, match, ids, relay ?? null]);
        out.set(key, {
          catId: c.id,
          category,
          stage,
          match,
          relay: relay ?? null,
          left: name(ids[0]),
          right: name(ids[1]),
          score,
        });
      };
    const poolIds = (k) => {
      const m = /^(\d+):(\d+)-(\d+)$/.exec(k);
      return m ? [c.pools[+m[1]]?.[+m[2] - 1], c.pools[+m[1]]?.[+m[3] - 1]] : [];
    };
    let legacy = null;
    const deIds = (k, v) => {
      if (typeof v?.[3] === 'string') return v[3].split('|').map(Number);
      if (!legacy) {
        const before = G.cur;
        try {
          G.cur = ci;
          legacy = new Map(allM(deData()).map((m) => [m.key, [m.a, m.b]]));
        } catch (e) {
          legacy = new Map();
        } finally {
          G.cur = before;
        }
      }
      return legacy.get(k) || [];
    };
    Object.entries(c.ps).forEach(([k, v]) => add('pool', k, poolIds(k), v));
    Object.entries(c.de).forEach(([k, v]) => add('de', k, deIds(k, v), v));
    Object.entries(c.ts).forEach(([k, d]) => {
      const ids = Array.isArray(d.t)
        ? d.t
        : k.startsWith('p')
          ? poolIds(k.slice(1))
          : deIds(k.slice(1), c.de[k.slice(1)]);
      (d.b || []).forEach((v, i) =>
        add(k.startsWith('p') ? 'relay-pool' : 'relay-de', k.slice(1), ids, v, i + 1),
      );
    });
  });
  return out;
}
function captureAudit() {
  const current = auditSnapshot();
  if (auditOwner !== G) {
    auditOwner = G;
    auditPrevious = current;
    return;
  }
  const blank = ['', '', ''],
    at = Date.now();
  if (!Array.isArray(G.audit)) G.audit = [];
  const oldCount = G.audit.length;
  for (const k of new Set([...auditPrevious.keys(), ...current.keys()])) {
    const a = auditPrevious.get(k),
      b = current.get(k),
      before = a?.score || blank,
      after = b?.score || blank;
    if (JSON.stringify(before) === JSON.stringify(after)) continue;
    const r = b || a;
    G.audit.push({
      at,
      catId: r.catId,
      category: r.category,
      stage: r.stage,
      match: r.match,
      relay: r.relay,
      left: r.left,
      right: r.right,
      before: [...before],
      after: [...after],
      action: auditAction || (a ? (b ? 'edit' : 'clear') : 'enter'),
      tab: G.tab,
    });
  }
  auditPrevious = current;
  if (G.audit.length !== oldCount && $('#auditTable')) paintAudit();
}
function auditStage(x) {
  const p = x.stage === 'pool' || x.stage === 'relay-pool',
    r = x.stage.startsWith('relay');
  return (
    (p ? L('プール戦', 'Pool') : L('トーナメント', 'Bracket')) +
    (r ? ' / ' + L('リレー', 'Relay') + ' ' + x.relay : '')
  );
}
function auditMatch(x) {
  if (x.stage === 'pool' || x.stage === 'relay-pool') {
    const m = /^(\d+):(\d+)-(\d+)$/.exec(x.match);
    if (m) return 'P' + (+m[1] + 1) + ' / ' + m[2] + '-' + m[3];
  }
  const m = /^(\d+)-(\d+)$/.exec(x.match);
  return m ? 'R' + (+m[1] + 1) + '-' + (+m[2] + 1) : x.match;
}
function auditScore(v) {
  if (!Array.isArray(v)) return '—';
  return (
    (v[0] !== '' ? v[0] : '—') +
    ' − ' +
    (v[1] !== '' ? v[1] : '—') +
    (v[2] === 0
      ? ' (' + L('左勝', 'Left wins') + ')'
      : v[2] === 1
        ? ' (' + L('右勝', 'Right wins') + ')'
        : '')
  );
}
function auditLabel(a) {
  return (
    {
      enter: L('入力', 'Entered'),
      edit: L('変更', 'Edited'),
      clear: L('消去', 'Cleared'),
      undo: L('元に戻す', 'Undo'),
      redo: L('やり直す', 'Redo'),
    }[a] || a
  );
}
function auditRows(scope) {
  const f = scope || $('#auditScope')?.value || 'all';
  return (G.audit || [])
    .filter((x) => f === 'all' || x.catId === C().id)
    .slice()
    .reverse();
}
function auditTable(initial = false) {
  const rows = auditRows(initial ? 'all' : undefined),
    n = initial ? 100 : Number($('#auditLimit')?.value) || 100;
  return rows.length
    ? `<p class="mut">${L('表示', 'Showing')} ${Math.min(n, rows.length)} / ${rows.length}</p><div class="tw audit-list"><table class="tbl"><thead><tr><th>${L('日時', 'Date / time')}</th><th>${L('カテゴリー・試合', 'Category / match')}</th><th class="l">${L('対戦', 'Entrants')}</th><th>${L('変更前', 'Before')}</th><th>${L('変更後', 'After')}</th><th>${L('操作', 'Action')}</th></tr></thead><tbody>${rows
        .slice(0, n)
        .map(
          (x) =>
            `<tr><td>${esc(new Date(x.at).toLocaleString(G.lang))}</td><td>${esc(x.category)}<br><small>${esc(auditStage(x))} ${esc(auditMatch(x))}</small></td><td class="l">${esc(x.left || '—')}<br>${esc(x.right || '—')}</td><td class="audit-score">${esc(auditScore(x.before))}</td><td class="audit-score">${esc(auditScore(x.after))}</td><td>${esc(auditLabel(x.action))}</td></tr>`,
        )
        .join('')}</tbody></table></div>`
    : `<p class="mut">${L('まだ記録がありません。このバージョンで行った得点操作から記録します。', 'No history yet. Score changes made in this version will be recorded.')}</p>`;
}
function paintAudit() {
  const e = $('#auditTable');
  if (e) e.innerHTML = auditTable();
}
function auditHTML() {
  return `<section class="noprint"><p class="mut">${safetyText('得点に間違いがないか確認するときに使います。どの試合の得点が、いつ、何点から何点に変わったかを確認できます。訂正は元の試合画面で行ってください。', 'Check when a score changed and compare the old and new scores. Make corrections on the original bout screen.', '核對比分變更時間與前後分數。請回到原比賽畫面更正。', 'Comparez les scores avant et après chaque modification et vérifiez la date. Corrigez le score sur la fiche du match.', 'Comprueba cuándo cambió el marcador y compara los puntos anteriores y actuales. Corrige el resultado en la pantalla del asalto.')}</p><div class="row"><select id="auditScope" onchange="paintAudit()" aria-label="${L('カテゴリー', 'Category')}"><option value="all">${L('全カテゴリー', 'All categories')}</option><option value="current">${L('現在のカテゴリー', 'Current category')}</option></select><select id="auditLimit" onchange="paintAudit()" aria-label="${L('表示件数', 'Rows to show')}"><option value="100">100</option><option value="500">500</option><option value="1000">1000</option></select><button class="btn s" onclick="auditCSV()">${L('履歴CSVを保存', 'Download history CSV')}</button></div><div id="auditTable">${auditTable(true)}</div><small>${L('記録はこの端末の時計によるもので、操作者の本人確認や改ざん防止はありません。バックアップ復元時はその時点の履歴に戻ります。', 'Times use this device clock; no operator authentication or tamper protection. Restoring a backup restores its history.')}</small></section>`;
}
function auditCSV() {
  const cell = (v) => {
    let t = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return '"' + t.replace(/"/g, '""') + '"';
  };
  const rows = [
    [
      L('日時', 'Date / time'),
      L('カテゴリー', 'Category'),
      L('段階', 'Stage'),
      L('試合', 'Match'),
      L('選手A', 'Entrant A'),
      L('選手B', 'Entrant B'),
      L('変更前', 'Before'),
      L('変更後', 'After'),
      L('操作', 'Action'),
    ],
    ...auditRows().map((x) => [
      new Date(x.at).toISOString(),
      x.category,
      auditStage(x),
      auditMatch(x),
      x.left,
      x.right,
      auditScore(x.before),
      auditScore(x.after),
      auditLabel(x.action),
    ]),
  ];
  dlFile(
    (G.title || 'fencing') + '_score_history.csv',
    '\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n'),
    'text/csv;charset=utf-8',
  );
}
