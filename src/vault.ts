import { db, stamp, type Entry, type Sealed } from './db';
/** قفل اليوميات والمحاسبة: مفتاح عشوائي يشفّر النصوص (AES-GCM)، وكلمة السر تغلّف المفتاح ولا تُحفظ في أي مكان. */
interface Vault { id: string; salt: string; iv: string; key: string; at: number }
export const SECRET = ['journal', 'soul'];
const keys = new Map<string, CryptoKey>(); const listeners = new Set<() => void>();
const b64 = (b: ArrayBuffer | Uint8Array) => { let s = ''; for (const x of new Uint8Array(b as ArrayBuffer)) s += String.fromCharCode(x); return btoa(s); };
const raw = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const rnd = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const wrapKey = async (pass: string, salt: Uint8Array) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: 310000 }, await crypto.subtle.importKey('raw', new TextEncoder().encode(pass.normalize('NFC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
export const vaults = async () => (await db.settings.where('key').startsWith('vault:').toArray()).map(r => r.value as Vault).filter(Boolean).sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
export const onVault = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
const tell = () => listeners.forEach(f => f());
export const isOpen = () => keys.size > 0;
export async function seal(k: string, text: string): Promise<Sealed> { const iv = rnd(12); return { k, iv: b64(iv), d: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, keys.get(k)!, new TextEncoder().encode(text))) }; }
export const sealText = async (t: string) => { const k = (await vaults()).find(x => keys.has(x.id))?.id; if (!k) throw new Error('مقفل'); return seal(k, t); };
export async function open(s: Sealed) { const k = keys.get(s.k); if (!k) return null; try { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(s.iv) as BufferSource }, k, raw(s.d) as BufferSource)); } catch { return null; } }
export async function sealEntry(e: Entry): Promise<Entry> {
  const v = await vaults(); if (!v.length || !SECRET.includes(e.type)) return e;
  const k = v.find(x => keys.has(x.id))?.id; if (!k) throw new Error('اليوميات مقفلة. افتحها بكلمة السر ثم احفظ.');
  const { locked: _l, enc: _e, encImg: _i, ...p } = e;
  return { ...p, title: '', body: '', answers: {}, image: '', enc: await seal(k, JSON.stringify({ title: e.title, body: e.body, answers: e.answers })), ...(e.image ? { encImg: await seal(k, e.image) } : {}) };
}
/** سجل المرابطة محفوظ في الإعدادات بمفاتيح تبدأ بهذا، ويشمله القفل. */
export const MUR = 'mur'; const isMur = (k: string) => k === MUR || k.startsWith(MUR + ':'); const sealed = (v: unknown): v is { enc: Sealed } => !!(v as { enc?: Sealed } | null)?.enc;
export async function sealValue(v: unknown): Promise<unknown> { const vs = await vaults(); if (!vs.length || v === null) return v; const k = vs.find(x => keys.has(x.id))?.id; if (!k) throw new Error('السجل مقفل. افتحه بكلمة السر ثم أعد المحاولة.'); return { enc: await seal(k, JSON.stringify(v)) }; }
/** تعيد undefined إن تعذر الفتح، فلا يُكتب فوق نص مقفل. */
export async function openValue(v: unknown): Promise<unknown> { if (!sealed(v)) return v; const t = await open(v.enc); return t === null ? undefined : JSON.parse(t); }
export const murRows = async () => (await db.settings.toArray()).filter(r => isMur(r.key));
const memo = new Map<string, Entry>();
export async function openEntry(e: Entry): Promise<Entry> {
  if (!e.enc) return e; const id = e.id + e.enc.iv + (e.encImg?.iv ?? ''), hit = memo.get(id); if (hit && keys.has(e.enc.k)) return { ...e, title: hit.title, body: hit.body, answers: hit.answers, image: hit.image };
  const t = await open(e.enc); if (t === null) return { ...e, locked: true };
  const out = { ...e, ...JSON.parse(t), image: e.encImg ? (await open(e.encImg)) ?? '' : '' } as Entry; memo.set(id, out); return out;
}
export async function saveEntry(data: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>, id?: string) {
  const old = id ? await db.entries.get(id) : undefined, full = { ...(old ? await openEntry(old) : stamp()), ...data, updatedAt: Date.now() } as Entry;
  if (full.locked) throw new Error('هذا النص مقفل. افتحه بكلمة السر أولًا.');
  if (old) full.id = old.id; await db.entries.put(await sealEntry(full)); return full.id;
}
export async function enable(pass: string) {
  const salt = rnd(16), iv = rnd(12), key = rnd(32), id = b64(rnd(6)).replace(/[^a-z0-9]/gi, 'x'), at = Date.now();
  const v: Vault = { id, at, salt: b64(salt), iv: b64(iv), key: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await wrapKey(pass, salt), key)) };
  keys.set(id, await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt', 'decrypt']));
  await db.settings.put({ key: `vault:${id}`, value: v, u: at });
  const rows = await db.entries.where('type').anyOf(SECRET).toArray();
  for (const r of rows) if (!r.enc) await db.entries.put(await sealEntry({ ...r, updatedAt: Date.now() }));
  for (const r of await murRows()) if (!sealed(r.value)) await db.settings.put({ key: r.key, value: await sealValue(r.value), u: Date.now() });
  tell();
}
export async function unlock(pass: string) {
  let ok = false;
  for (const v of await vaults()) try { const k = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(v.iv) as BufferSource }, await wrapKey(pass, raw(v.salt)), raw(v.key) as BufferSource); keys.set(v.id, await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt', 'decrypt'])); ok = true; } catch { /* كلمة سر أخرى */ }
  if (!ok) throw new Error('كلمة السر غير صحيحة.'); tell();
}
export function lock() { keys.clear(); memo.clear(); tell(); }
export async function disable() {
  const rows = await db.entries.filter(e => !!e.enc).toArray(), plain = await Promise.all(rows.map(openEntry)), mur = await Promise.all((await murRows()).filter(r => sealed(r.value)).map(async r => ({ key: r.key, value: await openValue(r.value) })));
  if (plain.some(p => p.locked) || mur.some(r => r.value === undefined)) throw new Error('بعض النصوص مقفلة بكلمة سر أخرى، فلم يُلغَ القفل.');
  for (const p of plain) { const { enc: _e, encImg: _i, locked: _l, ...r } = p; await db.entries.put({ ...r, updatedAt: Date.now() }); }
  for (const r of mur) await db.settings.put({ ...r, u: Date.now() });
  for (const v of await vaults()) await db.settings.put({ key: `vault:${v.id}`, value: null, u: Date.now() });
  lock();
}
