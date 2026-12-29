import { useSyncExternalStore } from 'react';
import { liveQuery } from 'dexie';
import { TABLES, db, type Entry, type RecordTable, type Setting } from './db';
import { onVault, openEntry } from './vault';
/** نسخة واحدة من البيانات في الذاكرة، تُحمَّل قبل أول رسم، فلا تومض القوائم فارغة عند التنقل. */
const data = new Map<string, unknown[]>(TABLES.map(t => [t, []])), subs = new Map<string, Set<() => void>>(TABLES.map(t => [t, new Set()]));
const all = new Set<() => void>(); let entriesRaw: Entry[] = [], turn = 0;
const set = (t: string, rows: unknown[]) => { data.set(t, rows); subs.get(t)!.forEach(f => f()); all.forEach(f => f()); };
async function entries() { const me = ++turn, rows = await Promise.all(entriesRaw.map(openEntry)); if (me === turn) set('entries', rows); }
export function initStore() {
  onVault(() => void entries());
  return Promise.all(TABLES.map(t => new Promise<void>((ok, no) => liveQuery(() => db.table(t).toArray()).subscribe({ next: async rows => { if (t === 'entries') { entriesRaw = rows as Entry[]; await entries(); } else set(t, rows); ok(); }, error: no }))));
}
export const onAnyChange = (f: () => void) => { all.add(f); return () => { all.delete(f); }; };
const sub = (t: string) => (f: () => void) => { subs.get(t)!.add(f); return () => { subs.get(t)!.delete(f); }; }; const S = Object.fromEntries(TABLES.map(t => [t, sub(t)]));
export const useAll = <T,>(t: RecordTable): T[] => useSyncExternalStore(S[t], () => data.get(t)!) as T[];
export const useKV = <T,>(key: string, d: T): T => { const s = useSyncExternalStore(S.settings, () => data.get('settings')!) as Setting[]; return (s.find(x => x.key === key)?.value as T) ?? d; };
export const useVaulted = () => (useSyncExternalStore(S.settings, () => data.get('settings')!) as Setting[]).some(x => x.key.startsWith('vault:') && x.value);
export const setKV = (key: string, value: unknown) => db.settings.put({ key, value, u: Date.now() });
