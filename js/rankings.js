function poolStats(p) {
  const c = C(),
    pl = c.pools[p],
    bo = getBouts(pl.length);
  const rows = pl.map((id, i) => ({
    id,
    k: i + 1,
    V: 0,
    M: 0,
    TS: 0,
    TR: 0,
    seed: id,
    p,
    st: c.pst[id] || '',
  }));
  let done = 0,
    pend = 0;
  bo.forEach(([a, b]) => {
    const k = p + ':' + a + '-' + b,
      au = autoRes(p, a, b),
      A = rows[a - 1],
      B = rows[b - 1];
    if (au && au.t === 'void') {
      done++;
      return;
    }
    const o = poolOutcome(k);
    if (o) {
      if (o.w < 0) {
        pend++;
        return;
      }
      done++;
      A.M++;
      B.M++;
      A.TS += o.x;
      A.TR += o.y;
      B.TS += o.y;
      B.TR += o.x;
      (o.w === 0 ? A : B).V++;
      return;
    }
    if (au) {
      done++;
      if (au.t === 'ff') {
        A.M++;
        B.M++;
        A.TS += au.x;
        A.TR += au.y;
        B.TS += au.y;
        B.TR += au.x;
        (au.w === 0 ? A : B).V++;
      }
    }
  });
  rows.forEach((r) => {
    r.ind = r.TS - r.TR;
    r.ratio = r.M ? r.V / r.M : 0;
  });
  return { rows, done, pend, total: bo.length };
}
function ranking() {
  const c = C();
  if (c.noPool) {
    const rows = c.players.map((_, i) => ({
      id: i,
      k: i + 1,
      V: 0,
      M: 0,
      TS: 0,
      TR: 0,
      seed: i,
      p: -1,
      ind: 0,
      ratio: 0,
      rank: i + 1,
      st: c.pst[i] || '',
    }));
    rows.sort((a, b) => sord(a) - sord(b) || a.seed - b.seed);
    rows.forEach((r, i) => (r.rank = i + 1));
    return rows;
  }
  const rows = [];
  C().pools.forEach((_, p) => rows.push(...poolStats(p).rows));
  rows.sort(cmpS);
  // Competition ranking: identical V/M, indicator and TS share a rank (1, 1, 3).
  let prev = null,
    prevRank = 0;
  rows.forEach((r, i) => {
    const tied = prev && r.ratio === prev.ratio && r.ind === prev.ind && r.TS === prev.TS && r.st === prev.st;
    r.rank = tied ? prevRank : i + 1;
    prev = r;
    prevRank = r.rank;
  });
  return rows;
}
function poolTotals() {
  let done = 0,
    pend = 0,
    total = 0;
  C().pools.forEach((_, p) => {
    const s = poolStats(p);
    done += s.done;
    pend += s.pend;
    total += s.total;
  });
  return { done, pend, total, left: total - done - pend };
}
