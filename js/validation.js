const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
function rawCheck(c) {
  const bad = (m) => {
    throw new Error('invalid data: ' + m);
  };
  if (!isObj(c)) bad('category');
  ['roster', 'players', 'pools', 'seeds', 'tbo'].forEach((k) => {
    if (c[k] !== undefined && !Array.isArray(c[k])) bad(k);
  });
  ['ps', 'de', 'ts', 'pst', 'dst', 'pinfo', 'minfo'].forEach((k) => {
    if (c[k] !== undefined && !isObj(c[k])) bad(k);
  });
  if (c.kind !== undefined && c.kind !== null && c.kind !== 'ind' && c.kind !== 'team') bad('kind');
  (c.roster || []).forEach((r) => {
    if (
      !isObj(r) ||
      typeof r.name !== 'string' ||
      (r.club !== undefined && typeof r.club !== 'string') ||
      (r.m !== undefined && !Array.isArray(r.m))
    )
      bad('roster item');
  });
  const pl = c.players || [];
  pl.forEach((q) => {
    if (
      !isObj(q) ||
      typeof q.name !== 'string' ||
      (q.club !== undefined && typeof q.club !== 'string') ||
      (q.m !== undefined && !Array.isArray(q.m))
    )
      bad('player');
  });
  const seen = new Set();
  (c.pools || []).forEach((pp) => {
    if (!Array.isArray(pp) || pp.length < 2) bad('pool');
    pp.forEach((i) => {
      if (!Number.isInteger(i) || i < 0 || i >= pl.length || seen.has(i)) bad('pool member');
      seen.add(i);
    });
  });
  (c.seeds || []).forEach((i) => {
    if (!Number.isInteger(i)) bad('seed');
  });
  (c.tbo || []).forEach((a) => {
    if (!Array.isArray(a) || a.some((i) => !Number.isInteger(i))) bad('tie order');
  });
  Object.values(c.ps || {}).forEach((v) => {
    if (!Array.isArray(v)) bad('score');
  });
  Object.values(c.de || {}).forEach((v) => {
    if (!Array.isArray(v)) bad('score');
  });
  Object.values(c.ts || {}).forEach((d) => {
    if (
      !isObj(d) ||
      !Array.isArray(d.b) ||
      d.b.length !== 9 ||
      d.b.some((r) => !Array.isArray(r) || r.length < 2)
    )
      bad('relay sheet');
    if (
      d.t !== undefined &&
      (!Array.isArray(d.t) ||
        d.t.length !== 2 ||
        d.t.some((i) => !Number.isInteger(i) || i < 0 || i >= pl.length))
    )
      bad('relay teams');
  });
  Object.values(c.pst || {}).forEach((v) => {
    if (!['abf', 'abs', 'dq'].includes(v)) bad('status');
  });
  Object.values(c.dst || {}).forEach((v) => {
    if (!['wd', 'dq'].includes(v)) bad('DE status');
  });
  ['cut', 'cutN', 'fsc', 'nstrip', 'poolCount'].forEach((k) => {
    if (c[k] !== undefined && !Number.isFinite(+c[k])) bad(k);
  });
  if (c.placeRule !== undefined && !['fie', 'shared'].includes(c.placeRule)) bad('placeRule');
  if (c.third !== undefined && !['bronze', 'repechage', 'none'].includes(c.third)) bad('third');
  if (c.rpMode !== undefined && !['finalist', 'first'].includes(c.rpMode)) bad('rpMode');
}
function smoke(g) {
  const keep = G,
    cur = g.cur,
    oldRanks = RK;
  try {
    G = g;
    g.cats.forEach((c, i) => {
      g.cur = i;
      verifyDraw36(c);
      ranking();
      c.pools.forEach((_, p) => poolStats(p));
      if (c.pools.length || c.noPool) {
        const D = deData();
        allM(D);
        const f = finalTable(D);
        placements(D);
        memberStats();
        qItems();
      }
    });
  } finally {
    G = keep;
    g.cur = cur;
    RK = oldRanks;
  }
}
const bounds = {
  text: 20 * 1024 * 1024,
  events: 200,
  cats: 100,
  players: 2000,
  pools: 1000,
  scores: 200000,
  audit: 100000,
};
const msg36 = {
  size: 'ファイルは20MiB、テキストは20Mi文字までです。|Max file size 20 MiB or 20 Mi characters.|檔案上限 20 MiB，文字上限 20 Mi 字元。|Limite de 20 Mio ou 20 Mi caractères.|Máximo 20 MiB o 20 Mi caracteres.',
  format:
    '大会データの形式が正しくありません。|Invalid tournament format.|賽事格式不正確。|Format de tournoi incorrect.|Formato de torneo incorrecto.',
  json: 'JSONが壊れています。|Invalid JSON.|JSON 格式錯誤。|JSON incorrect.|JSON no válido.',
  seed: 'シード番号が範囲外、重複、または整数ではありません。|Invalid or duplicate seed.|種子號碼錯誤或重複。|Tête de série incorrecte ou répétée.|Cabeza de serie no válido o duplicado.',
  score:
    '得点の形式・上限・勝者指定を確認してください。|Check score format, limits and winner.|請檢查比分格式、上限及勝方。|Vérifiez les scores, limites et vainqueurs.|Revisa marcadores, límites y ganador.',
  pair: '選手番号・対戦順または棄権情報が一致しません。|Invalid entrant, pairing or withdrawal.|選手、對戰或棄權資料不符。|Participant, opposition ou retrait incorrect.|Participante, cruce o retirada incorrectos.',
  relay:
    'リレー記録と累計得点を確認してください。|Check relay scores and totals.|請檢查接力與總分。|Vérifiez les relais et totaux.|Revisa relevos y totales.',
  limit:
    '読み込み上限を超えています。|Import limit exceeded.|超過匯入限制。|Limite d’import dépassée.|Límite de importación superado.',
  library: '保存大会一覧|Saved events|已儲存賽事|Tournois enregistrés|Torneos guardados',
  category: 'カテゴリー|Category|組別|Catégorie|Categoría',
  failed:
    '復元を中止しました。|Restore cancelled.|已取消還原。|Restauration annulée.|Restauración cancelada.',
  snapshot:
    '復元前のコピーを保存できません。|Cannot save a recovery copy.|無法儲存還原前的副本。|Copie de secours impossible.|No se pudo guardar una copia previa.',
  changed:
    '操作中にデータが変わりました。再確認してください。|Data changed. Check again.|資料已變更，請重新確認。|Données modifiées. Vérifiez à nouveau.|Los datos cambiaron. Revisa de nuevo.',
  preview:
    'この大会を復元しますか？|Restore this event?|還原此賽事？|Restaurer ce tournoi ?|¿Restaurar este torneo?',
  entries: '登録枠 / 反映済み|Roster / applied|名單 / 已套用|Inscrits / validés|Inscritos / aplicados',
  pool: 'プール戦|Pool bouts|分組賽|Matchs de poule|Asaltos de grupos',
  de: 'トーナメント|Direct elimination|淘汰賽|Élimination directe|Eliminación directa',
  pending: '組み合わせ未確定|Draw pending|對戰未定|Tableau en attente|Cuadro pendiente',
  notice:
    '現在の大会を端末内に退避してから切り替えます。|A recovery copy will be saved on this device first.|將先在裝置上儲存目前賽事副本。|Une copie locale sera enregistrée avant le changement.|Se guardará una copia local antes del cambio.',
  done: '復元しました。|Restored.|已還原。|Restauration terminée.|Restaurado.',
  quota:
    '保存容量が不足しています。|Storage is full.|儲存空間不足。|Espace insuffisant.|Almacenamiento lleno.',
  access:
    '自動保存にアクセスできません。|Local storage unavailable.|無法存取自動儲存。|Stockage local inaccessible.|Almacenamiento local no disponible.',
  verify:
    '保存した内容を確認できません。|Could not verify saved data.|無法核對儲存資料。|Enregistrement non vérifié.|No se pudo verificar el guardado.',
  corrupt:
    '保存データを読み込めず上書きを停止しました。|Saved data unreadable. Writes paused.|儲存資料無法讀取，已停止覆寫。|Données illisibles. Écriture suspendue.|Datos ilegibles. Escritura en pausa.',
  urgent:
    '画面を閉じたり更新したりせず、今すぐJSONを保存してください。|Keep this tab open. Download JSON before reloading.|請勿關閉或重新整理，立即下載 JSON。|Gardez cet onglet ouvert et téléchargez le JSON avant de recharger.|No cierres ni recargues. Descarga el JSON ahora.',
  export:
    '大会データを緊急保存|Download emergency JSON|緊急儲存賽事|Télécharger le JSON de secours|Guardar JSON de emergencia',
  retry: '保存を再試行|Retry saving|重試儲存|Réessayer|Reintentar',
  info: '詳細を確認|Details|詳細資料|Détails|Detalles',
  busy: '保存中…|Saving…|儲存中…|Enregistrement…|Guardando…',
  disk: 'ブラウザの保存設定と空き容量を確認してください。|Check browser storage permission and free space.|檢查儲存權限與可用空間。|Vérifiez les autorisations et l’espace libre.|Comprueba los permisos y el espacio libre.',
  rollback:
    '保存状態を確認してください。復元前のコピーを「保存」から開けます。|Verify storage. Use Save to open the recovery copy.|請至儲存頁核對還原前的副本。|Vérifiez la copie dans Enregistrer.|Comprueba la copia en Guardar.',
};
function tx36(k) {
  return safetyText(...msg36[k].split('|'));
}
function invalid(code, detail = '') {
  throw Object.assign(new Error(code), { reason: code, detail });
}
function why(e) {
  return (e?.prefix || '') + tx36(e?.reason || 'format') + (e?.detail ? ' (' + e.detail + ')' : '');
}
function countLimit(n, max, key) {
  if (n > max) invalid('limit', key + ' > ' + max);
}
function read36(text) {
  if (typeof text !== 'string') invalid('format');
  if (text.length > bounds.text) invalid('size');
  try {
    return JSON.parse(text);
  } catch {
    invalid('json');
  }
}
function check36(c) {
  if (
    !isObj(c) ||
    !validKey36(c.id) ||
    typeof c.name !== 'string' ||
    !Number.isInteger(c.nstrip) ||
    c.nstrip < 1 ||
    c.nstrip > 30
  )
    invalid('format', 'category');
  if (
    !isObj(c) ||
    !Array.isArray(c.players) ||
    !Array.isArray(c.roster) ||
    !Array.isArray(c.pools) ||
    !isObj(c.ps) ||
    !isObj(c.de)
  )
    invalid('format');
  const n = c.players.length,
    ref = (i) => Number.isInteger(i) && i >= 0 && i < n,
    validID = (k) => String(+k) === k && ref(+k);
  const unique = (a) => Array.isArray(a) && a.every(ref) && new Set(a).size === a.length;
  countLimit(Math.max(n, c.roster.length), bounds.players, 'players');
  countLimit(c.pools.length, bounds.pools, 'pools');
  if (!unique(c.seeds)) invalid('seed');
  if (!Array.isArray(c.tbo) || !c.tbo.every(unique)) invalid('pair', 'tbo');
  for (const k of ['ps', 'de', 'ts']) countLimit(Object.keys(c[k] || {}).length, bounds.scores, k);
  if (!Object.keys(c.pst || {}).every(validID)) invalid('pair', 'pst');
  for (const key of ['poolMax', 'deMax'])
    if (!Number.isInteger(c[key]) || c[key] < 1 || c[key] > 99) invalid('score', key);
  for (const p of c.pools) if (!Array.isArray(p) || p.length > n) invalid('pair', 'pools');
  countLimit(
    c.pools.reduce((a, p) => a + (p.length * (p.length - 1)) / 2, 0),
    bounds.scores,
    'pool bouts',
  );
  rawCheck(c);
  if ([...(c.players || []), ...c.roster].some((x) => x.m && x.m.some((v) => typeof v !== 'string')))
    invalid('format', 'team');
  if (c.locked && c.pools.length === 0 && !c.noPool) invalid('format', 'pools');
  const pts = (s, max) => typeof s === 'string' && (s === '' || (/^(0|[1-9][0-9]?)$/.test(s) && +s <= max));
  const pairs = new Map();
  c.pools.forEach((p, i) =>
    getBouts(p.length).forEach(([a, b]) => pairs.set(i + ':' + a + '-' + b, [p[a - 1], p[b - 1]])),
  );
  for (const stage of ['ps', 'de']) {
    const max = c.kind === 'team' ? 45 : stage === 'ps' ? c.poolMax : c.deMax;
    for (const [key, v] of Object.entries(c[stage])) {
      if (
        v.length !== (stage === 'ps' ? 3 : 4) ||
        !pts(v[0], max) ||
        !pts(v[1], max) ||
        !['', 0, 1].includes(v[2]) ||
        (v[2] !== '' && (!v[0] || v[0] !== v[1]))
      )
        invalid('score', stage + ' ' + key.slice(0, 30));
      if (stage === 'ps' && !pairs.has(key)) invalid('pair', 'ps');
      if (stage === 'de' && typeof v[3] !== 'string') invalid('pair', 'de');
    }
  }
  for (const [k, d] of Object.entries(c.ts || {})) {
    if (
      c.kind !== 'team' ||
      !unique(d.t) ||
      d.t.length !== 2 ||
      d.b.some((r) => r.length !== 2 || !r.every((v) => pts(v, 45)))
    )
      invalid('relay');
    const S = tsSums(d.b),
      pool = k.startsWith('p'),
      key = k.slice(1),
      v = (pool ? c.ps : c.de)[key];
    if (
      (pool && pairs.get(key)?.join('|') !== d.t.join('|')) ||
      !['p', 'd'].includes(k[0]) ||
      S.cum.some((r, i) => r.some((v) => v > 5 * (i + 1))) ||
      (relayComplete(d) ? !v || v[0] !== String(S.L) || v[1] !== String(S.R) : !!v)
    )
      invalid('relay');
  }
}
function verifyDraw36(c) {
  const active = deReady() && c.players.length >= 2;
  const matches = active ? allM(deData()) : [],
    ids = new Map(matches.map((m) => [m.key, m]));
  function pair(k, signature) {
    const m = ids.get(k);
    if (!m || !Number.isInteger(m.a) || !Number.isInteger(m.b) || signature !== m.a + '|' + m.b)
      invalid('pair', 'DE ' + k.slice(0, 24));
  }
  for (const [k, v] of Object.entries(c.de)) pair(k, v[3]);
  for (const [k, v] of Object.entries(c.ts)) if (k[0] === 'd') pair(k.slice(1), v.t.join('|'));
  for (const k of Object.keys(c.dst)) {
    const [key, a, b, id, ...rest] = k.split('|');
    if (rest.length || (id !== a && id !== b)) invalid('pair', 'dst');
    pair(key, a + '|' + b);
  }
}
function event36(g) {
  if (
    !isObj(g) ||
    g.v !== 2 ||
    !Array.isArray(g.cats) ||
    !g.cats.length ||
    !Array.isArray(g.audit) ||
    !validKey36(g.tid) ||
    !Number.isInteger(g.cur) ||
    !g.cats[g.cur] ||
    typeof g.title !== 'string'
  )
    invalid('format');
  countLimit(g.cats.length, bounds.cats, 'categories');
  countLimit(g.audit.length, bounds.audit, 'audit');
  for (const [i, c] of g.cats.entries())
    try {
      // Legacy settings may be absent, null, zero or serialized as strings.
      // Preserve valid explicit limits; infer only when no usable limit exists.
      if (isObj(c)) {
        for (const [key, stage, fallback] of [['poolMax', 'ps', 5], ['deMax', 'de', 15]]) {
          const raw = c[key];
          if (typeof raw === 'string' && /^\d+$/.test(raw.trim()) && +raw >= 1 && +raw <= 99) {
            c[key] = +raw;
          } else if (!Number.isInteger(raw) || raw < 1 || raw > 99) {
            let observed = 0;
            if (isObj(c[stage])) for (const v of Object.values(c[stage])) {
              if (Array.isArray(v)) for (const score of v.slice(0, 2)) {
                if (typeof score === 'string' && /^(0|[1-9][0-9]?)$/.test(score)) observed = Math.max(observed, +score);
              }
            }
            c[key] = Math.max(fallback, observed);
          }
        }
      }
      check36(c);
    } catch (e) {
      e.prefix = tx36('category') + ' ' + (i + 1) + ' · ';
      throw e;
    }
  if (new Set(g.cats.map((c) => c.id)).size !== g.cats.length) invalid('format', 'id');
  norm(g);
  smoke(g);
  return g;
}
function validKey36(id) {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(id);
}
function library36(lib) {
  if (!Array.isArray(lib)) invalid('format', 'library');
  countLimit(lib.length, bounds.events, 'library');
  const seen = new Set();
  return lib.map((e, i) => {
    try {
      if (!isObj(e) || !validKey36(e.id) || seen.has(e.id) || !Number.isFinite(e.at))
        invalid('format', 'library');
      seen.add(e.id);
      const g = event36(read36(e.data));
      if (g.tid !== e.id) invalid('format', 'id');
      return record36(g, e.at);
    } catch (err) {
      err.prefix = tx36('library') + ' ' + (i + 1) + ' · ' + (err.prefix || '');
      throw err;
    }
  });
}
function parseBackup(text) {
  const obj = read36(text);
  if (isObj(obj) && ('current' in obj || 'library' in obj)) {
    if (obj.app !== 'fencing-tournament' || obj.version !== 3) invalid('format');
    return { g: event36(obj.current), lib: library36(obj.library) };
  }
  return { g: event36(obj), lib: null };
}
