import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, Settings as Gear, Sprout, X, Check, BookOpenText, NotebookPen, Sparkle, type LucideIcon } from 'lucide-react';
import { patch, type Entry, type Habit, type Hifz, type Log, type Task } from './db';
import { area } from './content';
import { count, fmtFull, hijri, num, parse, week } from './dates';
import { takwa, toggleHabit } from './logic';
import { coverOf, setKV, useAll, useApp, useKV } from './state';
import { useInstaller } from './InstallSheet';
import { useCloud, useSync } from './sync';
import { Scene } from './Scene';

import { Fold, Tick, spring } from './ui';
import { TaskRow, sortTasks } from './Tasks';
import { EntryForm } from './Mine';
import { hifzName, rateHifz, useQuran } from './Spirit';

const LIMIT = 4;
export default function Today() {
  const { today, prefs, go, toast } = useApp(), tasks = useAll<Task>('tasks'), logs = useAll<Log>('logs'), entries = useAll<Entry>('entries'), habits = useAll<Habit>('habits'), hifz = useAll<Hifz>('hifz'), q = useQuran(); const [all, setAll] = useState(false), [did, setDid] = useState(false), [write, setWrite] = useState(false);
  const hr = new Date().getHours(), hi = hr < 4 ? 'طابت ليلتك' : hr < 12 ? 'صباح الخير' : hr < 18 ? 'طاب يومك' : 'مساء الخير', w = week(today, prefs.weekStart);
  const mine = tasks.filter(t => (t.doneAt ? t.doneDay === today : t.date === today || t.focus === today)), focus = mine.find(t => t.focus === today && !t.doneAt), open = mine.filter(t => !t.doneAt && t !== focus).sort(sortTasks), shown = all ? open : open.slice(0, LIMIT - (focus ? 1 : 0)), hidden = open.length - shown.length;
  const hs = habits.filter(h => !h.archived && h.days.includes(parse(today).getDay())), got = (h: Habit) => logs.some(l => l.refId === h.id && l.day === today), hOpen = hs.filter(h => !got(h)), hDone = hs.filter(got), due = prefs.spirit ? hifz.filter(h => h.due <= today) : [], done = mine.filter(t => t.doneAt), nDone = done.length + hDone.length, nothing = !focus && !open.length && !hOpen.length && !due.length, total = nDone + (focus ? 1 : 0) + open.length + hOpen.length;
  return <><header className="hero"><Scene cover={coverOf(prefs)} /><div className="hero-in"><div className="hero-t"><div><h1>بُنيان</h1><p>{hi}{prefs.name && ` ${prefs.name}`}</p><p>{fmtFull(today)}<br />{hijri(today, prefs.hijri)}</p></div><button className="icon" aria-label="الإعدادات" onClick={() => go('prefs')}><Gear /></button></div>{prefs.spirit && <Verse />}</div></header>
    <main className="home"><Daily write={() => setWrite(true)} />
      <Nudge late={tasks.filter(t => !t.doneAt && t.date && t.date < today)} entries={entries} hour={hr} last={today === w[6]} write={() => setWrite(true)} />
      <h2 className="h-day">يومك<button className="link" onClick={() => go('plan-tasks')}>عرض الكل</button></h2>{total > 0 && <div className="day-bar"><i><i style={{ width: `${(nDone / total) * 100}%` }} /></i><span>{nDone === total ? 'اكتمل يومك' : `أُنجز ${num(nDone)} من ${num(total)}`}</span></div>}{nothing ? <p className="calm"><Sprout />{nDone ? 'أنجزت كل ما في يومك.' : 'يومك فارغ. اضغط + وأضف أول شيء.'}</p> : <ul className="list"><AnimatePresence initial={false} mode="popLayout">{focus && <TaskRow key={focus.id} t={focus} big />}{shown.map(t => <TaskRow key={t.id} t={t} />)}{hidden > 0 && <motion.li layout key="more"><button className="link" onClick={() => setAll(true)}>أظهر {count(hidden, 'مهمة أخرى', 'مهمتين أخريين', 'مهام أخرى', 'مهمة أخرى')}</button></motion.li>}
        {hOpen.map(x => <motion.li layout key={x.id} transition={spring} exit={{ opacity: 0 }} className="row"><div className="face"><Tick on={false} label={x.title} color={area(x.area).color} onClick={() => toggleHabit(x, today)} /><button className="row-main" onClick={() => go('plan-habits')}><strong>{x.title}</strong><span className="meta">عادة</span></button></div></motion.li>)}
        {due.slice(0, 3).map(x => <motion.li layout key={x.id} transition={spring} exit={{ opacity: 0 }} className="row"><div className="face"><Tick on={false} label={`راجعت ${hifzName(x, q)}`} color={area('faith').color} onClick={() => void rateHifz(x, true, today, hifzName(x, q)).then(() => toast('سُجلت المراجعة'))} /><button className="row-main" onClick={() => go('spirit-hifz')}><strong>{hifzName(x, q)}</strong><span className="meta">مراجعة حفظ</span></button></div></motion.li>)}</AnimatePresence></ul>}
      {nDone > 0 && <div className="done-b"><button className="more-b" aria-expanded={did} onClick={() => setDid(!did)}>أُنجز اليوم ({num(nDone)})<ChevronLeft style={{ transform: did ? 'rotate(-90deg)' : 'none' }} /></button><Fold open={did}><ul className="list">{done.map(t => <TaskRow key={t.id} t={t} />)}{hDone.map(x => <li key={x.id} className="row done"><div className="face"><Tick on label={x.title} color={area(x.area).color} onClick={() => toggleHabit(x, today)} /><span className="row-main"><strong>{x.title}</strong></span></div></li>)}</ul></Fold></div>}</main>{write && <EntryForm types={[['journal', 'يومية']]} onClose={() => setWrite(false)} />}</>;
}
/** تنبيه واحد في كل مرة، هو الأهم الآن، ويُخفى حتى الغد. */
function Nudge({ late, entries, hour, last, write }: { late: Task[]; entries: Entry[]; hour: number; last: boolean; write: () => void }) {
  const ins = useInstaller(), { today, go, toast } = useApp(), hid = useKV<Record<string, string>>('dismiss', {}), cloud = useCloud(), sync = useSync(), n = useAll<Task>('tasks').length, dec = entries.find(e => e.type === 'decision' && !e.settled && e.reviewOn && e.reviewOn <= today);
  const L: [string, unknown, string, string, () => void][] = [['late', late.length, `بقي من أيام سابقة ${count(late.length, 'مهمة واحدة', 'مهمتان', 'مهام', 'مهمة')}.`, 'انقلها إلى اليوم', async () => { for (const t of late) await patch('tasks', t.id, { date: today }); toast({ text: 'نُقلت إلى اليوم', undo: async () => { for (const t of late) await patch('tasks', t.id, { date: t.date }); } }); }], ['dec', dec, `حان موعد مراجعة قرارك: ${dec?.title}`, 'افتحه', () => go('mine-archive')], ['review', last && hour >= 15 && !entries.some(e => e.type === 'review' && e.day === today), 'انتهى الأسبوع. راجعه في دقائق.', 'ابدأ المراجعة', () => go('mine-review')], ['journal', hour >= 20 && !entries.some(e => e.type === 'journal' && e.day === today), 'كيف كان يومك؟', 'اكتب سطرًا', write], ['install', ins.can, 'اجعل بُنيان تطبيقًا على شاشتك الرئيسية.', 'ثبّته', ins.run], ['sync', cloud && sync.state === 'off' && n >= 3, 'بياناتك على هذا الجهاز وحده. زامنها لتجدها على أجهزتك.', 'فعّل المزامنة', () => go('prefs')]];
  const x = L.find(l => l[1] && hid[l[0]] !== today && !(['sync', 'install'].includes(l[0]) && hid[l[0]]));
  return <>{ins.sheet}<AnimatePresence initial={false}>{x && <motion.div key={x[0]} className="nudge" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginBottom: 0, paddingBlock: 0 }}><p>{x[2]}</p><button className="link" onClick={x[4]}>{x[3]}</button><button className="icon" aria-label="أخفِ التنبيه" onClick={() => setKV('dismiss', { ...hid, [x[0]]: today })}><X /></button></motion.div>}</AnimatePresence></>;
}

/** الآية من نص المصحف المرفق نفسه، لا مكتوبة باليد. */
function Verse() { const q = useQuran(), { go } = useApp(), v = q ? takwa(q[64][2][1]) : ''; return <button className="verse" onClick={() => go('spirit-quran')}><span>{v && <><q>{v}</q><small>الطلاق، من الآية {num(2)}</small></>}</span></button>; }
/** ما يتكرر كل يوم، على بعد ضغطة واحدة. وعلامة الصح لما كُتب اليوم. */
function Daily({ write }: { write: () => void }) {
  const { today, prefs, go } = useApp(), e = useAll<Entry>('entries'), did = (t: Entry['type']) => e.some(x => x.type === t && x.day === today), L: [string, string, LucideIcon, string, () => void, boolean][] = [...(prefs.spirit ? [['bag', 'حقيبة اليوم', Sparkle, '#12a67c', () => go('spirit-bag'), did('bag')], ['quran', 'القرآن', BookOpenText, '#17a9b8', () => go('spirit-quran'), false]] as [string, string, LucideIcon, string, () => void, boolean][] : []), ['journal', 'اكتب يوميتك', NotebookPen, '#8579e0', did('journal') ? () => go('mine-journal') : write, did('journal')]];
  return <div className="daily" role="group" aria-label="كل يوم">{L.map(([id, n, I, c, f, ok]) => <button key={id} style={{ ['--c' as string]: c }} onClick={f}><i><I /></i><b>{n}</b>{ok && <Check className="ok" aria-label="تم اليوم" />}</button>)}</div>;
}
