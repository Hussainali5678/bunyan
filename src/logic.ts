import { add, db, patch, remove, stamp, type Entry, type Goal, type Habit, type Hifz, type Log, type Task } from './db';
import { addDays, addMonth, dayKey, diff, parse } from './dates';

export const emptyTask = (over: Partial<Task> = {}): Omit<Task, 'id' | 'createdAt' | 'updatedAt'> => ({
  title: '', note: '', date: '', time: '', priority: 'normal', area: 'self', steps: [], repeat: 'none', goalId: '', projectId: '', focus: '', doneAt: 0, doneDay: '', nextId: '', ...over,
});
export const emptyEntry = (over: Partial<Entry>): Omit<Entry, 'id' | 'createdAt' | 'updatedAt'> => ({
  type: 'idea', day: dayKey(), title: '', body: '', area: 'self', answers: {}, fav: false, image: '', reviewOn: '', settled: false, ...over,
});

/** الموعد التالي بعد اليوم، حتى لا تتراكم نسخ عن أيام فائتة. */
export function nextDate(date: string, repeat: Task['repeat'], today: string): string {
  const anchor = parse(date).getDate(); let d = date;
  do { d = repeat === 'daily' ? addDays(d, 1) : repeat === 'weekly' ? addDays(d, 7) : addMonth(d, anchor); } while (d <= today);
  return d;
}
export async function toggleTask(t: Task, today = dayKey()) {
  await db.transaction('rw', db.tasks, db.goals, db.gone, async () => {
    if (t.doneAt) {
      // التراجع يحذف النسخة التالية ما دامت لم تُنجز
      const next = t.nextId ? await db.tasks.get(t.nextId) : undefined;
      if (next && !next.doneAt) await remove('tasks', next.id);
      await patch('tasks', t.id, { doneAt: 0, doneDay: '', nextId: '' });
    } else {
      let nextId = '';
      if (t.repeat !== 'none') {
        const s = stamp(); nextId = s.id;
        await db.tasks.add({ ...t, ...s, date: nextDate(t.date || today, t.repeat, today), focus: '', nextId: '', steps: t.steps.map(x => ({ ...x, done: false })) });
      }
      await patch('tasks', t.id, { doneAt: Date.now(), doneDay: today, nextId });
    }
    const goal = t.goalId ? await db.goals.get(t.goalId) : undefined;
    if (goal?.steps.some(s => s.taskId === t.id)) await patch('goals', goal.id, { steps: goal.steps.map(s => (s.taskId === t.id ? { ...s, done: !t.doneAt } : s)) });
  });
}
/** التقدم من المراحل، ومن المهام المرتبطة التي ليست مرحلةً أصلًا، فلا يُحسب العمل مرتين. */
export function goalProgress(g: Goal, tasks: Task[]) {
  const linked = new Set(g.steps.map(s => s.taskId).filter(Boolean));
  const extra = tasks.filter(t => t.goalId === g.id && !linked.has(t.id) && (t.repeat === 'none' || t.doneAt));
  const total = g.steps.length + extra.length, done = g.steps.filter(s => s.done).length + extra.filter(t => t.doneAt).length;
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}
/** شطر الآية الثانية من الطلاق كما هو في نص المصحف: من «ومن يتق الله» إلى آخرها. */
export const takwa = (ayah: string) => { const i = ayah.indexOf('وَمَن '); return i < 0 ? '' : ayah.slice(i); };
/** ما أُدي من العادات وما استُحق في أيامها، من أول الأسبوع إلى اليوم. ولا تُحسب أيام قبل إنشاء العادة. */
export function habitWeek(habits: Habit[], logs: Log[], days: string[], today: string) {
  let due = 0, got = 0;
  for (const h of habits.filter(x => !x.archived)) { const from = dayKey(new Date(h.createdAt)); for (const d of days) { const hit = logs.some(l => l.refId === h.id && l.day === d); if (d > today || !(hit || (d >= from && h.days.includes(parse(d).getDay())))) continue; due++; if (hit) got++; } }
  return { got, due };
}
/** منحنى ناعم يمر بكل نقطة ولا يتجاوز قيمها، فلا يوحي بصعود لم يقع. */
export function curve(p: number[][]) {
  const n = p.length; if (!n) return '';
  const k = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0])), m = p.map((_, i) => (i === 0 ? k[0] ?? 0 : i === n - 1 ? k[n - 2] : k[i - 1] * k[i] <= 0 ? 0 : (2 * k[i - 1] * k[i]) / (k[i - 1] + k[i])));
  return `M${p[0][0]} ${p[0][1]}` + p.slice(1).map((q, i) => { const h = (q[0] - p[i][0]) / 3; return `C${[p[i][0] + h, p[i][1] + m[i] * h, q[0] - h, q[1] - m[i + 1] * h, q[0], q[1]].map(v => +v.toFixed(2)).join(' ')}`; }).join('');
}
export type Range = 'week' | 'month' | 'year';
/**
 * عدد ما أُنجز في كل يوم (أو شهر في مدى السنة)، من تواريخ الإنجاز المسجلة.
 * ليس نسبة: نقل المهمة إلى يوم آخر يمحو موعدها الأول، فلا يُعرف ما كان مستحقًا في يوم مضى.
 * ما قبل أول سجل يبقى null، والمقارنة null ما لم تغطِّ السجلات المدة السابقة كاملة. العبادات خارج العد.
 */
export function trend(tasks: Task[], habits: Habit[], logs: Log[], range: Range, today: string) {
  const days = [...tasks.filter(t => t.doneAt && t.doneDay && t.area !== 'faith').map(t => t.doneDay), ...logs.filter(l => l.kind !== 'hifz' && l.area !== 'faith').map(l => l.day)].filter(d => d <= today);
  const first = [...days, ...[...tasks, ...habits].map(r => dayKey(new Date(r.createdAt)))].reduce((a, b) => (a < b ? a : b), today);
  const len = range === 'week' ? 7 : range === 'month' ? 30 : 12, key = (d: string) => (range === 'year' ? d.slice(0, 7) + '-01' : d), back = (n: number) => { if (range !== 'year') return addDays(today, -n); const d = parse(key(today)); d.setMonth(d.getMonth() - n); return dayKey(d); };
  const by = new Map<string, number>(); for (const d of days) by.set(key(d), (by.get(key(d)) ?? 0) + 1);
  const span = (from: number) => Array.from({ length: len }, (_, i) => back(from - i)), sum = (l: string[]) => l.reduce((n, k) => n + (by.get(k) ?? 0), 0), now = span(len - 1), old = span(2 * len - 1);
  return { points: now.map(k => ({ key: k, n: k < key(first) ? null : by.get(k) ?? 0 })), total: sum(now), before: first <= old[0] ? sum(old) : null };
}
/** أقرب هدف لم يكتمل: ما لم يفت موعده أولًا، ثم ما بلا موعد، ثم المتأخر. */
export function nearestGoal(goals: Goal[], tasks: Task[], today: string): Goal | undefined {
  const rank = (g: Goal) => (!g.end ? 1 : g.end < today ? 2 : 0);
  return goals.filter(g => !g.archived && goalProgress(g, tasks).pct < 100).sort((a, b) => rank(a) - rank(b) || a.end.localeCompare(b.end) || a.createdAt - b.createdAt)[0];
}
/** يحوّل مراحل الهدف التي لا مهمة لها إلى مهام موزعة بالتساوي حتى موعده. */
export async function stepsToTasks(g: Goal, today = dayKey()) {
  const open = g.steps.filter(s => !s.done && !s.taskId); if (!open.length) return 0;
  const from = g.start > today ? g.start : today, span = g.end > from ? diff(from, g.end) : open.length - 1;
  const steps = [...g.steps];
  await db.transaction('rw', db.tasks, db.goals, async () => {
    for (let i = 0; i < open.length; i++) {
      const id = await add<Task>('tasks', emptyTask({ title: open[i].t, area: g.area, goalId: g.id, date: addDays(from, open.length === 1 ? Math.max(0, span) : Math.round((span * i) / (open.length - 1))) }));
      const at = steps.findIndex(s => s.id === open[i].id); steps[at] = { ...steps[at], taskId: id };
    }
    await patch('goals', g.id, { steps });
  });
  return open.length;
}
export async function toggleHabit(h: Habit, day: string) {
  const old = await db.logs.where('[refId+day]').equals([h.id, day]).first();
  if (old) return remove('logs', old.id);
  await add<Log>('logs', { kind: 'habit', refId: h.id, day, minutes: 0, area: h.area, label: h.title });
}
export const STAGES = [1, 2, 4, 7, 14, 30];
/** مراجعة متباعدة بسيطة: الإتقان يباعد الموعد، والتعثر يعيده إلى الغد. */
export function hifzNext(h: Pick<Hifz, 'stage'>, firm: boolean, today: string) {
  const stage = firm ? Math.min(h.stage + 1, STAGES.length - 1) : 0;
  return { stage, last: today, due: addDays(today, STAGES[stage]) };
}
export interface Brick { id: string; label: string; area: string; at: number }
const ENTRY_LABEL: Partial<Record<Entry['type'], string>> = { journal: 'يومية', review: 'مراجعة الأسبوع', soul: 'محاسبة', achievement: 'إنجاز', verse: 'تدبر آية', bag: 'تأمل الحقيبة' };
/** كل فعل منجز لبنة. لا تُرسم خانة لما لم يُنجز. */
export function bricks(tasks: Task[], logs: Log[], entries: Entry[], from: string, to: string): Brick[] {
  const inside = (d: string) => d >= from && d <= to;
  return [
    ...tasks.filter(t => t.doneAt && inside(t.doneDay)).map(t => ({ id: t.id, label: t.title, area: t.area, at: t.doneAt })),
    ...logs.filter(l => inside(l.day)).map(l => ({ id: l.id, label: l.label, area: l.area, at: l.createdAt })),
    ...entries.filter(e => ENTRY_LABEL[e.type] && inside(e.day)).map(e => ({ id: e.id, label: ENTRY_LABEL[e.type]!, area: ['soul', 'verse', 'bag'].includes(e.type) ? 'faith' : e.area, at: e.createdAt })),
  ].sort((a, b) => a.at - b.at);
}
/** بحث عربي لا يتأثر بالتشكيل ولا بصور الهمزة والتاء والياء. */
export const plain = (s: string) => s.normalize('NFC').replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED\u08F0-\u08F2]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
export const match = (q: string, ...f: string[]) => { const n = plain(q.trim()); return !n || f.some(x => plain(x).includes(n)); };
