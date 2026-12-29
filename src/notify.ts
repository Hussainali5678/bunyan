/** تنبيه من التطبيق وهو مفتوح. متصفحات الهاتف لا تقبله إلا من عامل الخدمة، والحاسوب يقبل الاثنين. */
export async function notify(body: string, tag: string) {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const o = { body, tag, lang: 'ar', dir: 'rtl', icon: './icon-192.png' } as const, r = await navigator.serviceWorker?.getRegistration();
    if (r?.active) await r.showNotification('بُنيان', o); else new Notification('بُنيان', o);
  } catch { /* لا تتيحه كل المتصفحات، ويبقى التنبيه داخل الصفحة */ }
}
