import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CircleCheck, Compass, Copy, Download, EllipsisVertical, ExternalLink, Share, SquarePlus, type LucideIcon } from 'lucide-react';
import { chromeUrl, inside, install, useInstall } from './install';
import { copy, spring } from './ui';

export const Mark = () => <div className="mark" aria-hidden="true">{['#12a67c', '#3f86e0', '#e0a02a', '#17a9b8', '#8579e0'].map((c, i) => <motion.i key={c} style={{ background: c }} initial={{ y: -90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...spring, delay: 0.08 * (5 - i) }} />)}</div>;
const How = ({ steps }: { steps: [LucideIcon, string][] }) => <ol className="how">{steps.map(([I, t]) => <li key={t}><I /><span>{t}</span></li>)}</ol>;
/** أول ما يراه من يفتح الرابط: زر واحد يثبّت التطبيق، أو يخرجه من نافذة التطبيق الذي جاء منه. */
export function Landing({ skip }: { skip: () => void }) {
  const state = useInstall(), [wait, setWait] = useState(true), [ok, setOk] = useState(false), [copied, setCopied] = useState(false), android = /Android/i.test(navigator.userAgent);
  useEffect(() => { const t = setTimeout(() => setWait(false), 3500); return () => clearTimeout(t); }, []);
  const stay = <button className="link center" onClick={skip}>تابع هنا دون تثبيت</button>;
  let body;
  if (ok || state === 'done') body = <><div className="ok-box"><CircleCheck /><p>اكتمل التثبيت. افتح بُنيان من أيقونته على شاشتك.</p></div>{stay}</>;
  else if (inside === 'android') body = <><p className="lead">افتحه في Chrome لتثبّته تطبيقًا على شاشتك وتبقى بياناتك محفوظة.</p><a className="btn main wide" href={chromeUrl()}><ExternalLink />افتح في Chrome</a><p className="muted">إن لم يفتح، فاضغط قائمة النافذة واختر «فتح في المتصفح».</p>{stay}</>;
  else if (inside === 'ios') body = <><p className="lead">أنت داخل نافذة تطبيق آخر. افتحه في Safari لتثبّته على شاشتك.</p><How steps={[[EllipsisVertical, 'افتح قائمة هذه النافذة أو زر المشاركة.'], [Compass, 'اختر «فتح في Safari» أو «فتح في المتصفح».']]} /><button className="btn wide" onClick={async () => setCopied(await copy(location.href.split('#')[0]))}><Copy />{copied ? 'نُسخ. الصقه في Safari' : 'أو انسخ الرابط'}</button>{stay}</>;
  else if (state === 'ready') body = <><p className="lead">تطبيق لتنظيم يومك وأهدافك. مجاني، بلا حساب، ويعمل دون إنترنت.</p><button className="btn main wide" onClick={async () => { if (await install()) setOk(true); }}><Download />ثبّته على شاشتك</button>{stay}</>;
  else if (state === 'ios') body = <><p className="lead">ثبّته على شاشتك في خطوتين، ثم افتحه من أيقونته:</p><How steps={[[Share, 'اضغط زر المشاركة في المتصفح.'], [SquarePlus, 'اختر «إضافة إلى الشاشة الرئيسية».']]} />{stay}</>;
  else if (wait) body = <><p className="lead">تطبيق لتنظيم يومك وأهدافك. مجاني، بلا حساب، ويعمل دون إنترنت.</p><button className="btn main wide" disabled>يُجهَّز التثبيت…</button>{stay}</>;
  else body = <><p className="lead">أضفه إلى شاشتك من قائمة المتصفح:</p><How steps={[[EllipsisVertical, 'افتح قائمة المتصفح.'], [SquarePlus, 'اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».']]} />{android && <a className="btn wide" href={chromeUrl()}><ExternalLink />أو افتحه في Chrome</a>}{stay}</>;
  return <main className="welcome"><Mark /><h1>بُنيان</h1>{body}</main>;
}
