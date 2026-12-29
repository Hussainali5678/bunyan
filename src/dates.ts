export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** اليوم في بُنيان كله يبدأ الثالثة فجرًا، كي لا ينقطع يوم من يسهر. لتأريخ الجديد وحده؛ ما سُجل من قبل يبقى بتاريخه. */
export const DAWN = 3;
export const dayNow = (d = new Date()) => { const x = new Date(d); x.setHours(x.getHours() - DAWN); return dayKey(x); };
/** الظهر المحلي، حتى لا يزيح التوقيت الصيفي اليوم. */
export const parse = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k: string, n: number) => { const d = parse(k); d.setDate(d.getDate() + n); return dayKey(d); };
export function addMonth(k: string, anchor = parse(k).getDate()) {
  const d = parse(k), last = new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate();
  return dayKey(new Date(d.getFullYear(), d.getMonth() + 1, Math.min(anchor, last), 12));
}
export const diff = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5);
export const weekStart = (k: string, first: number) => addDays(k, -((parse(k).getDay() - first + 7) % 7));
export const week = (k: string, first: number) => { const s = weekStart(k, first); return Array.from({ length: 7 }, (_, i) => addDays(s, i)); };
const f = (o: Intl.DateTimeFormatOptions, cal = 'ar-IQ-u-nu-arab') => new Intl.DateTimeFormat(cal, o);
export const fmt = (k: string) => f({ day: 'numeric', month: 'long' }).format(parse(k));
export const fmtFull = (k: string) => f({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(parse(k));
export const fmtMonth = (k: string) => f({ month: 'long', year: 'numeric' }).format(parse(k));
export const dayName = (i: number, w: 'long' | 'narrow' | 'short' = 'long') => f({ weekday: w }).format(new Date(2026, 1, 1 + i, 12));
export const hijri = (k: string, offset = 0) => f({ day: 'numeric', month: 'long', year: 'numeric' }, 'ar-u-ca-islamic-umalqura-nu-arab').format(parse(addDays(k, offset)));
/** ‎14:30‎ تُعرض «٢:٣٠ م». */
export const clock = (t: string) => { const [h, m] = t.split(':').map(Number); return Number.isNaN(h + m) ? t : f({ hour: 'numeric', minute: '2-digit' }).format(new Date(2026, 0, 1, h, m)); };
export const num = (n: number) => new Intl.NumberFormat('ar-u-nu-arab', { useGrouping: false }).format(n);
export const rel = (k: string, t: string) => { const n = diff(t, k); return n === 0 ? 'اليوم' : n === 1 ? 'غدًا' : n === -1 ? 'أمس' : fmt(k); };
/** تمييز العدد: مفرد ومثنى وجمع. */
export const count = (n: number, one: string, two: string, few: string, many: string) =>
  n === 0 ? `لا ${few}` : n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${num(n)} ${few}` : `${num(n)} ${many}`;

export const left = (end: string, t: string) => { const n = diff(t, end); return n < 0 ? 'تجاوز موعده' : n === 0 ? 'ينتهي اليوم' : `بقي ${n < 14 ? count(n, 'يوم واحد', 'يومان', 'أيام', 'يومًا') : n < 60 ? count(Math.round(n / 7), 'أسبوع واحد', 'أسبوعان', 'أسابيع', 'أسبوعًا') : count(Math.round(n / 30), 'شهر واحد', 'شهران', 'أشهر', 'شهرًا')}`; };
