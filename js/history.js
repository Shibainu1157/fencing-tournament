G = fresh();
const C = () => G.cats[G.cur];
const catName = (c, i) => c.name || L('カテゴリー', 'Category ') + (i + 1);
const snap = () => JSON.stringify(G.cats);
function hist() {
  const s0 = snap();
  if (H.last === null) {
    H.last = s0;
    return;
  }
  if (s0 === H.last) return;
  const now = Date.now();
  if (now - H.t > 900 || !H.undo.length) {
    H.undo.push(H.last);
    if (H.undo.length > 60) H.undo.shift();
    G.chg = (G.chg || 0) + 1;
    G.dirtySince = G.dirtySince || now;
  }
  H.t = now;
  H.last = s0;
  H.redo = [];
  updUR();
}
function updUR() {
  const u = $('#undo'),
    r = $('#redo'),
    l = C() && dk();
  if (u) u.disabled = l || !H.undo.length;
  if (r) r.disabled = l || !H.redo.length;
}
function resetHist() {
  H = { undo: [], redo: [], last: null, t: 0 };
}
function applySnap(sn) {
  G.cats = JSON.parse(sn);
  H.last = sn;
  H.t = 0;
  norm();
  if (typeof closeTS === 'function') closeTS();
  render();
}
function undo() {
  if (dk()) {
    toast(LOCKMSG());
    return;
  }
  if (!H.undo.length) return;
  H.redo.push(snap());
  auditAction = 'undo';
  try {
    applySnap(H.undo.pop());
  } finally {
    auditAction = '';
  }
  toast(L('元に戻しました', 'Undone'));
}
function redo() {
  if (dk()) {
    toast(LOCKMSG());
    return;
  }
  if (!H.redo.length) return;
  H.undo.push(snap());
  auditAction = 'redo';
  try {
    applySnap(H.redo.pop());
  } finally {
    auditAction = '';
  }
  toast(L('やり直しました', 'Redone'));
}
function hasAny() {
  return G.title || G.cats.some((c) => c.roster.length || c.players.length || c.pools.length);
}
const pn = (i) => C().players[i].name;
const clubOf = (i) => C().players[i].club || '';
/* ---------- rules ---------- */
