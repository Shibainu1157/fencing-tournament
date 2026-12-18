function poolPersonDetail(g, i, l, { tr, esc }) {
  const t = (k) => tr(k, l),
    r = g.rows[i];
  return (
    '<div class="pg-focus"><button type="button" data-dismiss>' +
    t('close') +
    '</button><strong>' +
    esc(r.name) +
    ' · ' +
    esc(r.club) +
    '</strong><p>' +
    t('rank') +
    ' ' +
    (r.rank || '—') +
    '　V/M ' +
    r.v +
    '/' +
    r.m +
    ' (' +
    (r.m ? ((r.v / r.m) * 100).toFixed(1) + '%' : '—') +
    ')' +
    '　TS ' +
    r.ts +
    '　TR ' +
    r.tr +
    '　Ind ' +
    (r.ts - r.tr) +
    '　' +
    t(r.st || r.status) +
    '</p>' +
    g.bouts
      .filter(([a, b]) => a === i || b === i)
      .map(([a, b, x, y, w, s]) => {
        const first = i === a,
          win = w === (first ? 0 : 1);
        return (
          '<div><span>' +
          esc(g.rows[first ? b : a].name) +
          '</span><b>' +
          (w < 0
            ? t(s === 'x' ? 'skip' : s === '?' ? 'tie' : 'wait')
            : (first ? x + ' – ' + y : y + ' – ' + x) +
              '　' +
              t(win ? 'win' : 'loss') +
              (s === 'f' ? ' *' : '')) +
          '</b></div>'
        );
      })
      .join('') +
    '</div>'
  );
}
