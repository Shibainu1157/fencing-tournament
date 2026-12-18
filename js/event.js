function catDefaults() {
  return {
    kind: null,
    roster: [],
    players: [],
    poolCount: 0,
    pools: [],
    ps: {},
    cut: 0,
    cutN: 0,
    dlock: false,
    dlockAt: 0,
    seeds: [],
    placeRule: 'fie',
    bronze: true,
    third: 'bronze',
    rpMode: 'finalist',
    pst: {},
    dst: {},
    fsc: 5,
    nstrip: 4,
    noPool: false,
    de: {},
    locked: false,
    tbo: [],
    pinfo: {},
    minfo: {},
    ts: {},
  };
}
function newCat(name) {
  return Object.assign(catDefaults(), { id: uid(), poolMax: 20, deMax: 20, name });
}
function fresh() {
  return {
    v: 2,
    tid: uid(),
    date: '',
    lang: 'en',
    title: '',
    tab: 0,
    cur: 0,
    paper: 'a4p',
    z: 1,
    chg: 0,
    lastBackup: 0,
    audit: [],
    cats: [newCat('')],
  };
}
function norm(g) {
  g = g || G;
  delete g.voice;
  if (!Array.isArray(g.audit)) g.audit = [];
  g.audit = g.audit.filter(
    (x) =>
      x &&
      typeof x === 'object' &&
      Number.isFinite(x.at) &&
      typeof x.stage === 'string' &&
      typeof x.match === 'string' &&
      Array.isArray(x.before) &&
      Array.isArray(x.after),
  );
  const cl = (x) => (isInt(x) ? String(+x) : '');
  g.cats = g.cats.map((c) => {
    const o = Object.assign(catDefaults(), { id: uid(), name: '' }, c);
    for (const k of ['poolMax', 'deMax']) {
      if (!Number.isInteger(o[k]) || o[k] < 1 || o[k] > 99) delete o[k];
    }
    if (c.placeRule === undefined && o.dlock) o.placeRule = 'shared';
    if (c.third === undefined) o.third = c.bronze === false ? 'none' : 'bronze';
    if (o.kind == null && (o.roster.length || o.players.length || o.pools.length)) o.kind = 'ind';
    Object.keys(o.ps).forEach((k) => {
      const v = o.ps[k];
      o.ps[k] = Array.isArray(v) ? [cl(v[0]), cl(v[1]), v[2] === 0 || v[2] === 1 ? v[2] : ''] : ['', '', ''];
    });
    Object.keys(o.de).forEach((k) => {
      const v = o.de[k];
      o.de[k] = Array.isArray(v)
        ? [
            cl(v[0]),
            cl(v[1]),
            v[2] === 0 || v[2] === 1 ? v[2] : '',
            ...(v[3] !== undefined ? [String(v[3])] : []),
          ]
        : ['', '', ''];
    });
    Object.values(o.ts).forEach((d) => {
      d.b = d.b.map((r) => [cl(r[0]), cl(r[1])]);
    });
    for (const inf of [...Object.values(o.pinfo), ...Object.values(o.minfo)])
      if (inf && inf.st !== 'running') delete inf.st;
    return o;
  });
  if (!(g.cur >= 0 && g.cur < g.cats.length)) g.cur = 0;
  g.z = +g.z || 1;
  g.paper = ['a4p', 'a4l', 'a3p', 'a3l'].includes(g.paper) ? g.paper : 'a4p';
  g.lang = ['en', 'ja', 'zh-TW', 'fr', 'es'].includes(g.lang) ? g.lang : 'ja';
  g.tab = Math.min(9, Math.max(0, Math.trunc(+g.tab) || 0));
  g.pv = ['mx', 'stand'].includes(g.pv) ? g.pv : 'in';
  g.meta = !!g.meta;
  if (!g.tid || typeof g.tid !== 'string') g.tid = uid();
  g.date = typeof g.date === 'string' ? g.date : '';
  g.chg = +g.chg || 0;
  g.lastBackup = +g.lastBackup || 0;
  g.title = typeof g.title === 'string' ? g.title : '';
}
