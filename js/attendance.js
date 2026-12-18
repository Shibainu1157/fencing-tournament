function attendanceState(p) {
  return p.ab ? 'absent' : p.attendance === 'present' ? 'present' : 'pending';
}
function rosterPlayers(c, onlyPresent = false) {
  return c.roster
    .filter((p) => p.name.trim() && !p.ab && (!onlyPresent || attendanceState(p) === 'present'))
    .map((p) =>
      c.kind === 'team'
        ? {
            name: p.name.trim(),
            club: (p.club || '').trim(),
            m: [0, 1, 2, 3].map((k) => String((p.m || [])[k] || '').trim()),
          }
        : { name: p.name.trim(), club: (p.club || '').trim() },
    );
}
function attendanceLabel(v) {
  return v === 'present'
    ? L('受付済み', 'Checked in')
    : v === 'absent'
      ? L('欠場', 'Absent')
      : L('未受付', 'Not checked in');
}
function attendanceCounts() {
  const n = { pending: 0, present: 0, absent: 0 };
  C().roster.forEach((p) => {
    if (p.name.trim()) n[attendanceState(p)]++;
  });
  return n;
}
function attendanceSummary() {
  const n = attendanceCounts(),
    metric = (label, value, cls = '') =>
      `<span class="pg ${cls}"><span class="metric-label">${label}</span><strong>${value}</strong></span>`;
  return (
    metric(L('登録', 'Registered'), n.pending + n.present + n.absent) +
    metric(attendanceLabel('present'), n.present, 'ok') +
    metric(attendanceLabel('pending'), n.pending, 'pending') +
    metric(attendanceLabel('absent'), n.absent, 'absent')
  );
}
function attendanceRows(q = '', f = 'all') {
  q = q.trim().toLocaleLowerCase();
  const rows = C()
    .roster.map((p, i) => ({ p, i }))
    .filter(
      ({ p }) =>
        p.name.trim() &&
        (f === 'all' || attendanceState(p) === f) &&
        [p.name, p.club, ...(p.m || [])].join(' ').toLocaleLowerCase().includes(q),
    );
  return rows.length
    ? `<table class="tbl"><thead><tr><th>#</th><th class="l">${L('名前・所属', 'Name / club')}</th><th>${L('受付状況', 'Check-in status')}</th></tr></thead><tbody>${rows.map(({ p, i }) => `<tr><td>${i + 1}</td><td class="l"><b>${esc(p.name)}</b><br><small>${esc(p.club || '')}</small></td><td><select aria-label="${esc(p.name)} ${L('受付状況', 'Check-in status')}" data-attendance="${i}" ${dk() ? 'disabled' : ''} onchange="setAttendance(${i},this.value)">${['pending', 'present', 'absent'].map((v) => `<option value="${v}" ${attendanceState(p) === v ? 'selected' : ''}>${attendanceLabel(v)}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table>`
    : `<p class="mut">${L('対象の登録者がいません。', 'No matching entries.')}</p>`;
}
function attendanceHTML() {
  return `<section class="noprint" id="attendance"><h2>${L('受付・出欠管理', 'Check-in & attendance')}</h2><button class="btn" ${dk() || hasRecords(C()) ? 'disabled' : ''} onclick="allPresent()">${rt('全員参加', 'Check in all', '全員報到', 'Pointer tout le monde', 'Registrar a todos')}</button> <button class="btn s" onclick="printReport(9)">${L('印刷', 'Print')}</button> <button class="btn s" onclick="printReport(0)">${TABS()[0]} · ${L('印刷', 'Print')}</button><p class="mut">${L('事前に下の名簿へ選手・チームを登録し、当日はここで受付状況を変更します。受付確定で受付済みの参加者だけを試合名簿に反映します。', 'Register entrants below in advance. On event day, update their check-in status here. Finalizing check-in applies only checked-in entrants to the competition roster.')}</p><div class="attendance-summary" id="attendanceSummary">${attendanceSummary()}</div><div class="row"><input id="attendanceSearch" aria-label="${L('選手検索', 'Search entrants')}" placeholder="${L('名前・所属で検索', 'Search name or club')}" oninput="paintAttendance()"><select id="attendanceFilter" aria-label="${L('受付状況で絞り込み', 'Filter status')}" onchange="paintAttendance()"><option value="all">${L('全員', 'All')}</option>${['pending', 'present', 'absent'].map((v) => `<option value="${v}">${attendanceLabel(v)}</option>`).join('')}</select></div><div class="tw attendance-list" id="attendanceRows">${attendanceRows()}</div><div class="row"><button class="btn" ${dk() ? 'disabled' : ''} onclick="finalizeAttendance()">${L('受付を確定して参加名簿に反映', 'Finalize check-in & apply roster')}</button></div><small>${L('未受付のまま確定するときは確認画面を表示します。既に試合データがある場合は、参加者を変更する受付確定を禁止します。', 'Unchecked entrants require confirmation. Check-in cannot change the competition roster after pools or scores exist.')}</small></section>`;
}
function paintAttendance() {
  const e = $('#attendanceRows');
  if (!e) return;
  e.innerHTML = attendanceRows($('#attendanceSearch').value, $('#attendanceFilter').value);
  $('#attendanceSummary').innerHTML = attendanceSummary();
}
function setAttendance(i, v) {
  if (dk() || !['pending', 'present', 'absent'].includes(v)) return;
  const p = C().roster[i];
  if (!p || attendanceState(p) === v) return;
  p.attendance = v;
  p.ab = v === 'absent';
  p.checkAt = Date.now();
  const r = document.querySelector('[data-id="n' + i + '"]')?.closest('.pr');
  if (r) {
    r.classList.toggle('ab', p.ab);
    const b = r.querySelector('.abb');
    if (b) {
      b.classList.toggle('on', p.ab);
      b.setAttribute('aria-pressed', String(p.ab));
    }
  }
  save();
  paintAttendance();
  showIssues();
  const e = $('#rm');
  if (e)
    e.textContent = L(
      '受付状況を保存しました。必要に応じて参加名簿に反映してください。',
      'Check-in saved. Apply the competition roster when ready.',
    );
}
async function finalizeAttendance() {
  const c = C();
  if (dk()) {
    toast(LOCKMSG());
    return;
  }
  const n = attendanceCounts(),
    pl = rosterPlayers(c, true);
  if (pl.length < 2) {
    toast(
      L('受付済みの参加者が2人（チーム）以上必要です。', 'At least two checked-in entrants are required.'),
    );
    return;
  }
  if (!checkRoster(activeRows(c, true))) return;
  if (
    (JSON.stringify(pl) !== JSON.stringify(c.players) ||
      JSON.stringify(activeRows(c, true).map((p) => p.rid)) !== JSON.stringify(c.appliedIds)) &&
    hasRecords(c)
  ) {
    toast(
      L(
        '既に試合データがあります。受付確定で参加名簿を変更することはできません。',
        'Competition data already exists; check-in cannot change the roster.',
      ),
    );
    return;
  }
  if (
    !confirm(
      n.pending
        ? L(
            `受付済み ${n.present}、欠場 ${n.absent}、未受付 ${n.pending}。未受付を欠場にして参加名簿に反映しますか？`,
            `Checked in: ${n.present}; absent: ${n.absent}; unchecked: ${n.pending}. Mark unchecked entries absent and apply?`,
          )
        : L(
            `受付済み ${n.present} 件を参加名簿に反映しますか？`,
            `Apply ${n.present} checked-in entries to the competition roster?`,
          ),
    )
  )
    return;
  c.roster.forEach((p) => {
    if (p.name.trim() && attendanceState(p) === 'pending') {
      p.ab = true;
      p.attendance = 'absent';
      p.checkAt = Date.now();
    }
  });
  if (!(await applyR(true))) return;
  c.attendanceFinalized = true;
  render();
  toast(L('受付を確定しました。', 'Check-in finalized.'));
}
/* ---------- append-only local score change history ---------- */
