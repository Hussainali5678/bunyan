import { db } from '../db';
import { MUR, murRows, openValue, sealValue } from '../vault';
import { adopt, type MurState } from './engine.js';
/** سجل المرابطة في قاعدة بُنيان: صف للحال العامة وصف لكل يوم، فتشمله النسخة الاحتياطية والمزامنة والقفل، ولا يغلب جهازٌ جهازًا إلا في اليوم نفسه. */
const last = new Map<string, string>(), stamps = new Map<string, number>(); let queue: Promise<unknown> = Promise.resolve(), waiting = 0;
const split = (s: MurState) => { const { days, ...main } = s, out = new Map<string, unknown>([[MUR, main]]); for (const [d, v] of Object.entries(days)) out.set(`${MUR}:${d}`, v); return out; };
export class Locked extends Error {}
export async function load(): Promise<MurState> {
  await queue; const days: Record<string, unknown> = {}; let main: unknown = null; const seen = new Map<string, string>(), at = new Map<string, number>();
  for (const r of await murRows()) { const v = await openValue(r.value); if (v === undefined) throw new Locked(); at.set(r.key, r.u ?? 1); if (v === null) continue; seen.set(r.key, JSON.stringify(v)); if (r.key === MUR) main = v; else days[r.key.slice(MUR.length + 1)] = v; }
  last.clear(); stamps.clear(); seen.forEach((v, k) => last.set(k, v)); at.forEach((v, k) => stamps.set(k, v));
  return adopt({ ...(main as object | null), days });
}
/** يكتب ما تغيّر وحده. اليوم المحذوف يُحفظ فارغًا ليصل حذفه إلى الأجهزة الأخرى. */
export function save(s: MurState): Promise<void> {
  const now = split(s), todo: [string, string | null][] = [];
  for (const [k, v] of now) { const t = JSON.stringify(v); if (last.get(k) !== t) { todo.push([k, t]); last.set(k, t); } }
  for (const k of [...last.keys()]) if (!now.has(k)) { todo.push([k, null]); last.delete(k); }
  if (!todo.length) return Promise.resolve();
  waiting++;
  const run = queue.then(async () => { for (const [k, t] of todo) { const u = Math.max(Date.now(), (stamps.get(k) ?? 0) + 1); try { const value = await sealValue(t === null ? null : JSON.parse(t)); stamps.set(k, u); await db.settings.put({ key: k, value, u }); } catch (e) { last.delete(k); throw e; } } }).finally(() => { waiting--; });
  queue = run.catch(() => {}); return run;
}
/** هل في القاعدة ما لم نكتبه نحن: مزامنة أو نسخة مستعادة. */
export const changedOutside = async () => { if (waiting) return false; const rows = await murRows(); if (waiting) return false; return rows.some(r => stamps.get(r.key) !== (r.u ?? 1)) || [...stamps.keys()].some(k => !rows.some(r => r.key === k)); };
