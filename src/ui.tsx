import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, animate, motion, useDragControls, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { Check, ChevronDown, ChevronLeft, Lock, Plus, X, type LucideIcon } from 'lucide-react';
import { AREAS, area } from './content';
import { uid, type Step } from './db';
import { num } from './dates';
import type { Brick } from './logic';
import { useApp } from './state';
import { unlock } from './vault';

export const spring = { type: 'spring', stiffness: 420, damping: 38, mass: 0.9 } as const;
const CloseCtx = createContext<() => void>(() => {}); export const useClose = () => useContext(CloseCtx);
export const SheetTop = createContext<ReactNode>(null);
/** ورقة تنزلق من الأسفل، وتُسحب للإغلاق. */
export function Sheet({ title, onClose, children, onSave, saveLabel = 'حفظ', valid = true, head }: { title: string; onClose: () => void; children: ReactNode; onSave?: () => unknown; saveLabel?: string; valid?: boolean; head?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), kinds = useContext(SheetTop), still = useReducedMotion(), y = useMotionValue(still ? 0 : 900), dim = useTransform(y, [0, 500], [1, 0]), drag = useDragControls(); const [err, setErr] = useState(''), [busy, setBusy] = useState(false); const going = useRef(false);
  useEffect(() => { const d = ref.current!; if (!d.open) { d.showModal(); d.querySelector<HTMLElement>('[data-focus]')?.focus(); } const a = animate(y, 0, spring); return () => a.stop(); }, [y]);
  const close = () => { if (going.current) return; going.current = true; if (still) return onClose(); void animate(y, window.innerHeight, { duration: 0.22, ease: [0.4, 0, 1, 1] }).then(onClose); };
  const submit = async () => { if (!valid || busy) return; setBusy(true); try { await onSave?.(); close(); } catch (e) { setErr(e instanceof Error ? e.message : 'تعذر الحفظ. حاول مرة أخرى.'); } finally { setBusy(false); } };
  return <dialog ref={ref} className="layer" aria-label={title} onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === ref.current) close(); }}>
    <motion.div className="dim" style={{ opacity: dim }} onClick={close} />
    <motion.form className="sheet" style={{ y }} drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 1 }} onDragEnd={(_, i) => { if (i.offset.y > 120 || i.velocity.y > 600) close(); }} onSubmit={e => { e.preventDefault(); e.stopPropagation(); void submit(); }}>
      <div className="grab" onPointerDown={e => drag.start(e)}><i /></div>
      <header onPointerDown={e => { if (!(e.target as HTMLElement).closest('button')) drag.start(e); }}><button type="button" className="icon" aria-label="إغلاق" onClick={close}><X /></button><h2>{title}</h2>{head}{onSave && <button className="btn main" disabled={!valid || busy}>{saveLabel}</button>}</header>
      <CloseCtx.Provider value={close}><div className="sheet-body">{kinds}<SheetTop.Provider value={null}>{children}</SheetTop.Provider><AnimatePresence>{err && <motion.p className="error" role="alert" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{err}</motion.p>}</AnimatePresence></div></CloseCtx.Provider>
    </motion.form></dialog>;
}
/** ما لا يحتاجه كل أحد كل مرة. */
export function More({ label = 'تفاصيل أكثر', children, open: o = false }: { label?: string; children: ReactNode; open?: boolean }) {
  const [open, set] = useState(o);
  return <div className="more"><button type="button" className="more-b" aria-expanded={open} onClick={() => set(!open)}>{label}<motion.i animate={{ rotate: open ? 180 : 0 }}><ChevronDown /></motion.i></button><Fold open={open}>{children}</Fold></div>;
}
export const Fold = ({ open, children }: { open: boolean; children: ReactNode }) => <AnimatePresence initial={false}>{open && <motion.div className="fold" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: [0.3, 0, 0.1, 1] }}><div>{children}</div></motion.div>}</AnimatePresence>;
export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
export const Text = ({ label, value, set, area: big, rows = 3, ...p }: { label: string; value: string; set: (v: string) => void; area?: boolean; rows?: number; placeholder?: string; type?: string; autoFocus?: boolean; hint?: string }) =>
  <Field label={label} hint={p.hint}>{big ? <textarea rows={rows} value={value} placeholder={p.placeholder} autoFocus={p.autoFocus} data-focus={p.autoFocus || undefined} onChange={e => set(e.target.value)} /> : <input type={p.type ?? 'text'} autoFocus={p.autoFocus} data-focus={p.autoFocus || undefined} value={value} placeholder={p.placeholder} onChange={e => set(e.target.value)} />}</Field>;
/** حقل العنوان الكبير الذي تبدأ به كل ورقة إضافة. */
export const Title = ({ label, value, set, placeholder, focus }: { label: string; value: string; set: (v: string) => void; placeholder: string; focus?: boolean }) => <input className="title" aria-label={label} placeholder={placeholder} value={value} autoFocus={focus} data-focus={focus || undefined} onChange={e => set(e.target.value)} />;
export const Num = ({ label, value, set, min = 0, max }: { label: string; value: number; set: (n: number) => void; min?: number; max?: number }) => <Field label={label}><input type="number" inputMode="numeric" min={min} max={max} value={value || ''} onChange={e => set(Math.max(0, Math.floor(+e.target.value || 0)))} /></Field>;
export function Pick<T extends string>({ label, value, set, options, dots }: { label: string; value: T; set: (v: T) => void; options: [T, string][]; dots?: boolean }) {
  const id = useId();
  return <fieldset className="pick"><legend>{label}</legend><div>{options.map(([v, n]) => <label key={v} className={v === value ? 'on' : ''}><input type="radio" name={id} checked={v === value} onChange={() => set(v)} />{dots && <Dot id={v} />}{n}</label>)}</div></fieldset>;
}
export function AreaPick({ value, set }: { value: string; set: (v: string) => void }) { const { prefs } = useApp(); return <Pick dots label="المجال" value={value} set={set} options={AREAS.filter(a => prefs.areas.includes(a.id) || a.id === value).map(a => [a.id, a.name] as [string, string])} />; }
export const Select = ({ label, value, set, options, none }: { label: string; value: string; set: (v: string) => void; options: { id: string; title: string }[]; none: string }) => options.length ? <Field label={label}><select value={value} onChange={e => set(e.target.value)}><option value="">{none}</option>{options.map(o => <option key={o.id} value={o.id}>{o.title}</option>)}</select></Field> : null;
export function Steps({ label, value, set, placeholder, tick }: { label: string; value: Step[]; set: (s: Step[]) => void; placeholder: string; tick?: boolean }) {
  const [t, setT] = useState(''); const push = () => { if (t.trim()) { set([...value, { id: uid(), t: t.trim(), done: false }]); setT(''); } };
  return <div className="field"><span>{label}</span><div className="steps">{value.map(s => <div key={s.id}>{tick && <Tick on={s.done} label={s.t} onClick={() => set(value.map(x => (x.id === s.id ? { ...x, done: !x.done } : x)))} />}<input aria-label="نص الخطوة" value={s.t} onChange={e => set(value.map(x => (x.id === s.id ? { ...x, t: e.target.value } : x)))} /><button type="button" className="icon" aria-label={`حذف ${s.t}`} onClick={() => set(value.filter(x => x.id !== s.id))}><X /></button></div>)}
    <div><input aria-label={label} placeholder={placeholder} value={t} onChange={e => setT(e.target.value)} onBlur={push} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); push(); } }} /><button type="button" className="icon" aria-label="إضافة خطوة" onClick={push}><Plus /></button></div></div></div>;
}
export const Tick = ({ on, label, onClick, color }: { on: boolean; label: string; onClick: () => void; color?: string }) =>
  <motion.button type="button" whileTap={{ scale: 0.8 }} className={`tick ${on ? 'on' : ''}`} style={{ ['--c' as string]: color }} role="checkbox" aria-checked={on} aria-label={label} onClick={onClick}><i>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 22 }}><Check /></motion.span>}</i></motion.button>;
export const Ring = ({ pct, color, children }: { pct: number; color: string; children?: ReactNode }) => <span className="ring" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" /><motion.circle cx="22" cy="22" r="18" style={{ stroke: color }} pathLength={1} strokeDasharray="1 1" initial={false} animate={{ strokeDashoffset: 1 - Math.min(100, pct) / 100, opacity: pct ? 1 : 0 }} transition={{ duration: 0.6 }} /></svg><b>{children}</b></span>;
export const Dot = ({ id }: { id: string }) => <i className="dot" style={{ background: area(id).color }} />;
export const Empty = ({ icon: I, text, action, onClick }: { icon?: LucideIcon; text: string; action?: string; onClick?: () => void }) => <div className="empty">{I && <I />}<p>{text}</p>{action && <button className="btn main" onClick={onClick}>{action}</button>}</div>;
export const Seg = ({ tabs, value, set }: { tabs: [string, string][]; value: string; set: (v: string) => void }) => { const id = useId(); return <div className="seg" role="tablist">{tabs.map(([v, n]) => <button key={v} role="tab" aria-selected={v === value} onClick={() => set(v)}>{v === value && <motion.i layoutId={id} transition={spring} />}<span>{n}</span></button>)}</div>; };
export const Item = ({ icon: I, color, title, sub, onClick, end }: { icon: LucideIcon; color: string; title: string; sub?: string; onClick: () => void; end?: ReactNode }) => <motion.button whileTap={{ scale: 0.98 }} className="item" onClick={onClick}><i className="chip-i" style={{ ['--c' as string]: color }}><I /></i><span><b>{title}</b>{sub && <small>{sub}</small>}</span>{end}<ChevronLeft className="chev" /></motion.button>;
export function Wall({ items, rows = 3, caption }: { items: Brick[]; rows?: number; caption: string }) {
  const [sel, setSel] = useState(''), first = useRef(true), still = useReducedMotion(); useEffect(() => { first.current = false; }, []);
  const W = 700, H = 46, slots: { x: number; y: number }[] = []; let n = rows;
  const make = () => { slots.length = 0; for (let r = 0; r < n; r++) for (let i = 0; i < (r % 2 ? 8 : 7); i++) slots.push({ x: W - 100 * (i + 1) + (r % 2 ? 50 : 0), y: (n - 1 - r) * H }); };
  make(); while (slots.length < items.length && n < 60) { n++; make(); } const chosen = items.find(b => b.id === sel);
  return <figure className="wall"><svg viewBox={`0 0 ${W} ${n * H}`} role="img" aria-label={caption}>{slots.map((s, i) => !items[i] && <rect key={i} x={s.x + 4} y={s.y + 4} width={92} height={H - 8} rx={11} className="bare" />)}<AnimatePresence>{items.slice(0, slots.length).map((b, i) => <motion.g key={b.id} className="brick" onClick={() => setSel(b.id === sel ? '' : b.id)} initial={first.current || still ? false : { y: -70, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 24 }}><rect x={slots[i].x + 4} y={slots[i].y + 4} width={92} height={H - 8} rx={11} fill={area(b.area).color} stroke={b.id === sel ? '#fff' : 'none'} strokeWidth={4} /></motion.g>)}</AnimatePresence></svg><figcaption>{chosen ? <><Dot id={chosen.area} />{chosen.label}</> : caption}</figcaption></figure>;
}
export const Stat = ({ n, label }: { n: number | string; label: string }) => <div className="stat"><b>{typeof n === 'number' ? num(n) : n}</b><span>{label}</span></div>;
export function Unlock() { const [p, setP] = useState(''), [e, setE] = useState(''), [b, setB] = useState(false); return <form className="empty" onSubmit={async x => { x.preventDefault(); setB(true); try { await unlock(p); } catch (z) { setE((z as Error).message); } setB(false); }}><Lock /><p>هذه الصفحة مقفلة بكلمة السر التي وضعتها.</p><input type="password" autoComplete="off" aria-label="كلمة السر" placeholder="كلمة السر" value={p} onChange={x => { setP(x.target.value); setE(''); }} />{e && <p className="error" role="alert">{e}</p>}<button className="btn main" disabled={!p || b}>{b ? 'يُفتح…' : 'افتح'}</button></form>; }
export async function copy(text: string) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
export async function shrink(f: File): Promise<string> {
  const bmp = await createImageBitmap(f).catch(() => { throw new Error('تعذر فتح الصورة. جرّب صيغة JPG أو PNG.'); }), k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = bmp.width * k; c.height = bmp.height * k;
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.8);
}
