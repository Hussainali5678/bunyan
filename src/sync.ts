import { useSyncExternalStore } from 'react';
import { TABLES, bucketOf, db, type Gone } from './db';
import { onAnyChange, setKV } from './store';
import { useCap, type CloudDB } from './claude';
/** كل وثيقة حزمة سجلات {r} ومحذوفات {g}. الأحدث يغلب لكل سجل على حدة، فالدمج يعطي النتيجة نفسها على كل جهاز. */
export interface Rec { id: string; updatedAt: number; [k: string]: unknown }
export interface Bundle { r: Record<string, Rec>; g: Record<string, number> }
export function merge(a: Bundle, b?: Bundle): Bundle {
  const r = { ...a.r }, g = { ...a.g };
  for (const [id, x] of Object.entries(b?.r ?? {})) if (!r[id] || x.updatedAt > r[id].updatedAt) r[id] = x;
  for (const [id, t] of Object.entries(b?.g ?? {})) g[id] = Math.max(g[id] ?? 0, t);
  for (const id of Object.keys(g)) if (r[id]) { if (g[id] >= r[id].updatedAt) delete r[id]; else delete g[id]; }
  return { r, g };
}
const sign = (b?: Bundle) => (b ? [...Object.values(b.r).map(x => `${x.id}@${x.updatedAt}`), ...Object.entries(b.g).map(([i, t]) => `${i}!${t}`)].sort().join() : '');
const LOCAL = ['sync', 'dismiss', 'backup'], safe = (s: string) => s.replace(/[^\w.~:@+-]/g, '_');
/** الصور تبقى على الجهاز الذي أضيفت منه. */
const outgoing = (x: Rec): Rec => { if (!x.image && !x.encImg) return x; const { encImg: _e, ...p } = x; return { ...p, image: '', noimg: true }; };

export type Status = { state: 'off' | 'connecting' | 'on' | 'error'; at?: number };
let status: Status = { state: 'off' }; const subs = new Set<() => void>(); const say = (s: Status) => { status = s; subs.forEach(f => f()); };
export const useSync = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => status);
export const useCloud = () => { const cloud = useCap('db'), user = useCap('user'); return cloud && user ? { cloud, user } : null; };

let stopFn: (() => void) | null = null, purgeFn: (() => Promise<void>) | null = null;
export async function start(cloud: CloudDB, uid: string) {
  if (stopFn) return; say({ state: 'connecting' });
  const remote = new Map<string, Map<string, Bundle>>(TABLES.map(t => [t, new Map()])), ready = new Set<string>(); let timer = 0, running = false, again = false, dead = false, wait = 0; const col = (t: string) => cloud.collection(`data/users/${uid}/s/${t}`);
  async function local(t: string) {
    const out = new Map<string, Bundle>(), at = (k: string) => out.get(k) ?? out.set(k, { r: {}, g: {} }).get(k)!;
    if (t === 'settings') { for (const s of await db.settings.toArray()) if (!LOCAL.includes(s.key)) at(safe(s.key)).r[s.key] = { id: s.key, updatedAt: s.u ?? 1, value: s.value ?? null }; return out; }
    for (const x of (await db.table(t).toArray()) as Rec[]) at(bucketOf(t, x as never)).r[x.id] = outgoing(x);
    for (const g of (await db.gone.toArray()) as Gone[]) if (g.table === t) at(g.bucket ?? g.id).g[g.id] = g.at;
    return out;
  }
  async function pull(t: string, bs: Bundle[]) {
    if (t === 'settings') { for (const b of bs) for (const x of Object.values(b.r)) { if (LOCAL.includes(x.id)) continue; const l = await db.settings.get(x.id); /* عند التساوي تُعتمد النسخة المحفوظة، كي لا يمسحها جهاز جديد */ if (!l || (l.u ?? 1) < x.updatedAt || ((l.u ?? 1) === x.updatedAt && JSON.stringify(l.value) !== JSON.stringify(x.value))) await db.settings.put({ key: x.id, value: x.value, u: x.updatedAt }); } return; }
    await db.transaction('rw', db.table(t), db.gone, async () => { for (const b of bs) {
      for (const x of Object.values(b.r)) { const l = (await db.table(t).get(x.id)) as Rec | undefined, g = await db.gone.get(x.id); if ((l && l.updatedAt >= x.updatedAt) || (g && g.at >= x.updatedAt)) continue; await db.table(t).put(x.noimg && l ? { ...x, image: l.image ?? '', ...(l.encImg ? { encImg: l.encImg } : {}) } : x); if (g) await db.gone.delete(x.id); }
      for (const [id, at] of Object.entries(b.g)) { const l = (await db.table(t).get(id)) as Rec | undefined; if (l && l.updatedAt > at) continue; if (l) await db.table(t).delete(id); if (((await db.gone.get(id))?.at ?? 0) < at) await db.gone.put({ id, table: t, at, bucket: l ? bucketOf(t, l as never) : id }); }
    } });
  }
  async function push() {
    if (dead || ready.size < TABLES.length) return; if (running) { again = true; return; } running = true;
    try { for (const t of TABLES) for (const [k, b] of await local(t)) { if (dead) return; const r = remote.get(t)!, old = r.get(k), m = merge(b, old); if (sign(m) === sign(old)) continue; await col(t).doc(k).set(JSON.parse(JSON.stringify(m))); r.set(k, m); }
      wait = 0; say({ state: 'on', at: Date.now() });
    } catch (e) { const c = (e as { code?: string }).code; wait = Math.min(120000, (wait || 4000) * 2); say({ state: 'error' }); if (!['revoked', 'not_granted', 'invalid_argument', 'quota_exceeded'].includes(c ?? '')) plan(wait); } finally { running = false; if (again) { again = false; plan(800); } }
  }
  const plan = (ms = 1200) => { clearTimeout(timer); timer = window.setTimeout(() => void push(), ms); };
  const un = TABLES.map(t => col(t).onSnapshot(s => { const ch: Bundle[] = []; for (const d of s.docs) { const b = d.data() as unknown as Bundle; if (!b?.r) continue; const x = { r: b.r, g: b.g ?? {} }; if (sign(remote.get(t)!.get(d.id)) !== sign(x)) { remote.get(t)!.set(d.id, x); ch.push(x); } } if (!s.metadata.fromCache) ready.add(t); if (ch.length) void pull(t, ch).then(() => plan()); else plan(); }, () => say({ state: 'error' })));
  const off = onAnyChange(() => plan());
  stopFn = () => { dead = true; clearTimeout(timer); un.forEach(f => f()); off(); stopFn = purgeFn = null; say({ state: 'off' }); };
  purgeFn = async () => { dead = true; for (const t of TABLES) for (const k of remote.get(t)!.keys()) await col(t).doc(k).delete(); };
}
/** إعدادات الجهاز الجديد لا تغلب إعدادات المستخدم المحفوظة من قبل. */
export const turnOn = async () => { const p = await db.settings.get('prefs'); if (p) await db.settings.put({ ...p, u: 1 }); await setKV('sync', true); };
export const stop = async () => { stopFn?.(); await setKV('sync', false); };
/** يمحو النسخة السحابية ثم يوقف المزامنة. */
export const purge = async () => { await purgeFn?.(); await stop(); };
