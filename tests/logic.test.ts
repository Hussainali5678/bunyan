import 'fake-indexeddb/auto';
import { beforeEach, expect, test } from 'vitest';
import { add, db, exportAll, importAll, remove, wipe, type Goal, type Habit, type Log, type Task } from '../src/db';
import { addMonth, clock, count, dayKey, dayNow, left, week } from '../src/dates';
import { TAKWA } from '../src/content';
import { emptyEntry } from '../src/logic';
import { bricks, curve, emptyTask, goalProgress, habitWeek, match, nearestGoal, nextDate, stepsToTasks, toggleHabit, toggleTask, trend } from '../src/logic';
import quran from './quran.json';
beforeEach(wipe);
const T = '2026-12-29';
const goal = (o: Partial<Goal> = {}) => add<Goal>('goals', { title: 'هدف', why: '', horizon: 'year', area: 'study', start: '', end: '', steps: [], obstacles: '', parentId: '', archived: false, ...o });

test('التكرار لا يراكم الأيام الفائتة ويحفظ آخر الشهر', () => {
  expect(nextDate('2026-12-20', 'daily', T)).toBe('2026-12-30');
  expect(nextDate('2026-12-15', 'weekly', T)).toBe('2027-01-05');
  expect(addMonth('2026-01-31')).toBe('2026-02-28');
  expect(nextDate('2026-01-31', 'monthly', '2026-03-01')).toBe('2026-03-31');
});
test('إنجاز مهمة مكررة ينشئ التالية والتراجع يحذفها', async () => {
  const id = await add<Task>('tasks', emptyTask({ title: 'ورد', date: T, repeat: 'daily' }));
  await toggleTask((await db.tasks.get(id))!, T); expect(await db.tasks.count()).toBe(2);
  await toggleTask((await db.tasks.get(id))!, T); expect(await db.tasks.count()).toBe(1);
  expect((await db.tasks.get(id))!.doneAt).toBe(0);
});
test('تحويل مراحل الهدف إلى مهام مرة واحدة، والإنجاز يعود إلى الهدف', async () => {
  const id = await goal({ end: '2027-01-08', steps: ['أ', 'ب', 'ج'].map(t => ({ id: t, t, done: false })) });
  expect(await stepsToTasks((await db.goals.get(id))!, T)).toBe(3);
  expect(await stepsToTasks((await db.goals.get(id))!, T)).toBe(0);
  const ts = (await db.tasks.toArray()).sort((a, b) => a.date.localeCompare(b.date));
  expect(ts.map(t => t.date)).toEqual([T, '2027-01-03', '2027-01-08']);
  await toggleTask(ts[0], T);
  expect(goalProgress((await db.goals.get(id))!, await db.tasks.toArray())).toEqual({ total: 3, done: 1, pct: 33 });
});
test('العادة تتبدل، واللبنات تجمع المنجز وحده', async () => {
  const id = await add<Habit>('habits', { title: 'قراءة', area: 'culture', days: [0], archived: false }), h = (await db.habits.get(id))!;
  await toggleHabit(h, T); await add<Task>('tasks', emptyTask({ title: 'لم تنجز', date: T }));
  const all = async () => bricks(await db.tasks.toArray(), await db.logs.toArray(), [], T, T);
  expect(await all()).toHaveLength(1); await toggleHabit(h, T); expect(await all()).toHaveLength(0);
});
test('نسخ احتياطي واستعادة، والملف التالف لا يمس البيانات', async () => {
  const id = await goal(); const b = JSON.stringify(await exportAll()); await remove('goals', id);
  expect(await importAll(b)).toBe(1); expect(await db.goals.count()).toBe(1);
  await expect(importAll('{}')).rejects.toThrow(); await expect(importAll('{"app":"bunyan","version":1,"data":{"tasks":[{}]}}')).rejects.toThrow('تالف');
  expect(await db.goals.count()).toBe(1);
});
test('بحث عربي وتمييز عدد وأسبوع يبدأ السبت', () => {
  expect(match('اهداف', 'أَهْداف')).toBe(true); expect(match('مدرسه', 'المدرسة')).toBe(true);
  expect(count(2, 'مهمة', 'مهمتان', 'مهام', 'مهمة')).toBe('مهمتان'); expect(count(103, 'مهمة', 'مهمتان', 'مهام', 'مهمة')).toBe('١٠٣ مهام');
  expect(week(T, 6)[0]).toBe('2026-12-26');
});
test('المصحف كامل: ١١٤ سورة و٦٢٣٦ آية بلا فراغ', () => {
  const q = quran as unknown as [string, number, string[]][];
  expect(q).toHaveLength(114); expect(q.reduce((n, s) => n + s[2].length, 0)).toBe(6236); expect(q.every(s => s[2].every(v => v.trim()))).toBe(true);
});

test('المدة الباقية للهدف بالتمييز الصحيح', () => {
  expect([left('2026-12-28', T), left(T, T), left('2026-12-30', T), left('2026-12-31', T), left('2027-01-22', T), left('2027-03-31', T)]).toEqual(['تجاوز موعده', 'ينتهي اليوم', 'بقي يوم واحد', 'بقي يومان', 'بقي ٣ أسابيع', 'بقي ٣ أشهر']);
});
test('بطاقة اليوم تختار أقرب هدف جارٍ وتؤخر المتأخر والمكتمل والمؤرشف', async () => {
  const s = (done: boolean) => [{ id: 's', t: 'س', done }];
  const near = await goal({ end: '2027-01-10', steps: s(false) }); await goal({ end: '2027-05-01' }); const late = await goal({ end: '2026-12-01' });
  await goal({ end: '2026-12-30', steps: s(true) }); await goal({ end: '2026-12-30', archived: true });
  expect(nearestGoal(await db.goals.toArray(), [], T)?.id).toBe(near);
  expect(nearestGoal((await db.goals.toArray()).filter(g => g.id === late), [], T)?.id).toBe(late);
  expect(nearestGoal([], [], T)).toBeUndefined();
});
test('عادات الأسبوع تحسب الأيام المستحقة منذ إنشاء العادة فقط', () => {
  const h = (o: Partial<Habit> = {}) => ({ id: 'h', title: '', area: 'self', days: [0, 1, 2, 3, 4, 5, 6], archived: false, createdAt: new Date(2026, 11, 26, 9).getTime(), updatedAt: 0, ...o }) as Habit, l = (day: string) => ({ id: day, kind: 'habit', refId: 'h', day, minutes: 0, area: 'self', label: '', createdAt: 0, updatedAt: 0 }) as Log, w = week(T, 6);
  expect(habitWeek([h()], [l('2026-12-26'), l('2026-12-28')], w, T)).toEqual({ got: 2, due: 4 });
  expect(habitWeek([h({ createdAt: new Date(2026, 11, 29, 9).getTime() })], [l(T)], w, T)).toEqual({ got: 1, due: 1 });
  expect(habitWeek([h({ archived: true })], [], w, T)).toEqual({ got: 0, due: 0 });
});
test('آية الصفحة الأولى هي نص المصحف حرفًا وحركة', () => {
  const ayah = (quran as unknown as [string, number, string[]][])[64][2][1]; expect(ayah.endsWith(TAKWA)).toBe(true);
  const bare = TAKWA.replace(/[^\u0621-\u064A\u0671 ]/g, '');
  expect(bare).toBe('ومن يتق ٱلله يجعل له مخرجا');
});
test('خط الإنجاز من السجلات الفعلية: لا نقاط قبل أول سجل ولا مقارنة ناقصة ولا عبادات', () => {
  const at = (d: string) => { const [y, m, n] = d.split('-').map(Number); return new Date(y, m - 1, n, 9).getTime(); }, task = (d: string, area = 'work') => ({ ...emptyTask({ title: d, area, date: d, doneAt: at(d), doneDay: d }), id: d + area, createdAt: at(d), updatedAt: 0 }) as Task;
  const few = [task('2026-12-27'), task('2026-12-27', 'faith'), task(T)], a = trend(few, [], [], 'week', T);
  expect(a.points.map(p => p.n)).toEqual([null, null, null, null, 1, 0, 1]); expect(a.total).toBe(2); expect(a.before).toBeNull();
  const long = [...few, task('2026-12-16'), task('2026-12-20')], b = trend(long, [], [], 'week', T);
  expect(b.points[0].n).toBe(0); expect(b.before).toBe(2);
  const y = trend(long, [], [], 'year', T); expect(y.points.length).toBe(12); expect(y.points[11]).toEqual({ key: '2026-12-01', n: 4 }); expect(y.points[10].n).toBeNull();
  expect(trend([], [], [], 'month', T).total).toBe(0);
});
test('منحنى الخط يمر بالنقاط ولا يتجاوز أعلاها وأدناها', () => {
  const p = [[300, 100], [200, 20], [100, 60], [0, 60]], c = curve(p); expect(c.match(/C/g)?.length).toBe(3);
  const ys = c.replace(/[MC]/g, ' ').trim().split(/ +/).map(Number).filter((_, i) => i % 2); expect(Math.min(...ys)).toBeGreaterThanOrEqual(20); expect(Math.max(...ys)).toBeLessThanOrEqual(100);
  expect(curve([])).toBe('');
});
test('اليوم يبدأ الثالثة فجرًا للجديد، وما سُجل من قبل يبقى بتاريخه', async () => {
  expect(dayNow(new Date(2026, 11, 30, 2, 59))).toBe('2026-12-29'); expect(dayNow(new Date(2026, 11, 30, 3, 0))).toBe('2026-12-30'); expect(dayNow(new Date(2027, 0, 1, 1))).toBe('2026-12-31'); expect(dayKey(new Date(2026, 11, 30, 1))).toBe('2026-12-30');
  expect(emptyEntry({}).day).toBe(dayNow());
  const id = await add<Task>('tasks', emptyTask({ title: 'سهرة', date: '2026-12-30', doneAt: new Date(2026, 11, 30, 1).getTime(), doneDay: '2026-12-30' })), b = JSON.stringify(await exportAll()); await wipe(); await importAll(b);
  expect((await db.tasks.get(id))!).toMatchObject({ date: '2026-12-30', doneDay: '2026-12-30' });
});
test('وقت المهمة يُعرض بالأرقام العربية', () => { expect(clock('14:30')).toMatch(/^٢:٣٠/); expect(clock('')).toBe(''); });
