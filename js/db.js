// Data layer. Same small API whether we are live on Firebase or in demo mode.
//   db.get(path) -> Promise<value>
//   db.set(path, value)
//   db.update(path, {key: value, 'nested/key': value})
//   db.remove(path)
//   db.on(path, cb) -> unsubscribe()
//   db.now() -> server-synced milliseconds
import { FIREBASE_CONFIG } from './config.js';

let impl = null;

export const isDemo = () => !FIREBASE_CONFIG;

export async function initDB() {
  if (impl) return impl;
  impl = FIREBASE_CONFIG ? await firebaseImpl() : localImpl();
  return impl;
}

async function firebaseImpl() {
  const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const { initializeApp } = await import(base + 'firebase-app.js');
  const { getDatabase, ref, get, set, update, remove, onValue } = await import(base + 'firebase-database.js');
  const { getAuth, signInAnonymously } = await import(base + 'firebase-auth.js');
  const app = initializeApp(FIREBASE_CONFIG);
  await signInAnonymously(getAuth(app));
  const db = getDatabase(app);
  let offset = 0;
  onValue(ref(db, '.info/serverTimeOffset'), (s) => { offset = s.val() || 0; });
  return {
    mode: 'firebase',
    now: () => Date.now() + offset,
    get: async (p) => (await get(ref(db, p))).val(),
    set: (p, v) => set(ref(db, p), v),
    update: (p, v) => update(ref(db, p), v),
    remove: (p) => remove(ref(db, p)),
    on: (p, cb) => onValue(ref(db, p), (s) => cb(s.val())),
  };
}

// ---------- Demo mode: localStorage, synced across tabs ----------
function localImpl() {
  const KEY = 'zonedin-demo-db';
  const clone = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const parts = (p) => String(p).split('/').filter(Boolean);
  let tree = read();
  const listeners = new Set();
  let pending = false;

  const getAt = (p) => {
    let n = tree;
    for (const k of parts(p)) {
      if (n == null || typeof n !== 'object') return null;
      n = n[k];
    }
    return n === undefined ? null : clone(n);
  };
  const setAt = (p, v) => {
    const ks = parts(p);
    if (!ks.length) { tree = v == null ? {} : clone(v); return; }
    let n = tree;
    for (let i = 0; i < ks.length - 1; i++) {
      if (typeof n[ks[i]] !== 'object' || n[ks[i]] === null) n[ks[i]] = {};
      n = n[ks[i]];
    }
    const last = ks[ks.length - 1];
    if (v === null || v === undefined) delete n[last];
    else n[last] = clone(v);
  };
  const fire = () => {
    if (pending) return;
    pending = true;
    setTimeout(() => {
      pending = false;
      for (const l of listeners) l.cb(getAt(l.p));
    }, 0);
  };
  const commit = () => {
    localStorage.setItem(KEY, JSON.stringify(tree));
    fire();
  };
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) { tree = read(); fire(); }
  });

  return {
    mode: 'demo',
    now: () => Date.now(),
    get: async (p) => getAt(p),
    set: async (p, v) => { setAt(p, v); commit(); },
    update: async (p, obj) => {
      for (const [k, v] of Object.entries(obj)) setAt(p.replace(/\/$/, '') + '/' + k, v);
      commit();
    },
    remove: async (p) => { setAt(p, null); commit(); },
    on: (p, cb) => {
      const l = { p, cb };
      listeners.add(l);
      setTimeout(() => cb(getAt(p)), 0);
      return () => listeners.delete(l);
    },
    reset: () => { tree = {}; commit(); },
  };
}
