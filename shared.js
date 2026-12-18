const Results = (() => {
  const languages = ['ja', 'en', 'zh-TW', 'fr', 'es'];
  const words = [
    '参加者|Entries|參賽者|Participants|Participantes',
    'プール|Pools|分組|Poules|Grupos',
    '予選順位|Pool standings|分組排名|Classement des poules|Clasificación de grupos',
    'トーナメント|Bracket|淘汰賽|Tableau|Cuadro',
    '最終順位|Results|最終排名|Résultats|Resultados',
    '選手・チーム|Entrant|參賽者|Participant|Participante',
    '所属|Club|單位|Club|Club',
    'ピスト|Strip|劍道|Piste|Pista',
    '得点|Score|比分|Score|Marcador',
    '勝者|Winner|勝方|Vainqueur|Ganador',
    '順位|Rank|排名|Rang|Puesto',
    '状態|Status|狀態|Statut|Estado',
    '検索|Search|搜尋|Rechercher|Buscar',
    '公開日時|Published|發布時間|Publication|Publicado',
    '最新結果を確認|Check for updates|檢查更新|Actualiser|Actualizar',
    '公開停止中または期限切れ|Unavailable or expired|暫停或已過期|Indisponible ou expiré|No disponible o caducado',
    '取得失敗・公開時刻をご確認ください|Refresh failed · check timestamp|更新失敗|Échec de mise à jour|Error de actualización',
    '公開期限|Expires|到期|Expiration|Caduca',
    '大会終了|Finished|結束|Terminé|Finalizado',
    '試合|Bouts|比賽|Matchs|Asaltos',
    '暫定|Provisional|暫定|Provisoire|Provisional',
    '再試行まで|Retry in|重試|Réessayer dans|Reintentar en',
  ];
  const text = (i, lang) => words[i].split('|')[languages.indexOf(lang)] || words[i].split('|')[1];
  const random = (n = 32) =>
    Array.from(crypto.getRandomValues(new Uint8Array(n)), (v) => v.toString(16).padStart(2, '0')).join('');
  async function hash(s) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return Array.from(new Uint8Array(b), (v) => v.toString(16).padStart(2, '0')).join('');
  }
  async function crypt(s, key, encode) {
    const raw = Uint8Array.from(key.match(/../g), (x) => parseInt(x, 16));
    const aes = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
    if (encode) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const bytes = new Uint8Array(
        await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, new TextEncoder().encode(s)),
      );
      let str = String.fromCharCode(...iv);
      for (let i = 0; i < bytes.length; i += 8192) str += String.fromCharCode(...bytes.slice(i, i + 8192));
      return btoa(str);
    }
    const bytes = Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
    return new TextDecoder().decode(
      await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, aes, bytes.slice(12)),
    );
  }
  function render(root, data, lang) {
    const tr = (i) => text(i, lang);
    root.replaceChildren();
    function add(parent, tag, label = '') {
      const el = document.createElement(tag);
      el.textContent = label;
      parent.append(el);
      return el;
    }
    add(root, 'h2', data.title);
    const category = add(root, 'select');
    data.categories.forEach((c, i) => category.add(new Option(c.name, i)));
    const search = add(root, 'input');
    search.placeholder = tr(12);
    const summary = add(root, 'p'),
      tabs = add(root, 'div'),
      box = add(root, 'div');
    box.className = 'ft-scroll';
    const columns = [
      [5, 6, 1],
      [1, 7, 5, 8, 5, 9],
      [10, 5, 11, 'V/M', '%', 'TS', 'TR', '±'],
      [19, 7, 5, 8, 5, 9],
      [10, 5, 6],
    ];
    let active = 0,
      filterGrid = null;
    function draw() {
      const c = data.categories[category.selectedIndex];
      summary.textContent = c.progress;
      tabs.replaceChildren();
      c.tables.forEach((rows, i) => {
        if (!rows.length && !(i === 1 && c.groups?.length)) return;
        const button = add(tabs, 'button', tr(i) + (i === 4 && !c.locked ? ' · ' + tr(20) : ''));
        button.className = 'btn sm' + (active === i ? '' : ' s');
        button.setAttribute('aria-pressed', active === i);
        button.onclick = () => {
          active = i;
          draw();
        };
      });
      box.replaceChildren();
      filterGrid = null;
      box.className = 'ft-scroll';
      search.placeholder = tr(12);
      if (active === 1 && c.groups?.length) {
        search.placeholder = PoolGrid.tr('search', lang);
        box.className = 'pg-public';
        filterGrid = PoolGrid.viewer(box, c.groups, lang, search);
        const printedCategory = document.createElement("h3"); printedCategory.className="pg-print-category"; printedCategory.textContent=c.name; box.prepend(printedCategory);
        return;
      }
      const table = add(box, 'table');
      const head = add(table, 'tr');
      for (const name of columns[active]) add(head, 'th', typeof name === 'number' ? tr(name) : name);
      const q = search.value.trim().toLocaleLowerCase();
      for (const row of c.tables[active]) {
        if (!row.join(' ').toLocaleLowerCase().includes(q)) continue;
        const line = add(table, 'tr');
        for (const value of row) add(line, 'td', value);
      }
    }
    category.onchange = () => {
      active = 0;
      draw();
    };
    search.oninput = () => (filterGrid ? filterGrid() : draw());
    draw();
  }
  return { random, hash, crypt, render, text, languages };
})();
