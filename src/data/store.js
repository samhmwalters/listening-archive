// Remembers things on this device only. Every call is allowed to fail quietly: private windows have no storage.
const DB = 'listening-archive', V = 1;
let opening;
function open() {
  return opening ||= new Promise((ok, no) => {
    const r = indexedDB.open(DB, V);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); if (!d.objectStoreNames.contains('cat')) d.createObjectStore('cat'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
}
const run = (store, mode, fn) => open().then(d => new Promise((ok, no) => { const t = d.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }));
export const get = (k, s = 'kv') => run(s, 'readonly', o => o.get(k)).catch(() => undefined);
export const set = (k, v, s = 'kv') => run(s, 'readwrite', o => o.put(v, k)).then(() => true).catch(() => false);
export const del = (k, s = 'kv') => run(s, 'readwrite', o => o.delete(k)).catch(() => {});
export const all = s => run(s, 'readonly', o => o.getAll()).catch(() => []);
export const clear = s => run(s, 'readwrite', o => o.clear()).catch(() => {});
export const pref = {
  get(k, d) { try { const v = localStorage.getItem('la.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('la.' + k, JSON.stringify(v)); } catch { /* full or private */ } },
  clear() { try { Object.keys(localStorage).filter(k => k.startsWith('la.')).forEach(k => localStorage.removeItem(k)); } catch { /* private */ } }
};
