import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, BookOpen, BookOpenText, CircleCheck, Flag, Plus, Settings as Gear, Sprout, X, type LucideIcon } from 'lucide-react';
import { add, patch, type Book, type Entry, type Goal, type Habit, type Hifz, type Log, type Task } from './db';
import { area } from './content';
import { count, left, fmtFull, hijri, num, parse, week } from './dates';
import { bricks, emptyTask, goalProgress, habitRate, nearestGoal, takwa, toggleHabit } from './logic';
import { setKV, useAll, useApp, useKV } from './state';
import { useInstaller } from './InstallSheet';
import { useCloud, useSync } from './sync';
import { Scene } from './Scene';
import { Empty, Fold, Ring, Tick, Wall, spring } from './ui';
import { TaskRow, sortTasks } from './Tasks';
import { EntryForm } from './Mine';
import { bagFor, hifzName, rateHifz, useQuran } from './Spirit';

const LIMIT = 5;
export interface Tile { to: string; name: string; hint: string; icon: LucideIcon; color: string }
export default function Today({ tiles }: { tiles: Tile[] }) {
  const { today, prefs, go, toast, compose } = useApp(), tasks = useAll<Task>('tasks'), logs = useAll<Log>('logs'), entries = useAll<Entry>('entries'), habits = useAll<Habit>('habits'), hifz = useAll<Hifz>('hifz'), q = useQuran(); const [all, setAll] = useState(false), [did, setDid] = useState(false), [write, setWrite] = useState(false);
  const hr = new Date().getHours(), hi = hr < 4 ? 'طابت ليلتك' : hr < 12 ? 'صباح الخير' : hr < 18 ? 'طاب يومك' : 'مساء الخير', w = week(today, prefs.weekStart), b = bricks(tasks, logs, entries, w[0], w[6]);
  const mine = tasks.filter(t => (t.doneAt ? t.doneDay === today : t.date === today || t.focus === today)), focus = mine.find(t => t.focus === today && !t.doneAt), open = mine.filter(t => !t.doneAt && t !== focus).sort(sortTasks), shown = all ? open : open.slice(0, LIMIT - (focus ? 1 : 0)), hidden = open.length - shown.length;
  const hs = habits.filter(h => !h.archived && h.days.includes(parse(today).getDay())), got = (h: Habit) => logs.some(l => l.refId === h.id && l.day === today), hOpen = hs.filter(h => !got(h)), hDone = hs.filter(got), due = prefs.spirit ? hifz.filter(h => h.due <= today) : [], done = mine.filter(t => t.doneAt), nDone = done.length + hDone.length, nothing = !focus && !open.length && !hOpen.length && !due.length, h = bagFor(today, prefs.weekStart).h;
  return <><header className="hero"><Scene cover={prefs.cover} /><div className="hero-in"><div className="hero-t"><div><h1>{hi}{prefs.name && ` ${prefs.name}`}</h1><p>{fmtFull(today)}، {hijri(today, prefs.hijri)}</p></div><button className="icon" aria-label="الإعدادات" onClick={() => go('prefs')}><Gear /></button></div><div className="brand"><b>بُنيان</b><span>نبني حياتنا خطوة بخطوة</span></div><Wall items={b} rows={2} caption={b.length ? `${count(b.length, 'لبنة واحدة', 'لبنتان', 'لبنات', 'لبنة')} هذا الأسبوع` : 'أنجز شيئًا لتضع أول لبنة'} /></div></header>
    <main className="home">{prefs.spirit && <Verse />}<Nudge late={tasks.filter(t => !t.doneAt && t.date && t.date < today)} entries={entries} hour={hr} last={today === w[6]} write={() => setWrite(true)} />
      <h2>يومك</h2>{nothing ? <Empty icon={Sprout} text={nDone ? 'أنجزت كل ما في يومك.' : 'يومك فارغ. ما أول شيء تريد إنجازه؟'} action="أضف مهمة" onClick={() => compose()} /> : <ul className="list"><AnimatePresence initial={false} mode="popLayout">{focus && <TaskRow key={focus.id} t={focus} big />}{shown.map(t => <TaskRow key={t.id} t={t} />)}{hidden > 0 && <motion.li layout key="more"><button className="link" onClick={() => setAll(true)}>أظهر {count(hidden, 'مهمة أخرى', 'مهمتين أخريين', 'مهام أخرى', 'مهمة أخرى')}</button></motion.li>}
        {hOpen.map(x => <motion.li layout key={x.id} transition={spring} exit={{ opacity: 0 }} className="row"><div className="face"><Tick on={false} label={x.title} color={area(x.area).color} onClick={() => toggleHabit(x, today)} /><button className="row-main" onClick={() => go('plan-habits')}><strong>{x.title}</strong><span className="meta">عادة</span></button></div></motion.li>)}
        {due.slice(0, 3).map(x => <motion.li layout key={x.id} transition={spring} exit={{ opacity: 0 }} className="row"><div className="face"><Tick on={false} label={`راجعت ${hifzName(x, q)}`} color={area('faith').color} onClick={() => void rateHifz(x, true, today, hifzName(x, q)).then(() => toast('سُجلت المراجعة'))} /><button className="row-main" onClick={() => go('spirit-hifz')}><strong>{hifzName(x, q)}</strong><span className="meta">مراجعة حفظ</span></button></div></motion.li>)}</AnimatePresence></ul>}{!nothing && <Quick />}
      {nDone > 0 && <div className="done-b"><button className="more-b" aria-expanded={did} onClick={() => setDid(!did)}>أُنجز اليوم ({num(nDone)})<ChevronLeft style={{ transform: did ? 'rotate(-90deg)' : 'none' }} /></button><Fold open={did}><ul className="list">{done.map(t => <TaskRow key={t.id} t={t} />)}{hDone.map(x => <li key={x.id} className="row done"><div className="face"><Tick on label={x.title} color={area(x.area).color} onClick={() => toggleHabit(x, today)} /><span className="row-main"><strong>{x.title}</strong></span></div></li>)}</ul></Fold></div>}
      <Glance left={mine.filter(t => !t.doneAt).length} habits={habits} logs={logs} days={w} />
      <GoalNow />
      <h2>أقسام التطبيق</h2><div className="tiles">{tiles.map(({ icon: I, ...t }) => <button key={t.to} style={{ ['--c' as string]: t.color }} onClick={() => go(t.to)}><I /><b>{t.name}</b><small>{t.hint}</small></button>)}</div>
      {prefs.spirit && <motion.button whileTap={{ scale: 0.98 }} className="hadith tease" onClick={() => go('spirit-bag')}><span className="by">{h.by}</span><blockquote>{h.text}</blockquote><span className="open">افتح حقيبة اليوم<ChevronLeft /></span></motion.button>}</main>{write && <EntryForm types={[['journal', 'يومية']]} onClose={() => setWrite(false)} />}</>;
}
/** تنبيه واحد في كل مرة، هو الأهم الآن، ويُخفى حتى الغد. */
function Nudge({ late, entries, hour, last, write }: { late: Task[]; entries: Entry[]; hour: number; last: boolean; write: () => void }) {
  const ins = useInstaller(), { today, go, toast } = useApp(), hid = useKV<Record<string, string>>('dismiss', {}), cloud = useCloud(), sync = useSync(), n = useAll<Task>('tasks').length, dec = entries.find(e => e.type === 'decision' && !e.settled && e.reviewOn && e.reviewOn <= today);
  const L: [string, unknown, string, string, () => void][] = [['late', late.length, `بقي من أيام سابقة ${count(late.length, 'مهمة واحدة', 'مهمتان', 'مهام', 'مهمة')}.`, 'انقلها إلى اليوم', async () => { for (const t of late) await patch('tasks', t.id, { date: today }); toast({ text: 'نُقلت إلى اليوم', undo: async () => { for (const t of late) await patch('tasks', t.id, { date: t.date }); } }); }], ['dec', dec, `حان موعد مراجعة قرارك: ${dec?.title}`, 'افتحه', () => go('mine-archive')], ['review', last && hour >= 15 && !entries.some(e => e.type === 'review' && e.day === today), 'انتهى الأسبوع. راجعه في دقائق.', 'ابدأ المراجعة', () => go('mine-review')], ['journal', hour >= 20 && !entries.some(e => e.type === 'journal' && e.day === today), 'كيف كان يومك؟', 'اكتب سطرًا', write], ['install', ins.can, 'اجعل بُنيان تطبيقًا على شاشتك الرئيسية.', 'ثبّته', ins.run], ['sync', cloud && sync.state === 'off' && n >= 3, 'بياناتك على هذا الجهاز وحده. زامنها لتجدها على أجهزتك.', 'فعّل المزامنة', () => go('prefs')]];
  const x = L.find(l => l[1] && hid[l[0]] !== today && !(['sync', 'install'].includes(l[0]) && hid[l[0]]));
  return <>{ins.sheet}<AnimatePresence initial={false}>{x && <motion.div key={x[0]} className="nudge" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginBottom: 0, paddingBlock: 0 }}><p>{x[2]}</p><button className="link" onClick={x[4]}>{x[3]}</button><button className="icon" aria-label="أخفِ التنبيه" onClick={() => setKV('dismiss', { ...hid, [x[0]]: today })}><X /></button></motion.div>}</AnimatePresence></>;
}

/** أقرب هدف جارٍ، ليبقى ظاهرًا قرب مهام اليوم. لا يظهر لمن ليس له هدف. */
function GoalNow() { const { today, go } = useApp(), tasks = useAll<Task>('tasks'), g = nearestGoal(useAll<Goal>('goals'), tasks, today); if (!g) return null; const p = goalProgress(g, tasks).pct, s = g.steps.find(x => !x.done);
  return <button className="goal-now" onClick={() => go('plan-goals')}><span className="top"><span>أقرب أهدافك</span>{g.end && <span>{left(g.end, today)}</span>}</span><strong>{g.title}</strong><span className="track"><i><i style={{ width: `${p}%` }} /></i>{num(p)}٪</span>{s && <span className="next">المرحلة التالية: <b>{s.t}</b></span>}</button>; }
/** الآية من نص المصحف المرفق نفسه، لا مكتوبة باليد. */
function Verse() { const q = useQuran(), { go } = useApp(), v = q ? takwa(q[64][2][1]) : ''; return <button className="verse" onClick={() => go('spirit-quran')}><BookOpenText /><span>{v && <><q>{v}</q><small>الطلاق، من الآية {num(2)}</small></>}</span></button>; }
/** أربعة أرقام تُضغط فتفتح قسمها. لا تظهر لمن لم يبدأ بعد. */
function Glance({ left: n, habits, logs, days }: { left: number; habits: Habit[]; logs: Log[]; days: string[] }) {
  const { today, prefs, go } = useApp(), tasks = useAll<Task>('tasks'), goals = useAll<Goal>('goals').filter(g => !g.archived && goalProgress(g, tasks).pct < 100).length, books = useAll<Book>('books'), rate = habitRate(habits, logs, days, today); if (!tasks.length && !goals && !habits.length && !books.length) return null;
  const C = (to: string, top: ReactNode, label: string) => <button key={to} onClick={() => go(to)}>{top}<span>{label}</span></button>, N = (I: LucideIcon, c: string, v: number) => <><I style={{ color: c }} /><b>{num(v)}</b></>;
  return <div className="glance">{C('plan-tasks', N(CircleCheck, '#3f86e0', n), 'بقي اليوم')}{C('plan-goals', N(Flag, '#12a67c', goals), 'أهداف جارية')}{C('plan-habits', <Ring pct={rate ?? 0} color="#e0a02a">{rate === null ? '–' : `${num(rate)}٪`}</Ring>, 'عادات الأسبوع')}{prefs.knowledge && C('mine-books', N(BookOpen, '#17a9b8', books.filter(b => b.status === 'reading').length), 'كتب تقرؤها')}</div>;
}
/** إضافة في مكانها: اكتب واضغط إدخال. والتفاصيل تُضاف بفتح المهمة. */
function Quick() { const { today } = useApp(), [t, setT] = useState(''); return <form className="quick" onSubmit={async e => { e.preventDefault(); const title = t.trim(); if (!title) return; setT(''); await add<Task>('tasks', emptyTask({ title, date: today })); }}><input aria-label="مهمة سريعة لليوم" placeholder="أضف مهمة لليوم" enterKeyHint="done" value={t} onChange={e => setT(e.target.value)} /><button className="icon" aria-label="أضف المهمة" disabled={!t.trim()}><Plus /></button></form>; }
