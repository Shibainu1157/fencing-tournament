function preview36(g, lib) {
  const keep = G,
    cur = g.cur;
  let entries = 0,
    players = 0,
    p = 0,
    q = 0,
    x = 0,
    y = 0,
    pending = 0;
  try {
    G = g;
    g.cats.forEach((c, i) => {
      g.cur = i;
      entries += c.roster.length;
      players += c.players.length;
      const totals = poolTotals();
      p += totals.done;
      q += totals.total;
      if (deReady() && c.players.length >= 2) {
        const ms = allM(deData()).filter((m) => !m.bye);
        x += ms.filter((m) => m.w !== undefined).length;
        y += ms.length;
      } else pending++;
    });
  } finally {
    G = keep;
    g.cur = cur;
  }
  const label = (g.title || '—').replace(/[\r\n]/g, ' ').slice(0, 120);
  return [
    tx36('preview'),
    '',
    label + '   ' + g.date.slice(0, 16),
    tx36('category') + '  ' + g.cats.length,
    tx36('entries') + '  ' + entries + ' / ' + players,
    tx36('pool') + '  ' + p + ' / ' + q,
    tx36('de') + '  ' + x + ' / ' + y + (pending ? '  (' + tx36('pending') + ' ' + pending + ')' : ''),
    ...(lib ? [tx36('library') + '  ' + lib.length] : []),
    '',
    tx36('notice'),
  ].join('\n');
}
let restoring36 = false;
function reject36(e) {
  alert(tx36('failed') + '\n' + why(e));
  return false;
}
async function restoreJSON(text, tab = 6) {
  if (restoring36) return false;
  restoring36 = true;
  try {
    const { g, lib } = parseBackup(text);
    const recovering = blocked36 && problem36 === 'corrupt';
    if (!recovering && (problem36 || !canPersist())) {
      show36();
      return false;
    }
    if (!confirm(preview36(g, lib))) return false;
    clearTimeout(LT);
    clearTimeout(RL);
    clearTimeout(SNAP.timer);
    if (recovering) {
      // Preserve the original unreadable bytes before allowing an explicit recovery.
      try {
        const rawBackup = JSON.stringify({ currentRaw: lastWritten, libraryRaw: libRaw36 });
        const backupKey = KEY + '-unreadable-' + Date.now();
        checked36(backupKey, rawBackup);
      } catch {
        invalid('snapshot');
      }
    }
    const old = G,
      before = JSON.stringify(G),
      oldLib = libRaw36;
    let rec;
    try {
      rec = await snapPut('pre', 'restore');
      if (!rec || (await snapGet(rec.id))?.data !== before) invalid('snapshot');
    } catch {
      invalid('snapshot');
    }
    if (
      old !== G ||
      JSON.stringify(G) !== before ||
      oldLib !== libRaw36 ||
      (!recovering && (problem36 || !canPersist())) ||
      deviceStore().getItem(KEY) !== lastWritten ||
      deviceStore().getItem(LIBK) !== libRaw36
    )
      invalid('changed');
    const list = LIB.slice();
    if (hasAny()) merge36(list, record36(G));
    for (const e of lib || []) {
      const prev = list.find((a) => a.id === e.id);
      if (!prev || prev.at < e.at) merge36(list, e);
    }
    g.tab = tab;
    g.lang = G.lang;
    if (g.title || g.cats.some((c) => c.roster.length || c.players.length)) merge36(list, record36(g));
    const newLib = JSON.stringify(list),
      raw = JSON.stringify(g),
      prev = lastWritten;
    if (newLib.length > bounds.text || raw.length > bounds.text) invalid('size');
    try {
      checked36(LIBK, newLib);
      if (deviceStore().getItem(KEY) !== prev) invalid('changed');
      checked36(KEY, raw);
    } catch (e) {
      try {
        if (deviceStore().getItem(KEY) === raw) checked36(KEY, prev);
        if (deviceStore().getItem(LIBK) === newLib) checked36(LIBK, oldLib);
        if (deviceStore().getItem(KEY) !== prev || deviceStore().getItem(LIBK) !== oldLib)
          invalid('rollback');
      } catch {
        fail36('rollback');
        invalid('rollback');
      }
      fail36(storageCode36(e), e.name);
      invalid(storageCode36(e));
    }
    if (recovering) {
      blocked36 = false;
      problem36 = detail36 = '';
      SF = false;
      show36();
    }
    lastWritten = raw;
    libRaw36 = newLib;
    LIB = list;
    G = g;
    resetHist();
    render();
    window.scrollTo(0, 0);
    toast(tx36('done'));
    return true;
  } catch (e) {
    return reject36(e);
  } finally {
    restoring36 = false;
  }
}
async function bkLoad(inp) {
  const f = inp.files[0];
  if (!f) return;
  inp.value = '';
  try {
    if (f.size > bounds.text) invalid('size');
    const text = new TextDecoder('utf-8', { fatal: true }).decode(await f.arrayBuffer());
    return await restoreJSON(text);
  } catch (e) {
    return reject36(e);
  }
}
function bkIn() {
  return restoreJSON($('#bk').value);
}
async function snapRestore(id) {
  try {
    const r = await snapGet(id);
    return await restoreJSON(r?.data);
  } catch (e) {
    return reject36(e);
  }
}
function openT(id) {
  return restoreJSON(LIB.find((e) => e.id === id)?.data, 0);
}
