export const JOURNAL_Q = ['ما أهم ما أنجزته اليوم؟', 'ما الذي تعلمته؟', 'ما الخطأ الذي ينبغي أن أتعلم منه؟', 'ما الذي أشكر الله عليه؟', 'ما الذي أريد تحسينه غدًا؟'];
export const REVIEW_Q = ['ما أبرز إنجاز حققته هذا الأسبوع؟', 'ما أهم شيء تعلمته؟', 'ما الذي كان يمكن أن يكون أفضل؟', 'ما العقبة التي واجهتك؟', 'ما الذي ينبغي أن تتوقف عن تأجيله؟', 'ما الأولوية الكبرى للأسبوع القادم؟'];

export interface Area { id: string; name: string; color: string }
export const AREAS: Area[] = [
  { id: 'faith', name: 'ديني', color: '#12a67c' }, { id: 'study', name: 'علمي', color: '#3f86e0' }, { id: 'culture', name: 'ثقافي', color: '#17a9b8' },
  { id: 'work', name: 'مهني', color: '#e0a02a' }, { id: 'social', name: 'اجتماعي', color: '#e2705a' }, { id: 'health', name: 'صحي', color: '#6bb53a' }, { id: 'self', name: 'شخصي', color: '#8579e0' },
];
export const area = (id: string) => AREAS.find(a => a.id === id) ?? AREAS[6];

/** الطلاق، من الآية ٢: منقولة آليًّا من ملف المصحف، ويقابلها به اختبار. */
export const TAKWA = "وَمَن يَتَّقِ ٱللَّهَ يَجۡعَل لَّهُۥ مَخۡرَجࣰا";
