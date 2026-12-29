import { useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useTransform } from 'motion/react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, List, ListTodo, Star, Sunrise, Trash2 } from 'lucide-react';
import { add, db, patch, type Goal, type Priority, type Project, type Repeat, type Task } from './db';
import { area } from './content';
import { addDays, addMonth, count, dayName, fmt, fmtMonth, num, parse, rel } from './dates';
import { emptyTask, match, toggleTask } from './logic';
import { useAll, useApp, useDelete } from './state';
import { AreaPick, Empty, More, Pick, Seg, Select, Sheet, Steps, Text, Tick, Title, spring, useClose } from './ui';

export const PRI: [Priority, string][] = [['urgent', 'عاجل'], ['high', 'مهم'], ['normal', 'عادي']];
const REP: [Repeat, string][] = [['none', 'مرة واحدة'], ['daily', 'كل يوم'], ['weekly', 'كل أسبوع'], ['monthly', 'كل شهر']];
const rank = (t: Task) => PRI.findIndex(p => p[0] === t.priority);
export const sortTasks = (a: Task, b: Task) => (a.date || '9').localeCompare(b.date || '9') || rank(a) - rank(b) || (a.time || '9').localeCompare(b.time || '9') || a.createdAt - b.createdAt;
async function setFocus(id: string, day: string, date: string) { if (day) for (const o of await db.tasks.filter(x => x.focus === day && x.id !== id).toArray()) await patch('tasks', o.id, { focus: '' }); await patch('tasks', id, { focus: day, ...(day && !date ? { date: day } : {}) }); }

export function TaskSheet({ task, init, onClose }: { task?: Task; init?: Partial<Task>; onClose: () => void }) {
  const { today, toast } = useApp(); const [t, set] = useState(() => task ?? emptyTask({ date: today, ...init })), up = (p: Partial<Task>) => set({ ...t, ...p } as Task), [pick, setPick] = useState(!!task && !!t.date && t.date !== today && t.date !== addDays(today, 1));
  const goals = useAll<Goal>('goals').filter(g => !g.archived || g.id === t.goalId), projects = useAll<Project>('projects'), tom = addDays(today, 1), D: [string, string][] = [[today, 'اليوم'], [tom, 'غدًا'], ['', 'بلا موعد']];
  return <Sheet title={task ? 'المهمة' : 'مهمة جديدة'} saveLabel={task ? 'حفظ' : 'أضف'} valid={!!t.title.trim()} onClose={onClose} onSave={async () => { const d = { ...t, title: t.title.trim(), date: t.repeat !== 'none' && !t.date ? today : t.date }; if (task) return patch('tasks', task.id, d); await add<Task>('tasks', d); if (d.date !== today) toast(d.date ? `أضيفت إلى ${rel(d.date, today)}` : 'أضيفت بلا موعد. تجدها في المهام'); }}>
    <Title label="المهمة" placeholder="ما الذي تريد إنجازه؟" value={t.title} set={title => up({ title })} focus={!task} />
    <div className="chips" role="group" aria-label="الموعد">{D.map(([v, n]) => <button type="button" key={n} className="chip" aria-pressed={!pick && t.date === v} onClick={() => { setPick(false); up({ date: v }); }}>{n}</button>)}{pick ? <input className="chip-date" type="date" aria-label="التاريخ" value={t.date} onChange={e => up({ date: e.target.value })} /> : <button type="button" className="chip" onClick={() => setPick(true)}><CalendarDays />يوم آخر</button>}</div>
    {task && t.steps.length > 0 && <Steps tick label="الخطوات" value={t.steps} set={steps => up({ steps })} placeholder="خطوة أخرى" />}
    <More><Text label="الوقت" type="time" value={t.time} set={time => up({ time })} /><Pick label="الأولوية" value={t.priority} set={priority => up({ priority })} options={PRI} /><Pick label="التكرار" value={t.repeat} set={repeat => up({ repeat })} options={REP} /><AreaPick value={t.area} set={a => up({ area: a })} />{!(task && t.steps.length) && <Steps label="خطوات أصغر" value={t.steps} set={steps => up({ steps })} placeholder="أول خطوة" />}<Text label="ملاحظة" area value={t.note} set={note => up({ note })} /><Select label="يخدم هدف" value={t.goalId} set={goalId => up({ goalId })} options={goals} none="بلا هدف" /><Select label="ضمن مشروع" value={t.projectId} set={projectId => up({ projectId })} options={projects} none="بلا مشروع" /></More>
    {task && <TaskActs task={task} />}</Sheet>;
}
function TaskActs({ task }: { task: Task }) { const { today, toast } = useApp(), del = useDelete(), close = useClose(), on = task.focus === today; return <div className="sheet-acts">{!task.doneAt && <><button type="button" onClick={() => { void setFocus(task.id, on ? '' : today, task.date); close(); }}><Star fill={on ? 'currentColor' : 'none'} />{on ? 'أزل من أولوية اليوم' : 'أولوية اليوم'}</button><button type="button" onClick={() => { void patch('tasks', task.id, { date: addDays(today, 1), focus: '' }); toast('نُقلت إلى الغد'); close(); }}><Sunrise />إلى الغد</button></>}<button type="button" className="danger" onClick={() => { void del('tasks', task, task.title); close(); }}><Trash2 />حذف</button></div>; }

/** اسحب إلى اليمين للإنجاز، وإلى اليسار للغد. الأزرار نفسها داخل المهمة لمن لا يسحب. */
export function TaskRow({ t, big }: { t: Task; big?: boolean }) {
  const [open, setOpen] = useState(false), { today, toast } = useApp(), x = useMotionValue(0), done = !!t.doneAt, steps = t.steps.filter(s => s.done).length, a = useTransform(x, [0, 90], [0, 1]), b = useTransform(x, [-90, 0], [1, 0]);
  const meta = [t.priority !== 'normal' && !done && PRI[rank(t)][1], t.date && t.date !== today && rel(t.date, today), t.time, t.repeat !== 'none' && REP.find(r => r[0] === t.repeat)![1], t.steps.length > 0 && `${num(steps)} من ${num(t.steps.length)}`].filter(Boolean) as string[];
  return <motion.li layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={spring} className={`row ${done ? 'done' : ''} ${big ? 'big' : ''}`}>
    <motion.div className="under ok" style={{ opacity: a }} aria-hidden="true"><Check /></motion.div><motion.div className="under later" style={{ opacity: b }} aria-hidden="true"><Sunrise /></motion.div>
    <motion.div className="face" style={{ x }} drag={done ? false : 'x'} dragDirectionLock dragConstraints={{ left: 0, right: 0 }} dragElastic={0.55} dragSnapToOrigin onDragEnd={(_, i) => { if (i.offset.x > 90) void toggleTask(t, today); else if (i.offset.x < -90) { const from = t.date; void patch('tasks', t.id, { date: addDays(today, 1), focus: '' }); toast({ text: 'نُقلت إلى الغد', undo: () => void patch('tasks', t.id, { date: from }) }); } }}>
      <Tick on={done} label={`إنجاز ${t.title}`} color={area(t.area).color} onClick={() => void toggleTask(t, today)} /><button className="row-main" onClick={() => setOpen(true)}><strong>{t.title}</strong>{meta.length > 0 && <span className={`meta ${t.priority === 'urgent' && !done ? 'hot' : ''}`}>{meta.map(m => <span key={m}>{m}</span>)}</span>}</button>{big && <Star className="gold" fill="currentColor" />}</motion.div>
    {open && <TaskSheet task={t} onClose={() => setOpen(false)} />}</motion.li>;
}
export const TaskList = ({ list }: { list: Task[] }) => <ul className="list"><AnimatePresence initial={false} mode="popLayout">{list.map(t => <TaskRow key={t.id} t={t} />)}</AnimatePresence></ul>;
export function Tasks() {
  const all = useAll<Task>('tasks'), { today, compose } = useApp(); const [f, setF] = useState('open'), [q, setQ] = useState(''), [day, setDay] = useState(today), [lim, setLim] = useState(60);
  const cal = f === 'cal', on = (t: Task) => (t.doneAt ? t.doneDay : t.date), found = all.filter(t => match(q, t.title, t.note)), open = found.filter(t => !t.doneAt).sort(sortTasks);
  const groups: [string, Task[]][] = q ? [['النتائج', found.sort(sortTasks)]] : cal ? [[rel(day, today), all.filter(t => on(t) === day).sort(sortTasks)]] : f === 'done' ? [['', found.filter(t => t.doneAt).sort((a, b) => b.doneAt - a.doneAt)]] : [['من أيام سابقة', open.filter(t => t.date && t.date < today)], ['اليوم', open.filter(t => t.date === today)], ['القادم', open.filter(t => t.date > today)], ['بلا موعد', open.filter(t => !t.date)]];
  const some = groups.some(g => g[1].length);
  return <><Seg tabs={[['open', 'القائمة'], ['cal', 'التقويم'], ['done', 'المنجزة']]} value={f} set={setF} />{all.length > 7 && !cal && <input type="search" aria-label="بحث في المهام" placeholder="ابحث" value={q} onChange={e => setQ(e.target.value)} />}
    {cal && !q && <Month day={day} set={setDay} marks={k => all.filter(t => on(t) === k).map(t => area(t.area).color)} />}
    {groups.map(([n, l]) => l.length > 0 && <section key={n}>{n && <h3>{n}{n === 'من أيام سابقة' && <button className="link" onClick={async () => { for (const t of l) await patch('tasks', t.id, { date: today }); }}>انقلها إلى اليوم</button>}</h3>}<TaskList list={l.slice(0, lim)} />{l.length > lim && <button className="link" onClick={() => setLim(lim + 100)}>أظهر المزيد</button>}</section>)}
    {!some && <Empty icon={cal ? CalendarDays : f === 'done' ? List : ListTodo} text={q ? 'لا توجد مهمة بهذا النص.' : f === 'done' ? 'ما تنجزه يظهر هنا.' : cal ? 'لا شيء في هذا اليوم.' : 'لا مهام قادمة.'} action={q || f === 'done' ? undefined : 'أضف مهمة'} onClick={() => compose(cal ? day : today)} />}</>;
}
export function Month({ day, set, marks }: { day: string; set: (k: string) => void; marks: (k: string) => string[] }) {
  const { prefs, today } = useApp(), first = day.slice(0, 8) + '01', lead = (parse(first).getDay() - prefs.weekStart + 7) % 7, n = new Date(+day.slice(0, 4), +day.slice(5, 7), 0).getDate();
  return <div className="card month"><div className="month-h"><button className="icon" aria-label="الشهر السابق" onClick={() => set(addDays(first, -1).slice(0, 8) + '01')}><ChevronRight /></button><b>{fmtMonth(day)}</b><button className="icon" aria-label="الشهر التالي" onClick={() => set(addMonth(first))}><ChevronLeft /></button></div><div className="grid7">{Array.from({ length: 7 }, (_, i) => <span key={i} className="dow">{dayName((prefs.weekStart + i) % 7, 'narrow')}</span>)}{Array.from({ length: lead }, (_, i) => <i key={i} />)}{Array.from({ length: n }, (_, i) => { const k = addDays(first, i), m = marks(k); return <button key={k} className={k === today ? 'today' : ''} aria-pressed={k === day} aria-label={`${fmt(k)}، ${count(m.length, 'عنصر', 'عنصران', 'عناصر', 'عنصرًا')}`} onClick={() => set(k)}>{num(i + 1)}<span>{m.slice(0, 3).map((c, j) => <i key={j} style={{ background: c }} />)}</span></button>; })}</div></div>;
}
