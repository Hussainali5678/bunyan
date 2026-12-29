import type { Task } from './db';
import { addDays, parse } from './dates';
/** ملف تقويم فيه تنبيه لكل تذكير، يفتحه تقويم الهاتف. */
export interface Remind { uid: string; title: string; date: string; time: string; rule?: string }
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
/** السطر في المعيار ٧٥ بايتًا، والحرف العربي بايتان. */
function fold(l: string) { const e = new TextEncoder(), o: string[] = []; let c = '', n = 0; for (const ch of l) { const b = e.encode(ch).length; if (n + b > 73) { o.push(c); c = ' '; n = 1; } c += ch; n += b; } return [...o, c].join('\r\n'); }
export function ics(list: Remind[], now = new Date()) {
  const st = now.toISOString().replace(/[-:]|\.\d+/g, ''), D = (d: string, t: string) => `${d.replace(/-/g, '')}T${t.replace(':', '')}00`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bunyan//AR', 'CALSCALE:GREGORIAN', ...list.flatMap(r => ['BEGIN:VEVENT', `UID:${r.uid}@bunyan`, `DTSTAMP:${st}`, `DTSTART:${D(r.date, r.time)}`, 'DURATION:PT15M', ...(r.rule ? [`RRULE:${r.rule}`] : []), `SUMMARY:${esc(r.title)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(r.title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
export function reminders(tasks: Task[], r: { pact: string; audit: string; journal: string; review: string }, today: string, weekFirst: number): Remind[] {
  const out: Remind[] = tasks.filter(t => !t.doneAt && t.time && t.date >= today).map(t => ({ uid: t.id, title: t.title, date: t.date === today && t.time < '03:00' ? addDays(t.date, 1) : t.date, time: t.time, rule: t.repeat === 'none' ? undefined : `FREQ=${t.repeat.toUpperCase()}` }));
  if (r.pact) out.push({ uid: 'bag', title: 'المشارطة: عاهد نفسك على يوم واحد', date: addDays(today, 1), time: r.pact, rule: 'FREQ=DAILY' });
  if (r.audit) out.push({ uid: 'audit', title: 'المحاسبة: دقيقتان قبل النوم', date: today, time: r.audit, rule: 'FREQ=DAILY' });
  if (r.journal) out.push({ uid: 'journal', title: 'يوميات بُنيان', date: today, time: r.journal, rule: 'FREQ=DAILY' });
  if (r.review) { let d = today; while (parse(d).getDay() !== (weekFirst + 6) % 7) d = addDays(d, 1); out.push({ uid: 'review', title: 'مراجعة الأسبوع في بُنيان', date: d, time: r.review, rule: 'FREQ=WEEKLY' }); }
  return out;
}
