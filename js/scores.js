const ORD = {
  2: '1-2',
  3: '1-2,2-3,3-1',
  4: '1-4,2-3,3-1,4-2,3-4,1-2',
  5: '1-2,3-4,5-1,2-3,5-4,1-3,2-5,4-1,3-5,4-2',
  6: '1-2,4-5,2-3,5-6,3-1,6-4,2-5,1-4,5-3,1-6,4-2,3-6,5-1,4-3,6-2',
  7: '1-4,2-5,3-6,7-1,5-4,2-3,6-7,5-1,4-3,6-2,5-7,3-1,4-6,7-2,3-5,1-6,2-4,7-3,1-2,6-5,4-7',
};
function getBouts(n) {
  if (ORD[n]) return ORD[n].split(',').map((x) => x.split('-').map(Number));
  const o = [];
  for (let i = 1; i <= n; i++) for (let j = i + 1; j <= n; j++) o.push([i, j]);
  return o;
}
/* v=[left,right,flag]. flag(0/1)=winner side when tied. returns null / {x,y,w(0|1|-1),tie} */
function isInt(x) {
  return x !== '' && x != null && /^\d{1,4}$/.test(String(x).trim());
}
function sv(el) {
  const raw = String(el.value).trim(),
    id = el.dataset.id || '',
    max = id.startsWith('ts') ? 45 : scoreMax(id.startsWith('p') ? 'pool' : 'de');
  if (!validScore(raw, max)) {
    el.value = el.dataset.previous ?? el.defaultValue;
    el.classList.add('inv');
    setTimeout(() => el.classList.remove('inv'), 1500);
    return null;
  }
  const v = raw === '' ? '' : String(+raw);
  el.value = v;
  el.dataset.previous = v;
  el.classList.toggle('unusual', oddScore(id, v));
  return v;
}
const deReady = () => C().noPool || (!!C().locked && !hasInvalidResults('pool'));
const deBlocked = () => dk() || !deReady();
const scoreMax = (stage) => (isT() ? 45 : stage === 'pool' ? C().poolMax || 5 : C().deMax || 15);
function safetyText(ja, en, zh, fr, es) {
  return { ja, en, 'zh-TW': zh, fr, es }[G.lang] || en;
}
function limitMessage(max) {
  return safetyText(
    '得点は0〜' + max + '点の整数で入力してください。',
    'Enter a whole number from 0 to ' + max + '.',
    '請輸入 0 至 ' + max + ' 的整數。',
    'Saisissez un entier de 0 à ' + max + '.',
    'Introduce un entero de 0 a ' + max + '.',
  );
}
function validScore(v, max) {
  if (v === '') return true;
  if (isInt(v) && +v <= max) return true;
  if (v !== null) toast(limitMessage(max));
  return false;
}
function relayRecord(k) {
  const d = C().ts[k];
  if (!d || !Array.isArray(d.b)) return null;
  if (!Array.isArray(d.t)) return d;
  let ids;
  if (k.startsWith('p')) {
    const m = /^p(\d+):(\d+)-(\d+)$/.exec(k);
    if (!m) return null;
    const pl = C().pools[+m[1]];
    ids = [pl?.[+m[2] - 1], pl?.[+m[3] - 1]];
  } else {
    const m = findM(k.slice(1));
    ids = m ? [m.a, m.b] : [];
  }
  return ids.length === 2 && d.t[0] === ids[0] && d.t[1] === ids[1] ? d : null;
}
function relayHas(k) {
  return !!relayRecord(k)?.b.some((r) => r.some((v) => v !== ''));
}
function hasInvalidResults(stage, poolIndex) {
  const c = C(),
    check = (kind, rows) =>
      Object.entries(rows).some(([k, v]) =>
        poolIndex !== undefined && !k.startsWith(poolIndex + ':')
          ? false
          : invalidStored(v, scoreMax(kind)) ||
            (v.slice(0, 2).some((x) => x !== '') &&
              relayInvalidResult(c.ts[(kind === 'pool' ? 'p' : 'd') + k], v)),
      );
  return (stage !== 'de' && check('pool', c.ps)) || (stage !== 'pool' && check('de', c.de));
}
function invalidResultMessage() {
  return safetyText(
    '要確認の得点があります。修正するまで結果を確定できません。',
    'Review and correct invalid scores before locking results.',
    '請修正異常得分後再確認賽果。',
    'Corrigez les scores invalides avant de verrouiller les résultats.',
    'Corrige los marcadores inválidos antes de bloquear los resultados.',
  );
}
function legacySafetyWarning() {
  return hasInvalidResults()
    ? `<div class="warn noprint" role="status">⚠ ${invalidResultMessage()} ${safetyText('元データは保持され、異常な結果は集計対象外です。', 'Original records are retained; invalid results are excluded from calculations.', '原始記錄保留，異常結果不計入。', 'Les données originales sont conservées et les résultats invalides exclus.', 'Se conservan los datos originales y se excluyen los resultados inválidos.')}</div>`
    : '';
}

function relayEditBlocked() {
  return !TS || (TS.t === 'p' ? plock(TS.p) || dk() : deBlocked());
}
function relayMessage() {
  return safetyText(
    'リレー記録から得点を変更してください。',
    'Edit scores in the relay sheet.',
    '請在接力記錄表修改得分。',
    'Modifiez le score dans la feuille de relais.',
    'Edita el marcador en la hoja de relevos.',
  );
}
function limitsHTML() {
  if (isT()) return '';
  const c = C(),
    p = Object.values(c.ps).some((v) => v[0] !== '' || v[1] !== ''),
    d = Object.values(c.de).some((v) => v[0] !== '' || v[1] !== '');
  return `<section class="noprint"><h3>${safetyText('得点上限', 'Score limits', '得分上限', 'Limites de score', 'Límites de puntuación')}</h3><div class="row">${limitSelect('pool', p || lk() || dk() || someChecked())}${limitSelect('de', d || dk())}</div><small>${safetyText('試合開始前に大会規則に合わせて設定してください。', 'Set these according to event rules before entering scores.', '請在輸入比分前依賽事規則設定。', 'Réglez ces limites avant de saisir les scores.', 'Configura estos límites antes de introducir resultados.')}</small></section>`;
}
function setScoreLimit(stage, el) {
  const c = C(),
    p = stage === 'pool',
    raw =
      el.value === 'custom'
        ? prompt(
            rt('得点上限', 'Score limit', '得分上限', 'Limite de score', 'Límite de puntuación') + ' (1–99)',
            String(scoreMax(stage)),
          )
        : el.value,
    max = /^[1-9][0-9]?$/.test(raw) ? +raw : 0,
    rows = p ? c.ps : c.de;
  if (
    isT() ||
    dk() ||
    (p && (lk() || someChecked())) ||
    Object.values(rows).some((v) => v[0] !== '' || v[1] !== '') ||
    !Number.isInteger(max) ||
    max < 1 ||
    max > 99
  ) {
    if (raw !== null && !max) toast(limitMessage(99));
    el.value = scoreMax(stage);
    return;
  }
  if (p && max < c.fsc) {
    if (Object.values(c.pst).includes('abf')) {
      toast(limitMessage(c.fsc));
      render();
      return;
    }
    c.fsc = max;
  }
  c[p ? 'poolMax' : 'deMax'] = max;
  save();
  render();
}
function invalidStored(v, max) {
  return Array.isArray(v) && v.slice(0, 2).some((x) => x !== '' && (!isInt(x) || +x > max));
}
function relayInvalidResult(d, v) {
  if (!d || !Array.isArray(d.b) || !d.b.some((r) => r.some((x) => x !== ''))) return false;
  if (!relayComplete(d)) return true;
  const S = tsSums(d.b);
  return S.cum.some((r, i) => r.some((x) => x > 5 * (i + 1))) || +v[0] !== S.L || +v[1] !== S.R;
}
function poolOutcome(k) {
  const c = C(),
    v = c.ps[k];
  return invalidStored(v, scoreMax('pool')) || (v && relayInvalidResult(relayRecord('p' + k), v))
    ? null
    : outcome(v);
}
function deOutcome(key, a, b) {
  const v = deVal(key, a, b),
    d = C().ts['d' + key],
    same = d && (!d.t || (d.t[0] === a && d.t[1] === b));
  return invalidStored(v, scoreMax('de')) || (same && relayInvalidResult(d, v)) ? null : outcome(v);
}
function outcome(v) {
  if (!v || !isInt(v[0]) || !isInt(v[1])) return null;
  const x = +v[0],
    y = +v[1];
  const tie = x === y;
  let w;
  if (x > y) w = 0;
  else if (y > x) w = 1;
  else w = v[2] === 0 || v[2] === 1 ? v[2] : -1;
  return { x, y, w, tie };
}
const cmp = (a, b) => b.ratio - a.ratio || b.ind - a.ind || b.TS - a.TS || tbCmp(a, b) || a.seed - b.seed;
function tbCmp(a, b) {
  const t = C().tbo || [];
  for (let i = t.length - 1; i >= 0; i--) {
    const x = t[i].indexOf(a.id),
      y = t[i].indexOf(b.id);
    if (x >= 0 && y >= 0) return x - y;
  }
  return 0;
}
const lk = () => C().locked;
const dk = () => !!C().dlock;
const LOCKMSG = () => L('結果が確定されているため変更できません', 'The results are locked');
const isT = () => C().kind === 'team';
const NM = () => (isT() ? L('チーム名', 'Team') : L('選手名', 'Name'));
const PL = () => (isT() ? L('チーム', 'Team') : L('選手', 'Player'));
const UN = () => (isT() ? L('チーム', ' teams') : L('人', ' players'));
function toast(t) {
  const e = document.createElement('div');
  e.className = 'toast';
  e.textContent = t;
  document.body.appendChild(e);
  setTimeout(() => e.remove(), 2600);
}
const sord = (r) => (r.st === 'dq' ? 2 : r.st ? 1 : 0);
const cmpS = (a, b) => sord(a) - sord(b) || cmp(a, b);
const stLabel = (s) => (s === 'dq' ? L('失格', 'DQ') : s ? L('棄権', 'Ret.') : '');
const stBadge = (s) => (s ? ` <small class="bad">(${stLabel(s)})</small>` : '');
function autoRes(p, a, b) {
  const c = C(),
    pl = c.pools[p],
    sa = c.pst[pl[a - 1]] || '',
    sb = c.pst[pl[b - 1]] || '';
  if (sa === 'dq' || sb === 'dq') return { t: 'void' };
  if (!sa && !sb) return null;
  if (sa && sb) return { t: 'skip' };
  const ab = sa || sb;
  if (ab === 'abs') return { t: 'skip' };
  const w = sa ? 1 : 0;
  return { t: 'ff', w, x: w === 0 ? c.fsc : 0, y: w === 1 ? c.fsc : 0 };
}
