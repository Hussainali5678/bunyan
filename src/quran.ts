import { useEffect, useState } from 'react';
export type Surah = [string, number, string[]]; let cache: Surah[] | null = null;
/** نص المصحف، يُحمَّل عند الحاجة. تُقتطع منه آية الصفحة الأولى، وتُقابَل به آيات المرابطة في الاختبارات. */
export function useQuran() { const [q, set] = useState(cache); useEffect(() => { if (!cache) void import('./quran.json').then(m => { cache = m.default as unknown as Surah[]; set(cache); }); }, []); return q; }
