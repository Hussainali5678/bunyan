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

/** النوافذ الداخلية في تيليجرام وإنستغرام وأمثالهما: لا تثبيت فيها، وبياناتها منفصلة عن المتصفح. */
export type Inside = 'android' | 'ios' | null;
export function insideApp(ua = navigator.userAgent, w: object = window): Inside {
  const app = /FBAN|FBAV|FB_IAB|Instagram|Telegram|Snapchat|musical_ly|BytedanceWebview|TikTok|Twitter|\bLine\/|WhatsApp|LinkedInApp|Pinterest/i.test(ua) || 'TelegramWebview' in w || 'TelegramWebviewProxy' in w;
  if (/Android/i.test(ua)) return app || /; wv\)/.test(ua) ? 'android' : null;
  if (/iPhone|iPad|iPod/.test(ua)) return app || !/Safari\//.test(ua) ? 'ios' : null;
  return null;
}
export const inside: Inside = HOSTED && typeof window !== 'undefined' && !standalone() ? insideApp() : null;
export const chromeUrl = (l: { host: string; pathname: string } = location) => `intent://${l.host}${l.pathname}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.android.chrome;end`;
/** محاولة واحدة لكل زيارة، كي لا تدور الصفحة على نفسها إن رفض التطبيق. */
export function escapeOnce() {
  if (inside !== 'android') return;
  try { if (sessionStorage.getItem('escaped')) return; sessionStorage.setItem('escaped', '1'); } catch { return; }
  // بعد اكتمال التحميل، فيبقى الزر ظاهرًا إن تجاهل التطبيق التحويل
  const go = () => setTimeout(() => { location.href = chromeUrl(); }, 400);
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
}
