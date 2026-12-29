import 'fake-indexeddb/auto';
import { beforeEach, expect, test } from 'vitest';
import { db, exportAll, importAll, wipe } from '../src/db';
import { DUAS, HADITHS, QDUAS } from '../src/content';
import { emptyEntry } from '../src/logic';
import { ics, reminders } from '../src/ics';
import { merge, type Bundle } from '../src/sync';
import { disable, enable, lock, openEntry, saveEntry, unlock } from '../src/vault';
import { bagFor } from '../src/Spirit';
import { addDays } from '../src/dates';
import quran from '../src/quran.json';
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
  const t = { id: 't1', title: 'اجتماع طويل العنوان، مع فاصلة وعنوان ممتد حتى يتجاوز السطر', date: '2027-01-02', time: '16:30', repeat: 'weekly', doneAt: 0 } as never, out = ics(reminders([t], { bag: '07:00', journal: '', review: '17:00' }, '2026-12-29', 6));
  expect(out.match(/BEGIN:VALARM/g)).toHaveLength(3); expect(out).toContain('DTSTART:20270102T163000'); expect(out).toContain('RRULE:FREQ=WEEKLY'); expect(out).toContain('DTSTART:20270101T170000');
  expect(out.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75)).toBe(true);
});
test('المحتوى: لا تكرار قبل المرور على الجميع، ومصدر لكل نص، ومواضع الأدعية القرآنية صحيحة', () => {
  const ids = Array.from({ length: HADITHS.length }, (_, i) => bagFor(addDays('2027-01-01', i)).h.id); expect(new Set(ids).size).toBe(HADITHS.length);
  expect([...HADITHS, ...DUAS].every(x => x.text && x.ref && x.by)).toBe(true);
  const q = quran as unknown as [string, number, string[]][]; const bare = (s: string) => s.normalize('NFD').replace(/[^\u0621-\u064A\u0671 ]/g, ''); expect(QDUAS.filter(([s, a]) => !/رب|لا إله|سبحنك/.test(bare(q[s - 1][2][a - 1])))).toEqual([]);
});
