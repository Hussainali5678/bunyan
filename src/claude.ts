import { useEffect, useState } from 'react';
/** ما يتيحه Claude للصفحة حين تُفتح فيه. في النسخة المستقلة يغيب كله، وتختفي الأزرار التي تعتمد عليه. */
export interface CloudSnap { docs: { id: string; data(): Record<string, unknown> | undefined }[]; metadata: { fromCache: boolean } }
export interface CloudDB { collection(p: string): { doc(id: string): { set(d: object): Promise<void>; delete(): Promise<void> }; onSnapshot(n: (s: CloudSnap) => void, e?: (e: unknown) => void): () => void } }
type Sample = ((p: string, o?: object) => Promise<{ text: string }>) & { json(p: string, o?: object): Promise<unknown> };
interface Caps { db: CloudDB; user: { id(): Promise<string | null> }; downloads: { save(r: { filename: string; data: string }): Promise<unknown> }; sample: Sample }
type Use = <K extends keyof Caps>(n: K) => Promise<Caps[K] | null>;
export const use: Use = async n => { const c = (window as unknown as { claude?: { use?: Use } }).claude; try { return (await c?.use?.(n)) ?? null; } catch { return null; } };
export function useCap<K extends keyof Caps>(n: K) { const [v, set] = useState<{ c: Caps[K] } | null>(null); useEffect(() => { let on = true; void use(n).then(c => { if (on && c) set({ c }); }); return () => { on = false; }; }, [n]); return v?.c ?? null; }
const HOSTED = import.meta.env.VITE_TARGET !== 'preview';
export const canSave = async () => HOSTED || !!(await use('downloads'));
export async function saveFile(filename: string, data: string, type: string) {
  if (HOSTED) { const u = URL.createObjectURL(new Blob([data], { type })), a = document.createElement('a'); a.href = u; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); return; }
  const d = await use('downloads'); if (!d) throw new Error('الحفظ غير متاح هنا. استعمل النسخ.');
  try { await d.save({ filename, data }); } catch (e) { const c = (e as { code?: string }).code; throw new Error(c === 'declined' ? 'أُلغي الحفظ.' : c === 'host_unavailable' ? 'افتح الرابط في المتصفح لتحفظ الملف.' : 'تعذر حفظ الملف. استعمل النسخ.'); }
}
export const aiError = (e: unknown) => { const c = (e as { code?: string }).code; return c === 'rate_limited' ? 'بلغت حد الاستعمال الآن. جرّب بعد قليل.' : c === 'not_granted' ? 'لم تسمح باستعمال المساعد.' : 'تعذر الوصول إلى المساعد. حاول مرة أخرى.'; };
