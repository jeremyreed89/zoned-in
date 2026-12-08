import { initDB, isDemo } from './db.js';
import { $, $$, esc, vals, entries, pct, roomCode, toast, qrSVG, download, csv, SHAPES, LETTERS } from './util.js';
import { HOST_PIN, SITE_TITLE, SITE_SUBTITLE } from './config.js';
import { getSet, getScenario, getCase, leaderboard, quickTotals, caseTotals, testScore, TEST_TOTAL } from './common.js';
import { QUICK_SETS } from './content/quickchecks.js';
import { SCENARIOS } from './content/scenarios.js';
import { CASES, DECISIONS, CASE_POINTS } from './content/cases.js';
import { TEST_QUESTIONS } from './content/tests.js';
import { mountMap } from './map.js';

let db, R = null, room = {}, autoGuard = '', resultsTab = 'board', showNotes = false;
const app = $('#app');
const LS = 'zonedin-host-room';
const joinBase = () => location.href.replace(/host\.html.*$/, '').replace(/[?#].*$/, '');
const joinURL = () => `${joinBase()}?room=${R}`;
const st = () => room.state || { mode: 'lobby' };
const players = () => entries(room.players).map(([k, p]) => ({ key: k, ...p })).sort((a, b) => a.name.localeCompare(b.name));
const setState = (s) => db.set(`rooms/${R}/state`, s);

boot();

async function boot() {
  document.title = `${SITE_TITLE} · Presenter`;
  db = await initDB();
  if (isDemo()) {
    document.body.insertAdjacentHTML('afterbegin', `<div class="demo-bar">DEMO MODE: open <a href="${joinBase()}" target="_blank">the cadet page</a> in other tabs to test. <button id="resetDemo">Reset demo data</button></div>`);
    $('#resetDemo').onclick = () => { if (confirm('Erase all demo rooms and answers?')) { db.reset(); localStorage.removeItem(LS); location.reload(); } };
  }
  if (sessionStorage.getItem('zonedin-host') === 'ok') return pickRoom();
  app.innerHTML = `<div class="join"><div class="brand-big">${esc(SITE_TITLE)}</div><div class="muted">Presenter</div>
    <form class="card" id="pinForm"><label>Presenter PIN<input id="pin" type="password" inputmode="numeric" autofocus></label><button class="btn primary big">Continue</button></form></div>`;
  $('#pinForm').onsubmit = (e) => {
    e.preventDefault();
    if ($('#pin').value === HOST_PIN) { sessionStorage.setItem('zonedin-host', 'ok'); pickRoom(); }
    else toast('Wrong PIN');
  };
}

async function pickRoom() {
  const last = localStorage.getItem(LS);
  const lastMeta = last ? await db.get(`rooms/${last}/meta`) : null;
  app.innerHTML = `<div class="join wide"><div class="brand-big">${esc(SITE_TITLE)}</div><div class="muted">${esc(SITE_SUBTITLE)}</div>
    ${lastMeta ? `<div class="card"><h3>Resume ${esc(last)}</h3><p class="muted">${esc(lastMeta.label || '')}</p><button class="btn primary big" id="resume">Resume room ${esc(last)}</button></div>` : ''}
    <form class="card" id="newForm"><h3>Start a new class room</h3>
      <label>Class label<input id="label" placeholder="Code Academy, Session 1" maxlength="60"></label>
      <button class="btn ${lastMeta ? '' : 'primary'} big">Create room</button>
      <p class="muted small">Use the same room for both sessions so pre/post scores line up.</p></form>
    <form class="card" id="codeForm"><h3>Open a room by code</h3><label>Room code<input id="code" maxlength="4"></label><button class="btn big">Open</button></form></div>`;
  $('#resume') && ($('#resume').onclick = () => openRoom(last));
  $('#newForm').onsubmit = async (e) => {
    e.preventDefault();
    let code; do { code = roomCode(); } while (await db.get(`rooms/${code}/meta`));
    await db.set(`rooms/${code}`, { meta: { label: $('#label').value.trim(), created: db.now() }, state: { mode: 'lobby' } });
    openRoom(code);
  };
  $('#codeForm').onsubmit = async (e) => {
    e.preventDefault();
    const c = $('#code').value.trim().toUpperCase();
    if (await db.get(`rooms/${c}/meta`)) openRoom(c); else toast('Room not found');
  };
}

function openRoom(code) {
  R = code;
  localStorage.setItem(LS, code);
  app.innerHTML = `
    <header class="hbar">
      <span class="brand">${esc(SITE_TITLE)}</span>
      <span class="join-mini">Join at <b>${esc(joinBase().replace(/^https?:\/\//, ''))}</b> · Room <b class="code">${esc(R)}</b></span>
      <span class="pcount" id="pcount"></span>
      <span class="qr-mini" id="qrMini" title="Show join screen"></span>
    </header>
    <main id="stage" class="stage"></main>
    <nav class="controls" id="controls">
      <button data-go="lobby">Join screen</button>
      <button data-go="quick">Quick Check</button>
      <button data-go="scenario">Scenario</button>
      <button data-go="case">Case Challenge</button>
      <button data-go="pre">Pre-Test</button>
      <button data-go="post">Post-Test</button>
      <button data-go="results">Results</button>
      <button data-go="players" class="sec">Cadets</button>
      <button data-go="map" class="sec">Map</button>
    </nav>`;
  const q = qrSVG(joinURL());
  $('#qrMini').innerHTML = q || '';
  $('#qrMini').onclick = () => setState({ mode: 'lobby' });
  $('#controls').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
  db.on(`rooms/${R}`, (v) => { room = v || {}; render(); });
  setInterval(tick, 250);
}

function go(where) {
  if (where === 'lobby') return setState({ mode: 'lobby' });
  if (where === 'quick') return picker('Pick a Quick Check', QUICK_SETS.map((s) => [s.id, `${s.bonus ? '★ ' : ''}${s.title} (${s.questions.length} questions)`]), startQuick);
  if (where === 'scenario') return picker('Pick a scenario', SCENARIOS.map((s) => [s.id, s.title]), startScenario);
  if (where === 'case') return setState({ mode: 'case' });
  if (where === 'pre' || where === 'post') return setState({ mode: 'test', testId: where });
  if (where === 'results') return setState({ mode: 'results' });
  if (where === 'players') return playersModal();
  if (where === 'map') return mapModal();
}

function picker(title, items, fn) {
  modal(`<h3>${esc(title)}</h3><div class="pick-list">${items.map(([id, t]) => `<button class="btn big" data-id="${id}">${esc(t)}</button>`).join('')}</div>`);
  $('.pick-list').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) { closeModal(); fn(b.dataset.id); } });
}

const runId = () => Date.now().toString(36);
function startQuick(setId) {
  const id = runId();
  db.set(`rooms/${R}/quickRuns/${id}`, { setId, at: db.now() });
  setState({ mode: 'quick', setId, runId: id, qIndex: 0, phase: 'question', qStart: db.now() });
}
function startScenario(id) {
  const sc = getScenario(id);
  setState({ mode: 'scenario', scenarioId: id, runId: runId(), nodeId: sc.start, phase: 'vote', path: [sc.start] });
}

// ---------------- Render ----------------
function render() {
  if (!R) return;
  const ps = players();
  $('#pcount').textContent = `${ps.length} cadet${ps.length === 1 ? '' : 's'}`;
  const s = st();
  $$('#controls [data-go]').forEach((b) => {
    const m = b.dataset.go;
    b.classList.toggle('active', m === s.mode || (s.mode === 'test' && m === s.testId) || (m === 'lobby' && s.mode === 'lobby'));
  });
  const stage = $('#stage');
  stage.className = `stage mode-${s.mode}`;
  ({ lobby: renderLobby, quick: renderQuick, scenario: renderScenario, case: renderCases, test: renderTest, results: renderResults }[s.mode] || renderLobby)(stage, s);
}

function renderLobby(stage) {
  const ps = players();
  stage.innerHTML = `
    <div class="lobby">
      <div class="lobby-qr">${qrSVG(joinURL()) || `<div class="noqr">QR unavailable</div>`}</div>
      <div class="lobby-info">
        <div class="muted">Scan the code, or go to</div>
        <div class="lobby-url">${esc(joinBase().replace(/^https?:\/\//, ''))}</div>
        <div class="muted">Room code</div>
        <div class="lobby-code">${esc(R)}</div>
        <div class="lobby-names">${ps.map((p) => `<span class="chip">${esc(p.name)}</span>`).join('') || '<span class="muted">Waiting for cadets…</span>'}</div>
      </div>
    </div>`;
}

// ----- Quick Check -----
function quickAnswers(s) { return (room.quick?.[s.runId]?.[s.qIndex]) || {}; }

function renderQuick(stage, s) {
  const set = getSet(s.setId), q = set.questions[s.qIndex];
  const ans = quickAnswers(s), n = Object.keys(ans).length, np = players().length;
  const last = s.qIndex >= set.questions.length - 1;
  if (s.phase === 'question' || s.phase === 'reveal') {
    const counts = q.choices.map((_, i) => vals(ans).filter((a) => a.choice === i).length);
    const max = Math.max(1, ...counts);
    const reveal = s.phase === 'reveal';
    stage.innerHTML = `
      <div class="q-top"><span>${esc(set.title)} · Question ${s.qIndex + 1} of ${set.questions.length}</span>
        ${reveal ? '' : `<span class="timer-big" id="tmr"></span>`}<span>${n}/${np} answered</span></div>
      <h1 class="q-big">${esc(q.q)}</h1>
      <div class="tiles host">${q.choices.map((c, i) => `
        <div class="tile t${i} ${reveal ? (i === q.answer ? 'right' : 'wrong') : ''}">
          <span class="shape">${SHAPES[i]}</span><span class="tile-text">${esc(c)}</span>
          ${reveal ? `<span class="tile-bar"><span style="height:${(100 * counts[i]) / max}%"></span></span><span class="tile-n">${counts[i]}</span>` : ''}
        </div>`).join('')}</div>
      ${reveal && q.explain ? `<div class="explain">${esc(q.explain)}</div>` : ''}
      <div class="stage-actions">
        ${reveal
          ? `<button class="btn" id="board">Leaderboard</button><button class="btn primary" id="next">${last ? 'Finish' : 'Next question'}</button>`
          : `<button class="btn" id="reveal">Reveal now</button>`}
      </div>`;
    $('#reveal') && ($('#reveal').onclick = () => setState({ ...s, phase: 'reveal' }));
    $('#board') && ($('#board').onclick = () => setState({ ...s, phase: last ? 'final' : 'board' }));
    $('#next') && ($('#next').onclick = () => nextQ(s, set));
    tick();
  } else {
    const board = leaderboard(room, { quickOnly: true }).slice(0, 8);
    stage.innerHTML = `
      <h1 class="center">${s.phase === 'final' ? `${esc(set.title)}: Final` : 'Leaderboard'}</h1>
      ${boardHTML(board, (r) => r.quick)}
      <div class="stage-actions">
        ${s.phase === 'final' ? `<button class="btn primary" id="done">Back to join screen</button>` : `<button class="btn primary" id="next">Next question</button>`}
      </div>`;
    $('#next') && ($('#next').onclick = () => nextQ(s, set));
    $('#done') && ($('#done').onclick = () => setState({ mode: 'lobby' }));
  }
}

function nextQ(s, set) {
  if (s.qIndex >= set.questions.length - 1) return setState({ ...s, phase: 'final' });
  setState({ ...s, qIndex: s.qIndex + 1, phase: 'question', qStart: db.now() });
}

function boardHTML(rows, val) {
  if (!rows.length) return '<p class="center muted">No cadets yet.</p>';
  return `<ol class="board">${rows.map((r, i) => `<li class="${i < 3 ? 'top' + (i + 1) : ''}"><span class="rk">${i + 1}</span><span class="nm">${esc(r.name)}</span><span class="sc">${val(r).toLocaleString()}</span></li>`).join('')}</ol>`;
}

function tick() {
  const s = st();
  if (s.mode !== 'quick' || s.phase !== 'question') return;
  const q = getSet(s.setId).questions[s.qIndex];
  const left = Math.max(0, q.time - (db.now() - s.qStart) / 1000);
  const el = $('#tmr'); if (el) el.textContent = Math.ceil(left);
  const n = Object.keys(quickAnswers(s)).length, np = players().length;
  const key = `${s.runId}-${s.qIndex}`;
  if ((left <= 0 || (np > 0 && n >= np)) && autoGuard !== key) {
    autoGuard = key;
    setTimeout(() => setState({ ...s, phase: 'reveal' }), left <= 0 ? 0 : 700);
  }
}

// ----- Scenario -----
function renderScenario(stage, s) {
  const sc = getScenario(s.scenarioId), node = sc.nodes[s.nodeId];
  const votes = room.scen?.[s.runId]?.[s.nodeId] || {};
  const nv = Object.keys(votes).length;
  if (node.end) {
    const v = { good: 'Strong outcome', ok: 'Mixed outcome', bad: 'Poor outcome' }[node.verdict];
    stage.innerHTML = `
      <div class="scen-title">${esc(sc.title)}</div>
      <div class="verdict big ${node.verdict}">${v}</div>
      <p class="scen-big">${esc(node.text)}</p>
      <div class="takeaway-big">${esc(node.takeaway)}</div>
      <div class="path">Path taken: ${(s.path || []).length} decisions</div>
      <div class="stage-actions"><button class="btn" id="restart">Run it again</button><button class="btn primary" id="done">Back to join screen</button></div>`;
    $('#restart').onclick = () => startScenario(sc.id);
    $('#done').onclick = () => setState({ mode: 'lobby' });
    return;
  }
  const counts = node.choices.map((_, i) => vals(votes).filter((v) => v === i).length);
  const tot = Math.max(1, nv), top = Math.max(...counts);
  const reveal = s.phase === 'reveal';
  stage.innerHTML = `
    <div class="scen-title">${esc(sc.title)} <span class="muted">· ${nv}/${players().length} voted</span></div>
    <p class="scen-big">${esc(node.text)}</p>
    <div class="scen-choices">${node.choices.map((c, i) => `
      <div class="sc-row ${reveal && counts[i] === top && top > 0 ? 'lead' : ''}">
        <div class="sc-label"><b>${LETTERS[i]}</b> ${esc(c.label)}</div>
        ${reveal ? `<div class="bar"><span style="width:${(100 * counts[i]) / tot}%"></span></div><div class="bar-n">${counts[i]}</div>` : ''}
        ${reveal ? `<button class="btn small choose" data-i="${i}">Go with ${LETTERS[i]}</button>` : ''}
      </div>`).join('')}</div>
    ${node.hostNote ? `<div class="host-note ${showNotes ? '' : 'collapsed'}"><button class="link" id="toggleNote">${showNotes ? 'Hide presenter note' : 'Presenter note'}</button>${showNotes ? `<p>${esc(node.hostNote)}</p>` : ''}</div>` : ''}
    <div class="stage-actions">${reveal ? '' : `<button class="btn primary" id="revealV">Reveal votes</button>`}</div>`;
  $('#toggleNote') && ($('#toggleNote').onclick = () => { showNotes = !showNotes; render(); });
  $('#revealV') && ($('#revealV').onclick = () => setState({ ...s, phase: 'reveal' }));
  $$('.choose').forEach((b) => b.onclick = () => {
    const next = node.choices[+b.dataset.i].next;
    setState({ ...s, nodeId: next, phase: 'vote', path: [...(s.path || []), next] });
  });
}

// ----- Case Challenge -----
function renderCases(stage) {
  const ps = players();
  const res = room.cases || {};
  const max = CASE_POINTS.findMax + CASE_POINTS.decision + CASE_POINTS.followup;
  const doneCount = ps.filter((p) => CASES.every((c) => res[c.id]?.[p.key])).length;
  stage.innerHTML = `
    <div class="case-top"><h1>Zoning Case Challenge</h1><span>${doneCount}/${ps.length} cadets finished all ${CASES.length} cases</span></div>
    <div class="case-summary">${CASES.map((c, i) => {
      const r = vals(res[c.id]); const dOk = r.filter((x) => x.decisionCorrect).length;
      return `<div class="cs"><div class="cs-n">Case ${i + 1}</div><div class="cs-t">${esc(c.title)}</div>
        <div class="cs-stat">${r.length} done · ${pct(dOk, r.length)}% right call</div>
        <button class="btn small" data-debrief="${c.id}">Debrief</button></div>`;
    }).join('')}</div>
    <div class="grid-scroll"><table class="grid"><thead><tr><th>Cadet</th>${CASES.map((c, i) => `<th>${i + 1}</th>`).join('')}<th>Total</th></tr></thead>
    <tbody>${ps.map((p) => {
      let t = 0;
      return `<tr><td>${esc(p.name)}</td>${CASES.map((c) => {
        const r = res[c.id]?.[p.key]; if (r) t += r.score;
        return `<td class="${r ? (r.decisionCorrect ? 'ok' : 'miss') : ''}">${r ? r.score : '·'}</td>`;
      }).join('')}<td><b>${t}</b></td></tr>`;
    }).join('')}</tbody></table></div>
    <p class="muted small">Each case is worth up to ${max}: find the property (${CASE_POINTS.findMax}), right determination (${CASE_POINTS.decision}), follow-up (${CASE_POINTS.followup}). Green = right call.</p>`;
  $$('[data-debrief]').forEach((b) => b.onclick = () => debrief(getCase(b.dataset.debrief)));
}

function debrief(c) {
  const r = vals(room.cases?.[c.id]);
  const counts = c.decision.choices.map((k) => r.filter((x) => x.decision === k).length);
  const tot = Math.max(1, r.length);
  modal(`<div class="tag">Case debrief</div><h2>${esc(c.title)} · ${esc(c.address)}</h2><p>${esc(c.complaint)}</p>
    <h3>How the class decided</h3>
    ${c.decision.choices.map((k, i) => `<div class="bar-row ${k === c.decision.answer ? 'mine' : ''}"><div class="bar-label">${k === c.decision.answer ? '✓ ' : ''}${esc(DECISIONS[k])}</div><div class="bar"><span style="width:${(100 * counts[i]) / tot}%"></span></div><div class="bar-n">${counts[i]}</div></div>`).join('')}
    <div class="explain">${esc(c.explainDecision)}</div>
    <h3>Follow-up: ${esc(c.followup.q)}</h3><p><b>${esc(c.followup.choices[c.followup.answer])}</b>. ${esc(c.followup.explain)}</p>
    <p class="muted small">${pct(r.filter((x) => x.followupCorrect).length, r.length)}% got the follow-up right.</p>`, 'wide');
}

// ----- Tests -----
function renderTest(stage, s) {
  const label = s.testId === 'pre' ? 'Pre-Test' : 'Post-Test';
  const sub = room.tests?.[s.testId] || {};
  const ps = players();
  const waiting = ps.filter((p) => !sub[p.key]);
  stage.innerHTML = `
    <h1 class="center">${label} in progress</h1>
    <div class="big-count">${Object.keys(sub).length}<span>/${ps.length}</span></div>
    <p class="center muted">submitted · ${TEST_QUESTIONS.length} questions</p>
    ${waiting.length ? `<div class="center"><div class="muted small">Still working</div><div class="lobby-names">${waiting.map((p) => `<span class="chip">${esc(p.name)}</span>`).join('')}</div></div>` : '<p class="center"><b>Everyone is in.</b></p>'}
    <div class="stage-actions"><button class="btn primary" id="close">Close ${label}</button></div>`;
  $('#close').onclick = () => setState({ mode: s.testId === 'post' ? 'results' : 'lobby' });
}

// ----- Results -----
function testStats() {
  const pre = room.tests?.pre || {}, post = room.tests?.post || {};
  const avg = (o) => { const v = vals(o); return v.length ? v.reduce((a, x) => a + x.score, 0) / v.length : null; };
  const perQ = (o) => TEST_QUESTIONS.map((q, i) => { const v = vals(o); return v.length ? pct(v.filter((x) => x.answers?.[i] === q.answer).length, v.length) : null; });
  const both = players().filter((p) => pre[p.key] && post[p.key]);
  const matchedPre = both.length ? both.reduce((a, p) => a + pre[p.key].score, 0) / both.length : null;
  const matchedPost = both.length ? both.reduce((a, p) => a + post[p.key].score, 0) / both.length : null;
  return { pre, post, preAvg: avg(pre), postAvg: avg(post), preQ: perQ(pre), postQ: perQ(post), both, matchedPre, matchedPost };
}

function renderResults(stage) {
  const tabs = [['board', 'Leaderboard'], ['growth', 'Pre vs Post'], ['report', 'Impact report']];
  stage.innerHTML = `
    <div class="tabs no-print">${tabs.map(([k, t]) => `<button class="${resultsTab === k ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('')}
      <button class="btn small" id="csv">Download CSV</button></div>
    <div id="rbody"></div>`;
  $$('[data-tab]').forEach((b) => b.onclick = () => { resultsTab = b.dataset.tab; render(); });
  $('#csv').onclick = exportCSV;
  const body = $('#rbody');
  const t = testStats();
  if (resultsTab === 'board') {
    body.innerHTML = `<h1 class="center">Academy Leaderboard</h1>${boardHTML(leaderboard(room).slice(0, 10), (r) => r.total)}`;
  } else if (resultsTab === 'growth') {
    const f = (x) => (x == null ? '–' : `${Math.round((100 * x) / TEST_TOTAL)}%`);
    body.innerHTML = `
      <div class="growth-head">
        <div class="gstat"><div class="muted">Pre-Test average</div><div class="gnum">${f(t.preAvg)}</div><div class="muted small">${Object.keys(t.pre).length} cadets</div></div>
        <div class="garrow">→</div>
        <div class="gstat"><div class="muted">Post-Test average</div><div class="gnum good">${f(t.postAvg)}</div><div class="muted small">${Object.keys(t.post).length} cadets</div></div>
      </div>
      <h3>By question</h3>
      <div class="qgrowth">${TEST_QUESTIONS.map((q, i) => `
        <div class="qg"><div class="qg-q">${i + 1}. ${esc(q.q)}</div>
          <div class="qg-bars"><div class="qg-bar pre"><span style="width:${t.preQ[i] ?? 0}%"></span><em>Pre ${t.preQ[i] ?? '–'}%</em></div>
          <div class="qg-bar post"><span style="width:${t.postQ[i] ?? 0}%"></span><em>Post ${t.postQ[i] ?? '–'}%</em></div></div></div>`).join('')}</div>`;
  } else {
    body.innerHTML = reportHTML(t);
    $('#print').onclick = () => window.print();
  }
}

function reportHTML(t) {
  const ps = players(), q = quickTotals(room), c = caseTotals(room);
  const pctOf = (x) => (x == null ? '–' : `${Math.round((100 * x) / TEST_TOTAL)}%`);
  const gain = t.matchedPre != null ? Math.round((100 * (t.matchedPost - t.matchedPre)) / TEST_TOTAL) : null;
  const caseRes = CASES.map((cs) => { const r = vals(room.cases?.[cs.id]); return { cs, n: r.length, right: pct(r.filter((x) => x.decisionCorrect).length, r.length) }; });
  const quickRight = (() => { let n = 0, ok = 0; for (const run of vals(room.quick)) for (const qq of vals(run)) for (const a of vals(qq)) { n++; if (a.correct) ok++; } return { n, ok }; })();
  return `
    <div class="report" id="report">
      <div class="report-head"><div><h1>Zoning Training Impact Report</h1><div class="muted">${esc(room.meta?.label || '')} · Room ${esc(R)} · ${new Date().toLocaleDateString()}</div></div>
      <button class="btn no-print" id="print">Print / Save PDF</button></div>
      <div class="kpis">
        <div class="kpi"><div class="kv">${ps.length}</div><div class="kl">Cadets trained</div></div>
        <div class="kpi"><div class="kv">${pctOf(t.matchedPre)}</div><div class="kl">Pre-Test average</div></div>
        <div class="kpi"><div class="kv ${gain == null ? '' : gain >= 0 ? 'good' : 'bad'}">${pctOf(t.matchedPost)}</div><div class="kl">Post-Test average</div></div>
        <div class="kpi"><div class="kv ${gain == null ? '' : gain >= 0 ? 'good' : 'bad'}">${gain == null ? '–' : (gain >= 0 ? '+' : '') + gain}</div><div class="kl">Gain (percentage points)</div></div>
      </div>
      <p class="muted small">Pre/post averages use the ${t.both.length} cadet${t.both.length === 1 ? '' : 's'} who completed both tests.</p>
      <h3>Engagement</h3>
      <p>${quickRight.n} Quick Check answers submitted during instruction (${pct(quickRight.ok, quickRight.n)}% correct). ${caseRes.reduce((a, x) => a + x.n, 0)} hands-on zoning cases completed on the interactive map.</p>
      <h3>Hands-on case performance</h3>
      <table class="rtable"><thead><tr><th>Case</th><th>Completed</th><th>Right determination</th></tr></thead>
      <tbody>${caseRes.map((x) => `<tr><td>${esc(x.cs.title)} (${esc(x.cs.address)})</td><td>${x.n}</td><td>${x.n ? x.right + '%' : '–'}</td></tr>`).join('')}</tbody></table>
      <h3>Cadet detail</h3>
      <table class="rtable"><thead><tr><th>Cadet</th><th>Pre</th><th>Post</th><th>Change</th><th>Quick Check pts</th><th>Case pts</th></tr></thead>
      <tbody>${ps.map((p) => { const a = t.pre[p.key]?.score, b = t.post[p.key]?.score; return `<tr><td>${esc(p.name)}</td><td>${a ?? '–'}</td><td>${b ?? '–'}</td><td>${a != null && b != null ? (b - a >= 0 ? '+' : '') + (b - a) : '–'}</td><td>${(q[p.key] || 0).toLocaleString()}</td><td>${c[p.key] || 0}</td></tr>`; }).join('')}</tbody></table>
    </div>`;
}

function exportCSV() {
  const ps = players(), q = quickTotals(room), c = caseTotals(room), t = testStats();
  const head = ['Cadet', 'Pre-Test', 'Post-Test', 'Change', 'Quick Check points', 'Case points', ...CASES.map((x) => `Case: ${x.title}`), ...CASES.map((x) => `Right call: ${x.title}`)];
  const rows = ps.map((p) => {
    const a = t.pre[p.key]?.score, b = t.post[p.key]?.score;
    return [p.name, a ?? '', b ?? '', a != null && b != null ? b - a : '', q[p.key] || 0, c[p.key] || 0,
      ...CASES.map((x) => room.cases?.[x.id]?.[p.key]?.score ?? ''),
      ...CASES.map((x) => { const r = room.cases?.[x.id]?.[p.key]; return r ? (r.decisionCorrect ? 'Yes' : 'No') : ''; })];
  });
  download(`zoned-in-${R}-${new Date().toISOString().slice(0, 10)}.csv`, csv([head, ...rows]));
}

// ----- Cadets & map -----
function playersModal() {
  const ps = players();
  modal(`<h3>Cadets (${ps.length})</h3><p class="muted small">Remove a duplicate or mistaken name. Their answers stay in the data.</p>
    <div class="plist">${ps.map((p) => `<div class="prow"><span>${esc(p.name)}</span><button class="btn small" data-rm="${p.key}">Remove</button></div>`).join('') || '<p class="muted">None yet.</p>'}</div>`);
  $$('[data-rm]').forEach((b) => b.onclick = async () => { if (confirm('Remove this cadet?')) { await db.remove(`rooms/${R}/players/${b.dataset.rm}`); closeModal(); } });
}

function mapModal() {
  modal(`<h3>Pecan Grove zoning map</h3><div id="hostMap"></div><div id="hostPick" class="muted">Tap a parcel to see its details.</div>`, 'wide');
  mountMap($('#hostMap'), { onTap: (p) => { $('#hostPick').innerHTML = `<b>${esc(p.address)}</b> · ${esc(p.district)}${p.overlay ? ' · ' + esc(p.overlay) : ''} · ${p.lotSqFt.toLocaleString()} sq ft · ${esc(p.use)}`; } });
}

function modal(html, cls = '') {
  closeModal();
  document.body.insertAdjacentHTML('beforeend', `<div class="modal-bg" id="modal"><div class="modal ${cls}"><button class="modal-x" aria-label="Close">×</button>${html}</div></div>`);
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' || e.target.classList.contains('modal-x')) closeModal(); });
}
function closeModal() { $('#modal')?.remove(); }
