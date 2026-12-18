function t4() {
  return (
    `<section><h2>${L('保存とバックアップ', 'Save & backup')}</h2><p class="mut">${L('入力内容はこの端末のブラウザに自動で保存されます(画面上部に保存時刻が出ます)。ブラウザのデータを消した場合や別の端末では引き継がれないため、大会中は区切りごとにバックアップを保存しておくと安心です。', 'Entries are saved automatically in this browser (the time is shown at the top). They are not carried over if you clear browser data or switch devices, so save a backup now and then during a tournament.')}</p>
<p class="mut"><small>${G.lastBackup ? rt('前回のファイル書き出し開始時刻　', 'Last download started ', '上次開始下載 ', 'Dernier téléchargement lancé à ', 'Última descarga iniciada ') + new Date(G.lastBackup).toLocaleString({ en: 'en-US', ja: 'ja-JP', 'zh-TW': 'zh-TW', fr: 'fr-FR', es: 'es-ES' }[G.lang] || 'en-US') : L('まだバックアップを保存していません', 'No backup saved yet')}</small></p>
<div class="row"><button class="btn" onclick="bkNow(false)">${fileAction()}</button><button class="btn s" onclick="bkNow()">${L('ファイルに保存(全大会)', 'Save to file (all tournaments)')}</button><label class="btn s" style="display:inline-flex;align-items:center;margin:0">${L('ファイルから復元', 'Restore from file')}<input type="file" accept=".json,application/json" hidden onchange="bkLoad(this)"></label></div>
<details><summary>${L('テキストで書き出す・読み込む', 'Export / import as text')}</summary><div class="row"><button class="btn s sm" onclick="bkOut()">${L('今の大会を書き出す', 'Export current')}</button><button class="btn s sm" onclick="bkIn()">${L('下の内容を読み込む', 'Import from the box below')}</button></div>
<textarea class="bk" id="bk" rows="6" placeholder="${L('ここにバックアップが表示されます。復元するときはここに貼り付けて「読み込む」を押します。', 'The backup appears here. To restore, paste it here and press Import.')}"></textarea><p id="bm" class="mut"></p></details></section>
<button type="button" class="btn s noprint" onclick="setTab(7)">${safetyText('設定を開く（得点履歴・自動バックアップ）', 'Settings · Score history and automatic backups', '設定 · 得分紀錄與自動備份', 'Paramètres · Historique et sauvegardes automatiques', 'Ajustes · Historial y copias automáticas')}</button>` +
    libHTML()
  );
}
function adminPanel() {
  setTimeout(snapRender, 0);
  return `<div class="adminPanel">${limitsHTML()}
 <details><summary>${safetyText('得点の変更履歴', 'Score history', '得分變更紀錄', 'Historique des scores', 'Historial de puntuaciones')}</summary>${auditHTML()}</details>
 <details><summary>${safetyText('自動バックアップから復元', 'Restore an automatic backup', '從自動備份還原', 'Restaurer une sauvegarde automatique', 'Restaurar una copia automática')}</summary>${snapSec()}</details>
 <details class="dangerZone"><summary>${safetyText('全データの削除', 'Delete all data', '刪除所有資料', 'Supprimer toutes les données', 'Eliminar todos los datos')}</summary><section><button class="btn d" onclick="wipe(this)">${L('全データを削除して最初から', 'Delete all data and start over')}</button></section></details></div>`;
}
function bkOut() {
  const e = $('#bk');
  e.value = JSON.stringify(G);
  e.select();
  $('#bm').textContent = L(
    '書き出しました。全選択してコピーしてください。',
    'Exported. Select all and copy it.',
  );
}

function wipe(b) {
  if (b.dataset.s) {
    preSnap('wipe');
    const lang = G.lang;
    G = fresh();
    G.lang = lang;
    G.tab = 0;
    resetHist();
    render();
  } else {
    b.dataset.s = 1;
    b.textContent = L('もう一度押すと全データを削除します', 'Press again to delete all data');
  }
}
/* ---------- print ---------- */
