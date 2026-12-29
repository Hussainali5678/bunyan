import { useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import type { Habit, Log, Task } from './db';
import { count, fmt, fmtFull, fmtMonth, num } from './dates';
import { Line, type Pt } from './Line';
import { trend, type Range } from './logic';
import { useAll, useApp } from './state';
import { Seg } from './ui';

const PREV: Record<Range, string> = { week: 'الأيام السبعة السابقة', month: 'الثلاثين يومًا السابقة', year: 'الاثني عشر شهرًا السابقة' };
const things = (n: number) => count(n, 'إنجاز واحد', 'إنجازان', 'إنجازات', 'إنجازًا');
/** خط الصعود والنزول من تواريخ الإنجاز المسجلة. إن بدأت السجلات داخل المدى انطلق الخط من نقطة «البداية» وقيمتها صفر، إذ لا سجل قبلها. */
export function Trend() {
  const { today } = useApp(), tasks = useAll<Task>('tasks'), habits = useAll<Habit>('habits'), logs = useAll<Log>('logs'), [range, setRange] = useState<Range>('week');
  const { points, total, before } = trend(tasks, habits, logs, range, today), diff = before === null ? null : total - before, year = range === 'year';
  const real: Pt[] = points.flatMap(p => (p.n === null ? [] : [{ n: p.n, name: year ? fmtMonth(p.key) : p.key === today ? 'اليوم' : fmtFull(p.key), short: p.key === points[points.length - 1].key ? (year ? 'هذا الشهر' : 'اليوم') : year ? fmtMonth(p.key) : fmt(p.key) }])), pts = real.length < points.length ? [{ n: 0, name: 'البداية', short: 'البداية' }, ...real] : real;
  const head = (p: Pt | null) => <div className="trend-h" aria-live="polite"><b>{things(p ? p.n : total)}</b>{p ? <span>{p.name}</span> : diff !== null && <span className={diff < 0 ? 'down' : diff > 0 ? 'up' : ''}>{diff > 0 ? <TrendingUp /> : diff < 0 ? <TrendingDown /> : null}{diff ? `${diff > 0 ? 'أكثر' : 'أقل'} بـ ${num(Math.abs(diff))} من ${PREV[range]}` : `مثل ${PREV[range]}`}</span>}</div>;
  return <section className="card trend" aria-label="مستوى الإنجاز"><Seg tabs={[['week', 'أسبوع'], ['month', 'شهر'], ['year', 'سنة']]} value={range} set={v => setRange(v as Range)} />
    {total > 0 ? <Line key={range} pts={pts} head={head} label={`خط الإنجاز: ${things(total)}`} /> : <>{head(null)}<p className="trend-0">أنجز مهمة أو عادة، فيبدأ خطّك من هنا.</p></>}
    <p className="muted">المهام والعادات والتعلّم، دون العبادات.</p></section>;
}
