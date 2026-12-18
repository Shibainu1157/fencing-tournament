const PAPER = {
  a4p: ['A4 portrait', 718],
  a4l: ['A4 landscape', 1047],
  a3p: ['A3 portrait', 1047],
  a3l: ['A3 landscape', 1512],
};
function setPaper() {
  $('#pgst').textContent = '@page{size:' + PAPER[G.paper][0] + ';margin:10mm}';
}
function printZoom(cols) {
  const nat = (cols * 16 + (cols - 1) * 2.6) * 14 + 26;
  return Math.max(0.35, Math.min(1.4, Math.round((PAPER[G.paper][1] / nat) * 100) / 100));
}

function blankHTML() {
  PR = true;
  try {
    const c = C();
    let h = `<h1 class="ph">${esc(G.title) || L('フェンシング大会', 'Fencing tournament')} — ${esc(catName(c, G.cur))}</h1><small>${L('プール記録用紙', 'Pool score sheets')}</small>`;
    c.pools.forEach((pl, p) => {
      const inf = c.pinfo[p] || {};
      h +=
        `<h2 class="${p === 0 ? '' : 'pgb'}">${L('プール', 'Pool ')}${p + 1} <small>— ${L('ピスト', 'Strip')} ${esc(inf.strip || '______')} / ${L('審判', 'Referee')} ${esc(inf.ref || '__________')}</small></h2>${matrixHTML(p, true)}<table class="tbl" style="margin-top:8px"><tr><th>#</th><th class="l">${PL()}</th><th>${L('得点', 'Score')}</th><th></th><th>${L('得点', 'Score')}</th><th class="l">${PL()}</th></tr>` +
        getBouts(pl.length)
          .map(
            ([a, b], i) =>
              `<tr class="bl"><td>${i + 1}</td><td class="l">${a} ${esc(pn(pl[a - 1]))}</td><td></td><td>-</td><td></td><td class="l">${b} ${esc(pn(pl[b - 1]))}</td></tr>`,
          )
          .join('') +
        '</table>';
    });
    return h;
  } finally {
    PR = false;
  }
}
function printBlank() {
  printHTML(blankHTML());
}
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && ['z', 'Z', 'y'].includes(e.key)) {
    const t = e.target && e.target.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
    e.preventDefault();
    e.key === 'y' || e.shiftKey ? redo() : undo();
  }
});

/* ---------- check-in and attendance ---------- */
