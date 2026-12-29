import { useId, useState, type ReactNode } from 'react';
import { num } from './dates';
import { curve } from './logic';

export interface Pt { name: string; short: string; n: number }
const W = 340, H = 150, L = 12, R = 28, TOP = 12, BOT = 10;
/** خط بياني متصل يملأ عرض البطاقة مهما قلّت نقاطه. الأقدم يمينًا والأحدث يسارًا. اضغط أي نقطة لتقرأها. */
export function Line({ pts, label, head }: { pts: Pt[]; label: string; head?: (p: Pt | null) => ReactNode }) {
  const [sel, setSel] = useState(-1), id = useId(), n = pts.length, max = Math.max(4, ...pts.map(p => p.n)), top = max + (max % 2), x = (i: number) => W - R - (i / Math.max(1, n - 1)) * (W - R - L), y = (v: number) => TOP + (1 - v / top) * (H - TOP - BOT);
  const d = curve(pts.map((p, i) => [x(i), y(p.n)])), at = sel >= 0 && sel < n ? sel : -1, end = at < 0 ? n - 1 : at;
  const near = (e: React.PointerEvent<SVGSVGElement>) => { const b = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * W; setSel(Math.max(0, Math.min(n - 1, Math.round(((W - R - px) / (W - R - L)) * (n - 1))))); };
  return <div className="line">{head?.(at < 0 ? null : pts[at])}<svg viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0} aria-label={label} onPointerDown={near} onPointerMove={near} onPointerLeave={() => setSel(-1)} onBlur={() => setSel(-1)} onKeyDown={e => { const s = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0; if (!s) return; e.preventDefault(); setSel(Math.max(0, Math.min(n - 1, end + (at < 0 ? 0 : s)))); }}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="fade-a" /><stop offset="1" className="fade-b" /></linearGradient></defs>
    {[0, top / 2, top].map(v => <g key={v}><path className="gridline" d={`M${L} ${y(v)}H${W - R}`} /><text x={W - 4} y={y(v) + 4} textAnchor="start">{num(v)}</text></g>)}
    <path d={`${d}L${x(n - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill={`url(#${id})`} /><path className="line-t" d={d} />
    {at >= 0 && <path className="cross" d={`M${x(at)} ${TOP}V${y(0)}`} />}{n <= 12 && pts.map((p, i) => <circle key={i} className="dot-t" cx={x(i)} cy={y(p.n)} r={2.5} />)}<circle className="spot" cx={x(end)} cy={y(pts[end].n)} r={5.5} /></svg>
    <div className="trend-x" aria-hidden="true"><span>{pts[0].short}</span><span>{pts[n - 1].short}</span></div>
    <table className="sr"><caption>{label}</caption><tbody>{pts.map((p, i) => <tr key={i}><th scope="row">{p.name}</th><td>{num(p.n)}</td></tr>)}</tbody></table></div>;
}
