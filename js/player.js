import { initDB, isDemo } from './db.js';
import { $, $$, esc, slug, vals, entries, toast, SHAPES, LETTERS, quickPoints } from './util.js';
import { SITE_TITLE, SITE_SUBTITLE } from './config.js';
import { getSet, getScenario, getCase, quickTotals, leaderboard, testScore, TEST_TOTAL, firstName } from './common.js';
import { CASES, DECISIONS, CASE_POINTS } from './content/cases.js';
import { TEST_QUESTIONS } from './content/tests.js';
import { PARCELS, DISTRICTS, DOCUMENTS, parcelByAddress } from './content/town.js';
import { USES, CHART_DISTRICTS, CODE_LABEL } from './content/usechart.js';
import { mountMap } from './map.js';

const LS = 'zonedin-player';
const DEV = 'zonedin-device';
// In demo mode each browser tab acts as a separate cadet, so identity lives in sessionStorage.
const store = isDemo() ? sessionStorage : localStorage;
const deviceId = store.getItem(DEV) || (store.setItem(DEV, Math.random().toString(36).slice(2)), store.getItem(DEV));

let db, me = null, state = null, quickAll = {}, screenKey = null, timer = null;
const app = $('#app');
const base = () => `rooms/${me.room}`;

boot();

async function boot() {
  document.title = SITE_TITLE;
  try {
    db = await initDB();
  } catch (e) {
    app.innerHTML = `<div class="card"><h2>Can't connect</h2><p>Check your internet connection and try again.</p><p class="muted small">${esc(e.message)}</p></div>`;
    return;
  }
  if (isDemo()) document.body.insertAdjacentHTML('afterbegin', '<div class="demo-bar">DEMO MODE: data stays in this browser only</div>');
  const urlRoom = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
  let saved = null;
  try { saved = JSON.parse(store.getItem(LS)); } catch {}
  if (saved && (!urlRoom || saved.room === urlRoom)) {
    const exists = await db.get(`rooms/${saved.room}/players/${saved.key}`);
    if (exists) return enter(saved);
  }
  renderJoin(urlRoom);
}

function renderJoin(prefill = '') {
  screenKey = 'join';
  app.innerHTML = `
    <div class="join">
      <div class="brand-big">${esc(SITE_TITLE)}</div>
      <div class="muted">${esc(SITE_SUBTITLE)}</div>
      <form class="card" id="joinForm" autocomplete="off">
        <label>Room code<input id="jRoom" maxlength="4" value="${esc(prefill)}" placeholder="ABCD" autocapitalize="characters" required></label>
        <label>Your full name<input id="jName" maxlength="40" placeholder="First Last" autocomplete="name" required></label>
        <button class="btn primary big" type="submit">Join</button>
        <p class="muted small">Use your real first and last name. Your scores are tracked for the training.</p>
      </form>
    </div>`;
  $('#joinForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const room = $('#jRoom').value.trim().toUpperCase();
    const name = $('#jName').value.trim().replace(/\s+/g, ' ');
    if (name.split(' ').length < 2) return toast('Please enter your first and last name');
    const meta = await db.get(`rooms/${room}/meta`);
    if (!meta) return toast('Room not found. Check the code on the screen.');
    const key = slug(name);
    const existing = await db.get(`rooms/${room}/players/${key}`);
    if (existing && existing.device !== deviceId &&
      !confirm(`${existing.name} has already joined. If that's you on a new device, tap OK to continue.`)) return;
    await db.set(`rooms/${room}/players/${key}`, { name, device: deviceId, joinedAt: existing?.joinedAt || db.now() });
    const m = { room, name, key };
    store.setItem(LS, JSON.stringify(m));
    enter(m);
  });
}

function enter(m) {
  me = m;
  history.replaceState(null, '', `?room=${me.room}`);
  db.on(`${base()}/quick`, (v) => { quickAll = v || {}; });
  db.on(`${base()}/state`, (s) => { state = s || { mode: 'lobby' }; route(); });
  db.on(`${base()}/players/${me.key}`, (p) => {
    if (p === null && me) { // removed by presenter
      store.removeItem(LS);
      location.href = location.pathname + `?room=${me.room}`;
    }
  });
}

function shell(inner) {
  return `<header class="pbar"><span class="brand">${esc(SITE_TITLE)}</span><span class="who">${esc(me.name)} · ${esc(me.room)}</span></header><main class="pmain">${inner}</main>`;
}

function route() {
  const s = state;
  let key;
  switch (s.mode) {
    case 'quick': key = `q-${s.runId}-${s.qIndex}-${s.phase}`; break;
    case 'scenario': key = `s-${s.runId}-${s.nodeId}-${s.phase}`; break;
    case 'case': key = 'case'; break;
    case 'test': key = `t-${s.testId}`; break;
    case 'results': key = 'results'; break;
    default: key = 'lobby';
  }
  if (key === screenKey) return;
  screenKey = key;
  clearInterval(timer);
  closeModal();
  ({ quick: showQuick, scenario: showScenario, case: showCases, test: showTest, results: showResults }[s.mode] || showLobby)();
}

// ---------------- Lobby ----------------
function showLobby() {
  app.innerHTML = shell(`
    <div class="center-card">
      <div class="big-check">✓</div>
      <h2>You're in, ${esc(firstName(me.name))}!</h2>
      <p>Watch the main screen. Activities will appear here automatically.</p>
      <button class="btn link" id="switchUser">Not you? Switch name</button>
    </div>`);
  $('#switchUser').onclick = () => { store.removeItem(LS); location.reload(); };
}

// ---------------- Quick Check ----------------
async function showQuick() {
  const s = state, set = getSet(s.setId);
  if (!set) return showLobby();
  const q = set.questions[s.qIndex];
  const path = `${base()}/quick/${s.runId}/${s.qIndex}/${me.key}`;
  const mine = await db.get(path);
  if (s.phase === 'question') {
    const tiles = q.choices.map((c, i) => `<button class="tile t${i}" data-i="${i}"><span class="shape">${SHAPES[i]}</span><span>${esc(c)}</span></button>`).join('');
    app.innerHTML = shell(`
      <div class="qhead"><span>${esc(set.title)} · ${s.qIndex + 1}/${set.questions.length}</span><span class="timer" id="tmr"></span></div>
      <h2 class="qtext">${esc(q.q)}</h2>
      <div class="tiles" id="tiles">${tiles}</div>
      <div id="locked"></div>`);
    const lock = (i) => {
      $$('.tile').forEach((b) => { b.disabled = true; b.classList.toggle('picked', +b.dataset.i === i); });
      $('#locked').innerHTML = `<div class="locked">Locked in. Watch the screen.</div>`;
    };
    if (mine) lock(mine.choice);
    const tick = () => {
      const left = Math.max(0, q.time - (db.now() - s.qStart) / 1000);
      $('#tmr') && ($('#tmr').textContent = Math.ceil(left));
      if (left <= 0) { clearInterval(timer); $$('.tile').forEach((b) => (b.disabled = true)); if (!mine && !$('.picked')) $('#locked').innerHTML = `<div class="locked late">Time's up</div>`; }
    };
    tick(); timer = setInterval(tick, 250);
    $('#tiles').addEventListener('click', async (e) => {
      const b = e.target.closest('.tile');
      if (!b || b.disabled) return;
      const i = +b.dataset.i, ms = db.now() - s.qStart;
      if (ms > q.time * 1000 + 500) return toast("Time's up");
      lock(i);
      const correct = i === q.answer;
      await db.set(path, { choice: i, ms, correct, pts: quickPoints(correct, ms, q.time) });
    });
  } else if (s.phase === 'reveal') {
    const ok = mine && mine.correct;
    app.innerHTML = shell(`
      <div class="result ${ok ? 'good' : 'bad'}">
        <div class="result-icon">${ok ? '✓' : mine ? '✗' : '–'}</div>
        <h2>${ok ? 'Correct!' : mine ? 'Not quite' : 'No answer'}</h2>
        ${ok ? `<div class="pts">+${mine.pts}</div>` : ''}
      </div>
      <div class="card"><div class="muted small">Correct answer</div><b>${SHAPES[q.answer]} ${esc(q.choices[q.answer])}</b><p>${esc(q.explain || '')}</p></div>`);
  } else {
    const board = leaderboard({ players: await db.get(`${base()}/players`), quick: await db.get(`${base()}/quick`) }, { quickOnly: true });
    const rank = board.findIndex((r) => r.key === me.key) + 1;
    const mineRow = board[rank - 1] || { quick: 0 };
    app.innerHTML = shell(`
      <div class="center-card">
        <div class="muted">Your Quick Check total</div>
        <div class="pts big">${mineRow.quick.toLocaleString()}</div>
        <h2>${rank ? `#${rank} of ${board.length}` : ''}</h2>
        <p class="muted">${s.phase === 'final' ? 'Set complete. Nice work.' : 'Next question coming up.'}</p>
      </div>`);
  }
}

// ---------------- Scenario ----------------
async function showScenario() {
  const s = state, sc = getScenario(s.scenarioId);
  if (!sc) return showLobby();
  const node = sc.nodes[s.nodeId];
  const vpath = `${base()}/scen/${s.runId}/${s.nodeId}`;
  if (node.end) {
    const v = { good: 'Strong outcome', ok: 'Mixed outcome', bad: 'Poor outcome' }[node.verdict] || '';
    app.innerHTML = shell(`
      <div class="scen-title">${esc(sc.title)}</div>
      <div class="verdict ${node.verdict}">${v}</div>
      <p class="scen-text">${esc(node.text)}</p>
      <div class="card takeaway"><div class="muted small">Takeaway</div>${esc(node.takeaway)}</div>`);
    return;
  }
  const votes = (await db.get(vpath)) || {};
  const mine = votes[me.key];
  if (s.phase === 'vote') {
    app.innerHTML = shell(`
      <div class="scen-title">${esc(sc.title)}</div>
      <p class="scen-text">${esc(node.text)}</p>
      <div class="vote-list">${node.choices.map((c, i) => `<button class="vote ${mine === i ? 'picked' : ''}" data-i="${i}"><b>${LETTERS[i]}</b> ${esc(c.label)}</button>`).join('')}</div>
      <p class="muted small center" id="vmsg">${mine != null ? 'Vote in. You can change it until the reveal.' : 'Vote for what you would do.'}</p>`);
    $('.vote-list').addEventListener('click', async (e) => {
      const b = e.target.closest('.vote'); if (!b) return;
      const i = +b.dataset.i;
      $$('.vote').forEach((x) => x.classList.toggle('picked', x === b));
      $('#vmsg').textContent = 'Vote in. You can change it until the reveal.';
      await db.set(`${vpath}/${me.key}`, i);
    });
  } else {
    const counts = node.choices.map((_, i) => vals(votes).filter((v) => v === i).length);
    const tot = counts.reduce((a, b) => a + b, 0) || 1;
    app.innerHTML = shell(`
      <div class="scen-title">${esc(sc.title)}</div>
      <p class="scen-text">${esc(node.text)}</p>
      ${node.choices.map((c, i) => `<div class="bar-row ${mine === i ? 'mine' : ''}"><div class="bar-label"><b>${LETTERS[i]}</b> ${esc(c.label)}</div><div class="bar"><span style="width:${(100 * counts[i]) / tot}%"></span></div><div class="bar-n">${counts[i]}</div></div>`).join('')}
      <p class="muted small center">Discuss. Your presenter will choose the path.</p>`);
  }
}

// ---------------- Case Challenge ----------------
async function showCases() {
  const results = {};
  for (const c of CASES) results[c.id] = await db.get(`${base()}/cases/${c.id}/${me.key}`);
  const done = CASES.filter((c) => results[c.id]).length;
  const total = CASES.reduce((a, c) => a + (results[c.id]?.score || 0), 0);
  const max = CASES.length * (CASE_POINTS.findMax + CASE_POINTS.decision + CASE_POINTS.followup);
  app.innerHTML = shell(`
    <h2>Zoning Case Challenge</h2>
    <p class="muted">Work each case: find the property, research it, make your call. ${done}/${CASES.length} done · ${total}/${max} pts</p>
    <div class="case-list">${CASES.map((c, i) => {
      const r = results[c.id];
      return `<button class="case-item ${r ? 'done' : ''}" data-id="${c.id}" ${r ? 'disabled' : ''}>
        <span class="case-n">${i + 1}</span>
        <span class="case-t"><b>${esc(c.title)}</b><small>${r ? `Done · ${r.score} pts` : 'Not started'}</small></span>
        <span>${r ? '✓' : '›'}</span></button>`;
    }).join('')}</div>`);
  $('.case-list').addEventListener('click', (e) => {
    const b = e.target.closest('.case-item'); if (!b || b.disabled) return;
    runCase(getCase(b.dataset.id));
  });
}

function runCase(c) {
  const target = parcelByAddress(c.address);
  const r = { attempts: 0, start: db.now(), found: false, decision: null, followup: null };
  let map;

  const brief = () => {
    app.innerHTML = shell(`
      <button class="btn link back">‹ Cases</button>
      <div class="case-card">
        <div class="tag">311 Service Request</div>
        <h2>${esc(c.title)}</h2>
        <p class="complaint">${esc(c.complaint)}</p>
      </div>
      <ol class="steps"><li class="on">Find it on the map</li><li>Research</li><li>Make your call</li></ol>
      <button class="btn primary big" id="go">Find it on the map</button>`);
    $('.back').onclick = showCases;
    $('#go').onclick = find;
  };

  const find = () => {
    app.innerHTML = shell(`
      <div class="findbar"><span>Find: <b>${esc(c.address)}</b></span><button class="btn small" id="cbrief">Complaint</button></div>
      <div id="mapHost"></div>
      <div class="sheet hidden" id="sheet"></div>`);
    $('#cbrief').onclick = () => openModal(`<h3>${esc(c.title)}</h3><p>${esc(c.complaint)}</p>`);
    map = mountMap($('#mapHost'), {
      zoom: window.innerWidth < 700 ? 2 : 1,
      onTap: (p) => {
        const sh = $('#sheet');
        sh.classList.remove('hidden');
        sh.innerHTML = `<div class="sheet-addr">${esc(p.address)}</div>
          <div class="muted small">${esc(p.district)}${p.overlay ? ' · ' + esc(p.overlay) : ''}</div>
          <div class="sheet-btns"><button class="btn" id="nope">Keep looking</button><button class="btn primary" id="yes">This is the property</button></div>`;
        $('#nope').onclick = () => { sh.classList.add('hidden'); map.select(null); };
        $('#yes').onclick = () => {
          if (p.id === target.id) { r.found = true; toast('Found it'); research(); }
          else { r.attempts++; toast(`That's ${p.address}. Check the street and block number.`, 2800); sh.classList.add('hidden'); map.select(null); }
        };
      },
    });
    // Start scrolled to the middle of the town
    const sc = $('.map-scroll'); sc.scrollTop = (sc.scrollHeight - sc.clientHeight) / 2;
  };

  // Research tools stay available on every screen after the property is found,
  // so cadets look things up instead of memorizing them.
  const docsFor = (p) => [p.overlay, p.district.startsWith('PD') ? p.district : null].filter((d) => d && DOCUMENTS[d]);
  const toolbox = () => {
    const p = target;
    return `<div class="toolbox"><div class="tb-label">Research tools</div><div class="tb-btns">
      <button class="btn small" data-tool="parcel">Property</button>
      <button class="btn small" data-tool="complaint">Complaint</button>
      <button class="btn small" data-tool="map">Map</button>
      <button class="btn small" data-tool="chart">Use chart</button>
      ${docsFor(p).map((d) => `<button class="btn small" data-tool="doc" data-doc="${esc(d)}">${esc(d)}</button>`).join('')}
    </div></div>`;
  };
  const wireTools = () => {
    $$('[data-tool]').forEach((b) => b.onclick = () => {
      const t = b.dataset.tool, p = target;
      if (t === 'parcel') openModal(`<div class="tag">Property record</div>${parcelCard(p)}`);
      if (t === 'complaint') openModal(`<div class="tag">311 Service Request</div><h3>${esc(c.title)}</h3><p class="complaint">${esc(c.complaint)}</p>`);
      if (t === 'chart') openChart(p.district);
      if (t === 'doc') openDoc(b.dataset.doc);
      if (t === 'map') {
        openModal(`<h3>Map</h3><div id="toolMap"></div><div id="toolPick" class="small muted" style="margin-top:.5rem">Your property is outlined in blue. Tap any parcel to look it up.</div>`);
        const m = mountMap($('#toolMap'), { zoom: window.innerWidth < 700 ? 1.5 : 1, onTap: (q) => {
          $('#toolPick').innerHTML = `<b>${esc(q.address)}</b> · ${esc(q.district)}${q.overlay ? ' · ' + esc(q.overlay) : ''} · ${esc(q.use)}`;
        } });
        m.select(p.id);
        $('#toolMap .parcel.selected')?.scrollIntoView({ block: 'center', inline: 'center' });
      }
    });
  };

  const research = () => {
    const p = target;
    app.innerHTML = shell(`
      <ol class="steps"><li class="done">Find</li><li class="on">Research</li><li>Make your call</li></ol>
      ${parcelCard(p)}
      <div class="complaint-mini"><b>Complaint:</b> ${esc(c.complaint)}</div>
      ${toolbox()}
      <button class="btn primary big" id="decide">Make my call</button>
      <p class="muted small center">The research tools stay available while you answer.</p>`);
    wireTools();
    $('#decide').onclick = decide;
  };

  const decide = () => {
    app.innerHTML = shell(`
      <ol class="steps"><li class="done">Find</li><li class="done">Research</li><li class="on">Make your call</li></ol>
      <h3>${esc(c.address)}: what is your determination?</h3>
      <div class="vote-list">${c.decision.choices.map((k, i) => `<button class="vote" data-k="${k}"><b>${LETTERS[i]}</b> ${esc(DECISIONS[k])}</button>`).join('')}</div>
      ${toolbox()}`);
    wireTools();
    $('.vote-list').addEventListener('click', (e) => {
      const b = e.target.closest('.vote'); if (!b) return;
      r.decision = b.dataset.k;
      const ok = r.decision === c.decision.answer;
      app.innerHTML = shell(`
        <div class="result ${ok ? 'good' : 'bad'}"><div class="result-icon">${ok ? '✓' : '✗'}</div><h2>${ok ? 'Good call' : 'Not quite'}</h2></div>
        <div class="card"><div class="muted small">Correct determination</div><b>${esc(DECISIONS[c.decision.answer])}</b><p>${esc(c.explainDecision)}</p></div>
        <button class="btn primary big" id="fu">One more question</button>`);
      $('#fu').onclick = followup;
    });
  };

  const followup = () => {
    const f = c.followup;
    app.innerHTML = shell(`
      <div class="muted small">Follow-up · ${esc(c.address)}</div>
      <h3>${esc(f.q)}</h3>
      <div class="vote-list">${f.choices.map((t, i) => `<button class="vote" data-i="${i}"><b>${LETTERS[i]}</b> ${esc(t)}</button>`).join('')}</div>
      ${toolbox()}`);
    wireTools();
    $('.vote-list').addEventListener('click', async (e) => {
      const b = e.target.closest('.vote'); if (!b) return;
      r.followup = +b.dataset.i;
      const fOk = r.followup === f.answer, dOk = r.decision === c.decision.answer;
      const findPts = Math.max(CASE_POINTS.findMin, CASE_POINTS.findMax - CASE_POINTS.findPenalty * r.attempts);
      const score = findPts + (dOk ? CASE_POINTS.decision : 0) + (fOk ? CASE_POINTS.followup : 0);
      await db.set(`${base()}/cases/${c.id}/${me.key}`, {
        attempts: r.attempts, decision: r.decision, decisionCorrect: dOk,
        followup: r.followup, followupCorrect: fOk, score, ms: db.now() - r.start,
      });
      app.innerHTML = shell(`
        <div class="result ${fOk ? 'good' : 'bad'}"><div class="result-icon">${fOk ? '✓' : '✗'}</div><h2>${fOk ? 'Correct' : 'Not quite'}</h2></div>
        <div class="card"><b>${esc(f.choices[f.answer])}</b><p>${esc(f.explain)}</p></div>
        <div class="card score-card">
          <div class="pc-row"><span>Found the property${r.attempts ? ` (${r.attempts} wrong tap${r.attempts > 1 ? 's' : ''})` : ''}</span><b>${findPts}</b></div>
          <div class="pc-row"><span>Determination</span><b>${dOk ? CASE_POINTS.decision : 0}</b></div>
          <div class="pc-row"><span>Follow-up</span><b>${fOk ? CASE_POINTS.followup : 0}</b></div>
          <div class="pc-row total"><span>Case score</span><b>${score}</b></div>
        </div>
        <button class="btn primary big" id="next">Back to cases</button>`);
      $('#next').onclick = showCases;
    });
  };

  brief();
}

function parcelCard(p) {
  const d = DISTRICTS[p.district];
  return `<div class="parcel-card">
    <div class="pc-addr">${esc(p.address)}</div>
    <div class="pc-row"><span>Zoning</span><b><span class="sw" style="background:${d.color}"></span>${esc(p.district)}</b></div>
    <div class="pc-sub">${esc(d.summary)}</div>
    <div class="pc-row"><span>Overlay / SUP</span><b>${p.overlay ? esc(p.overlay) : 'None'}</b></div>
    <div class="pc-row"><span>Lot size</span><b>${p.lotSqFt.toLocaleString()} sq ft</b></div>
    <div class="pc-row"><span>Observed use</span><b>${esc(p.use)}</b></div>
  </div>`;
}

function openChart(district) {
  const isPD = district.startsWith('PD');
  const col = CHART_DISTRICTS.indexOf(district);
  let cat = '';
  const rows = USES.map((u) => {
    const head = u.cat !== cat ? `<tr class="cat"><th>${esc((cat = u.cat))}</th><td colspan="${CHART_DISTRICTS.length}"></td></tr>` : '';
    return head + `<tr><th>${esc(u.use)}</th>${CHART_DISTRICTS.map((d, i) => `<td class="c-${u.byDistrict[d] === '-' ? 'n' : u.byDistrict[d]} ${i === col ? 'hl' : ''}">${u.byDistrict[d] === '-' ? '–' : u.byDistrict[d]}</td>`).join('')}</tr>`;
  }).join('');
  openModal(`
    <h3>Use chart <span class="muted small">(training version)</span></h3>
    ${isPD ? `<div class="warn">This property is in ${esc(district)}. The base use chart does not control a PD. Open the PD document.</div>` : `<p class="small">Your property's column (<b>${esc(district)}</b>) is highlighted.</p>`}
    <div class="legend-codes">${Object.entries(CODE_LABEL).map(([k, v]) => `<span><b>${k === '-' ? '–' : k}</b> ${esc(v)}</span>`).join('')}</div>
    <div class="chart-scroll"><table class="usechart"><thead><tr><th>Use</th>${CHART_DISTRICTS.map((d, i) => `<th class="${i === col ? 'hl' : ''}">${esc(d)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`);
  const hl = $('.usechart th.hl');
  if (hl) hl.scrollIntoView({ inline: 'center', block: 'nearest' });
}

function openDoc(name) {
  const d = DOCUMENTS[name];
  openModal(`<div class="tag">Zoning document</div><h3>${esc(d.title)}</h3><ul class="doc">${d.body.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`);
}

// ---------------- Pre / Post Test ----------------
async function showTest() {
  const t = state.testId, label = t === 'pre' ? 'Pre-Test' : 'Post-Test';
  const path = `${base()}/tests/${t}/${me.key}`;
  const done = await db.get(path);
  if (done) {
    app.innerHTML = shell(`<div class="center-card"><div class="big-check">✓</div><h2>${label} submitted</h2>
      ${t === 'post' ? `<p>You scored <b>${done.score}/${TEST_TOTAL}</b>.</p>` : '<p>Thanks. We will see how much you learn by the end of the academy.</p>'}</div>`);
    return;
  }
  const ans = new Array(TEST_QUESTIONS.length).fill(-1);
  let i = 0;
  const draw = () => {
    const q = TEST_QUESTIONS[i];
    app.innerHTML = shell(`
      <div class="qhead"><span>${label}</span><span>${i + 1} / ${TEST_QUESTIONS.length}</span></div>
      <div class="progress"><span style="width:${(100 * i) / TEST_QUESTIONS.length}%"></span></div>
      <h3>${esc(q.q)}</h3>
      <div class="vote-list">${q.choices.map((c, k) => `<button class="vote ${ans[i] === k ? 'picked' : ''}" data-k="${k}"><b>${LETTERS[k]}</b> ${esc(c)}</button>`).join('')}</div>
      <div class="nav-row">
        <button class="btn" id="prev" ${i === 0 ? 'disabled' : ''}>Back</button>
        ${i < TEST_QUESTIONS.length - 1 ? `<button class="btn primary" id="nxt" ${ans[i] < 0 ? 'disabled' : ''}>Next</button>` : `<button class="btn primary" id="sub" ${ans.includes(-1) ? 'disabled' : ''}>Submit</button>`}
      </div>`);
    $('.vote-list').addEventListener('click', (e) => {
      const b = e.target.closest('.vote'); if (!b) return;
      ans[i] = +b.dataset.k;
      if (i < TEST_QUESTIONS.length - 1) { i++; draw(); } else draw();
    });
    $('#prev').onclick = () => { i--; draw(); };
    $('#nxt') && ($('#nxt').onclick = () => { i++; draw(); });
    $('#sub') && ($('#sub').onclick = async () => {
      if (!confirm('Submit your answers? You cannot change them after this.')) return;
      await db.set(path, { answers: ans, score: testScore(ans), submittedAt: db.now() });
      screenKey = null; route();
    });
  };
  draw();
}

// ---------------- Results ----------------
async function showResults() {
  const room = {
    players: await db.get(`${base()}/players`),
    quick: await db.get(`${base()}/quick`),
    cases: await db.get(`${base()}/cases`),
  };
  const pre = await db.get(`${base()}/tests/pre/${me.key}`);
  const post = await db.get(`${base()}/tests/post/${me.key}`);
  const board = leaderboard(room);
  const rank = board.findIndex((r) => r.key === me.key) + 1;
  const row = board[rank - 1] || { quick: 0, cases: 0, total: 0 };
  app.innerHTML = shell(`
    <div class="center-card">
      <div class="muted">Academy points</div>
      <div class="pts big">${row.total.toLocaleString()}</div>
      <h2>#${rank} of ${board.length}</h2>
    </div>
    <div class="card">
      <div class="pc-row"><span>Quick Checks</span><b>${row.quick.toLocaleString()}</b></div>
      <div class="pc-row"><span>Case Challenge</span><b>${row.cases.toLocaleString()}</b></div>
      <div class="pc-row"><span>Pre-Test</span><b>${pre ? `${pre.score}/${TEST_TOTAL}` : '–'}</b></div>
      <div class="pc-row"><span>Post-Test</span><b>${post ? `${post.score}/${TEST_TOTAL}` : '–'}</b></div>
      ${pre && post ? `<div class="pc-row total"><span>Growth</span><b>${post.score - pre.score >= 0 ? '+' : ''}${post.score - pre.score}</b></div>` : ''}
    </div>`);
}

// ---------------- Modal ----------------
function openModal(html) {
  closeModal();
  document.body.insertAdjacentHTML('beforeend', `<div class="modal-bg" id="modal"><div class="modal"><button class="modal-x" aria-label="Close">×</button>${html}</div></div>`);
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' || e.target.classList.contains('modal-x')) closeModal(); });
}
function closeModal() { $('#modal')?.remove(); }
