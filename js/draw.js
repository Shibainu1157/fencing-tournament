function seedOrder(n) {
  let a = [1, 2];
  while (a.length < n) {
    const l = a.length * 2 + 1;
    a = a.flatMap((s) => [s, l - s]);
  }
  return a;
}
function deVal(key, a, b) {
  if (!deReady()) return ['', '', ''];
  const v = C().de[key];
  if (!v) return ['', '', ''];
  if (v[3] !== undefined && v[3] !== a + '|' + b) return ['', '', ''];
  return v;
}
// A status belongs to one bout and its ordered pair. Numeric keys are legacy records.
function statusKey(key, a, b, id) {
  return [key, a, b, id].join('|');
}
function boutStatus(key, a, b, id) {
  const dst = C().dst || {};
  return dst[statusKey(key, a, b, id)] || dst[id] || '';
}
function matchStatus(m, id) {
  return id === m.a ? m.da : id === m.b ? m.db : '';
}
function res(a, b, key, fromA = '', fromB = '') {
  const o = { a, b, key },
    real = (x) => x !== undefined && x !== 'bye';
  const da = real(a) ? fromA || boutStatus(key, a, b, a) : '',
    db = real(b) ? fromB || boutStatus(key, a, b, b) : '';
  o.da = da;
  o.db = db;
  o.fromA = fromA;
  o.fromB = fromB;
  // A BYE advances only an eligible fencer. A withdrawn/disqualified fencer facing a BYE is eliminated and the slot remains a BYE.
  if (a === 'bye' && b === 'bye') {
    o.w = 'bye';
    o.bye = 1;
  } else if (a === 'bye' && real(b)) {
    o.bye = 1;
    if (db) {
      o.w = 'bye';
      o.l = b;
      o.forfeit = 1;
      o.forfeitStatus = db;
    } else {
      o.w = b;
      o.l = 'bye';
    }
  } else if (b === 'bye' && real(a)) {
    o.bye = 1;
    if (da) {
      o.w = 'bye';
      o.l = a;
      o.forfeit = 1;
      o.forfeitStatus = da;
    } else {
      o.w = a;
      o.l = 'bye';
    }
  } else if (real(a) && real(b)) {
    if (da && db) {
      o.forfeit = 1;
      o.doubleForfeit = 1;
    } else if (da || db) {
      o.forfeit = 1;
      o.w = da ? b : a;
      o.l = da ? a : b;
      o.forfeitStatus = da || db;
    } else {
      o.live = 1;
      const oc = deOutcome(key, a, b);
      if (oc) {
        o.tie = oc.tie;
        if (oc.w >= 0) {
          o.w = oc.w === 0 ? a : b;
          o.l = oc.w === 0 ? b : a;
        }
      }
    }
  }
  return o;
}
let RK = {};
function deData() {
  const c = C(),
    R = ranking(),
    E = R.filter((r) => !r.st),
    n = E.length;
  let kept = c.cutN > 0 ? c.cutN : n - Math.floor((n * c.cut) / 100);
  kept = Math.max(Math.min(2, n), Math.min(n, kept));
  // FIE-style promotion: all fencers tied on the final qualifying place advance together.
  while (kept > 0 && kept < n && E[kept].rank === E[kept - 1].rank) kept++;
  const top = E.slice(0, kept);
  let size = 2;
  while (size < kept) size *= 2;
  const byes = size - kept,
    sdAll = top.filter((r) => c.seeds.includes(r.id)),
    sd0 = sdAll.slice(0, byes),
    Q = [...sd0, ...top.filter((r) => !sd0.includes(r))],
    inQ = new Set(Q.map((r) => r.id));
  RK = {};
  Q.forEach((r, i) => (RK[r.id] = i + 1));
  const ord = seedOrder(size),
    nr = Math.log2(size),
    rounds = [];
  for (let r = 0; r < nr; r++) {
    const ms = [];
    for (let m = 0; m < size / 2 ** (r + 1); m++) {
      let a, b;
      if (r === 0) {
        const x = ord[2 * m],
          y = ord[2 * m + 1];
        a = x <= kept ? Q[x - 1].id : 'bye';
        b = y <= kept ? Q[y - 1].id : 'bye';
      } else {
        a = rounds[r - 1][2 * m].w;
        b = rounds[r - 1][2 * m + 1].w;
      }
      ms.push(res(a, b, r + '-' + m));
    }
    rounds.push(ms);
  }
  let bm = null;
  if (c.third === 'bronze' && nr >= 2) {
    const sf = rounds[nr - 2];
    bm = res(sf[0].l, sf[1].l, 'b', sf[0].forfeitStatus, sf[1].forfeitStatus);
  }
  let rp = null;
  if (c.third === 'repechage' && nr >= 3) {
    const first = c.rpMode === 'first';
    rp = [0, 1].map((side) => {
      const fin = rounds[nr - 1][0],
        F = side ? fin.b : fin.a,
        sfm = rounds[nr - 2][side],
        o = { side, F, mode: first ? 'first' : 'finalist', ent: [], ms: [], bz: null, direct: undefined };
      // A finalist-mode repechage starts only after the finalist is known.
      if (!first && F !== undefined) {
        for (let r = 0; r < nr - 2; r++) {
          const m = rounds[r].find((x) => x.w === F && !x.bye);
          if (m && m.l !== undefined && m.l !== 'bye' && !m.forfeit) o.ent.push(m.l);
        }
      } else if (first) {
        // Wait until every first-round bout on this side is decided; otherwise the repechage bracket could be reseeded while scores are being entered.
        const M = rounds[0].length,
          half = rounds[0].slice((side * M) / 2, ((side + 1) * M) / 2);
        o.ready = half.every((m) => m.bye || m.l !== undefined);
        if (o.ready)
          o.ent = half
            .filter((m) => !m.bye && m.l !== undefined && m.l !== 'bye' && !m.forfeit)
            .map((m) => m.l);
      }
      if ((!first && F === undefined) || (first && !o.ready)) {
        return o;
      }
      if (o.ent.length === 0) {
        o.direct = sfm.l;
      } else {
        let winner = o.ent[0];
        if (o.ent.length > 1) {
          let sz = 2;
          while (sz < o.ent.length) sz *= 2;
          let cur = seedOrder(sz).map((sd) => (sd <= o.ent.length ? o.ent[sd - 1] : 'bye')),
            rd = 0;
          while (cur.length > 1) {
            const nxt = [];
            for (let i = 0; i < cur.length; i += 2) {
              const m = res(cur[i], cur[i + 1], 'rp' + side + '-' + rd + '-' + i / 2);
              m.rd = rd;
              o.ms.push(m);
              nxt.push(m.w);
            }
            cur = nxt;
            rd++;
          }
          winner = cur[0];
          o.repRounds = rd;
        }
        o.bz = res(winner, sfm.l, 'rb' + side, '', sfm.forfeitStatus);
      }
      return o;
    });
  }

  const status = {};
  for (const m of allM({ rounds, bm, rp })) {
    if (m.da) status[m.a] = m.da;
    if (m.db) status[m.b] = m.db;
  }
  return {
    R,
    E,
    n,
    Q,
    inQ,
    kept,
    size,
    nr,
    rounds,
    bm,
    rp,
    status,
    seedCount: sd0.length,
    byes,
    over: sdAll.length - sd0.length,
  };
}
function allM(D) {
  return [
    ...D.rounds.flat(),
    ...(D.bm ? [D.bm] : []),
    ...(D.rp ? D.rp.flatMap((x) => [...x.ms, ...(x.bz ? [x.bz] : [])]) : []),
  ];
}
function useSeedPlaces(c) {
  return c.kind !== 'team' && c.placeRule !== 'shared' && c.third !== 'repechage';
}
function changePlaces(rule) {
  if (isT() || dk() || !['fie', 'shared'].includes(rule)) return;
  C().placeRule = rule;
  save();
  render();
}
function placementControl(c) {
  if (isT() || c.third === 'repechage') return '';
  return `<div class="noprint" style="margin:12px 0"><label><b>${safetyText('最終順位の決定方法', 'Final ranking method', '最終排名方式', 'Classement final', 'Clasificación final')}</b>
 <select id="placeRule" onchange="changePlaces(this.value)" ${dk() ? 'disabled' : ''}>
 <option value="fie" ${useSeedPlaces(c) ? 'selected' : ''}>${safetyText('FIE標準方式（シード順）', 'FIE · Seed order', 'FIE 標準（種子順序）', 'FIE · Ordre initial', 'FIE · Orden inicial')}</option>
 <option value="shared" ${!useSeedPlaces(c) ? 'selected' : ''}>${safetyText('同率順位方式（従来）', 'Shared places (legacy)', '同輪並列（原方式）', 'Ex æquo par tour', 'Empate por ronda')}</option></select></label>
 <div><small>${useSeedPlaces(c) ? safetyText('準々決勝以前の同じ回戦で敗れた選手は、予選後の順位順（予選なしは登録順）で順位を決めます。予選で完全同率の場合は試合前に抽選順を確認してください。', 'From the quarterfinals back, rank losers by post-pool order or by entry order without pools. Check the draw for exact ties before fencing.', '八強及之前同輪落敗者依分組賽後的順序排名，無分組賽時依報名順序。完全同分時請先確認抽籤順序。', 'En quarts et aux tours précédents, départage selon le classement après les poules ou la liste initiale sans poules. Vérifiez le tirage en cas d’égalité.', 'En cuartos y rondas anteriores se usa el orden tras los grupos o el inicial sin grupos. Comprueba el sorteo en caso de empate.') : safetyText('同じ回戦の敗退者は同順位です。', 'Fencers eliminated in the same round share a place.', '同輪落敗者並列。', 'Les éliminés du même tour sont ex æquo.', 'Los eliminados en la misma ronda comparten puesto.')}</small></div></div>`;
}
function placements(D) {
  const c = C(),
    P = {},
    nr = D.nr,
    useBz = c.third === 'bronze' && nr >= 2,
    useRp = c.third === 'repechage' && nr >= 3;
  D.rounds.forEach((ms, r) =>
    ms.forEach((m) => {
      if (m.l !== undefined && m.l !== 'bye' && D.status[m.l] !== 'dq') {
        if (r === nr - 2 && (useBz || useRp)) return;
        P[m.l] = 2 ** (nr - r - 1) + 1;
      }
    }),
  );
  // D.R retains the saved tie draw. Bracket slots can differ from seed order.
  if (useSeedPlaces(c)) {
    const order = new Map(D.R.map((r, i) => [r.id, i]));
    D.rounds.slice(0, Math.max(0, nr - 2)).forEach((round, i) => {
      const losers = round.map((m) => m.l).filter((id) => order.has(id) && D.status[id] !== 'dq');
      // A later upset can change every place in this round.
      if (round.some((m) => m.w === undefined)) {
        for (const id of losers) delete P[id];
        return;
      }
      losers.sort((a, b) => order.get(a) - order.get(b));
      losers.forEach((id, j) => {
        P[id] = 2 ** (nr - i - 1) + 1 + j;
      });
    });
  }
  const fin = D.rounds[nr - 1][0];
  if (fin.w !== undefined && fin.w !== 'bye') P[fin.w] = 1;
  if (D.bm && D.bm.w !== undefined) {
    if (D.bm.w !== 'bye' && !c.dst?.[D.bm.w]) P[D.bm.w] = 3;
    if (D.bm.l !== 'bye' && D.bm.l !== undefined && D.status[D.bm.l] !== 'dq') P[D.bm.l] = 4;
  }
  let rpDone = true;
  if (D.rp)
    D.rp.forEach((x) => {
      if ((x.mode !== 'first' && x.F === undefined) || (x.mode === 'first' && !x.ready)) {
        rpDone = false;
        return;
      }
      // Repechage losers are ranked by the repechage round in which they were eliminated.
      const rounds = x.repRounds || 0;
      x.ms.forEach((m) => {
        if (m.l !== undefined && m.l !== 'bye' && D.status[m.l] !== 'dq')
          P[m.l] = 5 + 2 * (rounds - (m.rd || 0) - 1);
      });
      if (x.bz) {
        if (x.bz.w !== undefined) {
          P[x.bz.w] = 3;
          if (x.bz.l !== 'bye' && x.bz.l !== undefined && D.status[x.bz.l] !== 'dq') P[x.bz.l] = 4;
        } else rpDone = false;
      } else if (x.direct !== undefined && x.direct !== 'bye' && !c.dst?.[x.direct]) P[x.direct] = 3;
      else rpDone = false;
    });
  let k = D.kept;
  D.R.forEach((r) => {
    if (!D.inQ.has(r.id) && !r.st) {
      k++;
      P[r.id] = k;
    }
  });
  const done =
    !allM(D).some((m) => m.doubleForfeit) &&
    !!fin &&
    fin.w !== undefined &&
    (!D.bm || D.bm.w !== undefined) &&
    rpDone;
  return { P, done };
}

/* ---------- ui parts ---------- */
