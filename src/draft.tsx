import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useApp } from './state';
import { isOpen, onVault, open, sealText, vaults } from './vault';
import type { Sealed } from './db';
/**
 * مسودة لكل ورقة: ما يُكتب يبقى على الجهاز حتى يُحفظ، ولو أُغلقت الورقة أو أُغلق التطبيق.
 * مسودات اليوميات تُشفَّر حين يكون القفل مفعّلًا. ولا تدخل المسودات النسخة الاحتياطية ولا المزامنة.
 */
interface Draft { v: Record<string, unknown>; from: Record<string, unknown>; base: number; at: number; secret?: boolean }
const PRE = 'bunyan:draft:', mem = new Map<string, Draft>(), J = JSON.stringify;
const put = (k: string, s: string) => { try { localStorage.setItem(PRE + k, s); return true; } catch { return false; } };
const cut = (k: string) => { mem.delete(k); try { localStorage.removeItem(PRE + k); } catch { /* تخزين محجوب */ } };
const raw = (k: string): (Draft & { enc?: undefined }) | { enc: Sealed; at: number } | null => { try { return JSON.parse(localStorage.getItem(PRE + k) ?? 'null'); } catch { return null; } };
const keys = () => { try { return Object.keys(localStorage).filter(k => k.startsWith(PRE)).map(k => k.slice(PRE.length)); } catch { return []; } };
async function store(k: string, d: Draft) {
  if (d.secret && (await vaults()).length) { if (!isOpen()) return cut(k); const enc = await sealText(J(d)); if (mem.get(k) === d) put(k, J({ enc, at: d.at })); return; }
  if (mem.get(k) === d && !put(k, J(d)) && d.v.image) put(k, J({ ...d, v: { ...d.v, image: d.from.image } })); // الصورة قد تتجاوز سعة المسودات
}
export const clearDrafts = () => { for (const k of [...mem.keys(), ...keys()]) cut(k); };
/** عند تغيير القفل: ما كان نصًّا يُشفَّر، وما شُفِّر بمفتاح أُلغي يُعاد نصًّا قبل إلغائه. */
export async function rekeyDrafts(sealed: boolean) {
  for (const k of keys()) { const r = raw(k); if (!r) continue; if (sealed && !r.enc && r.secret) { mem.set(k, r); await store(k, r); } else if (!sealed && r.enc) { const t = await open(r.enc); if (t) put(k, t); else cut(k); } }
}
onVault(() => { if (!isOpen()) for (const [k, d] of mem) if (d.secret) mem.delete(k); });
for (const k of keys()) { const r = raw(k); if (!r || Date.now() - r.at > 30 * 864e5) cut(k); }

export function useDraft<T extends object>(key: string, init: () => T, { base = 0, secret = false }: { base?: number; secret?: boolean } = {}): [T, (v: T) => void, (save: () => unknown) => () => Promise<void>, ReactNode] {
  const { toast } = useApp(), [first] = useState(init);
  /** ما لم يغيّره المستخدم في المسودة يأخذ قيمته الجديدة، فلا تعود مسودة الأمس بتاريخ الأمس. */
  const join = (d: Draft): T | null => (d.base !== base ? null : { ...first, ...Object.fromEntries(Object.entries(d.v).filter(([k, x]) => J(x) !== J(d.from[k]))) } as T);
  const found = () => { const d = mem.get(key) ?? raw(key); return d && !('enc' in d) ? join(d) : null; };
  const [back, setBack] = useState(() => { const f = found(); return !!f && J(f) !== J(first); }), [v, setV] = useState<T>(() => found() ?? first), live = useRef({ v, saved: false, touched: back, timer: 0 as unknown as ReturnType<typeof setTimeout> | 0 });
  const flush = () => { const l = live.current; if (l.timer) { clearTimeout(l.timer); l.timer = 0; const d = mem.get(key); if (d) void store(key, d); } };
  const set = (n: T) => { const l = live.current; l.v = n; l.touched = true; setV(n); if (J(n) === J(first)) { clearTimeout(l.timer || undefined); l.timer = 0; l.touched = false; cut(key); return; }
    mem.set(key, { v: n as Record<string, unknown>, from: first as Record<string, unknown>, base, at: Date.now(), secret }); clearTimeout(l.timer || undefined); l.timer = setTimeout(flush, 300); };
  useEffect(() => {
    const l = live.current, r = mem.has(key) ? null : raw(key); let dead = false;
    if (r?.enc) void open(r.enc).then(t => { if (!t || dead || l.touched) return; const f = join(JSON.parse(t)); if (f && J(f) !== J(first)) { l.v = f; l.touched = true; setV(f); setBack(true); } });
    addEventListener('pagehide', flush); document.addEventListener('visibilitychange', flush);
    return () => { dead = true; removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', flush); flush(); if (l.touched && !l.saved) toast('بقي ما كتبته مسودة. تجده حين تفتح الورقة من جديد'); };
  }, []);
  const done = (save: () => unknown) => async () => { await save(); const l = live.current; clearTimeout(l.timer || undefined); l.timer = 0; l.saved = true; cut(key); };
  const bar = back ? <p className="draft"><span>هذه مسودتك التي لم تحفظها.</span><button type="button" className="link" onClick={() => { setBack(false); set(first); }}>ابدأ من جديد</button></p> : null;
  return [v, set, done, bar];
}
/** مسودة صفحة لا ورقة (تأمل الأسبوع): تتبع مفتاحها، وتُمحى بـ null. */
export function useKeep(key: string): [Record<string, string> | null, (v: Record<string, string> | null) => void] {
  const read = () => { const r = raw(key); return r && !r.enc ? ((r as Draft).v as Record<string, string>) : null; }, [s, setS] = useState(() => ({ key, v: read() }));
  const v = s.key === key ? s.v : read(); if (s.key !== key) setS({ key, v });
  return [v, n => { setS({ key, v: n }); if (n) put(key, J({ v: n, from: {}, base: 0, at: Date.now() })); else cut(key); }];
}
