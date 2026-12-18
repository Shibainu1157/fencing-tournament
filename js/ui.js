const TABS = () => [
  isT() ? L('チーム登録', 'Teams') : L('選手登録', 'Roster'),
  L('プール戦', 'Pools'),
  L('トーナメント表', 'Bracket'),
  L('試合管理', 'Schedule'),
  L('最終順位', 'Results'),
  safetyText('結果共有・出力', 'Share & export', '分享與匯出', 'Partage et export', 'Compartir y exportar'),
  L('保存', 'Save'),
  safetyText('設定', 'Settings', '設定', 'Paramètres', 'Ajustes'),
  qualTitle(),
];
const UI_ICONS = {
  settings:
    '<path d="M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
  brand: '<path d="m4 20 13-13m-2-2 4 4M4 16l4 4M20 4l-3 3M4 4l4 4m2 2 10 10m-4 0 4-4"/>',
  roster:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9"/><circle cx="9" cy="7" r="4"/><path d="M16 3.2a4 4 0 0 1 0 7.6"/>',
  pools: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  bracket: '<path d="M3 4h5v6H3m0 4h5v6H3m5-13h5v10H8m5-5h8"/>',
  schedule:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M7 14h2m3 0h2m3 0h1M7 17h2m3 0h2"/>',
  results: '<path d="M8 21h8m-4-4v4M7 4h10v7a5 5 0 0 1-10 0zM7 6H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4"/>',
  export: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  save: '<path d="M5 3h12l4 4v14H3V3h2zM7 3v6h10V3M7 21v-8h10v8"/>',
  undo: '<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12"/>',
  redo: '<path d="m15 14 5-5-5-5m5 5H10a6 6 0 0 0 0 12"/>',
  person: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};
const UI_NAV = ['roster', 'pools', 'bracket', 'schedule', 'results', 'export', 'save', 'settings', 'results'];
function uiIcon(k) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${UI_ICONS[k] || ''}</svg>`;
}
function uiScreenTitle() {
  return `<div class="screen-title noprint"><span class="screen-icon">${uiIcon(UI_NAV[G.tab])}</span><div><h1>${esc(TABS()[G.tab])}</h1><small>${esc(catName(C(), G.cur))}</small></div></div>`;
}

function dashboardHTML() {
  const c = C();
  if (!c || !c.kind) return '';
  const active = c.players.filter((p) => !p.ab),
    names = new Map();
  active.forEach((p) => {
    const k = String(p.name || '')
      .trim()
      .replace(/\s+/g, ' ')
      .toLocaleLowerCase();
    if (k) names.set(k, (names.get(k) || 0) + 1);
  });
  const duplicates = [...names.entries()].filter((x) => x[1] > 1).length;
  const rosterNames = c.roster.filter((p) => p.name.trim() && !p.ab).map((p) => p.name.trim());
  const unapplied = rosterPending(c);
  let pool = { done: 0, left: 0, pend: 0, total: 0 };
  if (c.pools.length) pool = poolTotals();
  let de = [],
    deDone = 0;
  if (c.pools.length || c.noPool) {
    de = allM(deData()).filter((m) => !m.bye);
    deDone = de.filter((m) => m.w !== undefined).length;
  }
  const total = pool.total + de.length,
    done = pool.done + deDone,
    remaining = Math.max(0, total - done),
    pct = total ? Math.round((done / total) * 100) : 0;
  const q = qItems(),
    activeQ = q.filter((x) => !x.done && x.st === 'running'),
    unassigned = activeQ.filter((x) => !x.strip).length;
  const strips = new Map();
  activeQ
    .filter((x) => x.strip)
    .forEach((x) => strips.set(String(x.strip), (strips.get(String(x.strip)) || 0) + 1));
  const stripConflicts = [...strips.values()].filter((n) => n > 1).length;
  const alerts = [];
  if (unapplied)
    alerts.push([
      L(
        '名簿が変更されています。「登録を反映」を押してください。',
        'The roster has changed. Press “Apply roster”.',
      ),
      0,
    ]);
  if (duplicates)
    alerts.push([
      L('重複した名前があります。登録内容を確認してください。', 'Duplicate names') + ' (' + duplicates + ')',
      0,
    ]);
  if (unassigned)
    alerts.push([L('進行中の試合にピスト未割当: ', 'Active bouts without a strip') + ' ' + unassigned, 3]);
  if (stripConflicts)
    alerts.push([
      L('同じピストに複数の進行中試合が割り当てられています: ', 'Duplicate strip assignments') +
        ' ' +
        stripConflicts,
      3,
    ]);
  return `<section class="dash noprint"><h2 style="margin:0 0 10px">${L('大会状況', 'Tournament overview')}</h2><div class="dash-grid"><div class="dash-card"><small>${L('参加者', 'Participants')}</small><b>${active.length}</b></div><div class="dash-card"><small>${L('完了した試合', 'Bouts completed')}</small><b>${done}${total ? ` / ${total}` : ''}</b></div><div class="dash-card"><small>${L('進行中', 'In progress')}</small><b>${activeQ.length}</b></div><div class="dash-card"><small>${L('残り試合', 'Remaining')}</small><b>${remaining}</b></div></div>${total ? `<div class="dash-progress" aria-label="${L('完成度', 'Completion')} ${pct}%"><span style="width:${pct}%"></span></div><small class="mut">${L('完成度', 'Completion')}: ${pct}%</small>` : `<p class="mut">${L('まだ試合は作成されていません。まず選手・チームを登録してください。', 'No bouts scheduled yet')}</p>`}<div class="dash-alerts">${alerts.length ? `<b>${L('確認が必要な項目', 'Review these items')}</b>` : `<span class="mut">✓ ${L('現在、確認が必要な警告はありません。', 'All clear')}</span>`}${alerts.map(([a, t]) => `<div class="dash-alert"><span>⚠ ${a}</span><button class="btn sm s" onclick="setTab(${t})">${t === 0 ? L('名簿を開く', 'Open roster') : L('試合管理を開く', 'Open schedule')}</button></div>`).join('')}</div></section>`;
}
// Keep the navigation DOM stable across screen changes. A repaint during an
// input blur must not remove the tab button before its click can be delivered.
function render() {
  clearTimeout(RL);
  RL = null;
  if (BM) {
    boardPage();
    return;
  }
  document.documentElement.lang = G.lang;
  const c0 = C(),
    app = $('#app');
  rosterKeys(c0);
  if (c0.kind == null && (c0.roster.length || c0.players.length || c0.pools.length)) c0.kind = 'ind';
  if (c0.kind == null) {
    app.innerHTML = topbar() + `<main class="wrap">${G.cats.length > 1 ? catBar() : ''}${chooser()}</main>`;
    save();
    return;
  }
  if (G.tab === 9) G.tab = 5;
  if (!Number.isInteger(G.tab) || G.tab < 0 || G.tab >= TABS().length) G.tab = 0;
  if (!$('#mainNav')) {
    app.innerHTML =
      '<div id="headSlot"></div><div id="backupSlot"></div><div id="categorySlot" class="noprint"></div><nav id="mainNav" aria-label="Tournament navigation"></nav><div id="hintSlot"></div><main class="wrap" id="mainContent"></main>';
    $('#mainNav').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-tab]');
      if (b) setTab(Number(b.dataset.tab));
    });
  }
  const nav = $('#mainNav'),
    labels = TABS(),
    signature = JSON.stringify(labels);
  if (nav.dataset.labels !== signature) {
    nav.innerHTML = (isDemo ? [0, 1, 8, 2, 3, 4, 5, 7] : [0, 1, 8, 2, 3, 4, 5, 6, 7])
      .map((i) => [labels[i], i])
      .map(
        ([t, i]) =>
          `<button type="button" data-tab="${i}">${uiIcon(UI_NAV[i])}<span>${esc(t)}</span></button>`,
      )
      .join('');
    nav.dataset.labels = signature;
  }
  nav.querySelectorAll('button').forEach((b, i) => {
    b.classList.toggle('on', +b.dataset.tab === G.tab);
    if (+b.dataset.tab === G.tab) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  const activeTab = nav.querySelector('button.on');
  if (activeTab && nav.scrollWidth > nav.clientWidth) {
    const tabBounds = activeTab.getBoundingClientRect();
    const navBounds = nav.getBoundingClientRect();
    if (tabBounds.left < navBounds.left || tabBounds.right > navBounds.right) {
      nav.scrollLeft += (tabBounds.left + tabBounds.right - navBounds.left - navBounds.right) / 2;
    }
  }
  $('#headSlot').innerHTML = topbar();
  $('#backupSlot').innerHTML = backupBanner();
  $('#categorySlot').innerHTML = catBar();
  try {
    $('#hintSlot').innerHTML = isDemo ? '' : hintBar();
    $('#mainContent').innerHTML =
      uiScreenTitle() +
      legacySafetyWarning() +
      (G.tab === 3 ? dashboardHTML() : '') +
      [t0, t1, t2, tS, t3, isDemo ? sampleQR : resultsHub, isDemo ? sampleQR : t4, adminPanel, qualScreen][
        G.tab
      ]();
  } catch (e) {
    console.error('Screen render failed', e);
    $('#mainContent').innerHTML =
      `<div class="warn" role="alert">${L('画面を表示できませんでした。データは削除していません。別のタブに移動するか、再表示してください。', 'Unable to display this screen. No data was deleted. Choose another tab or retry.')} <button type="button" class="btn sm" onclick="render()">${L('再表示', 'Retry')}</button></div>`;
    return;
  }
  save();
}
function chooser() {
  return (
    firstSteps() +
    `<section><h2>${L('種目を選んでください', 'Choose the event type')}</h2><div class="grid2"><button class="kind" onclick="setKind('ind')"><b>👤 ${L('個人戦', 'Individual')}</b><small>${L('選手を登録 → 予選プール → 決勝トーナメント(敗者復活戦も選べます)', 'Players → pools → direct elimination (repechage available)')}</small></button><button class="kind" onclick="setKind('team')"><b>👥 ${L('団体戦', 'Team')}</b><small>${L('チームを登録(3人+補欠) → 直接トーナメント(プール戦も可)。9リレーの記録表つき', 'Teams (3 + reserve) → bracket (pools optional) with a 9-relay sheet')}</small></button></div><p class="mut">${rt('種目は後から変更できません。別の種目はカテゴリーとして追加できます。', 'Event type is fixed. Add another category for a different type.', '賽制選定後不可變更，可另加組別。', 'Le type est définitif. Ajoutez une catégorie pour un autre type.', 'El tipo es fijo. Puede añadir otra categoría.')}</p></section><section>${restoreButton()}<details style="margin-top:12px"><summary><b>${L('バックアップから復元する', 'Restore from a backup')}</b></summary><p class="mut"><small>${L('「保存」タブで書き出したバックアップを貼り付けて、読み込みます。', 'Paste a backup exported from the Save tab, then import it.')}</small></p><textarea id="bk" rows="5"></textarea><p><button class="btn s" onclick="bkIn()">${L('下の内容を読み込む', 'Import from the box below')}</button></p><p id="bm" class="mut"></p></details></section>` +
    `<p class="noprint" style="text-align:center;margin:26px 0"><a href="demo.html?lang=${G.lang}">▶ ${safetyText('デモ大会を体験する', 'Try a demo tournament', '體驗示範賽', 'Essayer un tournoi démo', 'Probar un torneo de ejemplo')}</a>　<a style="font-size:13px" href="index.html?lang=${G.lang}#support" target="_blank" rel="noopener">${safetyText('♡ 開発を応援', '♡ Support development', '♡ 支持開發', '♡ Soutenir le projet', '♡ Apoyar el proyecto')}</a></p>`
  );
}
function givePanel(done) {
  return `<aside class="ftm-give noprint" id="support"><div><b>OPEN FENCING PROJECT</b><h2>${done ? safetyText('大会運営、お疲れさまでした。', 'Thank you for running the tournament.', '感謝您籌辦本次賽事。', 'Merci d’avoir organisé ce tournoi.', 'Gracias por organizar el torneo.') : safetyText('次の大会も、無料で使えるように。', 'Help keep this tool free for the next tournament.', '讓下一場比賽也能免費使用。', 'Aidez-nous à garder cet outil gratuit.', 'Ayúdanos a mantener gratuita esta herramienta.')}</h2><p>${safetyText('今日の大会でお役に立てたら、次の大会のために1ドルから応援していただけるとうれしいです。ご支援は結果共有サーバーの運営とアプリの改善に活用します。', 'If the app helped today, a gift from $1 helps keep results sharing online and improve the app for the next tournament.', '若今天的比賽用得順手，歡迎從 1 美元起支持我們維護賽果分享伺服器並改善程式。', 'Si cet outil vous a aidé aujourd’hui, un don dès 1 $ US contribue à héberger les résultats et à améliorer l’application.', 'Si la aplicación te ha ayudado hoy, desde 1 USD puedes contribuir al servidor de resultados y a mejorar la aplicación.')}</p><a class="give-now" href="https://www.buymeacoffee.com/openfencing" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"><span aria-hidden="true">🤺</span> ${safetyText('1ドルから応援する', 'Support us from $1', '1 美元起支持我們', 'Nous soutenir dès 1 $ US', 'Apóyanos desde 1 USD')}</a><ul class="gift-info"><li>${safetyText('1回限りのご支援が可能', 'One-time support available', '可單次贊助', 'Don ponctuel possible', 'Puedes hacer una aportación única')}</li><li>${safetyText('単発支援は会員登録不要', 'No account needed for one-time support', '單次贊助無需註冊', 'Aucun compte requis pour un don ponctuel', 'Sin registro para aportaciones únicas')}</li><li>${safetyText('単発支援は自動継続なし', 'One-time payments never renew', '單次贊助不會自動續扣', 'Aucun renouvellement pour un don ponctuel', 'Las aportaciones únicas no se renuevan')}</li><li>${safetyText('外部サービスの Buy Me a Coffee で決済', 'Payment on the external site Buy Me a Coffee', '透過外部平台 Buy Me a Coffee 付款', 'Paiement sur le site externe Buy Me a Coffee', 'Pago en el sitio externo Buy Me a Coffee')}</li><li>${safetyText('当サイトはカード番号を取得・保存しません', 'Open Fencing never collects or stores card numbers', '本站不會取得或儲存卡號', 'Open Fencing ne collecte et ne conserve aucun numéro de carte', 'Open Fencing no recopila ni guarda números de tarjeta')}</li></ul><small>${safetyText('応援は任意です。すべての機能を無料で使えます。', 'Support is optional. All features are free.', '支持完全自願，所有功能皆免費。', 'Le soutien est facultatif. Toutes les fonctionnalités sont gratuites.', 'Tu apoyo es opcional. Todas las funciones son gratuitas.')}</small></div><a class="give-code" href="https://www.buymeacoffee.com/openfencing" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"><img src="assets/support-qr.webp" alt="Buy Me a Coffee · openfencing">${safetyText('スマホで読み取って応援', 'Scan to support', '掃碼支持', 'Scannez pour soutenir', 'Escanea para apoyar')}</a></aside>`;
}
function backupBanner() {
  return isDemo || problem36 ? '' : copyNotice();
}

function nextHint() {
  const c = C();
  if (c.kind == null) return null;
  const n = c.players.length,
    w = isT() ? L('チーム', 'teams') : L('選手', 'players');
  if (c.dlock)
    return {
      t: L(
        '結果は確定済みです(変更するには「トーナメント表」タブでロックを解除します)。印刷・共有ができます。',
        'The results are locked (unlock them in the Bracket tab to edit). You can print or share them.',
      ),
      tab: 4,
      b: L('最終順位へ', 'Results'),
    };
  const names = c.roster.filter((p) => p.name.trim() && !p.ab).map((p) => p.name.trim());
  if (rosterPending(c) && !(n < 2 && activeRows(c).length < 2))
    return {
      t: L(
        '名簿が変更されています。「登録を反映」を押してください。',
        'The roster has changed. Press “Apply roster”.',
      ),
      tab: 0,
      b: L('登録へ', 'Roster'),
    };
  if (n < 2) return { t: rosterHint(), tab: 0, b: L('登録へ', 'Roster') };
  if (!c.pools.length && !c.noPool)
    return {
      t: L(
        'プール分けを作成します(プールなしで直接トーナメントも選べます)。',
        'Create the pools (or skip pools for a direct bracket).',
      ),
      tab: 1,
      b: L('プール戦へ', 'Pools'),
    };
  if (c.pools.length) {
    const T = poolTotals();
    if (T.left || T.pend)
      return {
        t: L(
          `プール戦の得点を入力します(残り ${T.left} 試合${T.pend ? `・同点の勝者選び ${T.pend} 件` : ''})。`,
          `Enter pool scores (${T.left} bout(s) left${T.pend ? `, ${T.pend} tie(s) need a winner` : ''}).`,
        ),
        tab: 1,
        b: L('プール戦へ', 'Pools'),
      };
    if (!c.locked)
      return {
        t: L(
          'プール戦の入力が終わりました。「予選を確定」してからトーナメント表へ進みます。',
          'Pool play is complete. Finalize the pools, then move on to the bracket.',
        ),
        tab: 1,
        b: L('予選を確定', 'Finalize'),
      };
  }
  const D = deData(),
    all = allM(D).filter((m) => !m.bye),
    dn = all.filter((m) => m.w !== undefined).length;
  if (dn < all.length)
    return {
      t: L(
        `トーナメントを進めます(${dn}/${all.length}試合 終了)。`,
        `Run the bracket (${dn}/${all.length} bouts done).`,
      ),
      tab: G.tab === 3 ? 3 : 2,
      b: G.tab === 3 ? L('試合管理へ', 'Schedule') : L('トーナメント表へ', 'Bracket'),
    };
  return c.dlock
    ? {
        t: L(
          '結果は確定済みです。印刷・共有ができます。',
          'The results are locked. You can print or share them.',
        ),
        tab: 4,
        b: L('最終順位へ', 'Results'),
      }
    : {
        t: L(
          '全試合が終わりました。最終順位を確認して「結果を確定」で固定し、印刷・共有できます。',
          'All bouts are finished. Check the standings, lock the results, then print or share them.',
        ),
        tab: 4,
        b: L('最終順位へ', 'Results'),
      };
}
function updHint() {
  const e = document.querySelector('.hint'),
    h = hintBar();
  if (e) e.outerHTML = h;
  else if (h) {
    const nav = document.querySelector('nav');
    if (nav) nav.insertAdjacentHTML('afterend', h);
  }
}
function hintBar() {
  const h = nextHint();
  if (!h) return '';
  return `<div class="hint noprint"><span>👉 ${h.t}</span>${h.tab !== G.tab ? `<button class="btn sm" onclick="setTab(${h.tab})">${h.b}</button>` : ''}</div>`;
}
function setKind(k) {
  const c = C();
  c.kind = k;
  if (!hasRecords(c) && !c.players.length) {
    c.poolMax = 20;
    c.deMax = 20;
  }
  if (k === 'team') c.noPool = true;
  else c.third = 'none';
  G.tab = 0;
  render();
}
function setTab(i) {
  i = Number(i);
  if (i === 9) i = 5;
  if (!Number.isInteger(i) || i < 0 || i >= TABS().length) return;
  clearTimeout(RL);
  RL = null;
  const active = document.activeElement;
  if (active && /^(INPUT|SELECT|TEXTAREA)$/.test(active.tagName)) active.blur();
  clearTimeout(RL);
  RL = null;
  if (TS || $('#tsm')) closeTS();
  if (BD || $('#board')) closeBoard();
  document.body.classList.remove('pall');
  document.body.style.removeProperty('--pz');
  document.body.style.overflow = '';
  G.tab = i;
  render();
  window.scrollTo(0, 0);
  if (
    i === 2 &&
    C().players.length >= 2 &&
    deReady() &&
    !C().visitedDraw &&
    !dk() &&
    !Object.keys(C().de).length &&
    !Object.keys(C().dst).length
  ) {
    C().visitedDraw = true;
    milestone('draw');
  }
  const nav = $('#mainNav'),
    selected = nav && nav.querySelector('button.on');
  if (selected) {
    const left = selected.offsetLeft - nav.offsetLeft;
    if (left < nav.scrollLeft || left + selected.offsetWidth > nav.scrollLeft + nav.clientWidth)
      nav.scrollLeft = Math.max(0, left - 8);
  }
}
function showBracket() {
  setTab(2);
}

function catBar() {
  return `<div class="category-bar noprint"><span class="category-label">${L('カテゴリー', 'Category')}</span><div class="chips">${G.cats.map((c, i) => `<button class="chip ${i === G.cur ? 'on' : ''}" aria-pressed="${i === G.cur}" onclick="selCat(${i})">${uiIcon(c.kind === 'team' ? 'roster' : 'person')}<span>${esc(catName(c, i))}</span></button>`).join('')}<div class="category-actions"><button class="chip cat-add" onclick="addCat('ind')">${uiIcon('plus')}${L('個人戦', 'Individual')}</button><button class="chip cat-add" onclick="addCat('team')">${uiIcon('plus')}${L('団体戦', 'Team')}</button></div></div></div>`;
}
function selCat(i) {
  G.cur = i;
  render();
}
function addCat(k) {
  k = k || 'ind';
  const cur = C();
  if (cur.kind == null && !(cur.roster.length || cur.players.length || cur.pools.length)) {
    cur.kind = k;
    if (k === 'team') cur.noPool = true;
    else cur.third = 'none';
    G.tab = 0;
    render();
    return;
  }
  if (G.cats.length >= bounds.cats) return alert(tx36('limit') + ' (100)');
  const c = newCat('');
  c.kind = k;
  if (k === 'team') c.noPool = true;
  else c.third = 'none';
  G.cats.push(c);
  G.cur = G.cats.length - 1;
  G.tab = 0;
  render();
  window.scrollTo(0, 0);
}
function printPanel() {
  return `<section class="noprint"><h3>${L('印刷', 'Print')}</h3><div class="row"><label>${L('用紙', 'Paper')} <select onchange="G.paper=this.value;save()">${[
    ['a4p', L('A4 縦', 'A4 portrait')],
    ['a4l', L('A4 横', 'A4 landscape')],
    ['a3p', L('A3 縦', 'A3 portrait')],
    ['a3l', L('A3 横', 'A3 landscape')],
  ]
    .map(([k, n]) => `<option value="${k}" ${G.paper === k ? 'selected' : ''}>${n}</option>`)
    .join('')}</select></label></div>
<div class="row">${printChoices()}<button class="btn" onclick="printAll()">${L('このカテゴリーをまとめて印刷', 'Print this whole category')}</button><button class="btn s" ${C().pools.length ? '' : 'disabled'} onclick="printBlank()">${L('空白のプール記録用紙を印刷', 'Print blank pool sheets')}</button>${isT() ? `<button class="btn s" onclick="printTeamSheets()">${L('団体戦の記録用紙を印刷', 'Print team match sheets')}</button>` : ''}</div></section>`;
}
/* ---------- 1 roster ---------- */
