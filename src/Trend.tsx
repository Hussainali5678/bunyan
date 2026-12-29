import { useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import type { Habit, Log, Task } from './db';
import { count, fmt, fmtFull, fmtMonth, num } from './dates';
import { trend, type Range } from './logic';
import { useAll, useApp } from './state';
import { Seg } from './ui';

const PREV: Record<Range, string> = { week: 'الأيام السبعة السابقة', month: 'الثلاثين يومًا السابقة', year: 'الاثني عشر شهرًا السابقة' }, W = 340, H = 128, L = 10, R = 26, TOP = 10, BOT = 8;
const things = (n: number) => count(n, 'إنجاز واحد', 'إنجازان', 'إنجازات', 'إنجازًا');
/** خط الصعود والنزول. يُرسم من تواريخ الإنجاز المسجلة وحدها، ولا يبدأ قبل أول سجل. الأقدم يمينًا والأحدث يسارًا. */
export function Trend() {
  const { today } = useApp(), tasks = useAll<Task>('tasks'), habits = useAll<Habit>('habits'), logs = useAll<Log>('logs'), [range, setRange] = useState<Range>('week'), [sel, setSel] = useState(-1);
  const { points, total, before } = trend(tasks, habits, logs, range, today), n = points.length, real = points.flatMap((p, i) => (p.n === null ? [] : [{ i, n: p.n, key: p.key }])), max = Math.max(4, ...real.map(p => p.n)), top = max + (max % 2);
  const x = (i: number) => W - R - (i / (n - 1)) * (W - R - L), y = (v: number) => TOP + (1 - v / top) * (H - TOP - BOT), at = (l: typeof real) => l.map((p, k) => `${k ? 'L' : 'M'}${x(p.i)} ${y(p.n)}`).join(''), last = real[real.length - 1], solid = real.slice(0, -1), pick = real.find(p => p.i === sel), diff = before === null ? null : total - before, name = (k: string) => (range === 'year' ? fmtMonth(k) : k === today ? 'اليوم' : fmtFull(k)), enough = real.length > 1 && total > 0;
  const step = (d: number) => { const k = pick ? real.indexOf(pick) + d : real.length - 1; setSel(real[Math.max(0, Math.min(real.length - 1, k))].i); };
  const near = (e: React.PointerEvent<SVGSVGElement>) => { const b = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * W; setSel(real.reduce((a, p) => (Math.abs(x(p.i) - px) < Math.abs(x(a.i) - px) ? p : a)).i); };
  return <section className="card trend" aria-label="مستوى الإنجاز"><Seg tabs={[['week', 'أسبوع'], ['month', 'شهر'], ['year', 'سنة']]} value={range} set={v => { setRange(v as Range); setSel(-1); }} />
    <div className="trend-h" aria-live="polite"><b>{things(pick ? pick.n : total)}</b>{pick ? <span>{name(pick.key)}</span> : diff !== null && <span className={diff < 0 ? 'down' : diff > 0 ? 'up' : ''}>{diff > 0 ? <TrendingUp /> : diff < 0 ? <TrendingDown /> : null}{diff ? `${diff > 0 ? 'أكثر' : 'أقل'} بـ ${num(Math.abs(diff))} من ${PREV[range]}` : `مثل ${PREV[range]}`}</span>}</div>
    {enough ? <><svg viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0} aria-label={`خط الإنجاز: ${things(total)}. حرّك السهمين لقراءة كل نقطة.`} onPointerDown={near} onPointerMove={near} onPointerLeave={() => setSel(-1)} onBlur={() => setSel(-1)} onKeyDown={e => { if (e.key === 'ArrowLeft') step(1); else if (e.key === 'ArrowRight') step(-1); else return; e.preventDefault(); }}>
      {[0, top / 2, top].map(v => <g key={v}><path className="gridline" d={`M${L} ${y(v)}H${W - R}`} /><text x={W - 4} y={y(v) + 4} textAnchor="start">{num(v)}</text></g>)}
      <path className="wash" d={`${at(real)}L${x(last.i)} ${y(0)}L${x(real[0].i)} ${y(0)}Z`} /><path className="line-t" d={at(solid)} />{solid.length > 0 && <path className="line-t now" d={at([solid[solid.length - 1], last])} />}
      {pick && <path className="cross" d={`M${x(pick.i)} ${TOP}V${y(0)}`} />}<circle className="spot" cx={x((pick ?? last).i)} cy={y((pick ?? last).n)} r={5} /></svg>
      <div className="trend-x" aria-hidden="true"><span>{range === 'year' ? fmtMonth(points[0].key) : fmt(points[0].key)}</span><span>{range === 'year' ? 'هذا الشهر' : 'اليوم'}</span></div>
      <table className="sr"><caption>الإنجاز</caption><tbody>{real.map(p => <tr key={p.key}><th scope="row">{name(p.key)}</th><td>{num(p.n)}</td></tr>)}</tbody></table></>
      : <p className="trend-0">{total ? `خطّك يبدأ حين يكتمل ${range === 'year' ? 'شهران' : 'يومان'} من السجلات.` : 'أنجز مهمة أو عادة، فيبدأ خطّك من هنا.'}</p>}
    <p className="muted">يعدّ المهام والعادات وجلسات القراءة والتعلّم المنجزة، ولا يعدّ العبادات.</p></section>;
}
