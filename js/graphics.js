function dlBlob(name, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name.replace(/[\\/:*?"<>|]/g, '_');
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 800);
}
const FONT = '"Hiragino Sans","Noto Sans JP","Yu Gothic","Meiryo",sans-serif';
function finalList(D, P = placements(D).P) {
  return D.R.map((r) => {
    const status = r.st || D.status[r.id] || '';
    const pl = status && status !== 'wd' ? undefined : P[r.id];
    return {
      r,
      pl,
      status,
      label: status === 'wd' && pl ? pl + ' DNF' : status ? stLabel(status) : (pl ?? '-'),
    };
  }).sort((a, b) => (a.pl ?? Infinity) - (b.pl ?? Infinity) || a.r.rank - b.r.rank);
}
function fitTxt(g, t, w) {
  t = String(t);
  if (g.measureText(t).width <= w) return t;
  while (t.length > 1 && g.measureText(t + '…').width > w) t = t.slice(0, -1);
  return t + '…';
}
function newCv(W, H) {
  const S = 2,
    cv = document.createElement('canvas');
  cv.width = W * S;
  cv.height = H * S;
  const g = cv.getContext('2d');
  g.scale(S, S);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, W, H);
  g.textBaseline = 'alphabetic';
  return { cv, g };
}
function imgHead(g, sub) {
  g.fillStyle = '#111';
  g.font = '700 34px ' + FONT;
  g.fillText(fitTxt(g, G.title || L('フェンシング大会', 'Fencing tournament'), 840), 30, 56);
  g.font = '600 22px ' + FONT;
  g.fillStyle = '#555';
  g.fillText(fitTxt(g, catName(C(), G.cur) + (G.date ? '   ' + G.date : ''), 840), 30, 92);
  g.font = '700 22px ' + FONT;
  g.fillStyle = '#2563eb';
  g.fillText(sub, 30, 130);
}
function imgFinal(D) {
  const list = finalList(D),
    team = isT(),
    W = 900,
    rowH = 46,
    top = 150,
    H = top + 48 + list.length * rowH + 30,
    { cv, g } = newCv(W, H);
  imgHead(g, L('最終順位', 'Final standings'));
  g.fillStyle = '#f3f4f6';
  g.fillRect(20, top, W - 40, 40);
  g.fillStyle = '#333';
  g.font = '700 18px ' + FONT;
  g.fillText(L('順位', 'Place'), 36, top + 27);
  g.fillText(NM(), 130, top + 27);
  g.fillText(L('所属', 'Club'), 470, top + 27);
  if (team) g.fillText(L('メンバー', 'Members'), 640, top + 27);
  list.forEach((x, i) => {
    const y = top + 48 + i * rowH;
    if (i % 2) {
      g.fillStyle = '#fafafa';
      g.fillRect(20, y, W - 40, rowH);
    }
    const pl = x.pl;
    if (medal(pl)) {
      g.fillStyle = pl === 1 ? '#f5b301' : pl === 2 ? '#b0b6bd' : '#cd7f32';
      g.beginPath();
      g.arc(52, y + rowH / 2, 15, 0, 7);
      g.fill();
      g.fillStyle = '#fff';
      g.font = '700 18px ' + FONT;
      g.textAlign = 'center';
      g.fillText(String(pl), 52, y + rowH / 2 + 6);
      g.textAlign = 'left';
      if (x.status === 'wd') {
        g.fillStyle = '#111';
        g.font = '700 17px ' + FONT;
        g.fillText('DNF', 74, y + rowH / 2 + 6, 50);
      }
    } else {
      g.fillStyle = '#111';
      g.font = '700 20px ' + FONT;
      g.fillText(x.label, 38, y + rowH / 2 + 7, 88);
    }
    g.fillStyle = '#111';
    g.font = '600 22px ' + FONT;
    g.fillText(fitTxt(g, pn(x.r.id), 320), 130, y + rowH / 2 + 8);
    g.font = '20px ' + FONT;
    g.fillStyle = '#555';
    g.fillText(fitTxt(g, clubOf(x.r.id), team ? 160 : 380), 470, y + rowH / 2 + 7);
    if (team) g.fillText(fitTxt(g, mems(x.r.id), 230), 640, y + rowH / 2 + 7);
  });
  return cv;
}
function imgBracket(D) {
  const cardW = 220,
    cardH = 56,
    gap = 14,
    col = 250,
    top = 190,
    pad = 30,
    nc = D.nr + (D.bm ? 1 : 0),
    M = D.rounds[0].length,
    W = pad * 2 + nc * col - 30,
    H = top + M * (cardH + gap) + 30,
    { cv, g } = newCv(Math.max(W, 600), H);
  imgHead(g, L('トーナメント表', 'Bracket'));
  const pos = D.rounds.map(() => []);
  D.rounds.forEach((ms, r) =>
    ms.forEach((m, i) => {
      pos[r][i] =
        r === 0 ? top + i * (cardH + gap) + cardH / 2 : (pos[r - 1][2 * i] + pos[r - 1][2 * i + 1]) / 2;
    }),
  );
  const card = (m, x, yc) => {
    const y = yc - cardH / 2,
      v = deVal(m.key, m.a, m.b);
    g.fillStyle = '#fff';
    g.strokeStyle = '#9aa3af';
    g.lineWidth = 1.5;
    g.fillRect(x, y, cardW, cardH);
    g.strokeRect(x, y, cardW, cardH);
    g.beginPath();
    g.moveTo(x, y + cardH / 2);
    g.lineTo(x + cardW, y + cardH / 2);
    g.stroke();
    [m.a, m.b].forEach((q, i) => {
      const yy = y + (i * cardH) / 2,
        win = m.w !== undefined && q !== undefined && q !== 'bye' && q === m.w;
      if (win) {
        g.fillStyle = '#e7f6ec';
        g.fillRect(x + 1, yy + 1, cardW - 2, cardH / 2 - 1);
      }
      g.fillStyle = q === 'bye' || q === undefined ? '#9aa3af' : '#111';
      g.font = (win ? '700 ' : '500 ') + '16px ' + FONT;
      g.fillText(
        fitTxt(
          g,
          q === 'bye' ? 'BYE' : q === undefined ? L('未定', 'TBD') : (RK[q] ? RK[q] + ' ' : '') + pn(q),
          cardW - 50,
        ),
        x + 8,
        yy + cardH / 4 + 6,
      );
      if (m.live && v[0] !== '' && v[1] !== '') {
        g.textAlign = 'right';
        g.font = '700 17px ' + FONT;
        g.fillText(String(v[i]), x + cardW - 8, yy + cardH / 4 + 6);
        g.textAlign = 'left';
      }
    });
  };
  g.strokeStyle = '#9aa3af';
  g.lineWidth = 1.5;
  D.rounds.forEach((ms, r) => {
    const x = pad + r * col;
    g.fillStyle = '#667085';
    g.font = '700 15px ' + FONT;
    g.fillText(rname(D.size / 2 ** r), x, top - 14);
    ms.forEach((m, i) => {
      card(m, x, pos[r][i]);
      if (r < D.nr - 1) {
        const x2 = x + cardW,
          xm = x2 + (col - cardW) / 2,
          ya = pos[r][i],
          yb = pos[r + 1][i >> 1];
        g.beginPath();
        g.moveTo(x2, ya);
        g.lineTo(xm, ya);
        g.lineTo(xm, yb);
        g.lineTo(x + col, yb);
        g.stroke();
      }
    });
  });
  if (D.bm) {
    const x = pad + D.nr * col;
    g.fillStyle = '#667085';
    g.font = '700 15px ' + FONT;
    g.fillText(L('3位決定戦', 'Bronze bout'), x, top - 14);
    card(D.bm, x, pos[D.nr - 1][0]);
  }
  return cv;
}
function shareCanvas(cv, name) {
  cv.toBlob(async (blob) => {
    const f = new File([blob], name + '.png', { type: 'image/png' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        await navigator.share({ files: [f], title: G.title || name });
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
    dlBlob(name + '.png', blob);
    toast(L('画像を保存しました', 'Image saved'));
  }, 'image/png');
}
function shareImg(kind) {
  const c = C();
  if (!c.pools.length && !c.noPool) {
    toast(L('まだ結果がありません', 'Nothing to share yet'));
    return;
  }
  const D = deData();
  shareCanvas(
    kind === 'bracket' ? imgBracket(D) : imgFinal(D),
    (G.title || 'fencing') + '_' + catName(c, G.cur) + '_' + kind,
  );
}
/* ---- automatic snapshots (IndexedDB) ---- */
