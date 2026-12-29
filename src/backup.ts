import { exportAll } from './db';
import { canSave, saveFile } from './claude';
import { dayKey } from './dates';
import { setKV, useApp, useKV } from './state';
/** النسخة تُرسل بلاحقة txt لأن المتصفحات لا تسمح بمشاركة json. والاستعادة تقبل الاثنتين. */
const file = (text = '{}') => new File([text], `bunyan-${dayKey()}.txt`, { type: 'text/plain' });
const canShare = () => { try { return !!navigator.canShare?.({ files: [file()] }) && import.meta.env.VITE_TARGET !== 'preview'; } catch { return false; } };
const MONTH = 30 * 864e5;
/** حان الموعد: مضى شهر على آخر نسخة، أو على أول سجل إن لم تُحفظ نسخة قط. */
export const backupDue = (at: number, rows: { createdAt: number }[], now = Date.now()) => rows.length > 0 && now - (at || rows.reduce((m, r) => Math.min(m, r.createdAt), now)) >= MONTH;
export function useBackup() {
  const { toast } = useApp(), at = useKV('backup', 0), json = async () => JSON.stringify(await exportAll()), done = (m: string) => { toast(m); return setKV('backup', Date.now()); }, bad = (e: unknown) => toast(e instanceof Error && e.message ? e.message : 'تعذر حفظ النسخة');
  const save = async () => { try { if (!(await canSave())) throw new Error('الحفظ غير متاح هنا. استعمل النسخ من الإعدادات.'); await saveFile(`bunyan-${dayKey()}.json`, await json(), 'application/json'); await done('حُفظت النسخة في تنزيلات جهازك'); } catch (e) { bad(e); } };
  const share = async () => { try { await navigator.share({ files: [file(await json())], title: 'نسخة بُنيان' }); await done('أُرسلت النسخة'); } catch (e) { if ((e as Error).name !== 'AbortError') await save(); } };
  return { at, can: canShare(), save, share };
}
