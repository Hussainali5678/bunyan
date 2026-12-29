import { useSyncExternalStore } from 'react';
/** تثبيت التطبيق على الشاشة الرئيسية. نلتقط عرض المتصفح مبكرًا، ونطلقه حين يضغط المستخدم الزر. */
interface Offer extends Event { prompt(): Promise<unknown>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
export type Install = 'none' | 'ready' | 'ios' | 'manual' | 'done';
const HOSTED = import.meta.env.VITE_TARGET !== 'preview';
let offer: Offer | null = null; const subs = new Set<() => void>(), tell = () => { state = read(); subs.forEach(f => f()); };
const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let fresh = false;
const read = (): Install => (typeof window === 'undefined' || !HOSTED ? 'none' : standalone() || fresh ? 'done' : offer ? 'ready' : ios() ? 'ios' : 'manual');
let state: Install = 'none';
export function watchInstall() {
  if (!HOSTED) return; state = read();
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e as Offer; tell(); });
  addEventListener('appinstalled', () => { fresh = true; offer = null; tell(); });
}
export const useInstall = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => state);
/** يعيد true إن وافق المستخدم. العرض يُستعمل مرة واحدة. */
export async function install() { const o = offer; if (!o) return false; offer = null; await o.prompt(); const ok = (await o.userChoice).outcome === 'accepted'; tell(); return ok; }
