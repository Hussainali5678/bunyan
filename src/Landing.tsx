import { useState } from 'react';
import { motion } from 'motion/react';
import { Compass, Copy, EllipsisVertical, ExternalLink, type LucideIcon } from 'lucide-react';
import { chromeUrl, inside } from './install';
import { copy, spring } from './ui';

const Mark = () => <div className="mark" aria-hidden="true">{['#12a67c', '#3f86e0', '#e0a02a', '#17a9b8', '#8579e0'].map((c, i) => <motion.i key={c} style={{ background: c }} initial={{ y: -90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...spring, delay: 0.08 * (5 - i) }} />)}</div>;
const How = ({ steps }: { steps: [LucideIcon, string][] }) => <ol className="how">{steps.map(([I, t]) => <li key={t}><I /><span>{t}</span></li>)}</ol>;
/** لمن فتح الرابط من داخل تطبيق آخر: نافذته لا تُثبَّت، وبياناتها منفصلة عن المتصفح. */
export function Landing({ skip }: { skip: () => void }) {
  const [copied, setCopied] = useState(false), stay = <button className="link center" onClick={skip}>تابع هنا</button>;
  return <main className="welcome"><Mark /><h1>بُنيان</h1>{inside === 'ios' ? <><p className="lead">أنت داخل نافذة تطبيق آخر. افتحه في Safari لتبقى بياناتك محفوظة.</p><How steps={[[EllipsisVertical, 'افتح قائمة هذه النافذة أو زر المشاركة.'], [Compass, 'اختر «فتح في Safari» أو «فتح في المتصفح».']]} /><button className="btn wide" onClick={async () => setCopied(await copy(location.href.split('#')[0]))}><Copy />{copied ? 'نُسخ. الصقه في Safari' : 'أو انسخ الرابط'}</button></> : <><p className="lead">أنت داخل نافذة تطبيق آخر. افتحه في Chrome لتبقى بياناتك محفوظة.</p><a className="btn main wide" href={chromeUrl()}><ExternalLink />افتح في Chrome</a><p className="muted">إن لم يفتح، فاضغط قائمة النافذة واختر «فتح في المتصفح».</p></>}{stay}</main>;
}
