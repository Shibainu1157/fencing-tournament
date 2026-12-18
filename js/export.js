function exportRows(kind, catIndex) {
  const saved = G.cur;
  if (catIndex !== undefined) G.cur = catIndex;
  const c = C(),
    rows = [];
  const add = (a) => rows.push(a.map((v) => String(v ?? '')));
  if (kind === 'entries') {
    add([
      L('カテゴリー', 'Category'),
      L('種目', 'Type'),
      L('シード', 'Seed'),
      L('名前', 'Name'),
      L('所属', 'Club'),
      L('状態', 'Status'),
    ]);
    c.players.forEach((p, i) =>
      add([
        catName(c, G.cur),
        isT() ? L('団体戦', 'Team') : L('個人戦', 'Individual'),
        i + 1,
        p.name,
        p.club,
        c.pst[i] || L('有効', 'Active'),
      ]),
    );
  }
  if (kind === 'pool-results' || kind === 'matches') {
    add([
      L('カテゴリー', 'Category'),
      L('段階', 'Stage'),
      L('プール', 'Pool'),
      L('試合ID', 'Match ID'),
      L('選手A', 'Fencer A'),
      L('得点A', 'Score A'),
      L('得点B', 'Score B'),
      L('選手B', 'Fencer B'),
      L('勝者', 'Winner'),
      L('状態', 'Status'),
      L('ピスト', 'Strip'),
    ]);
    if (c.pools.length)
      c.pools.forEach((pl, p) =>
        getBouts(pl.length).forEach(([a, b], j) => {
          const v = c.ps[p + ':' + a + '-' + b] || ['', '', ''],
            au = autoRes(p, a, b),
            o = poolOutcome(p + ':' + a + '-' + b),
            voided = au?.t === 'void' || (!o && au?.t === 'skip'),
            r = voided ? null : o || (au?.t === 'ff' ? au : null),
            done = voided || !!(r && r.w >= 0);
          add([
            catName(c, G.cur),
            'Pool',
            p + 1,
            `P${p + 1}-${j + 1}`,
            pn(pl[a - 1]),
            voided ? '' : r ? r.x : v[0],
            voided ? '' : r ? r.y : v[1],
            pn(pl[b - 1]),
            r && r.w >= 0 ? pn(pl[r.w === 0 ? a - 1 : b - 1]) : '',
            voided
              ? safetyText('無効・集計外', 'Not counted', '不計算', 'Non comptabilisé', 'No contabilizado')
              : done
                ? L('完了', 'Complete')
                : L('未完了', 'Pending'),
            (c.pinfo[p] || {}).strip || '',
          ]);
        }),
      );
    if (kind === 'matches' && (c.pools.length || c.noPool)) {
      const D = deData();
      allM(D).forEach((m, i) => {
        if (m.bye) return;
        const a = c.players[m.a]?.name || '',
          b = c.players[m.b]?.name || '',
          v = deVal(m.key, m.a, m.b),
          done = deReady() && m.w !== undefined;
        add([
          catName(c, G.cur),
          'DE',
          '',
          `DE-${i + 1}`,
          a,
          v[0],
          v[1],
          b,
          done ? pn(m.w) : '',
          done ? L('完了', 'Complete') : L('未完了', 'Pending'),
          (c.minfo[m.key] || {}).strip || '',
        ]);
      });
    }
  }
  if (kind === 'rankings') {
    add([
      L('カテゴリー', 'Category'),
      L('順位', 'Rank'),
      L('名前', 'Name'),
      L('所属', 'Club'),
      L('勝数', 'Wins'),
      L('試合数', 'Bouts'),
      L('得点', 'Touches Scored'),
      L('失点', 'Touches Received'),
      L('状態', 'Status'),
    ]);
    if (c.players.length && (c.pools.length || c.noPool))
      (c.noPool ? ranking() : qualData().rows).forEach((r) =>
        add([
          catName(c, G.cur),
          r.rank,
          c.players[r.id]?.name,
          c.players[r.id]?.club,
          r.V,
          r.M,
          r.TS,
          r.TR,
          r.status || r.st || L('有効', 'Active'),
        ]),
      );
    else
      c.players.forEach((p, i) =>
        add([catName(c, G.cur), i + 1, p.name, p.club, '', '', '', '', c.pst[i] || L('有効', 'Active')]),
      );
  }
  if (kind === 'final') {
    add([
      L('カテゴリー', 'Category'),
      L('順位', 'Place'),
      L('名前', 'Name'),
      L('所属', 'Club'),
      L('状態', 'Status'),
    ]);
    if (c.pools.length || c.noPool) {
      const D = deData();
      finalList(D).forEach((x, i) =>
        add([
          catName(c, G.cur),
          x.label,
          pn(x.r.id),
          clubOf(x.r.id),
          stLabel(x.status) || L('有効', 'Active'),
        ]),
      );
    } else c.players.forEach((p, i) => add([catName(c, G.cur), '-', p.name, p.club, L('未完了', 'Pending')]));
  }
  G.cur = saved;
  return rows;
}
function exportText(kind, scope, updated) {
  let cats = scope === 'all' ? G.cats.map((_, i) => i) : [G.cur],
    out = [];
  cats.forEach((i) => {
    let rr = exportRows(kind, i);
    if (updated && kind !== 'pool-results' && kind !== 'matches') return;
    if (out.length && rr.length) out.push([]);
    out.push(...rr);
  });
  return out
    .map((r) =>
      r
        .map((v) => {
          v = spreadsheetSafe(v).replace(/\t/g, ' ');
          return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
        })
        .join('\t'),
    )
    .join('\n');
}
function exportCSV(kind, scope) {
  let cats = scope === 'all' ? G.cats.map((_, i) => i) : [G.cur],
    out = [];
  cats.forEach((i) => {
    let rr = exportRows(kind, i);
    if (out.length && rr.length) out.push([]);
    out.push(...rr);
  });
  const csv =
    '\ufeff' +
    out.map((r) => r.map((v) => '"' + spreadsheetSafe(v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = `${(G.title || 'tournament').replace(/[^\w\-]+/g, '_')}_${kind}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function copyExport() {
  const kind = $('#exkind').value,
    scope = $('#exscope').value,
    txt = exportText(kind, scope, false);
  try {
    await navigator.clipboard.writeText(txt);
    toast(L('コピーしました', 'Copied to clipboard'));
  } catch (e) {
    const ta = $('#expreview');
    ta.value = txt;
    ta.focus();
    ta.select();
    toast(L('選択してコピーしてください', 'Select and copy the text'));
  }
  $('#expreview').value = txt;
}
function resultsHub() {
  const labels = [
    rt('QRコードで共有', 'QR sharing', 'QR 碼分享', 'Partage QR', 'Compartir por QR'),
    'Google Sheets / CSV',
    L('印刷', 'Print'),
  ];
  const manual = rt(
    'QRコードの結果は自動更新されません。得点や順位を変更したら、その都度「最新結果を公開」を押してください。',
    'QR results do not update automatically. Click “Publish results” after each change to scores or standings.',
    'QR 碼賽果不會自動更新。每次修改比分或排名後，請按「發布賽果」。',
    'Les résultats du QR code ne se mettent pas à jour automatiquement. Cliquez sur « Publier » après chaque modification des scores ou du classement.',
    'Los resultados del QR no se actualizan solos. Pulsa «Publicar» después de cada cambio de marcador o clasificación.',
  );
  const backup = rt(
    'QR共有はベータ版です。大会前に、予備の共有手段としてGoogleスプレッドシートもご準備ください。',
    'QR sharing is in beta. Prepare a Google Sheet before the event as a backup way to share results.',
    'QR 碼分享仍在測試中。請於賽前準備 Google 試算表，作為備用分享方式。',
    'Le partage QR est en bêta. Préparez aussi une feuille Google Sheets avant la compétition pour pouvoir partager les résultats en cas de besoin.',
    'El uso de códigos QR está en fase beta. Prepara una hoja de Google antes del torneo para compartir resultados si fuera necesario.',
  );
  const prepare = rt(
    'シートの準備手順',
    'Prepare a sheet',
    '準備試算表',
    'Préparer la feuille',
    'Preparar la hoja',
  );
  const missing = rt(
    'QR共有を読み込めません。Googleスプレッドシートをご利用ください。',
    'QR sharing unavailable. Use Google Sheets.',
    '無法載入 QR 分享，請使用 Google 試算表。',
    'Partage QR indisponible. Utilisez Google Sheets.',
    'QR no disponible. Usa Google Sheets.',
  );
  const qr =
    window.sharePanel && window.qrcode && typeof Results !== 'undefined'
      ? sharePanel()
      : '<section>' + missing + '</section>';
  return `<div id="outputHub" class="noprint">
 <div class="methods" role="group" aria-label="${TABS()[5]}">
 ${labels.map((name, i) => `<button type="button" aria-controls="method${i}" aria-pressed="${i === 0}" onclick="chooseMethod(${i})">${name}${i === 0 ? ' <small>BETA</small>' : ''}</button>`).join('')}
 </div>
 <div id="method0">
  <div class="manualPublish"><strong>${manual}</strong><div>${backup} <button onclick="chooseMethod(1,true)">${prepare} →</button></div></div>
  ${qr}
 </div>
 <div id="method1" hidden>${tExport()}</div>
 <div id="method2" hidden>${printPanel()}</div>
 </div>`;
}
function chooseMethod(index, focus = false) {
  document.querySelectorAll('#outputHub .methods button').forEach((button, i) => {
    button.setAttribute('aria-pressed', String(index === i));
    document.getElementById('method' + i).hidden = i !== index;
    if (focus && index === i) button.focus();
  });
  if (index === 1) updateSheetPreview();
}
function updateSheetPreview() {
  $('#expreview').value = exportText($('#exkind').value, $('#exscope').value, false);
}
function sheetGuide() {
  return rt(
    '① 空のシートを用意し、下でデータと対象を選択　②「Google Sheets用にコピー」を押し、A1に貼り付け　③ 共有範囲を確認し、閲覧者用リンクを配布。結果を変更したら貼り直してください。',
    '1. Create a blank sheet and select the data and scope below. 2. Copy for Google Sheets and paste into A1. 3. Check access and share a view-only link. Paste again after changes.',
    '① 建立空白試算表，選擇資料與範圍。② 複製並貼到 A1。③ 確認權限後分享唯讀連結。資料更新時請重新貼上。',
    '1. Créez une feuille vide et choisissez les données et les catégories. 2. Copiez et collez en A1. 3. Vérifiez les droits et partagez un lien en lecture seule. Répétez le collage après chaque modification.',
    '1. Crea una hoja en blanco y elige los datos y el alcance. 2. Copia y pega en A1. 3. Revisa los permisos y comparte el enlace de solo lectura. Vuelve a pegar tras cada cambio.',
  );
}
function tExport() {
  return `<section><h2>${L('Google Sheets / CSV 出力', 'Google Sheets / CSV Export')}</h2><p class="mut">${sheetGuide()}</p><div class="row"><label>${L('データ', 'Data')} <select id="exkind" onchange="updateSheetPreview()"><option value="entries">${L('登録データ', 'Entries')}</option><option value="pool-results">${L('プール結果／試合結果', 'Pool Results / Match Results')}</option><option value="rankings">${L('プール順位', 'Pool Rankings')}</option><option value="final">${L('最終順位', 'Final Rankings')}</option></select></label><label>${L('対象', 'Scope')} <select id="exscope" onchange="updateSheetPreview()"><option value="current">${L('現在のカテゴリー', 'Current category')}</option><option value="all">${L('全カテゴリー', 'All categories')}</option></select></label></div><div class="row"><button class="btn" onclick="copyExport()">${L('Google Sheets用にコピー', 'Copy for Google Sheets')}</button><button class="btn s" onclick="exportCSV($('#exkind').value,$('#exscope').value)">${L('CSVをダウンロード', 'Download CSV')}</button></div><label>${L('出力プレビュー', 'Export preview')}<textarea id="expreview" rows="12" spellcheck="false" placeholder="${L('出力内容がここに表示されます', 'Exported data will appear here')}"></textarea></label></section>`;
}
