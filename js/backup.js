function dlFile(name, text, mime) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: mime }));
  a.download = name.replace(/[\\/:*?"<>|]/g, '_');
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}
function stageText(k) {
  const labels = {
    partial: [
      'プール別確定・解除',
      'Pool lock change',
      '分組確認變更',
      'Validation de poule modifiée',
      'Cambio de validación de poule',
    ],
    pool: ['予選確定', 'Pools finalized', '分組賽已確定', 'Poules validées', 'Grupos confirmados'],
    draw: ['トーナメント開始', 'Bracket started', '淘汰賽開始', 'Début du tableau', 'Inicio del cuadro'],
    final: ['結果確定', 'Results locked', '賽果已鎖定', 'Résultats verrouillés', 'Resultados bloqueados'],
    time: [
      '前回の記録から変更があります',
      'Changes since the last copy',
      '資料已變更',
      'Modifications récentes',
      'Cambios recientes',
    ],
  };
  return rt(...(labels[k] || labels.time));
}
function fileAction() {
  return rt(
    'この大会を保存 (.json)',
    'Download this event (.json)',
    '下載本賽事 (.json)',
    'Télécharger ce tournoi (.json)',
    'Descargar este torneo (.json)',
  );
}
function refreshGuard() {
  const el = $('#backupSlot');
  if (!el || BM || PR) return;
  const message = backupBanner();
  if (el._notice !== message) {
    el.innerHTML = message;
    el._notice = message;
  }
}
function remindLater() {
  G.remindAfter = Date.now() + 5 * 60000;
  save();
  refreshGuard();
}
function copyNotice() {
  if (SNAP.err)
    return (
      '<div class="warn noprint notice20" role="alert"><span>' +
      rt(
        '端末内の復元用コピーを作れません。今すぐファイルに保存してください。',
        'Local recovery failed. Download a file now.',
        '無法建立復原副本，請立即下載檔案。',
        'Copie locale impossible. Téléchargez le fichier.',
        'No se pudo guardar la copia local. Descargue el archivo.',
      ) +
      '</span><button class="btn sm" onclick="bkNow(false)">' +
      fileAction() +
      '</button></div>'
    );
  if (Date.now() < (G.remindAfter || 0)) return '';
  const k = G.backupStage || (G.dirtySince && Date.now() - G.dirtySince >= 900000 ? 'time' : '');
  if (!k) return '';
  return (
    '<div class="notice20 noprint" role="status"><span><b>' +
    stageText(k) +
    '</b> · ' +
    rt(
      '端末の故障に備え、別の端末にもコピーを保管してください。',
      'Keep a copy on another device in case this one fails.',
      '請另存副本至其他裝置。',
      'Conservez une copie sur un autre appareil.',
      'Guarde una copia en otro dispositivo.',
    ) +
    '</span><button class="btn sm" onclick="bkNow(false)">' +
    fileAction() +
    '</button><button class="btn sm s" onclick="remindLater()">' +
    rt('5分後に通知', 'In 5 min', '5 分鐘後提醒', 'Dans 5 min', 'En 5 min') +
    '</button></div>'
  );
}
function milestone(k) {
  if (isDemo) return;
  if (BM || PR || !canPersist()) return;
  G.backupStage = k;
  G.remindAfter = 0;
  save();
  snapPut('stage', k).then(() => {
    refreshGuard();
    snapRender();
  });
}
function restoreButton() {
  return (
    '<label class="btn s" style="display:inline-flex;align-items:center;margin:0">' +
    L('ファイルから復元', 'Restore from file') +
    '<input type="file" accept=".json,application/json" hidden onchange="bkLoad(this)"></label>'
  );
}
function firstSteps() {
  return (
    '<section class="welcome20"><h2>' +
    rt('大会を始める', 'Start a tournament', '開始賽事', 'Créer un tournoi', 'Iniciar un torneo') +
    '</h2><ol>' +
    [
      rt(
        '個人戦か団体戦を選びます。',
        'Choose an individual or team event.',
        '選擇個人賽或團體賽。',
        'Choisissez une épreuve individuelle ou par équipes.',
        'Elija individual o por equipos.',
      ),
      rt(
        '大会名と日付を入力し、名簿を登録します。',
        'Enter the event name and date, then add the roster.',
        '輸入賽事名稱和日期，再登記名單。',
        'Indiquez le nom et la date, puis inscrivez les participants.',
        'Indique el nombre y la fecha e inscriba a los participantes.',
      ),
      rt(
        '画面上部の案内に沿って試合を進めます。',
        'Follow the prompts above each screen.',
        '依照畫面上方提示進行比賽。',
        'Suivez les indications en haut de chaque écran.',
        'Siga las indicaciones de cada pantalla.',
      ),
    ]
      .map((v) => '<li>' + v + '</li>')
      .join('') +
    '</ol></section>'
  );
}
function rosterHint() {
  if (isT())
    return rt(
      'チームを2つ以上追加し、「登録を反映」を押してください。',
      'Add at least two teams and select “Apply roster”.',
      '請新增至少兩隊，再套用名單。',
      'Ajoutez au moins deux équipes, puis appliquez la liste.',
      'Añada al menos dos equipos y aplique la lista.',
    );
  return rt(
    '選手を2人以上追加し、「登録を反映」を押してください。',
    'Add at least two fencers and select “Apply roster”.',
    '請新增至少兩名選手，再套用名單。',
    'Ajoutez au moins deux tireurs, puis appliquez la liste.',
    'Añada al menos dos tiradores y aplique la lista.',
  );
}
function bkNow(all = true) {
  try {
    captureAudit();
    const now = new Date(),
      stamp = now.toISOString().replace(/[:.]/g, '-');
    if (all && !problem36) libSaveNow();
    const current = {
      ...G,
      backupStage: '',
      dirtySince: 0,
      remindAfter: 0,
      lastBackup: now.getTime(),
      chg: 0,
    };
    const data = JSON.stringify(
      all ? { app: 'fencing-tournament', version: 3, current, library: LIB } : current,
    );
    parseBackup(data);
    dlFile((G.title || 'fencing') + (all ? '_all_' : '_event_') + stamp + '.json', data, 'application/json');
    G.chg = 0;
    G.lastBackup = now.getTime();
    G.dirtySince = 0;
    G.remindAfter = 0;
    G.backupStage = '';
    save();
    render();
    toast(
      rt(
        'ダウンロードを開始しました。保存先を確認してください。',
        'Download started. Check your downloads.',
        '已開始下載，請確認儲存位置。',
        'Téléchargement lancé. Vérifiez le fichier.',
        'Descarga iniciada. Compruebe el archivo.',
      ),
    );
  } catch (e) {
    if (e?.reason) {
      alert(why(e));
      return;
    }
    alert(
      rt(
        '書き出せませんでした。保存タブのテキスト書き出しをお試しください。',
        'Download failed. Export as text from Save.',
        '下載失敗，請匯出文字。',
        'Échec du téléchargement. Exportez en texte.',
        'Error de descarga. Exporte como texto.',
      ),
    );
  }
}
