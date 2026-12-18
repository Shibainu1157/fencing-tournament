function printChoices() {
  return [0, 9, ...(C().pools.length ? [1, 8] : []), ...(deReady() && C().players.length ? [2, 4] : [])]
    .map((k) => `<button class="btn s" onclick="printReport(${k})">${reportTitle(k)}</button>`)
    .join('');
}
function reportTitle(k) {
  return k === 9 ? L('受付・出欠管理', 'Check-in & attendance') : TABS()[k];
}
function report(k, p) {
  PR = true;
  try {
    const c = C(),
      head = `<h1 class="ph">${esc(G.title) || L('フェンシング大会', 'Fencing tournament')} — ${esc(catName(c, G.cur))}</h1><small>${esc(G.date || new Date().toLocaleDateString())}</small>`;
    const sheet = (name, h) => `<article>${head}<h2>${name}</h2>${h}</article>`;
    const list = c.roster.filter((r) => r.name.trim());
    if (k === 9 || (k === 0 && !c.players.length))
      return sheet(
        reportTitle(k),
        `<table class="tbl"><thead><tr><th>#</th><th>${NM()}</th><th>${L('所属', 'Club')}</th><th>${L('状態', 'Status')}</th></tr></thead>${list.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name)}</td><td>${esc(r.club || '')}</td><td>${attendanceLabel(attendanceState(r))}</td></tr>`).join('')}</table>`,
      );
    if (k === 0)
      return `<article>${head}${`<h2>${isT() ? L('チーム一覧', 'Teams') : L('選手一覧', 'Players')}</h2><table class="tbl"><tr><th>#</th><th class="l">${NM()}</th><th class="l">${L('所属', 'Club')}</th>${isT() ? `<th class="l">${L('メンバー', 'Members')}</th>` : ''}</tr>${c.players.map((p, i) => `<tr><td>${i + 1}</td><td class="l">${esc(p.name)}</td><td class="l">${esc(p.club)}</td>${isT() ? `<td class="l">${esc((p.m || []).filter(Boolean).join('・'))}</td>` : ''}</tr>`).join('')}</table>${
        c.roster.some((p) => p.ab && p.name.trim())
          ? `<p><small>${L('欠場', 'Out')}: ${esc(
              c.roster
                .filter((p) => p.ab && p.name.trim())
                .map((p) => p.name)
                .join(', '),
            )}</small></p>`
          : ''
      }`}</article>`;
    if (k === 1 && c.pools.length)
      return c.pools
        .map((_, i) => {
          const inf = c.pinfo[i] || {};
          return p != null && p !== i
            ? ''
            : sheet(
                L('プール', 'Pool ') +
                  (i + 1) +
                  ' · ' +
                  L('ピスト', 'Strip') +
                  ' ' +
                  esc(inf.strip || '—') +
                  ' · ' +
                  L('審判', 'Referee') +
                  ' ' +
                  esc(inf.ref || '—'),
                matrixHTML(i),
              );
        })
        .join('');
    if (!c.pools.length && !c.noPool) return report(0);
    if (!deReady() || (k === 8 && !c.noPool)) return sheet(qualTitle(), qualTable());
    const D = deData();
    if (k === 4) return sheet(reportTitle(4), finalTable(D).html);
    return sheet(
      reportTitle(2),
      bracketHTML(D, printZoom(D.nr + (D.bm ? 1 : 0))) +
        rpHTML(D) +
        `<h2>${L('試合一覧', 'Match list')}</h2>` +
        listHTML(D),
    );
  } finally {
    PR = false;
  }
}
function allHTML() {
  return [0, ...(C().pools.length ? [1, 8] : []), ...(deReady() ? [2, 4] : [])]
    .map((k) => report(k))
    .join('');
}
function currentReport() {
  return [0, 1, 2, 4, 8].includes(G.tab)
    ? report(G.tab)
    : G.tab === 3
      ? report(deReady() ? 2 : 1)
      : allHTML();
}
function printReport(k, p) {
  printHTML(report(k, p));
}
function printScreen() {
  printHTML(currentReport());
}
function printAll() {
  printHTML(allHTML());
}
window.addEventListener('beforeprint', () => {
  setPaper();
  if (!document.body.classList.contains('pall')) $('#pa').innerHTML = currentReport();
});
window.addEventListener('afterprint', () => {
  document.body.classList.remove('pall');
  $('#pa').replaceChildren();
});
