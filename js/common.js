// Shared scoring and lookups used by both the cadet and presenter views.
import { QUICK_SETS } from './content/quickchecks.js';
import { SCENARIOS } from './content/scenarios.js';
import { CASES } from './content/cases.js';
import { TEST_QUESTIONS } from './content/tests.js';
import { entries, vals } from './util.js';

export const getSet = (id) => QUICK_SETS.find((s) => s.id === id);
export const getScenario = (id) => SCENARIOS.find((s) => s.id === id);
export const getCase = (id) => CASES.find((c) => c.id === id);

// Total Quick Check points per player across every run.
export function quickTotals(room) {
  const t = {};
  for (const run of vals(room?.quick)) {
    for (const q of vals(run)) {
      for (const [k, a] of entries(q)) t[k] = (t[k] || 0) + (a.pts || 0);
    }
  }
  return t;
}

export function caseTotals(room) {
  const t = {};
  for (const c of vals(room?.cases)) {
    for (const [k, r] of entries(c)) t[k] = (t[k] || 0) + (r.score || 0);
  }
  return t;
}

export function leaderboard(room, { quickOnly = false } = {}) {
  const q = quickTotals(room);
  const c = quickOnly ? {} : caseTotals(room);
  return entries(room?.players)
    .map(([k, p]) => ({ key: k, name: p.name, quick: q[k] || 0, cases: c[k] || 0, total: (q[k] || 0) + (c[k] || 0) }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

export function testScore(answers) {
  let s = 0;
  TEST_QUESTIONS.forEach((q, i) => { if (answers && answers[i] === q.answer) s++; });
  return s;
}

export const TEST_TOTAL = TEST_QUESTIONS.length;
export const firstName = (n) => String(n || '').trim().split(/\s+/)[0];
