import { EllipsisVertical, Share, SquarePlus } from 'lucide-react';
import { useState } from 'react';
import { useApp } from './state';
import { install, useInstall } from './install';
import { Sheet } from './ui';
/** زر واحد: يثبّت مباشرة حيث يسمح المتصفح، ويشرح الخطوات حيث لا يسمح. */
export function useInstaller() {
  const state = useInstall(), { toast } = useApp(), [open, setOpen] = useState(false);
  const run = async () => { if (state !== 'ready') return setOpen(true); if (await install()) toast('ثُبّت بُنيان على شاشتك الرئيسية'); };
  return { state, can: state === 'ready' || state === 'ios' || state === 'manual', run: () => void run(), sheet: open && <Steps ios={state === 'ios'} onClose={() => setOpen(false)} /> };
}
const Steps = ({ ios, onClose }: { ios: boolean; onClose: () => void }) => <Sheet title="أضف بُنيان إلى شاشتك" onClose={onClose}><p>{ios ? 'متصفحات آيفون لا تسمح بزر التثبيت المباشر، لكنها خطوتان:' : 'متصفحك لم يعرض التثبيت المباشر. تستطيع إضافته من قائمته:'}</p><ol className="how">{(ios ? [[Share, 'اضغط زر المشاركة في المتصفح.'], [SquarePlus, 'اختر «إضافة إلى الشاشة الرئيسية».']] as const : [[EllipsisVertical, 'افتح قائمة المتصفح.'], [SquarePlus, 'اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».']] as const).map(([I, t]) => <li key={t}><I /><span>{t}</span></li>)}</ol>{!ios && <p className="muted">إن لم تجد الخيار فافتح الرابط في متصفح Chrome.</p>}</Sheet>;
