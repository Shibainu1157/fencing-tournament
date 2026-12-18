const PoolGrid = (() => {
  const words = {
    pool: 'プール|Pool|分組|Poule|Grupo',
    name: '選手・チーム|Entrant|參賽者|Participant|Participante',
    club: '学校名・クラブ名|School / Club|學校／俱樂部|École / Club|Escuela / Club',
    rank: '組内順位|Pool rank|組內排名|Rang de poule|Puesto en el grupo',
    strip: 'ピスト|Strip|劍道|Piste|Pista',
    time: '開始|Start|開始|Début|Inicio',
    ref: '審判員|Referee|裁判|Arbitre|Árbitro',
    idle: '未開始|Not started|未開始|À venir|Sin comenzar',
    live: '試合中|In progress|進行中|En cours|En curso',
    pending: '確定待ち|Awaiting confirmation|待確認|À valider|Por confirmar',
    fixed: '確定|Finalized|已確認|Validée|Confirmado',
    advance: '予選通過|Advanced|晉級|Qualifié|Clasificado',
    drop: '予選敗退|Eliminated|淘汰|Éliminé|Eliminado',
    possible: '通過見込み|Possible advance|有望晉級|Qualification probable|Posible clasificación',
    risk: '敗退の可能性|Possible elimination|可能淘汰|Élimination possible|Posible eliminación',
    bubble: '通過境界|On the bubble|晉級邊緣|À la limite|En el límite',
    dq: '失格|DQ|取消資格|Disqualifié|Descalificado',
    wd: '棄権|Withdrawn|退賽|Abandon|Retirado',
    abs: '不参加|Absent|缺席|Absent|Ausente',
    V: '勝利数|Victories|勝場|Victoires|Victorias',
    'V/M': '勝率|Victory ratio|勝率|Taux de victoires|Proporción de victorias',
    TS: '総得点|Touches scored|總得分|Touches données|Tocados dados',
    TR: '総失点|Touches received|總失分|Touches reçues|Tocados recibidos',
    Ind: '得失点差|Indicator|得失分差|Indice|Índice',
    win: '勝利|Win|勝|Victoire|Victoria',
    loss: '敗北|Loss|負|Défaite|Derrota',
    skip: '対象外|Excluded|不計|Hors classement|Excluido',
    tie: '勝者未選択|Winner pending|待選勝方|Vainqueur à désigner|Ganador pendiente',
    wait: '未試合|Not fenced|未賽|À disputer|Pendiente',
    grid: '総当たり表|Pool grid|對戰表|Grille|Cuadro de grupo',
    order: '試合順|Bout order|比賽順序|Ordre des matchs|Orden de asaltos',
    stand: '順位表|Standings|排名|Classement|Clasificación',
    search:
      '選手名・学校名・クラブ名で検索|Search by name, school or club|搜尋姓名、學校或俱樂部|Nom, école ou club|Nombre, escuela o club',
    none: '該当なし|No matches|沒有結果|Aucun résultat|Sin resultados',
    print: '印刷|Print|列印|Imprimer|Imprimir',
    all: '全プール印刷|Print all pools|列印全部分組|Imprimer toutes les poules|Imprimir todos los grupos',
    hint: '選手名で対戦詳細を表示|Select a name for bout details|點選姓名查看對戰詳情|Sélectionnez un nom pour voir ses matchs|Selecciona un nombre para ver sus asaltos',
    edit: '得点マスで入力・修正|Select a score to edit|點選比分以編輯|Sélectionnez un score pour le modifier|Selecciona un marcador para editarlo',
    close: '閉じる|Close|關閉|Fermer|Cerrar',
    prev: '前のプール|Previous pool|上一組|Poule précédente|Grupo anterior',
    next: '次のプール|Next pool|下一組|Poule suivante|Grupo siguiente',
    scroll:
      '横にスクロールで全列を表示|Scroll sideways for more columns|左右滑動查看全部欄位|Faites défiler horizontalement|Desliza para ver más columnas',
  };
  const tr = (k, l) =>
    !Object.hasOwn(words, k)
      ? ''
      : words[k]?.split('|')[['ja', 'en', 'zh-TW', 'fr', 'es'].indexOf(l)] || words[k]?.split('|')[1] || '';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (x) => '&#' + x.charCodeAt(0) + ';');
  const norm = (s) => String(s).normalize('NFKC').toLowerCase().replace(/\s/g, '');
  function match(r, q) {
    return norm(r.name + ' ' + r.club).includes(norm(q));
  }
  function table(g, l, mode = 'grid', edit = false, q = '') {
    const t = (k) => tr(k, l),
      stand = mode === 'stand',
      order = mode === 'order',
      p = g.p,
      rows = g.rows;
    const meta = ['strip', 'time', 'ref']
      .filter((k) => g[k])
      .map((k) => t(k) + ' ' + esc(g[k]))
      .join(' · ');
    const keys = ['V', 'V/M', 'TS', 'TR', 'Ind', 'rank'];
    const stats = keys
      .map(
        (k) =>
          '<th><button type="button" data-help="' +
          k +
          '" title="' +
          t(k) +
          '">' +
          (k === 'rank' ? '#' : k) +
          '</button></th>',
      )
      .join('');
    const names = (i) =>
      '<button type="button" class="' +
      (q && match(rows[i], q) ? 'pg-hit' : '') +
      '" data-person="' +
      i +
      '">' +
      esc(rows[i].name) +
      '<small>' +
      esc(rows[i].club) +
      '</small></button>';
    const cells = rows.map(() => []);
    const result = (v, w, s) =>
      s === 'x' ? '×' : s === '?' ? '?' : w < 0 ? '—' : (w ? 'V' : 'D') + v + (s === 'f' ? '*' : '');
    const bouts = g.bouts.map(([a, b, x, y, w, s], idx) => {
      const cell = (i, j, v, side) => {
        const ok = w < 0 ? -1 : +(w === side),
          label = result(v, ok, s),
          color = ok < 0 ? (s === 'x' ? 'out' : 'empty') : ok ? 'won' : 'lost';
        const desc = t(s === 'x' ? 'skip' : s === '?' ? 'tie' : ok < 0 ? 'wait' : ok ? 'win' : 'loss');
        const btn = edit && s !== 'x' && s !== 'f';
        cells[i][j] =
          '<td data-col="' +
          j +
          '" class="' +
          color +
          '" title="' +
          desc +
          '">' +
          (btn
            ? '<button type="button" data-bout="' +
              idx +
              '" aria-label="' +
              esc(rows[i].name + ' / ' + rows[j].name) +
              ' ' +
              label +
              '">' +
              label +
              '</button>'
            : label) +
          '</td>';
      };
      cell(a, b, x, 0);
      cell(b, a, y, 1);
      if (!order) return '';
      return (
        '<tr><td>' +
        (idx + 1) +
        '</td><td>' +
        names(a) +
        '</td><td>' +
        result(x, w < 0 ? -1 : +(w === 0), s) +
        ' : ' +
        result(y, w < 0 ? -1 : +(w === 1), s) +
        '</td><td>' +
        names(b) +
        '</td></tr>'
      );
    });
    const ids = rows.map((_, i) => i);
    if (stand) ids.sort((a, b) => (rows[a].rank || 99999) - (rows[b].rank || 99999));
    const body = order
      ? ''
      : ids
          .map((i) => {
            const r = rows[i],
              diff = r.ts - r.tr;
            return (
              '<tr data-row="' +
              i +
              '" class="' +
              (q && match(r, q) ? 'found' : '') +
              '"><th scope="row">' +
              names(i) +
              (r.st ? '<small>' + t(r.st) + '</small>' : '') +
              '</th><td class="pg-no">' +
              (i + 1) +
              '</td>' +
              (stand
                ? ''
                : rows
                    .map((_, j) => (i === j ? '<td class="self"></td>' : cells[i][j] || '<td>—</td>'))
                    .join('')) +
              [
                r.v,
                r.m ? (r.v / r.m).toFixed(2) : '—',
                r.ts,
                r.tr,
                (diff > 0 ? '+' : '') + diff,
                r.rank || '—',
              ]
                .map((v) => '<td>' + esc(v) + '</td>')
                .join('') +
              '</tr>'
            );
          })
          .join('');
    const head = order
      ? '<th>#</th><th>' + t('name') + '</th><th>V / D</th><th>' + t('name') + '</th>'
      : '<th>' +
        t('name') +
        '<small>' +
        t('club') +
        '</small></th><th>№</th>' +
        (stand ? '' : rows.map((_, j) => '<th data-col="' + j + '">' + (j + 1) + '</th>').join('')) +
        stats;
    return `<div class="pg-card" data-pool="${p}" data-lang="${l}">
 <div class="pg-title"><strong>${t('pool')} #${p + 1}</strong><span class="pg-state pg-${g.state}">${t(g.state)} · ${g.done}/${g.bouts.length}</span></div>
 <div class="pg-meta">${meta}</div>
 <div class="pg-info">${t('hint')}${edit && !stand ? ' · ' + t('edit') : ''}</div>
 <div class="pg-scroll" tabindex="0"><table class="pg-table ${order ? 'pg-list' : ''}"><thead><tr>${head}</tr></thead><tbody>${order ? bouts.join('') : body}</tbody></table></div>
 <div class="pg-key">V · ${t('win')}　D · ${t('loss')}　— ${t('wait')}　? ${t('tie')}　× ${t('skip')}${g.bouts.some((b) => b[5] === 'f') ? '　* ' + t('wd') : ''}　# ${t('rank')}</div>
 <div class="pg-info pg-pan">${t('scroll')} ↔</div><div class="pg-detail" aria-live="polite"></div></div>`;
  }
  function bind(root, get, edit) {
    root.addEventListener('click', (e) => {
      const card = e.target.closest('.pg-card'),
        btn = e.target.closest('button');
      if (!card || !btn) return;
      const p = +card.dataset.pool,
        d = btn.dataset,
        l = card.dataset.lang,
        box = card.querySelector('.pg-detail');
      if (d.bout != null && edit) {
        const i = btn.closest('tr').dataset.row,
          j = btn.closest('td').dataset.col;
        card
          .querySelectorAll('[data-col],[data-row]')
          .forEach((el) => el.classList.toggle('pg-mark', el.dataset.col === j || el.dataset.row === i));
        edit(p, +d.bout, card);
        return;
      }
      if (d.help) {
        box.textContent = btn.textContent + ' · ' + tr(d.help, l);
        box.scrollIntoView({ block: 'nearest' });
        return;
      }
      if (d.person == null && d.dismiss == null) return;
      const i = Number(d.person);
      card
        .querySelectorAll('[data-col],[data-row]')
        .forEach((el) => el.classList.toggle('pg-mark', +el.dataset.col === i || +el.dataset.row === i));
      box.innerHTML = Number.isInteger(i) ? poolPersonDetail(get(p), i, l, { tr, esc }) : '';
      if (box.innerHTML) box.scrollIntoView({ block: 'nearest' });
    });
  }
  function viewer(root, groups, l, search) {
    // Public snapshots are untrusted. Only render well-formed statistics and indices.
    if (
      !Array.isArray(groups) ||
      !groups.every(
        (g, p) =>
          g &&
          g.p === p &&
          ['fixed', 'pending', 'idle', 'live'].includes(g.state) &&
          Number.isInteger(g.done) &&
          Array.isArray(g.rows) &&
          g.rows.every(
            (r) =>
              r && [r.v, r.m, r.ts, r.tr].every(Number.isInteger) && (!r.rank || Number.isInteger(r.rank)),
          ) &&
          Array.isArray(g.bouts) &&
          g.bouts.every(
            (v) =>
              Array.isArray(v) &&
              v.length === 6 &&
              v.slice(0, 2).every((i) => Number.isInteger(i) && i >= 0 && i < g.rows.length) &&
              v.slice(2, 4).every((x) => x === null || Number.isInteger(x)) &&
              [-1, 0, 1].includes(v[4]),
          ),
      )
    ) {
      root.textContent = tr('none', l);
      return () => {};
    }

    const t = (k) => tr(k, l);
    let p = 0,
      mode = 'grid';
    root.innerHTML =
      '<div class="pg-controls"><button type="button" aria-label="' +
      t('prev') +
      '">‹</button><select aria-label="' +
      t('pool') +
      '"></select><button type="button" aria-label="' +
      t('next') +
      '">›</button>' +
      ['grid', 'order', 'stand', 'print'].map((k) => '<button type="button">' + t(k) + '</button>').join('') +
      '</div><div class="pg-view"></div>';
    const [prev, next, ...tabs] = root.querySelectorAll('button'),
      sel = root.querySelector('select'),
      view = root.lastElementChild;
    function draw(reset = false) {
      const q = search.value.trim(),
        ids = groups.map((g, i) => i).filter((i) => groups[i].rows.some((r) => match(r, q)));
      if (reset || !ids.includes(p)) p = ids[0];
      sel.replaceChildren(...ids.map((i) => new Option(t('pool') + ' ' + (i + 1), i)));
      sel.value = p;
      prev.disabled = sel.selectedIndex <= 0;
      next.disabled = sel.selectedIndex >= ids.length - 1 || !ids.length;
      tabs
        .slice(0, 3)
        .forEach((b, i) => b.setAttribute('aria-pressed', mode === ['grid', 'order', 'stand'][i]));
      view.innerHTML = ids.length ? table(groups[p], l, mode, false, q) : t('none');
    }
    sel.onchange = () => {
      p = +sel.value;
      draw();
    };
    prev.onclick = () => {
      sel.selectedIndex--;
      sel.onchange();
    };
    next.onclick = () => {
      sel.selectedIndex++;
      sel.onchange();
    };
    tabs.forEach(
      (b, i) =>
        (b.onclick = () => {
          if (i === 3) return window.print();
          mode = ['grid', 'order', 'stand'][i];
          draw();
        }),
    );
    bind(view, (i) => groups[i]);
    draw();
    return () => draw(true);
  }
  return { table, viewer, bind, tr, match, esc };
})();
