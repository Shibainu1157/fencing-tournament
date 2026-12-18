const SNAP = { db: null, last: null, lastStr: null, err: '', timer: null };
let SF = false;
const snapKey = () => JSON.stringify(G.cats) + '|' + G.title + '|' + G.date;
function idb() {
  if (isDemo) return Promise.reject(Error('Demo'));
  return new Promise((res, rej) => {
    if (SNAP.db) return res(SNAP.db);
    let r;
    try {
      r = indexedDB.open('fencing-snaps', 1);
    } catch (e) {
      return rej(e);
    }
    r.onupgradeneeded = () => {
      r.result.createObjectStore('s', { keyPath: 'id' });
    };
    r.onsuccess = () => {
      SNAP.db = r.result;
      res(r.result);
    };
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error('blocked'));
  });
}
function tx(mode, fn) {
  return idb().then(
    (db) =>
      new Promise((res, rej) => {
        const t = db.transaction('s', mode);
        let out;
        t.oncomplete = () => res(out);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error || new Error('abort'));
        out = fn(t.objectStore('s'));
      }),
  );
}
async function snapPut(kind, label, previous) {
  if (isDemo) {
    deviceStore().setItem('restore', JSON.stringify(G));
    return { id: 'restore' };
  }
  let data = JSON.stringify(G);
  if (previous && Array.isArray(previous.appliedRoster)) {
    const copy = JSON.parse(data);
    copy.cats[G.cur].roster = previous.appliedRoster;
    data = JSON.stringify(copy);
  }
  const rec = {
      id: Date.now() + '-' + uid(),
      at: Date.now(),
      kind,
      label: label || '',
      title: G.title || '',
      n: G.cats.reduce((a, c) => a + c.players.length, 0),
      size: data.length,
      data,
    },
    key = snapKey();
  try {
    await tx('readwrite', (st) => st.put(rec));
    SNAP.last = rec.at;
    SNAP.lastStr = key;
    SNAP.err = '';
    refreshGuard();
    await snapPrune();
    return rec;
  } catch (e) {
    SNAP.err = String((e && e.message) || e);
    refreshGuard();
    return null;
  }
}
async function snapList() {
  const q = await tx('readonly', (st) => st.getAll());
  return q.result.sort((a, b) => b.at - a.at);
}
async function snapGet(id) {
  if (isDemo) return { data: deviceStore().getItem('restore') };
  const q = await tx('readonly', (st) => st.get(id));
  return q.result;
}
async function snapDel(id) {
  await tx('readwrite', (st) => st.delete(id));
}
async function snapPrune() {
  const l = await snapList(),
    del = [
      ...l.filter((x) => x.kind === 'stage').slice(30),
      ...l.filter((x) => x.kind === 'auto').slice(30),
      ...l.filter((x) => x.kind === 'pre').slice(25),
      ...l.filter((x) => x.kind === 'manual').slice(25),
    ];
  for (const x of del) await snapDel(x.id);
}
async function autoSnap(force) {
  if (BM || !hasAny() || !canPersist()) return;
  if (!force && snapKey() === SNAP.lastStr) return;
  await snapPut('auto', '');
}
function preSnap(l) {
  snapPut('pre', l);
}
async function snapManual() {
  const r = await snapPut('manual', '');
  toast(r ? L('記録しました', 'Recorded') : L('記録できませんでした', 'Could not record'));
  snapRender();
}
const PRELAB = {
  wipe: ['全データ削除の前', 'Before deleting everything'],
  restore: ['バックアップ復元の前', 'Before restoring'],
  redo: ['プールやり直しの前', 'Before redoing pools'],
  delcat: ['カテゴリー削除の前', 'Before deleting a category'],
  reset: ['名簿の変更(結果のリセット)の前', 'Before a roster change reset results'],
  nopool: ['プールなしへの切替の前', 'Before switching to no pools'],
};
function snapSec() {
  return `<section><h2>${L('自動バックアップ(この端末の中)', 'Automatic backups (on this device)')}</h2><p class="mut"><small>${L('3分ごと・画面を閉じるとき・取り消せない操作の前に、自動で記録します。データが壊れたり消えたりしたときは、ここから戻せます。', 'Recorded every 3 minutes, when you leave the page and before destructive actions. Restore from here if data is damaged or lost.')}</small></p><div class="row"><button class="btn s" onclick="snapManual()">${L('今すぐ記録する', 'Record now')}</button></div><p id="snapst" class="mut"><small></small></p><div id="snaplist"><p class="mut">…</p></div></section>`;
}
async function snapRender() {
  const el = $('#snaplist');
  if (!el) return;
  try {
    const l = await snapList(),
      t = (x) =>
        new Date(x).toLocaleString(
          { en: 'en-US', ja: 'ja-JP', 'zh-TW': 'zh-TW', fr: 'fr-FR', es: 'es-ES' }[G.lang] || 'en-US',
        ),
      lab = (x) =>
        x.kind === 'stage'
          ? stageText(x.label)
          : x.kind === 'auto'
            ? L('自動', 'Auto')
            : x.kind === 'manual'
              ? L('手動', 'Manual')
              : L('操作前: ', 'Before: ') + (PRELAB[x.label] || [x.label, x.label])[G.lang === 'en' ? 1 : 0];
    el.innerHTML = l.length
      ? l
          .slice(0, 20)
          .map(
            (x) =>
              `<div class="tl"><b>${esc(lab(x))}</b> <small>${t(x.at)}</small><br><small>${esc(x.title || L('(名前なし)', '(untitled)'))} · ${L('参加 ' + x.n, x.n + ' entries')} · ${Math.max(1, Math.round(x.size / 1024))}KB</small><div class="row" style="margin:6px 0 0"><button class="btn sm" onclick="snapRestore('${x.id}')">${L('この時点に戻す', 'Restore')}</button><button class="btn sm d" onclick="snapRemove('${x.id}',this)">${L('削除', 'Delete')}</button></div></div>`,
          )
          .join('')
      : `<p class="mut">${L('まだ記録がありません。', 'No records yet.')}</p>`;
    const st = $('#snapst');
    if (st && navigator.storage && navigator.storage.estimate) {
      const e = await navigator.storage.estimate(),
        pers = navigator.storage.persisted ? await navigator.storage.persisted() : false;
      st.textContent =
        L('保存領域: ', 'Storage: ') +
        (e.usage / 1048576).toFixed(1) +
        ' MB / ' +
        (e.quota / 1048576).toFixed(0) +
        ' MB · ' +
        (pers
          ? L('消えないように保護されています', 'protected from eviction')
          : L('ブラウザの判断で消える場合があります', 'may be cleared by the browser'));
    }
  } catch (e) {
    el.innerHTML = `<div class="warn">${L('この端末では自動バックアップを保存できません(プライベートモードなど)。「ファイルに保存」を使ってください。', 'Automatic backups are unavailable here (e.g. private mode). Use “Save to file”.')}</div>`;
  }
}

async function snapRemove(id, b) {
  if (!b.dataset.s) {
    b.dataset.s = 1;
    b.textContent = L('もう一度押すと削除', 'Press again');
    return;
  }
  try {
    await snapDel(id);
  } catch (e) {}
  snapRender();
}
if (!isDemo) {
  setInterval(() => autoSnap(), 180000);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      flushLocalSave();
      autoSnap();
    }
  });
  addEventListener('pagehide', () => {
    flushLocalSave();
    autoSnap();
  });
  setTimeout(() => autoSnap(), 4000);
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  } catch (e) {}
}
