import { createContext, useContext } from 'react';
import { db, remove, type RecordTable } from './db';
import { AREAS } from './content';
import { setKV } from './store';
import type { Cover } from './Scene';
export { useAll, useKV, useVaulted, setKV } from './store';

export interface Prefs { name: string; ready: boolean; theme: 'auto' | 'light' | 'dark'; scene: Cover | ''; weekStart: number; hijri: number; spirit: boolean; knowledge: boolean; areas: string[]; remind: { pact: string; audit: string; journal: string; review: string } }
export const DEFAULTS: Prefs = { name: '', ready: false, theme: 'light', scene: '', weekStart: 6, hijri: 0, spirit: true, knowledge: true, areas: AREAS.map(a => a.id), remind: { pact: '05:30', audit: '21:30', journal: '21:30', review: '' } };
export const savePrefs = async (p: Partial<Prefs>) => { const old = (await db.settings.get('prefs'))?.value as Prefs | undefined; await setKV('prefs', { ...DEFAULTS, ...old, ...p }); };

/** القبة هي الأصل لمن أظهر المرابطة، والجبال لمن أخفاه، ما لم يختر المستخدم بنفسه. */
export const coverOf = (p: Prefs): Cover => p.scene || (p.spirit ? 'dome' : 'hills');
export interface Toast { text: string; undo?: () => void }
export interface Ctx { today: string; prefs: Prefs; toast: (t: Toast | string) => void; go: (v: string) => void; compose: (day?: string) => void }
export const AppCtx = createContext<Ctx>(null!);
export const useApp = () => useContext(AppCtx);
export function useDelete() {
  const { toast } = useApp();
  return async (table: RecordTable, row: { id: string }, name: string) => {
    const raw = await db.table(table).get(row.id); await remove(table, row.id);
    toast({ text: `حُذف «${name.slice(0, 28)}»`, undo: async () => { await db.gone.delete(row.id); await db.table(table).put({ ...raw, updatedAt: Date.now() }); } });
  };
}
