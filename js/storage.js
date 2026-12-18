function conflictText() {
  return safetyText(
    '別のタブで大会データが更新されました。このタブの自動保存を停止しました。変更をJSONで保存してから、ページを再読み込みしてください。',
    'Another tab updated tournament data. Autosave is paused in this tab. Export your changes to JSON before reloading.',
    '另一分頁已更新賽事資料。本分頁已暫停自動儲存。請先匯出 JSON 再重新載入。',
    'Un autre onglet a modifié les données. La sauvegarde automatique est suspendue ici. Exportez vos modifications en JSON avant de recharger.',
    'Otra pestaña actualizó los datos. El guardado automático está suspendido aquí. Exporta tus cambios a JSON antes de recargar.',
  );
}
let storageConflict = false,
  lastWritten = null,
  storageReadable = false,
  libRaw36 = null,
  problem36 = '',
  detail36 = '',
  initFailure36 = false,
  blocked36 = false;
function storageCode36(e) {
  return e?.name === 'QuotaExceededError' ? 'quota' : e?.reason || 'access';
}
function fail36(code, detail = '') {
  problem36 = code;
  detail36 = detail;
  SF = true;
  clearTimeout(LT);
  clearTimeout(SNAP.timer);
  if (code === 'conflict') storageConflict = true;
  show36();
  return false;
}
function show36() {
  const el = $('#saveIssue36');
  if (!el) return;
  el.hidden = !problem36;
  if (el.hidden) {
    el.replaceChildren();
    return;
  }
  const title = storageConflict ? conflictText() : tx36(problem36);
  el.innerHTML =
    '<b>⚠ ' +
    esc(title) +
    '</b> ' +
    esc(tx36('urgent')) +
    '<div class="row"><button class="btn sm" onclick="rescue36()">' +
    tx36('export') +
    '</button><button class="btn sm s" onclick="retry36()">' +
    tx36('retry') +
    '</button><button class="btn sm s" onclick="alert(detail36||tx36(\'disk\'))">' +
    tx36('info') +
    '</button></div>';
  const st = $('#st');
  if (st) {
    st.className = 'ng';
    st.textContent = '⚠ ' + title;
  }
}
function rescue36() {
  try {
    captureAudit();
    if (blocked36) {
      dlFile('FTM_original_storage_' + Date.now() + '.json', JSON.stringify({currentRaw: lastWritten, libraryRaw: libRaw36}), 'application/json');
    }
    dlFile((G.title || 'FTM') + '_emergency_' + Date.now() + '.json', JSON.stringify(G), 'application/json');
  } catch {
    alert(tx36('disk'));
  }
}
function loadG() {
  try {
    lastWritten = deviceStore().getItem(KEY);
    libRaw36 = deviceStore().getItem(LIBK);
    storageReadable = true;
  } catch (e) {
    initFailure36 = true;
    fail36('access', e.name);
    return fresh();
  }
  let g = fresh();
  try {
    if (lastWritten !== null) g = event36(read36(lastWritten));
  } catch (e) {
    blocked36 = true;
    fail36('corrupt', why(e) + ' · ' + (e?.message || ''));
  }
  try {
    if (libRaw36 !== null) LIB = library36(read36(libRaw36));
  } catch (e) {
    blocked36 = true;
    fail36('corrupt', tx36('library') + ' · ' + why(e) + ' · ' + (e?.message || ''));
  }
  return g;
}
function markConflict() {
  return fail36('conflict', conflictText());
}
function canPersist() {
  if (storageConflict || blocked36 || initFailure36) return false;
  try {
    const raw = deviceStore().getItem(KEY);
    if (storageReadable && raw !== lastWritten) return markConflict();
    if (deviceStore().getItem(LIBK) !== libRaw36) return markConflict();
    return true;
  } catch (e) {
    return fail36('access', e.name);
  }
}
function checked36(key, raw) {
  if (raw === null) deviceStore().removeItem(key);
  else deviceStore().setItem(key, raw);
  if (deviceStore().getItem(key) !== raw) invalid('verify');
}
function writeCurrent(raw) {
  if (!canPersist()) return false;
  if (raw.length > bounds.text || G.audit.length > bounds.audit) return fail36('limit', 'JSON / audit');
  try {
    checked36(KEY, raw);
    lastWritten = raw;
    storageReadable = true;
    return true;
  } catch (e) {
    return fail36(storageCode36(e), e.name);
  }
}
function record36(g, at = Date.now()) {
  return {
    id: g.tid,
    name: g.title,
    date: g.date || '',
    at,
    n: g.cats.reduce((a, c) => a + c.players.length, 0),
    data: JSON.stringify(g),
  };
}
function merge36(list, e) {
  const i = list.findIndex((x) => x.id === e.id);
  if (i < 0) list.push(e);
  else list[i] = e;
  countLimit(list.length, bounds.events, 'library');
}
function storeLib36(list) {
  if (!canPersist()) return false;
  try {
    const raw = JSON.stringify(list);
    if (raw.length > bounds.text) invalid('size');
    checked36(LIBK, raw);
    libRaw36 = raw;
    LIB = list;
    return true;
  } catch (e) {
    return fail36(storageCode36(e), e.detail || e.name);
  }
}
function libSaveNow(retry = false) {
  if ((problem36 && !retry) || !canPersist()) return false;
  if (!hasAny()) return true;
  try {
    const list = LIB.slice();
    merge36(list, record36(G));
    return storeLib36(list);
  } catch (e) {
    return fail36(storageCode36(e), e.detail || e.name);
  }
}
function retry36() {
  if (blocked36) {
    alert(tx36('corrupt') + ' ' + detail36);
    return;
  }
  try {
    if (initFailure36) {
      if (deviceStore().getItem(KEY) !== null || deviceStore().getItem(LIBK) !== null) {
        markConflict();
        return;
      }
      lastWritten = libRaw36 = null;
      storageReadable = true;
      initFailure36 = false;
    }
    if (storageConflict) {
      if (deviceStore().getItem(KEY) !== lastWritten || deviceStore().getItem(LIBK) !== libRaw36) {
        alert(conflictText());
        return;
      }
      storageConflict = false;
    }
    if (writeCurrent(JSON.stringify(G)) && libSaveNow(true)) {
      problem36 = detail36 = '';
      SF = false;
      show36();
      save();
    }
  } catch (e) {
    fail36(storageCode36(e), e.name);
  }
}
function save() {
  if (BM) return;
  captureAudit();
  hist();
  updHint();
  if (problem36) {
    show36();
    return;
  }
  const el = $('#st');
  if (el) el.textContent = tx36('busy');
  clearTimeout(LT);
  if (!writeCurrent(JSON.stringify(G))) return;
  SF = false;
  refreshGuard();
  LT = setTimeout(libSaveNow, 1500);
  clearTimeout(SNAP.timer);
  SNAP.timer = setTimeout(() => autoSnap(), 12000);
  if (el) {
    el.className = '';
    el.textContent =
      L('自動保存済み ', 'Saved ') +
      new Date().toLocaleTimeString(G.lang, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
}
function flushLocalSave() {
  if (BM || problem36 || !canPersist()) return;
  captureAudit();
  clearTimeout(LT);
  if (writeCurrent(JSON.stringify(G))) libSaveNow();
}
