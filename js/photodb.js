// Şəkillər telefonun qalereyasına düşmür: AES-GCM ilə şifrələnib IndexedDB-də qalır.
// Açar brauzerdən çıxarıla bilmir, amma bu, tətbiqi aça bilən adama qarşı parol deyil.
let dbp, keyp;
const urls = new Map();

function db() {
  dbp ||= new Promise((ok, no) => {
    const r = indexedDB.open('gym-photos', 2);
    r.onupgradeneeded = () => {
      for (const s of ['photos', 'meta', 'keys']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' });
    };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbp = null; }; ok(r.result); };
    r.onblocked = () => { dbp = null; no(new Error('blocked')); };
    r.onerror = () => { dbp = null; no(r.error); };
  });
  return dbp;
}
async function tx(stores, mode, fn) {
  const t = (await db()).transaction(stores, mode), req = fn(...stores.map(s => t.objectStore(s)));
  return new Promise((ok, no) => { t.oncomplete = () => ok(req?.result); t.onerror = t.onabort = () => no(t.error); });
}
function key() {
  keyp ||= (async () => {
    const old = await tx(['keys'], 'readonly', s => s.get('k'));
    if (old) return old.key;
    const k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await tx(['keys'], 'readwrite', s => s.put({ id: 'k', key: k }));
    return k;
  })().catch(e => { keyp = null; throw e; });
  return keyp;
}
async function seal(id, blob) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { id, iv, buf: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(), await blob.arrayBuffer()) };
}
async function open(id) {
  const row = await tx(['photos'], 'readonly', s => s.get(id));
  return new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: row.iv }, await key(), row.buf)], { type: 'image/jpeg' });
}
const toBlob = data => { const b = atob(data.split(',')[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: 'image/jpeg' }); };
const toData = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

export async function list() {
  let meta = await tx(['meta'], 'readonly', s => s.getAll());
  // Əvvəlki versiyanın şifrəsiz şəkilləri bir dəfə şifrələnir.
  const ids = await tx(['photos'], 'readonly', s => s.getAllKeys()), known = new Set(meta.map(m => m.id));
  for (const id of ids.filter(i => !known.has(i))) {
    const old = await tx(['photos'], 'readonly', s => s.get(id));
    if (!old.data) continue;
    await put({ id, date: old.date, pose: 'front' }, toBlob(old.data));
    meta.push({ id, date: old.date, pose: 'front' });
  }
  return meta.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id);
}
export async function put({ id, date, pose }, blob) {
  const row = await seal(id, blob);
  await tx(['photos', 'meta'], 'readwrite', (p, m) => { p.put(row); m.put({ id, date, pose }); });
}
export async function url(id) {
  if (!urls.has(id)) urls.set(id, open(id).then(b => URL.createObjectURL(b)));
  try { return await urls.get(id); } catch (e) { urls.delete(id); throw e; }
}
// Ekrandan çıxanda açılmış nüsxələr yaddaşdan silinir.
export function forget() { for (const p of urls.values()) p.then(u => URL.revokeObjectURL(u), () => {}); urls.clear(); }
export const remove = id => tx(['photos', 'meta'], 'readwrite', (p, m) => { p.delete(id); m.delete(id); });
export async function clear() { forget(); await tx(['photos', 'meta', 'keys'], 'readwrite', (...s) => { s.forEach(x => x.clear()); }); keyp = null; }
export async function exportAll() { const out = []; for (const m of await list()) out.push({ ...m, data: await toData(await open(m.id)) }); return out; }
export async function importAll(photos) {
  const rows = [];
  for (const p of photos) rows.push(await seal(p.id, toBlob(p.data)));
  forget();
  await tx(['photos', 'meta'], 'readwrite', (p, m) => { p.clear(); m.clear(); rows.forEach(r => p.put(r)); photos.forEach(({ id, date, pose }) => m.put({ id, date, pose })); });
}
