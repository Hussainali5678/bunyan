import Dexie, { type Table } from 'dexie';

/** كل سجل يحمل معرّفًا عالميًا ووقت تعديل، ليصلح للمزامنة لاحقًا دون تغيير البنية. */
export interface Base { id: string; createdAt: number; updatedAt: number }
export interface Step { id: string; t: string; done: boolean; taskId?: string }
export type Priority = 'urgent' | 'high' | 'normal';
export type Repeat = 'none' | 'daily' | 'weekly' | 'monthly';
export interface Task extends Base {
  title: string; note: string; date: string; time: string; priority: Priority; area: string;
  steps: Step[]; repeat: Repeat; goalId: string; projectId: string; focus: string; doneAt: number; doneDay: string; nextId: string;
}
export interface Goal extends Base {
  title: string; why: string; horizon: 'year' | 'month' | 'week'; area: string; start: string; end: string;
  steps: Step[]; obstacles: string; parentId: string; archived: boolean;
}
export interface Project extends Base { title: string; note: string; area: string; goalId: string; end: string; status: 'plan' | 'doing' | 'done' }
export interface Habit extends Base { title: string; area: string; days: number[]; archived: boolean; /** ما يسبقها في اليوم، ليذكّر بها */ after?: string }
/** سجل موحد لكل فعل مؤرخ: عادة، وقت قراءة أو تعلم، مراجعة حفظ. */
export interface Log extends Base { kind: 'habit' | 'read' | 'learn' | 'hifz'; refId: string; day: string; minutes: number; area: string; label: string }
export type EntryType = 'journal' | 'idea' | 'event' | 'achievement' | 'quote' | 'decision' | 'review' | 'soul' | 'verse' | 'bag';
export interface Entry extends Base {
  type: EntryType; day: string; title: string; body: string; area: string; answers: Record<string, string>; fav: boolean;
  image: string; reviewOn: string; settled: boolean;
  /** اليوميات والمحاسبة حين يُفعَّل القفل */ enc?: Sealed; encImg?: Sealed; locked?: boolean; noimg?: boolean;
}
export interface Sealed { k: string; iv: string; d: string }
export interface Book extends Base { title: string; author: string; area: string; status: 'want' | 'reading' | 'done'; pages: number; page: number; start: string; end: string; summary: string }
export interface Track extends Base { title: string; area: string; items: Step[]; note: string }
export interface Hifz extends Base { surah: number; from: number; to: number; stage: number; due: string; last: string }
export interface Setting { key: string; value: unknown; u?: number }
export interface Gone { id: string; table: string; at: number; bucket?: string }

class BunyanDB extends Dexie {
  tasks!: Table<Task, string>; goals!: Table<Goal, string>; projects!: Table<Project, string>; habits!: Table<Habit, string>;
  logs!: Table<Log, string>; entries!: Table<Entry, string>; books!: Table<Book, string>; tracks!: Table<Track, string>;
  hifz!: Table<Hifz, string>; settings!: Table<Setting, string>; gone!: Table<Gone, string>;
  constructor(name = 'bunyan') {
    super(name);
    this.version(1).stores({
      tasks: 'id,date,doneDay,goalId,projectId', goals: 'id,horizon,area,parentId', projects: 'id,status,goalId', habits: 'id',
      logs: 'id,day,refId,kind,[refId+day]', entries: 'id,type,day', books: 'id,status', tracks: 'id', hifz: 'id,due', settings: 'key', gone: 'id',
    });
  }
}
export const db = new BunyanDB();
export const TABLES = ['tasks', 'goals', 'projects', 'habits', 'logs', 'entries', 'books', 'tracks', 'hifz', 'settings'] as const;
export type RecordTable = Exclude<(typeof TABLES)[number], 'settings'>;

export const uid = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);
export const stamp = () => { const n = Date.now(); return { id: uid(), createdAt: n, updatedAt: n }; };

export async function add<T extends Base>(table: RecordTable, data: Omit<T, keyof Base>): Promise<string> {
  const row = { ...stamp(), ...data } as T;
  await db.table(table).add(row);
  return row.id;
}
export const patch = (table: RecordTable, id: string, data: object) => db.table(table).update(id, { ...data, updatedAt: Date.now() });
/** السجلات اليومية تُجمع بالشهر عند المزامنة، وما سواها وثيقة لكل سجل. */
export const bucketOf = (table: string, r: { id: string; day?: string }) => (table === 'logs' && r.day ? `m${r.day.slice(0, 7)}` : r.id);
export async function remove(table: RecordTable, id: string) {
  await db.transaction('rw', db.table(table), db.gone, async () => {
    const row = await db.table(table).get(id);
    await db.table(table).delete(id);
    await db.gone.put({ id, table, at: Date.now(), bucket: row ? bucketOf(table, row) : id });
  });
}

export interface Backup { app: 'bunyan'; version: 1; at: string; data: Record<string, unknown[]> }
export async function exportAll(): Promise<Backup> {
  const data: Record<string, unknown[]> = {};
  for (const t of TABLES) data[t] = await db.table(t).toArray();
  return { app: 'bunyan', version: 1, at: new Date().toISOString(), data };
}
/** أحوال هذا الجهاز وحده، فلا تأتي من نسخة. */ const HERE = ['sync', 'backup'];
/** يتحقق من الملف كاملًا قبل أن يمس البيانات الحالية، ثم يستبدلها دفعة واحدة. */
export async function importAll(text: string): Promise<number> {
  let b: Backup;
  try { b = JSON.parse(text); } catch { throw new Error('النص ليس نسخة احتياطية صالحة. تأكد من نسخه كاملًا.'); }
  if (b?.app !== 'bunyan' || b.version !== 1 || typeof b.data !== 'object' || !b.data) throw new Error('هذا الملف ليس نسخة احتياطية من بُنيان.');
  for (const t of TABLES) {
    const rows = b.data[t] ?? [];
    const key = t === 'settings' ? 'key' : 'id';
    if (!Array.isArray(rows) || rows.some(r => !r || typeof (r as Record<string, unknown>)[key] !== 'string')) throw new Error('الملف تالف، ولم تتغير بياناتك.');
  }
  let n = 0; const now = Date.now();
  await db.transaction('rw', [...TABLES.map(t => db.table(t)), db.gone], async () => {
    for (const t of TABLES) {
      const old = (await db.table(t).toArray()) as { id: string; key?: string }[], rows = (b.data[t] ?? []) as Record<string, unknown>[];
      await db.table(t).clear();
      if (t === 'settings') { await db.table(t).bulkAdd([...rows.filter(r => !HERE.includes(r.key as string)).map(r => ({ ...r, u: now })), ...old.filter(o => HERE.includes(o.key!))]); continue; }
      // النسخة المستعادة هي المعتمدة، حتى على الأجهزة المتزامنة
      const keep = new Set(rows.map(r => r.id));
      await db.gone.bulkPut(old.filter(o => !keep.has(o.id)).map(o => ({ id: o.id, table: t, at: now, bucket: bucketOf(t, o) })));
      await db.gone.bulkDelete([...keep] as string[]);
      await db.table(t).bulkAdd(rows.map(r => ({ ...r, updatedAt: now }))); n += rows.length;
    }
  });
  return n;
}
export async function wipe() { for (const t of TABLES) await db.table(t).clear(); await db.gone.clear(); }
