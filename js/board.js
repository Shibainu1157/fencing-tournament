let BD = null,
  BT = null;
const BM = (location.hash.match(/^#board=(bracket|results)/) || [])[1] || null;
function boardHTML(kind) {
  if (kind === 'bracket') {
    const c = C();
    if (!deReady()) return `<p class="bn">${L('トーナメントはまだありません', 'No bracket yet')}</p>`;
    return bracketHTML(deData(), 1) + rpHTML(deData());
  }
  const c = C();
  if (!deReady()) return `<p class="bn">${L('結果はまだありません', 'No results yet')}</p>`;
  return `<div class="bigtbl">${finalTable(deData()).html}</div>`;
}
function boardHead(close) {
  if (isDemo) updateDemoNotice();
  return `<div class="bdh"><b>${isDemo ? '<span class="demo-badge">DEMO</span> ' : ''}${esc(G.title || '')} ${esc(catName(C(), G.cur))}</b><span><button class="btn sm s" onclick="fsBoard()" aria-label="fullscreen">⛶</button>${close ? `<button class="btn sm" onclick="closeBoard()">${L('閉じる', 'Close')}</button>` : `<button class="btn sm" onclick="location.hash=''">${L('管理画面へ戻る', 'Back to management')}</button>`}</span></div>`;
}
function fitBoard() {
  const e = document.querySelector('.bdb .br'),
    w = document.querySelector('.bdb');
  if (!e || !w) return;
  e.style.setProperty('--z', 1);
  const nat = e.scrollWidth;
  e.style.setProperty('--z', Math.max(0.3, Math.min(2, (w.clientWidth - 40) / nat)));
}
function drawBoard() {
  const d = $('#board');
  if (!d) return;
  d.innerHTML = boardHead(true) + `<div class="bdb">${boardHTML(BD)}</div>`;
  if (BD === 'bracket') fitBoard();
}
function openBoard(k) {
  BD = k;
  let d = $('#board');
  if (!d) {
    d = document.createElement('div');
    d.id = 'board';
    document.body.appendChild(d);
  }
  document.body.style.overflow = 'hidden';
  drawBoard();
  clearInterval(BT);
  BT = setInterval(() => {
    if (BD) drawBoard();
  }, 4000);
}
function closeBoard() {
  BD = null;
  clearInterval(BT);
  BT = null;
  const d = $('#board');
  if (d) d.remove();
  document.body.style.overflow = '';
}
function fsBoard() {
  try {
    const e = document.documentElement;
    document.fullscreenElement ? document.exitFullscreen() : e.requestFullscreen();
  } catch (x) {}
}
function openTab(k) {
  window.open(location.href.split('#')[0] + '#board=' + k, '_blank');
}
function boardPage() {
  $('#app').innerHTML = boardHead(false) + `<div class="bdb" style="min-height:90vh">${boardHTML(BM)}</div>`;
  if (BM === 'bracket') fitBoard();
}
window.addEventListener('hashchange', () => {
  if (BM || /^#board=/.test(location.hash)) location.reload();
});
if (!isDemo)
  window.addEventListener('storage', (e) => {
    if (BM && e.key === KEY && e.newValue) {
      try {
        G = event36(read36(e.newValue));
        boardPage();
      } catch (x) {}
    } else if (!BM && (e.key === KEY || e.key === null) && e.newValue !== lastWritten) markConflict();
  });
