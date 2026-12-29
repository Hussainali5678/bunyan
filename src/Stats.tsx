import { BookOpen, Flag, FolderKanban, ListTodo, Milestone, Repeat2, type LucideIcon } from 'lucide-react';
import type { Book, Entry, Goal, Habit, Log, Project, Task } from './db';
import { area } from './content';
import { count, left, num, week } from './dates';
import { bricks, goalProgress, habitWeek, nearestGoal } from './logic';
import { Numbers } from './Mine';
import { useAll, useApp } from './state';
import { Trend } from './Trend';
import { Wall } from './ui';

/** قسم الإحصاءات: الخط، ثم ما أُنجز وما بقي، ثم تقدم كل هدف، ثم الأرقام التفصيلية. */
export default function Stats() {
  const { today, prefs, go } = useApp(), tasks = useAll<Task>('tasks'), logs = useAll<Log>('logs'), entries = useAll<Entry>('entries'), goals = useAll<Goal>('goals').filter(g => !g.archived), w = week(today, prefs.weekStart), b = bricks(tasks, logs, entries, w[0], w[6]);
  return <><Trend /><Overview days={w} /><div className="card walls"><Wall items={b} rows={2} caption={b.length ? `${count(b.length, 'لبنة واحدة', 'لبنتان', 'لبنات', 'لبنة')} هذا الأسبوع` : 'أنجز شيئًا لتضع أول لبنة'} /></div><GoalNow />
    {goals.length > 0 && <button className="card levels" onClick={() => go('plan-goals')}><h3>مستوى التقدم في أهدافك</h3>{goals.map(g => { const p = goalProgress(g, tasks); return <span className="hbar" key={g.id}><span>{g.title}</span><b>{p.total ? `${num(p.done)} من ${num(p.total)}` : 'بلا مراحل'}</b><i><i style={{ width: `${p.pct}%`, background: area(g.area).color }} /></i></span>; })}</button>}
    <Numbers /></>;
}
/** ما أُنجز وما بقي في كل قسم، ويُضغط فيفتح قسمه. لا يظهر لمن لم يبدأ بعد. */
function Overview({ days }: { days: string[] }) {
  const { today, prefs, go } = useApp(), tasks = useAll<Task>('tasks'), habits = useAll<Habit>('habits'), logs = useAll<Log>('logs'), mine = tasks.filter(t => (t.doneAt ? t.doneDay === today : t.date === today || t.focus === today)), all = useAll<Goal>('goals'), goals = all.filter(g => !g.archived || goalProgress(g, tasks).pct === 100), projects = useAll<Project>('projects'), books = useAll<Book>('books'), h = habitWeek(habits, logs, days, today), steps = goals.flatMap(g => g.steps); if (!tasks.length && !all.length && !habits.length && !books.length && !projects.length) return null;
  const L: [string, string, LucideIcon, string, number, number][] = [['plan-goals', 'الأهداف', Flag, '#12a67c', goals.filter(g => goalProgress(g, tasks).pct === 100).length, goals.length], ['plan-goals', 'مراحل الأهداف', Milestone, '#12a67c', steps.filter(s => s.done).length, steps.length], ['plan-tasks', 'مهام اليوم', ListTodo, '#3f86e0', mine.filter(t => t.doneAt).length, mine.length], ['plan-habits', 'عادات الأسبوع', Repeat2, '#e0a02a', h.got, h.due], ['plan-projects', 'المشاريع', FolderKanban, '#8579e0', projects.filter(p => p.status === 'done').length, projects.length], ...(prefs.knowledge ? [['mine-books', 'الكتب', BookOpen, '#17a9b8', books.filter(b => b.status === 'done').length, books.length] as [string, string, LucideIcon, string, number, number]] : [])];
  return <div className="glance">{L.map(([to, name, I, c, done, of]) => <button key={name} style={{ ['--c' as string]: c }} onClick={() => go(to)}><span className="g-h"><I />{name}</span>{of ? <><b>{num(done)}<small> من {num(of)}</small></b><i><i style={{ width: `${(done / of) * 100}%` }} /></i><span>{done === of ? 'اكتملت' : `بقي ${num(of - done)}`}</span></> : <span className="g-0">لا شيء بعد</span>}</button>)}</div>;
}
/** أقرب هدف جارٍ، ليبقى ظاهرًا قرب مهام اليوم. لا يظهر لمن ليس له هدف. */
function GoalNow() { const { today, go } = useApp(), tasks = useAll<Task>('tasks'), g = nearestGoal(useAll<Goal>('goals'), tasks, today); if (!g) return null; const p = goalProgress(g, tasks).pct, s = g.steps.find(x => !x.done);
  return <button className="goal-now" onClick={() => go('plan-goals')}><span className="top"><span>أقرب أهدافك</span>{g.end && <span>{left(g.end, today)}</span>}</span><strong>{g.title}</strong><span className="track"><i><i style={{ width: `${p}%` }} /></i>{num(p)}٪</span>{s && <span className="next">المرحلة التالية: <b>{s.t}</b></span>}</button>; }
