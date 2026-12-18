function t3() {
  const c = C();
  if (!c.pools.length && !c.noPool)
    return `<p class="mut">${L('先にプール分けとプール戦を行ってください。', 'Create the pools and play the pool rounds first.')}</p>`;
  if (!deReady()) return qualScreen();
  const D = deData(),
    f = finalTable(D);
  return (
    `<div class="row noprint"><button type="button" class="btn sm s" onclick="showBracket()">↩ ${L('トーナメント表に戻る', 'Back to bracket')}</button></div>` +
    dlockBar(D) +
    `<section><h2>${L('最終順位', 'Final standings')}</h2><p class="mut">${f.done ? L('トーナメントは全試合終了です。', 'The bracket is complete.') : L('トーナメント進行中。確定した順位のみ表示しています。', 'The bracket is in progress. Only confirmed places are shown.')}</p><div class="tw">${f.html}</div></section>${isT() ? memberHTML() : ''}<section class="noprint"><h3>${L('共有・書き出し', 'Share & export')}</h3><div class="row"><button class="btn" onclick="shareImg('final')">🖼 ${L('最終順位を画像で保存・共有', 'Share standings (image)')}</button><button class="btn" onclick="shareImg('bracket')">🖼 ${L('トーナメント表を画像で保存・共有', 'Share bracket (image)')}</button></div><div class="row"><button class="btn s" onclick="openBoard('results')">📺 ${L('大きく表示', 'Show on big screen')}</button><button class="btn s" onclick="printScreen()">📄 ${L('PDFにする(印刷画面で「PDFに保存」)', 'PDF (choose “Save as PDF” when printing)')}</button></div><h3>CSV</h3><div class="row">${isT() ? `<button class="btn s" onclick="csv('members')">${L('メンバー別成績をCSVで保存', 'Save fencer stats')}</button>` : ''}<button class="btn s" onclick="csv('final')">${L('最終順位をCSVで保存', 'Save final standings')}</button><button class="btn s" onclick="csv('pool')">${L('予選順位をCSVで保存', 'Save pool ranking')}</button></div></section>` +
    printPanel() +
    (f.done && !PR ? (isDemo ? '' : givePanel(true)) : '')
  );
}
function spreadsheetSafe(x) {
  let t = String(x ?? '');
  return (/^[\s\uFEFF]*[=+@-]/.test(t) && !/^[-+]?\d+(?:\.\d+)?$/.test(t)) || /^[\t\r\n]/.test(t)
    ? "'" + t
    : t;
}
function csvCell(x) {
  x = spreadsheetSafe(x);
  return /[",\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x;
}
function csv(kind) {
  const c = C(),
    D = deData();
  let rows;
  if (kind === 'final') {
    const { P } = placements(D);
    rows = [
      [
        L('順位', 'Place'),
        NM(),
        L('所属', 'Club'),
        rankHeading(),
        ...(isT() ? [L('メンバー', 'Members')] : []),
      ],
    ];
    finalList(D, P).forEach((x) =>
      rows.push([x.label, pn(x.r.id), clubOf(x.r.id), x.r.rank, ...(isT() ? [mems(x.r.id)] : [])]),
    );
  } else if (kind === 'members') {
    rows = [
      [
        L('チーム', 'Team'),
        L('選手', 'Fencer'),
        L('補欠', 'Reserve'),
        L('出場', 'Relays'),
        L('勝', 'Won'),
        L('得点', 'TS'),
        L('失点', 'TR'),
        L('得失点', 'Ind'),
      ],
    ];
    memberStats().forEach((e) =>
      rows.push([e.tname, e.name, e.rsv ? '*' : '', e.rel, e.win, e.TS, e.TR, e.TS - e.TR]),
    );
  } else {
    rows = [
      [
        L('順位', 'Rank'),
        NM(),
        L('所属', 'Club'),
        L('プール', 'Pool'),
        'V',
        L('試合', 'M'),
        L('勝率', 'V/M'),
        L('得点', 'TS'),
        L('失点', 'TR'),
        L('得失点', 'Ind'),
        L('状態', 'Status'),
      ],
    ];
    (c.noPool ? D.R : qualData().rows).forEach((r) =>
      rows.push([
        r.rank,
        pn(r.id),
        clubOf(r.id),
        r.p + 1,
        r.V,
        r.M,
        r.ratio.toFixed(2),
        r.TS,
        r.TR,
        r.ind,
        r.status || stLabel(r.st),
      ]),
    );
  }
  const text = '\ufeff' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  a.download = ((G.title || 'fencing') + '_' + catName(c, G.cur) + '_' + kind + '.csv').replace(
    /[\\/:*?"<>|]/g,
    '_',
  );
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}
/* ---------- 5 save ---------- */
function libHTML() {
  const rows = LIB.slice().sort((a, b) => b.at - a.at);
  return `<section><h2>${L('大会の保存と切り替え', 'Tournaments')}</h2><p class="mut"><small>${L('大会は自動で一覧に保存されます。別の大会を開くときも、今の大会は保存されます。', 'Tournaments are saved to this list automatically. Opening another one keeps the current one saved.')}</small></p>
<div class="row"><button class="btn" onclick="newT(false)">＋ ${L('新しい大会を始める', 'Start a new tournament')}</button><button class="btn s" onclick="newT(true)">＋ ${L('今の名簿を引き継いで新しい大会', 'New tournament with this roster')}</button></div>
${rows.length ? rows.map((e) => `<div class="tl ${e.id === G.tid ? 'cur' : ''}"><b>${esc(e.name || L('(名前なしの大会)', '(untitled)'))}</b>${e.id === G.tid ? ` <span class="pg ok">${L('現在', 'Current')}</span>` : ''}<br><small>${esc(e.date || '')} ${L('参加 ' + e.n, e.n + ' entries')} · ${new Date(e.at).toLocaleString({ en: 'en-US', ja: 'ja-JP', 'zh-TW': 'zh-TW', fr: 'fr-FR', es: 'es-ES' }[G.lang] || 'en-US')}</small><div class="row" style="margin:6px 0 0">${e.id === G.tid ? '' : `<button class="btn sm" onclick="openT('${e.id}')">${L('開く', 'Open')}</button>`}<button class="btn sm s" onclick="newT(true,'${e.id}')">${L('名簿を引き継ぐ', 'Reuse roster')}</button><button class="btn sm d" onclick="delT('${e.id}',this)">${L('削除', 'Delete')}</button></div></div>`).join('') : `<p class="mut">${L('まだ保存された大会はありません(入力すると自動で追加されます)。', 'Nothing saved yet (entries are added automatically).')}</p>`}</section>`;
}

function newT(keep, id) {
  if (problem36 || !libSaveNow()) return;
  let src = G;
  try {
    if (id) src = parseBackup(LIB.find((x) => x.id === id)?.data).g;
  } catch (e) {
    return reject36(e);
  }
  const lang = G.lang;
  const g = fresh();
  g.lang = lang;
  if (keep && src) {
    g.cats = src.cats.map((c) => {
      const n = newCat(c.name || '');
      n.kind = c.kind;
      n.noPool = c.kind === 'team';
      n.roster = JSON.parse(JSON.stringify(c.roster || [])).map((p) => {
        delete p.attendance;
        delete p.checkAt;
        delete p.ab;
        return p;
      });
      return n;
    });
    g.title = src.title ? src.title + L('(コピー)', ' (copy)') : '';
  }
  G = g;
  norm();
  resetHist();
  G.tab = 0;
  render();
  window.scrollTo(0, 0);
  toast(keep ? L('名簿を引き継ぎました', 'Roster copied') : L('新しい大会を始めました', 'New tournament'));
}
function delT(id, b) {
  if (!b.dataset.s) {
    b.dataset.s = 1;
    b.textContent = L('もう一度押すと削除', 'Press again');
    return;
  }
  if (storeLib36(LIB.filter((x) => x.id !== id))) render();
}
