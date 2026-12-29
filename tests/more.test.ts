import 'fake-indexeddb/auto';
import { beforeEach, expect, test } from 'vitest';
import { db, exportAll, importAll, wipe } from '../src/db';
import { emptyEntry } from '../src/logic';
import { backupDue } from '../src/backup';
import { ics, reminders } from '../src/ics';
import { merge, type Bundle } from '../src/sync';
import { disable, enable, lock, openEntry, saveEntry, unlock } from '../src/vault';
import DB from '../src/murabata/content.json';
import { adopt, blank, join, type MurState } from '../src/murabata/engine.js';
import { load, save } from '../src/murabata/keep';
import quran from './quran.json';
beforeEach(async () => { lock(); await wipe(); });
const R = (id: string, updatedAt: number, v = '') => ({ id, updatedAt, v });
test('الدمج يعطي النتيجة نفسها بأي ترتيب، والحذف الأحدث يغلب', () => {
  const a: Bundle = { r: { x: R('x', 5, 'قديم'), y: R('y', 9) }, g: {} }, b: Bundle = { r: { x: R('x', 7, 'جديد') }, g: { y: 10 } };
  expect(merge(a, b)).toEqual(merge(b, a)); expect(merge(a, b).r.x.v).toBe('جديد'); expect(merge(a, b).r.y).toBeUndefined();
  expect(merge({ r: { y: R('y', 11) }, g: {} }, b).r.y).toBeDefined();
});
test('القفل: لا يبقى نص مقروء، ولا يفتح بكلمة خاطئة، والإلغاء يعيد النص', async () => {
  const id = await saveEntry(emptyEntry({ type: 'journal', body: 'سر اليوم', answers: { 0: 'جواب خاص' } })), idea = await saveEntry(emptyEntry({ type: 'idea', body: 'فكرة عامة' }));
  await enable('كلمة طويلة'); const two = await saveEntry(emptyEntry({ type: 'soul', answers: { 0: 'محاسبة' } }));
  const dump = JSON.stringify(await exportAll()); expect(dump).not.toContain('سر اليوم'); expect(dump).not.toContain('جواب خاص'); expect(dump).toContain('فكرة عامة');
  lock(); expect((await openEntry((await db.entries.get(id))!)).locked).toBe(true); await expect(saveEntry({ ...emptyEntry({ type: 'journal', body: 'x' }) }, id)).rejects.toThrow('مقفل'); await expect(unlock('خطأ')).rejects.toThrow();
  await unlock('كلمة طويلة'); expect((await openEntry((await db.entries.get(id))!)).body).toBe('سر اليوم');
  await wipe(); await importAll(dump); lock(); await unlock('كلمة طويلة'); expect((await openEntry((await db.entries.get(two))!)).answers[0]).toBe('محاسبة');
  await disable(); expect((await db.entries.get(id))!.body).toBe('سر اليوم'); expect((await db.entries.get(id))!.enc).toBeUndefined(); expect((await db.entries.get(idea))!.body).toBe('فكرة عامة');
});
test('ملف التقويم: تنبيه لكل موعد وأسطر لا تتجاوز ٧٥ بايتًا', () => {
  const t = { id: 't1', title: 'اجتماع طويل العنوان، مع فاصلة وعنوان ممتد حتى يتجاوز السطر', date: '2027-01-02', time: '16:30', repeat: 'weekly', doneAt: 0 } as never, out = ics(reminders([t], { pact: '07:00', audit: '', journal: '', review: '17:00' }, '2026-12-29', 6));
  expect(out.match(/BEGIN:VALARM/g)).toHaveLength(3); expect(out).toContain('DTSTART:20270102T163000'); expect(out).toContain('RRULE:FREQ=WEEKLY'); expect(out).toContain('DTSTART:20270101T170000');
  expect(out.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75)).toBe(true);
});
test('آيات المرابطة تطابق المصحف، ولكل رواية موضع ورابط، ولا يبقى مرجع مكسور', () => {
  const q = quran as unknown as [string, number, string[]][], T = DB.T as { q: Record<string, string>; h: Record<string, { t: string; u: string; v: number }> }, bone = (s: string) => s.normalize('NFD').replace(/[^\u0621-\u064A\u0671]/g, '').replace(/[ءأإآاٱىويـ]/g, '').replace(/ل+/g, 'ل');
  expect(Object.entries(T.q).filter(([k, t]) => { const [s, a] = k.split(':').map(Number); return !bone(q[s - 1][2][a - 1]).includes(bone(t)); }).map(x => x[0])).toEqual([]);
  expect(Object.values(T.h).every(h => h.t && h.v && h.u.startsWith('https://thaqalayn.net/'))).toBe(true);
  const refs = JSON.stringify(DB).match(/"[qh]:\d[^"]*"/g)!.map(x => x.slice(1, -1)), X = DB.X as Record<string, string>; expect(refs.length).toBeGreaterThan(80);
  expect(refs.filter(r => (r.includes('|') ? !X[r] : !(r[0] === 'q' ? T.q : T.h)[r.slice(2)]))).toEqual([]);
  expect(Object.values(DB.N as Record<string, { k: string; by?: string; src?: string }>).every(n => n.k === 'l' || (n.by && n.src))).toBe(true);
});
const D = { pact: { at: 1, c: ['عهد سري'] }, v: { 9: 'l' }, audit: null, win: [], fall: [], dh: {} };
test('سجل المرابطة يُحفظ يومًا يومًا، ويعود كما كان من النسخة الاحتياطية، ويمحى', async () => {
  const s: MurState = { ...blank(), ready: 1, days: { '2026-12-28': D, '2026-12-29': D } }; await save(s);
  const u = (await db.settings.get('mur:2026-12-28'))!.u; s.days['2026-12-29'] = { ...D, v: { 9: 'd' } }; await save(s); expect((await db.settings.get('mur:2026-12-28'))!.u).toBe(u);
  const b = JSON.stringify(await exportAll()); await wipe(); expect((await load()).ready).toBe(0); await importAll(b); expect(await load()).toEqual(adopt(s));
  await save(blank()); expect((await load()).days).toEqual({}); expect((await db.settings.get('mur:2026-12-28'))!.value).toBeNull();
});
test('القفل يشمل المرابطة: لا نص مقروء، ولا كتابة فوق المقفل، والإلغاء يعيده', async () => {
  await load(); const s: MurState = { ...blank(), ready: 1, days: { '2026-12-28': D } }; await save(s); await enable('كلمة طويلة'); expect(JSON.stringify(await exportAll())).not.toContain('عهد سري');
  s.days['2026-12-29'] = D; await save(s); expect(JSON.stringify(await exportAll())).not.toContain('عهد سري');
  lock(); await expect(load()).rejects.toThrow(); s.ready = 2; await expect(save(s)).rejects.toThrow('مقفل'); await unlock('كلمة طويلة'); expect(Object.keys((await load()).days)).toHaveLength(2);
  await disable(); expect(JSON.stringify(await exportAll())).toContain('عهد سري');
});
test('نسخة التطبيق الأصلي تُضم ولا تستبدل يومًا مسجلًا، والملف التالف لا يكسر شيئًا', () => {
  const here: MurState = { ...blank(), ready: 1, days: { '2026-12-28': D } }, file = { v: 1, ready: 1, xp: 5, set: { pin: 'h1', wake: '05:00' }, fav: ['h:2.38', 'n:madkhal'], days: { '2026-12-28': {}, '2026-12-27': D, x: 1 } }, r = join(here, file);
  expect(r.days['2026-12-28']).toEqual(D); expect(Object.keys(r.days).sort()).toEqual(['2026-12-27', '2026-12-28']); expect(r.fav).toEqual(['h:2.38']); expect(JSON.stringify(join(blank(), file))).not.toContain('pin');
  expect(adopt('x')).toEqual(blank()); expect(adopt({ days: 5, debt: { p: 1 } }).days).toEqual({});
});
test('التذكير بالنسخة بعد شهر من آخر نسخة، أو من أول سجل، ولا يأتي ختمه من نسخة مستعادة', async () => {
  const day = 864e5, now = Date.now(), r = (d: number) => [{ createdAt: now - d * day }];
  expect(backupDue(0, [], now)).toBe(false); expect(backupDue(0, r(5), now)).toBe(false); expect(backupDue(0, r(31), now)).toBe(true); expect(backupDue(now - 3 * day, r(90), now)).toBe(false); expect(backupDue(now - 31 * day, r(90), now)).toBe(true);
  await db.settings.put({ key: 'backup', value: 5 }); const b = JSON.stringify(await exportAll()); await db.settings.put({ key: 'backup', value: 9 }); await importAll(b); expect((await db.settings.get('backup'))!.value).toBe(9);
});
test('مسودة العهد والمحاسبة والرصيد القديم تبقى في السجل', async () => {
  const s: MurState = { ...blank(), ready: 1, xp: 340, days: { '2026-12-28': D }, drafts: { '2026-12-29': { k: '2026-12-29', s: 2 } }, pd: { k: '2026-12-29', c: ['عهد'] } };
  await save(s); const back = await load(); expect(back.xp).toBe(340); expect(back.drafts).toEqual(s.drafts); expect(back.pd).toEqual(s.pd);
});
test('كل قصيدة عليها علامة حالها من التحقق', () => { expect(Object.values(DB.N as Record<string, { k: string; chk?: number }>).filter(n => n.k === 's').every(n => n.chk)).toBe(true); });
