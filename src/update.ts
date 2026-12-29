/** التطبيق المثبّت يفتح نسخته المحفوظة ليعمل دون إنترنت. فنسأل عن الجديد عند كل عودة إليه، ونعرضه حالما يجهز. */
const writing = () => !!document.querySelector('dialog[open]') || [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('textarea, input:not([type=checkbox], [type=radio], [type=search])')].some(x => x.value.trim() && x.offsetParent !== null);
export function watchUpdate() {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker; let had = !!sw.controller, last = Date.now(), due = false;
  sw.addEventListener('controllerchange', () => {
    if (!had) { had = true; return; } // أول تثبيت، لا تحديث
    if (due) return; due = true;
    // لا نعيد التحميل وفي الصفحة نص لم يُحفظ
    const go = () => { if (writing()) setTimeout(go, 2000); else location.reload(); }; go();
  });
  const ask = () => { if (document.hidden || Date.now() - last < 60000) return; last = Date.now(); void sw.getRegistration().then(r => r?.update()).catch(() => {}); };
  document.addEventListener('visibilitychange', ask); setInterval(ask, 1800000);
}
