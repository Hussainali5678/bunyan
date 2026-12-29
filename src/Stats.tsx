import type { Book, Entry, Goal, Habit, Log, Project, Task } from './db';
import { area } from './content';
import { count, left, num, week } from './dates';
import { bricks, goalProgress, habitWeek, nearestGoal } from './logic';
import { Numbers } from './Mine';
import { useAll, useApp } from './state';
import { Trend } from './Trend';
import { More, Wall } from './ui';

const SHOW = 3;
/** ثلاث كتل لا يتكرر فيها رقم: الخط، والأهداف، وما أُنجز وما بقي. والتفصيل في آخر الصفحة. */
export default function Stats() {
  const { today, prefs, go } = useApp(), tasks = useAll<Task>('tasks'), logs = useAll<Log>('logs'), entries = useAll<Entry>('entries'), habits = useAll<Habit>('habits'), projects = useAll<Project>('projects'), books = useAll<Book>('books'), all = useAll<Goal>('goals').filter(g => !g.archived || goalProgress(g, tasks).pct === 100), w = week(today, prefs.weekStart), b = bricks(tasks, logs, entries, w[0], w[6]);
  const full = all.filter(g => goalProgress(g, tasks).pct === 100).length, near: Goal[] = []; for (let rest = all; near.length < SHOW;) { const g = nearestGoal(rest, tasks, today); if (!g) break; near.push(g); rest = rest.filter(x => x !== g); }
  const mine = tasks.filter(t => (t.doneAt ? t.doneDay === today : t.date === today || t.focus === today)), h = habitWeek(habits, logs, w, today), L = ([['plan-tasks', 'مهام اليوم', mine.filter(t => t.doneAt).length, mine.length], ['plan-habits', 'عادات الأسبوع', h.got, h.due], ['plan-projects', 'المشاريع', projects.filter(p => p.status === 'done').length, projects.length], ...(prefs.knowledge ? [['mine-books', 'الكتب', books.filter(x => x.status === 'done').length, books.length]] : [])] as [string, string, number, number][]).filter(x => x[3] > 0);
  return <><Trend />{all.length > 0 && <section className="card plain"><h3>الأهداف<small>{full ? `اكتمل ${num(full)} من ${num(all.length)}` : `${num(all.length)} قيد العمل`}</small><button className="link" onClick={() => go('plan-goals')}>عرض الكل</button></h3>{near.map(g => { const p = goalProgress(g, tasks); return <div className="hbar" key={g.id}><span>{g.title}</span><b>{num(p.pct)}٪</b><i><i style={{ width: `${p.pct}%`, background: area(g.area).color }} /></i>{g.end && <small>{left(g.end, today)}</small>}</div>; })}</section>}
    {L.length > 0 && <section className="card plain"><h3>المنجز والباقي</h3>{L.map(([to, name, done, of]) => <button className="sum" key={to} onClick={() => go(to)}><span>{name}</span><b>{num(done)} من {num(of)}</b><small>{done === of ? 'اكتمل' : `بقي ${num(of - done)}`}</small></button>)}</section>}
    <More label="أرقام تفصيلية"><Numbers /><section className="card"><h3>جدار الأسبوع</h3><p className="muted">كل لبنة عمل أنجزته هذا الأسبوع، ولونها لون مجاله. اضغطها لترى ما هي.</p><Wall items={b} rows={1} caption={b.length ? `${count(b.length, 'لبنة واحدة', 'لبنتان', 'لبنات', 'لبنة')} هذا الأسبوع` : 'أنجز شيئًا لتضع أول لبنة'} /></section></More></>;
}
