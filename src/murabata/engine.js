/* محرّك «المرابطة»: منقول من التطبيق الأصلي بإذن صاحبه كما أفاد صاحب بُنيان، ومكيّف ليعمل داخل القسم ويحفظ في قاعدة بُنيان. */
import DB from './content.json';
import { NATURE } from './sounds.js';

export const blank = () => ({ v: 1, ready: 0, fronts: [], set: { sound: 1, amb: 0, calm: 0 }, forty: null, forties: 0, debt: { p: [0, 0, 0, 0, 0], s: 0, r: [] }, fav: [], xp: 0, garden: 0, days: {} });
const fresh = () => ({ pact: null, v: {}, audit: null, win: [], fall: [], dh: {} });
export function adopt(o) {
  const b = blank(); if (!o || typeof o !== 'object' || Array.isArray(o)) return b;
  const r = { ...b, ...o, set: { ...b.set, ...o.set }, debt: { ...b.debt, ...o.debt }, days: {} };
  for (const k of ['fronts', 'fav']) if (!Array.isArray(r[k])) r[k] = [];
  if (!Array.isArray(r.debt.r)) r.debt.r = []; if (!Array.isArray(r.debt.p) || r.debt.p.length !== 5) r.debt.p = b.debt.p;
  r.fav = r.fav.filter(x => DB.X[x] || (x[0] === 'h' && DB.H[x.slice(2)]) || (x[0] === 'q' && DB.T.q[x.slice(2)]) || (x[0] === 'n' && DB.N[x.slice(2)]));
  for (const [k, d] of Object.entries(o.days && typeof o.days === 'object' ? o.days : {})) if (/^\d{4}-\d\d-\d\d$/.test(k) && d) r.days[k] = { ...fresh(), ...d };
  return r;
}
/** يضم نسخة من التطبيق الأصلي: ما سُجل هنا يبقى، ويُكمَّل بما في الملف. */
export function join(s, o) {
  const f = adopt(o), z = s.debt.p.some(Boolean) || s.debt.s || s.debt.r.length, { name: _n, bk: _b, bkz: _z, noinst: _i, ...rest } = f, { pin: _p, wake: _w, night: _h, ...set } = f.set;
  const used = Object.keys(s.days).length; if (!used) return { ...rest, set, ready: 1, days: { ...f.days, ...s.days } };
  return { ...s, ready: 1, days: { ...f.days, ...s.days }, xp: s.xp + f.xp, garden: s.garden + f.garden, forties: s.forties + f.forties, forty: s.forty ?? f.forty, debt: z ? s.debt : f.debt, fav: [...new Set([...s.fav, ...f.fav])], fronts: s.fronts.length ? s.fronts : f.fronts };
}

export function mount(root, host, state) {

const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)], ends = new AbortController(), on = (t, k, f) => t.addEventListener(k, f, { signal: ends.signal });
const box = $('.mur'), app = $('#app'), nav = $('#nav'), sheet = $('#sheet');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const ic = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const count = (n, one, two, few, many) => n === 0 ? 'لا ' + one : n === 1 ? one : n === 2 ? two : `${ar(n)} ${n % 100 >= 3 && n % 100 <= 10 ? few : many}`;
const pick = a => a[Math.random() * a.length | 0];
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);

/* ---------- الوقت: اليوم يبدأ الثالثة فجرًا حتى لا ينقطع حساب من يسهر ---------- */
const now = () => new Date(Date.now() + (0));
const keyOf = d => { const x = new Date(d); x.setHours(x.getHours() - 3); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const today = () => keyOf(now());
const back = (k, n) => { const [y, m, d] = k.split('-').map(Number); return keyOf(new Date(y, m - 1, d - n, 12)); };
const gap = (a, b) => { const f = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((f(b) - f(a)) / 864e5); };
const ord = h => (h + 21) % 24;
const hourName = h => `${ar(h % 12 || 12)}`;
const part = h => h < 3 ? 'ليلًا' : h < 6 ? 'فجرًا' : h < 12 ? 'صباحًا' : h < 15 ? 'ظهرًا' : h < 18 ? 'عصرًا' : h < 20 ? 'مساءً' : 'ليلًا';
const phase = () => { const h = now().getHours(); return h >= 3 && h < 8 ? 'dawn' : h >= 8 && h < 18 ? 'day' : 'night'; };
const dateName = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12).toLocaleDateString('ar-IQ-u-nu-arab-ca-gregory', { weekday: 'long', day: 'numeric', month: 'long' }); };

/* ---------- الحفظ: على هذا الجهاز فقط ---------- */
let S = adopt(state);
/** الرصيد القديم (xp) يبقى في السجل والنسخ كما كان، ولا يُزاد ولا يُعرض. */
const save = () => host.save(S);
/** مسودة العهد والمحاسبة: تُحفظ مع كل خطوة، فلا يضيع ما كُتب إن خرجت قبل الختم. */
let lazy = 0;
const keep = () => { if (au) { au.at = +now(); (S.drafts ??= {})[au.k] = au; } if (pd) S.pd = { k: today(), c: pd }; save(); };
const typing = () => { clearTimeout(lazy); lazy = setTimeout(() => { lazy = 0; keep(); }, 500); }, settle = () => { if (lazy) { clearTimeout(lazy); lazy = 0; keep(); } };
const day = (k = today()) => S.days[k] ??= fresh();
const peek = k => S.days[k] || fresh();

/* ---------- النصوص ---------- */
function R(r) {
  const k = r.split('|')[0], id = k.slice(2), x = DB.X[r];
  if (k[0] === 'q') { const [s, a] = id.split(':'); return { q: 1, id: k, t: x || DB.T.q[id], src: `سورة ${DB.SURA[s]}، الآية ${ar(a)}` }; }
  if (k[0] === 'n') { const n = DB.N[id]; return { n, id: k, title: n.n, who: n.by, t: n.b ? n.b.map(b => b.join(' ... ')).join('\n') : n.t, src: n.src || 'لمحة من المرابطة' }; }
  const h = DB.T.h[id], m = DB.H[id];
  return { id: k, t: (x || h.t).replace(/\.$/, ''), title: m[2], who: DB.WHO[m[0]], u: h.u, src: `الكافي، ج${ar(h.v)}، ${h.k}، الباب ${ar(h.c)}، ح${ar(h.n)}` };
}
const brk = c => `<svg class="ay ${c}" viewBox="0 0 18 40" aria-hidden="true"><path d="M4 1c9 6 12 13 12 19S13 33 4 39c5-7 6-13 6-19S9 8 4 1z"/><path d="m4 15 4 5-4 5-4-5z"/></svg>`;
const ayah = t => { const i = t.lastIndexOf(' ') + 1, j = t.indexOf(' '); return `<span class="nw">${brk('')}${t.slice(0, j)}</span>${t.slice(j, i)}<span class="nw">${t.slice(i)}${brk('c')}</span>`; };
const nafha = n => `<div class="say">${n.b ? `<div class="poem${n.b[0][0].length < 34 ? ' short' : ''}">${n.b.map(b => `<p class="bayt"><span>${b[0]}</span> <span>${b[1]}</span></p>`).join('')}</div>` : `<p class="txt">${n.k === 'l' ? n.t : `«${n.t}»`}</p>`}${n.by ? `<p class="src"><b>${n.by}</b>. ${n.src}.${n.note ? ' ' + n.note : ''}</p>${n.chk ? `<p class="chk">${n.chk === 2 ? 'نسبتها أو لفظها غير محقق.' : 'قوبل النص بنسخة منشورة على الشبكة، لا بطبعة محققة.'}</p>` : ''}` : '<p class="src">لمحة من المرابطة، بعبارة النظام.</p>'}</div>`;
function text(r, big = 1) {
  const o = R(r), long = o.t.length > 420;
  if (o.n) return nafha(o.n);
  return `<div class="say"><p class="txt ${long ? 'long' : big ? 'big' : ''}">${o.q ? ayah(esc(o.t)) : `<span class="who">${esc(o.who)}:</span> «${esc(o.t)}»`}</p>
  <p class="src">${esc(o.src)}${o.q ? '' : ` <a href="${esc(o.u)}" target="_blank" rel="noopener">المصدر</a>`}</p></div>`;
}

/* ---------- الصوت والضوء ---------- */
let AC;
function snd(f = 520, t = .09, type = 'sine', vol = .06) {
  if (!S.set.sound) return;
  try { AC ??= new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, AC.currentTime); o.frequency.exponentialRampToValueAtTime(f * .7, AC.currentTime + t); g.gain.setValueAtTime(vol, AC.currentTime); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + t); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + t); } catch { }
}
const buzz = p => { try { navigator.vibrate?.(p); } catch { } };
const still = () => S.set.calm || matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv = $('#fx'), cx = cv.getContext('2d'); let P = [], raf = 0;
function burst(x, y, n = 34, cols = ['#e9b949', '#f6d58a', '#12a67c', '#5cc596', '#cfe5d8']) {
  if (still()) return;
  const r = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * r; cv.height = innerHeight * r;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 2 + Math.random() * 8; P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, s: 4 + Math.random() * 8, l: 1, c: pick(cols), r: Math.random() * 6 }); }
  if (!raf) raf = requestAnimationFrame(function tick() {
    cx.setTransform(r, 0, 0, r, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
    P = P.filter(p => (p.l -= .014) > 0);
    for (const p of P) { p.x += p.vx; p.y += p.vy; p.vy += .19; p.vx *= .985; p.r += .06; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.globalAlpha = Math.min(1, p.l * 2); cx.fillStyle = p.c; cx.beginPath(); cx.arc(0, 0, p.s / 2, Math.PI, 0); cx.lineTo(p.s / 2, p.s * .8); cx.lineTo(-p.s / 2, p.s * .8); cx.fill(); cx.restore(); }
    raf = P.length ? requestAnimationFrame(tick) : 0; if (!raf) cx.clearRect(0, 0, innerWidth, innerHeight);
  });
}
const toast = m => host.toast(m);
function open(html) { sheet.innerHTML = `<button class="ic close" data-a="close" aria-label="إغلاق">${ic('x')}</button>${html}`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }

/* ---------- التنقل ---------- */
const V = {}, A = {}, After = {};
let page = '', arg = '', px = 0, py = 0;
// أصوات الطبيعة: مطفأة حتى يشغّلها المستخدم، وتسكت حين يغادر الصفحة
const ANAME = { dawn: 'نسيم الفجر وعصافيره', day: 'ماء جارٍ', night: 'هدوء الليل', mercy: 'مطر', war: 'ريح بعيدة' };
let NT, touched = false;
function amb() {
  const k = S.set.amb && !document.hidden && page ? SKY[page] || phase() : null; if (!NT && (!k || !touched)) return;
  try { AC ??= new (window.AudioContext || window.webkitAudioContext)(); if (k && AC.state !== 'running') AC.resume().catch(() => { }); NT ??= NATURE(AC); NT.play(k); } catch { }
}
A.amb = () => { touched = true; S.set.amb = S.set.amb ? 0 : 1; save(); draw(); toast(S.set.amb ? `تسمع الآن: ${ANAME[SKY[page] || phase()]}` : 'سكتت أصوات الطبيعة'); };
for (const n of ['pointerup', 'keydown']) on(root, n, () => { if (!touched) { touched = true; amb(); } });
on(document, 'visibilitychange', () => { if (document.hidden) { settle(); if (NT) AC.suspend().catch(() => { }); } else amb(); });
const SKY = { war: 'war', duel: 'war', mercy: 'mercy' }; // للأصوات وحدها؛ الألوان ألوان بُنيان في كل الشاشات
// الشاشة في العنوان: ‎#spirit-duel.ghadab‎، فيعمل زر الرجوع في الهاتف
const OLD = { soul: 'audit', hadith: 'lib', duas: 'lib', day: 'today' };
const where = () => { const [p, ...a] = location.hash.replace(/^#spirit-?/, '').split('.'); return [OLD[p] || p || 'today', a.join('.')]; };
function go(p) { const h = p === 'today' || !p ? '#spirit' : '#spirit-' + p.replace(/\/$/, '').replace('/', '.'); if (location.hash === h) render(1); else location.hash = h; }
function render(move) { const [p, a] = where(); page = V[p] && p !== 'intro' && (S.ready || p !== 'today') ? p : S.ready ? 'today' : 'intro'; arg = a; draw(1); if (move) scrollTo(0, 0); }
function draw(first) {
  const f = root.activeElement?.dataset?.a;
  box.classList.toggle('calm', !!S.set.calm);
  app.classList.toggle('fresh', !!first);
  app.innerHTML = V[page](arg);
  nav.innerHTML = [['today', 'day', 'اليوم', '#12a67c'], ['forty', 'forty', 'الأربعين', '#e0a02a'], ['war', 'war', 'النزال', '#e2705a'], ['lib', 'lib', 'النصوص', '#17a9b8'], ['log', 'log', 'السجلّ', '#8579e0']].map(([p, i, n, c]) => `<button data-a="go:${p}" style="--c:${c}" ${page === p || (p === 'war' && page === 'duel') || (p === 'today' && page === 'intro') ? 'aria-current="page"' : ''}><i>${ic(i)}</i><span>${n}</span></button>`).join('');
  After[page]?.(first); amb();
  if (first) { const h = $('h1', app); if (h && page !== 'intro') { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  else if (f) $$('[data-a]').find(e => e.dataset.a === f)?.focus({ preventScroll: true });
}
const top = (t, b = 'today') => `<header class="top"><button class="ic" data-a="go:${b}" aria-label="رجوع">${ic('back')}</button>${t ? `<b>${t}</b>` : ''}</header>`;
const wall = h => { // الرباط في أسفل الصفحة، والشمس بحسب الساعة
  const d = h >= 5 && h <= 19, t = d ? (h - 5) / 14 : ((h + 5) % 24) / 10, x = t * 1200, y = 160 - Math.sin(t * Math.PI) * 105;
  const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0C-1-30-5-50 1-78h6C3-50 6-28 5 0z"/>${[-160, -130, -95, -55, -20, 15].map(a => `<path transform="translate(4 -78) rotate(${a})" d="M0 0C14-13 34-13 48 5 32-3 16 0 0 5z"/>`).join('')}</g>`;
  let cr = ''; for (let i = 0; i < 25; i++) cr += `M${i * 48} 150v-16q0-9 12-13 12 4 12 13v16z`;
  return `<div class="scene" aria-hidden="true"><svg viewBox="0 0 1200 240" preserveAspectRatio="xMidYMax slice"><circle cx="${x}" cy="${y}" r="${d ? 42 : 27}" fill="var(--m-sun)"/><path fill="var(--m-far)" d="M0 170C180 90 330 130 480 150S800 70 960 120s200 30 240 10v110H0z"/>
  <g fill="var(--m-near)"><path d="M0 146h1200v94H0z${cr}M250 240V92q0-6 34-30 34 24 34 30v148zM880 240V92q0-6 34-30 34 24 34 30v148z"/>${palm(150, 160, 1)}${palm(196, 165, .8)}${palm(1040, 160, 1)}${palm(690, 152, .7)}</g><path fill="var(--m-sun)" d="M568 240v-46q0-30 32-46 32 16 32 46v46zM276 120v-14q0-8 8-12 8 4 8 12v14zM906 120v-14q0-8 8-12 8 4 8 12v14z"/></svg></div>`;
};
const scene = () => wall(now().getHours());

/* ---------- الدخول ---------- */
const gate = (cls = '') => `<svg class="gate ${cls}" viewBox="0 0 200 250" aria-hidden="true"><defs><clipPath id="gc"><path d="M20 250V110Q20 45 100 10q80 35 80 100v140z"/></clipPath></defs><path d="M4 250V108Q4 32 100-8q96 40 96 116v142z" fill="var(--m-near)"/><g clip-path="url(#gc)"><path fill="var(--m-sun)" d="M0 0h200v250H0z"/><g class="glow" fill="#fff"><circle cx="100" cy="150" r="62"/></g><g class="leaf lf"><path fill="var(--m-acc)" d="M0 0h100v250H0z"/><path fill="none" stroke="var(--m-on)" stroke-opacity=".55" stroke-width="3" d="M34 232v-70q0-18 25-28 25 10 25 28v70zM34 116q0-26 25-38 25 12 25 38z"/><circle cx="90" cy="160" r="4" fill="var(--m-sun)"/></g><g class="leaf r"><path fill="var(--m-acc)" d="M100 0h100v250H100z"/><path fill="none" stroke="var(--m-on)" stroke-opacity=".55" stroke-width="3" d="M116 232v-70q0-18 25-28 25 10 25 28v70zM116 116q0-26 25-38 25 12 25 38z"/><circle cx="110" cy="160" r="4" fill="var(--m-sun)"/></g></g></svg>`;
V.intro = () => `<main class="intro rise"><div style="text-align:center">${gate()}<h1 style="margin-top:18px">عاهد نفسك، وراقبها، وحاسبها</h1><p>عهد في الصباح ليوم واحد، ومحاسبة قصيرة في الليل. وإذا وقعتَ فالباب مفتوح.</p></div>
  <p class="txt" style="text-align:center">${ayah(esc(DB.X['q:57:16|ألم يأن|لذكر الله']))}</p><p class="src" style="text-align:center;margin-top:-14px">${R('q:57:16').src}</p>
  <button class="btn wide" data-a="enter">ابدأ بعهد اليوم</button>
  <div class="stack"><p class="mut sm">من أين تُؤتى عادةً؟ اختر إن شئت، فتُقترح عهودك منها.</p>${chipsFronts(S.fronts, 'front')}</div></main>${scene()}`;
const chipsFronts = (sel, a) => `<div class="chips">${DB.FRONTS.map(f => `<button class="chip" data-a="${a}:${f.id}" aria-pressed="${sel.includes(f.id)}">${f.n}</button>`).join('')}</div>`;
A.front = id => { S.fronts = S.fronts.includes(id) ? S.fronts.filter(x => x !== id) : [...S.fronts, id]; snd(600); save(); draw(); };
A.enter = () => { S.ready = 1; save(); snd(180, .7, 'triangle', .08); pd = null; go('pact'); };
const latin = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));

/* ---------- اليوم ---------- */
let sel = null;
/** المراقبة اختيارية: تُفتح بضغطة وتبقى كما تركها صاحبها، ومن علّم ساعاته في الأسبوع الأخير يجدها مفتوحة. */
const dialOn = () => S.set.dial ?? [...Array(7)].some((_, i) => Object.keys(peek(back(today(), i)).v).length);
A.dial = () => { S.set.dial = dialOn() ? 0 : 1; save(); draw(); };
const VN = { l: 'ملأى نورًا', e: 'فارغة', d: 'مظلمة' };
const NP = 'M-12,-114 L-16.5,-156 Q-16,-178 0,-192 Q16,-178 16.5,-156 L12,-114Z';
function dial(D) {
  const nh = now().getHours(); if (sel === null || ord(sel) > ord(nh)) sel = nh;
  let g = ''; for (let h = 0; h < 24; h++) { const s = D.v[h] || '', f = ord(h) > ord(nh);
    g += `<g transform="rotate(${(h - 12) * 15})"><g class="niche ${s} ${f ? 'fut' : ''} ${h === sel ? 'now' : ''}" style="--m-i:${ord(h)}" data-a="hour:${h}" ${f ? 'aria-disabled="true"' : 'tabindex="0"'} role="button" aria-label="الساعة ${hourName(h)} ${part(h)}${s ? '، ' + VN[s] : ''}"><path d="${NP}"/><path class="in" d="${NP}" transform="translate(0 0)"/></g></g>`; }
  return `<div class="dialbox"><svg class="dial enter" viewBox="-200 -200 400 400" role="group" aria-label="خزائن اليوم الأربع والعشرون">${g}<g aria-hidden="true"><g fill="none" stroke="var(--m-mut)" stroke-width="2" stroke-linecap="round"><circle cy="-94" r="4.500"/><path d="M0-104v-1M0-84v1M-10-94h-1M10-94h1M-7-101l-1-1M7-101l1-1M-7-87l-1 1M7-87l1 1"/><path d="M4 100A8 8 0 1 1 4 86 6 6 0 0 0 4 100z"/></g><text x="94" y="5" text-anchor="middle">٦</text><text x="-94" y="5" text-anchor="middle">٦</text></g></svg><div class="core">${core(D)}</div></div>`;
}
const core = D => `<span class="mut">الساعة</span><b>${hourName(sel)}</b><span>${part(sel)}${sel === now().getHours() ? '، الآن' : ''}</span><span class="mut">${D.v[sel] ? 'خزانة ' + VN[D.v[sel]] : 'كيف كانت؟'}</span>`;
function plan(D) {
  const h = now().getHours() * 60 + now().getMinutes(), [nh, nm] = host.times().night.split(':').map(Number), late = ord(now().getHours()) * 60 + now().getMinutes() >= ord(nh) * 60 + nm;
  return D.audit ? '' : !D.pact ? (late ? 'audit' : 'pact') : late ? 'audit' : 'watch';
}
function hello() { const p = phase(), n = host.name() ? '، ' + esc(host.name()) : ''; return p === 'dawn' ? `صباح يومٍ أُعيد إليك${n}` : p === 'day' ? `النهار ماضٍ${n}` : `جاء الليل${n}`; }
V.today = () => {
  const D = peek(today()), nx = plan(D), y = back(today(), 1), Y = S.days[y], marked = Object.keys(D.v).length, f = fortyNow();
  const st = (id, go, icon, t, s, on) => `<button class="step ${nx === id ? 'next' : ''}" data-a="go:${go}"><span class="arch ${on ? 'on' : ''}">${ic(on ? 'ok' : icon)}</span><span><b>${t}</b><small>${s}</small></span>${ic('go')}</button>`;
  const keys = Object.keys(DB.H), dly = keys[Math.abs(gap('2024-01-01', today()) * 37) % keys.length];
  const tool = (a, i, t, on) => `<button data-a="${a}" ${on === undefined ? '' : `aria-pressed="${on}"`}><i>${ic(i)}</i>${t}</button>`;
  return `<main class="gap"><div class="stack rise"><div><h1>${hello()}</h1><p class="mut sm">${dateName(today())}</p></div>
  ${Y?.pact && !Y.audit ? `<button class="step" data-a="go:audit/${y}"><span class="arch">${ic('log')}</span><span><b>حساب الأمس مفتوح</b><small>عاهدتَ نفسك أمس ولم تُغلق الدفتر.</small></span>${ic('go')}</button>` : ''}
  <div class="steps">${st('pact', 'pact', 'door', 'المشارطة', D.pact ? count(D.pact.c.length, 'عهد واحد', 'عهدان', 'عهود', 'عهدًا') + ' في ذمتك اليوم' : 'عاهد نفسك على يوم واحد فقط', D.pact)}
  ${st('audit', 'audit', 'log', 'المحاسبة', D.audit ? 'أُغلق دفتر اليوم' : S.drafts?.[today()] ? 'بدأتَها ولم تختمها. أكمل من حيث وقفت' : `موعدها ${clock(host.times().night)}، وتأخذ دقيقتين`, D.audit)}
  ${st('forty', 'forty', 'forty', 'الأربعين', f ? f.today ? `أتممت اليوم ${ar(f.n)} من ٤٠` : f.broken ? 'انقطع التتابع، وعندك خياران' : `اليوم ${ar(f.i + 1)}: ${esc(f.m[0])}` : 'أربعون يومًا، مهمة واحدة كل يوم', f?.today)}</div>
  <div class="two"><button class="btn soft" data-a="go:mercy">زللتُ</button><button class="btn soft" data-a="word">أحتاج كلمة</button></div>
  <div class="tools" role="group" aria-label="أدوات المرابطة">${tool('go:dhikr', 'bead', 'الذكر')}${tool('go:debt', 'debt', 'الذمّة')}${tool('amb', S.set.amb ? 'snd' : 'mute', 'أصوات', !!S.set.amb)}${tool('go:settings', 'gear', 'ضبط')}</div></div>
  <section class="pan watch"><button class="row sp" data-a="dial" aria-expanded="${!!dialOn()}"><span><h2>المراقبة</h2><span class="mut sm">${marked ? `علّمتَ ${count(marked, 'ساعة واحدة', 'ساعتين', 'ساعات', 'ساعة')} اليوم` : 'ساعات يومك، لمن أراد. ليست شرطًا'}</span></span>${ic('down')}</button>
  ${dialOn() ? `${dial(D)}<div class="trio" role="group" aria-label="حال الساعة"><button class="L" data-a="vault:l"><i></i>نور</button><button class="E" data-a="vault:e"><i></i>غفلة</button><button class="D" data-a="vault:d"><i></i>ظلمة</button></div>
  <p class="mut sm">علّم ما تذكره، واترك الباقي بلا حكم. وإن صرتَ تراجع الساعات مرارًا أو ضاق صدرك بها فأغلقها، وتكفيك محاسبة الليل. <button class="lnk" data-a="why">من أين جاءت الفكرة؟</button></p>` : ''}</section>
  <section class="page" style="width:100%"><h2>زاد اليوم</h2>${text('h:' + dly)}</section></main>${scene()}`;
};
const timeSel = k => { const l = []; for (let m = 0; m < 1440; m += 15) { const x = (m + 180) % 1440; l.push(String(x / 60 | 0).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0')); } if (!l.includes(host.times()[k])) l.unshift(host.times()[k]); return `<select data-in="${k}">${l.map(t => `<option value="${esc(t)}" ${t === host.times()[k] ? 'selected' : ''}>${clock(t)}</option>`).join('')}</select>`; };
const clock = t => { const [h, m] = t.split(':').map(Number); return `${ar(h % 12 || 12)}${m ? ':' + ar(String(m).padStart(2, '0')) : ''} ${part(h)}`; };
A.hour = h => { h = +h; if (ord(h) > ord(now().getHours())) return toast('هذه الخزانة لم تُفتح بعد'); sel = h; snd(440, .05); $$('.niche').forEach(n => n.classList.toggle('now', n.dataset.a === 'hour:' + h)); $('.core').innerHTML = core(peek(today())); };
A.vault = (s, e) => {
  const D = day(), n = $(`.niche[data-a="hour:${sel}"]`), was = D.v[sel];
  n.classList.remove('l', 'e', 'd'); if (was === s) delete D.v[sel]; else { D.v[sel] = s; n.classList.add(s); }
  save(); buzz(12); const b = n.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  if (was !== s) { if (s === 'l') { snd(880, .3); burst(x, y, 22, ['#e9b949', '#f6d58a', '#fff']); } else snd(s === 'e' ? 300 : 150, .25, 'triangle'); }
  $('.core').innerHTML = core(D); n.setAttribute('aria-label', `الساعة ${hourName(sel)} ${part(sel)}${D.v[sel] ? '، ' + VN[D.v[sel]] : ''}`);
  if (was !== s && s === 'd') toast('أتبِعها بخزانة نور، والباب مفتوح');
};
A.why = () => { const b = DB.BOOKS[1].items[2]; open(`<h2>${b[0]}</h2><p>${b[1]}</p><p class="src">جامع السعادات، ${ar(b[2])}</p><p class="chk">خلاصة بعبارة التطبيق، لم تُقابَل بعد بأصل الكتاب.</p><p style="margin-top:16px">اضغط على ساعة مضت، ثم قل كيف كانت: نور لساعة فيها طاعة أو عمل بنية صالحة، غفلة لساعة ضاعت، ظلمة لساعة فيها ذنب. وما تتركه بلا علامة يبقى بلا حكم.</p>`); };
A.word = () => { open(`<h2>كلمة لك</h2>${text(pick(DB.MERCY))}<p class="row wrap" style="margin-top:22px"><button class="btn" data-a="word">كلمة أخرى</button><button class="btn line" data-a="go:war">عندي معركة الآن</button></p>`); snd(660, .25); };

/* ---------- المشارطة ---------- */
let pd = null, org = '', ownT = '', rightT = '';
const clause = c => Array.isArray(c) ? DB.ORGANS.find(o => o.id === c[0])?.c[c[1]] ?? '' : c;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function suggest() { const l = []; for (const id of S.fronts.length ? S.fronts : ['lisan', 'kasal']) { const f = DB.FRONTS.find(x => x.id === id); const o = DB.ORGANS.find(x => x.id === f.organ); for (let i = 0; i < o.c.length && l.length < 4; i++) if (!l.some(c => same(c, [o.id, i]))) { l.push([o.id, i]); if (i) break; } } return l; }
V.pact = () => {
  const D = peek(today()); if (D.pact && !pd) return `${top('المشارطة')}<main class="page gap rise"><div><h1>عهدك لهذا اليوم</h1><p class="mut">يوم واحد فقط. غدًا له عهد آخر.</p></div><ul class="pan">${D.pact.c.map(c => `<li class="li">${esc(clause(c))}</li>`).join('')}</ul>${text('h:2.1826')}<p class="row wrap"><button class="btn" data-a="go:today">إلى يومي</button>${D.audit ? '' : '<button class="btn line" data-a="editpact">تعديل العهد</button>'}</p></main>${scene()}`;
  pd ??= S.pd?.k === today() && Array.isArray(S.pd.c) ? S.pd.c : suggest(); const o = DB.ORGANS.find(x => x.id === org), mine = pd.filter(c => typeof c === 'string');
  return `${top('المشارطة')}<main class="page gap rise"><div><h1>هذا يوم جديد أُمهلتَ فيه</h1><p>سلّم نفسك جوارحها، وأوصِها بكل واحدة. أربعة عهود تفي بها خير من عشرين تنساها.</p></div>
  <div class="stack"><div class="organs">${DB.ORGANS.map(x => { const n = pd.filter(c => c[0] === x.id && Array.isArray(c)).length; return `<button class="organ ${n ? 'on' : ''}" data-a="organ:${x.id}" aria-expanded="${org === x.id}">${x.n}<small>${n ? count(n, 'عهد', 'عهدان', 'عهود', 'عهدًا') : 'أوصِها'}</small></button>`; }).join('')}</div>
  ${o ? `<div class="pan" id="cl">${o.c.map((t, i) => pickb(`cl:${o.id}.${i}`, t, pd.some(c => same(c, [o.id, i])))).join('')}${text(o.v, 0)}</div>` : ''}</div>
  <div class="stack"><h2>${pd.length ? 'وثيقة العهد' : 'لم تختر عهدًا بعد'}</h2><ul>${pd.map((c, i) => `<li class="li row sp"><span>${esc(clause(c))}</span><button class="ic" data-a="drop:${i}" aria-label="حذف">${ic('x')}</button></li>`).join('')}</ul>
  <div class="row"><input type="text" id="own" data-in="own" value="${esc(ownT)}" maxlength="90" placeholder="عهد بكلماتك أنت" aria-label="عهد بكلماتك"><button class="btn line" data-a="own">أضف</button></div></div>
  ${pd.length ? `<div class="stack" style="text-align:center"><button class="seal" data-hold="seal" data-ms="2400"><span>اضغط مطوّلًا<br>واختم العهد</span></button><p class="mut">قل في قلبك: أعاهد الله ألا أخالفه هذا اليوم.</p></div>` : ''}</main>${scene()}`;
};
const pickb = (a, t, on) => `<button class="pick" data-a="${a}" aria-pressed="${!!on}"><span class="bx">${ic('ok')}</span><span>${esc(t)}</span></button>`;
A.organ = id => { org = org === id ? '' : id; snd(500, .06); draw(); };
A.cl = a => { const [id, i] = a.split('.'), c = [id, +i], k = pd.findIndex(x => same(x, c)); k < 0 ? pd.push(c) : pd.splice(k, 1); keep(); snd(k < 0 ? 700 : 380, .07); draw(); };
A.drop = i => { pd.splice(+i, 1); keep(); draw(); };
A.own = () => { const t = $('#own').value.trim(); if (!t) return $('#own').focus(); pd.push(t); ownT = ''; keep(); snd(700, .07); draw(); };
A.editpact = () => { pd = structuredClone(S.pd?.k === today() ? S.pd.c : peek(today()).pact.c); draw(1); };
A.seal = () => { const D = day(); D.pact = { at: +now(), c: pd }; pd = null; org = ''; ownT = ''; delete S.pd; save(); snd(260, .6, 'triangle', .12); buzz([40, 60, 90]); draw(1); scrollTo(0, 0); burst(innerWidth / 2, innerHeight / 3, 70); toast('خُتم العهد. أعانك الله على الوفاء'); };

/* ---------- المحاسبة ---------- */
const PR = ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'], PS = ['أول الوقت', 'في وقتها', 'قضاء', 'فاتت', 'معذور'];
let au = null;
const falls = (k, from = 0) => peek(k).fall.filter(f => f.at > from).map(f => f.f).filter(Boolean);
const audStart = k => { const d = S.drafts?.[k]; au = Array.isArray(d?.pr) ? structuredClone(d) : { k, s: 0, pr: [null, null, null, null, null], kept: {}, gain: [], slip: [], note: '', atone: [], ist: 0 }; au.slip = [...new Set([...au.slip, ...falls(k, d?.at)])]; };
V.audit = a => {
  const k = /^\d{4}-\d\d-\d\d$/.test(a) && a < today() ? a : today(), D = peek(k);
  if (D.audit) return auditDone(k, D); if (!au || au.k !== k) audStart(k);
  const n = 5, c = D.pact?.c || [], bar = `<div class="prog" role="img" aria-label="الخطوة ${ar(au.s + 1)} من ٥">${[...Array(n)].map((_, i) => `<i class="${i <= au.s ? 'on' : ''}"></i>`).join('')}</div>`;
  const next = (ok = 1, t = 'التالي') => `<p class="row wrap">${au.s ? '<button class="btn line" data-a="aprev">السابق</button>' : ''}<button class="btn" data-a="anext" ${ok ? '' : 'disabled'}>${t}</button></p>`;
  const body = [
    () => `<h1>رأس المال</h1><p>العمر تجارة، والفرائض رأس مالها. كيف كانت صلاتك؟</p><div class="pan stack">${PR.map((p, i) => `<div><h3 id="p${i}">${p}</h3><div class="seg" role="group" aria-labelledby="p${i}">${PS.map((s, j) => `<button data-a="pr:${i}.${j}" aria-pressed="${au.pr[i] === j}">${s}</button>`).join('')}</div></div>`).join('')}</div>${next(au.pr.every(x => x !== null))}`,
    () => `<h1>العهد</h1>${c.length ? `<p>قلتَ صباحًا إنك تفي بهذا. ماذا حصل؟</p><div class="pan">${c.map((x, i) => `<div class="li"><p>${esc(clause(x))}</p><div class="seg s2">${[['1', 'وفيت'], ['0', 'أخلفت']].map(([v, t]) => `<button data-a="kp:${i}.${v}" aria-pressed="${au.kept[i] === +v}">${t}</button>`).join('')}</div></div>`).join('')}</div>` : '<p>لم تعقد عهدًا لهذا اليوم. لا بأس، نكمل الحساب وغدًا تبدأ بالمشارطة.</p>'}${next(c.every((_, i) => au.kept[i] !== undefined))}`,
    () => `<h1>الربح</h1><p>ما الذي زاد على الفرائض؟ اختر ما كان، ولو صغيرًا.</p><div class="pan">${DB.GAIN.map((g, i) => pickb('gn:' + i, g, au.gain.includes(i))).join('')}</div>${next()}`,
    () => `<h1>الخسارة</h1><p>من أي جبهة أُتيت اليوم؟ بينك وبين الله، ولا أحد غيركما هنا.</p>${chipsFronts(au.slip, 'sl')}<label>سطر لنفسك، إن شئت<textarea rows="3" maxlength="600" data-in="note">${esc(au.note)}</textarea></label>${next(1, au.slip.length ? 'التالي' : 'سلمتُ منها، التالي')}`,
    () => { const bad = au.slip.length + Object.values(au.kept).filter(x => !x).length + au.pr.filter(x => x === 3).length;
      return bad ? `<h1>اعترفتَ، فارجع الآن</h1><p>لا تنم والذنب معلّق. قلها ثلاثًا وأنت تعنيها:</p><button class="bead" style="--m-p:${au.ist / 3}" data-a="aist" aria-label="استغفار"><b>${ar(au.ist)}</b></button><p class="txt" style="text-align:center">${DB.DHIKR[2].t}</p>${text('h:2.1511|كلما عاد|بالمغفرة', 0)}<h2>عاتبها بشيء يجبر</h2><div class="chips">${DB.ATONE.map((t, i) => `<button class="chip" data-a="at:${i}" aria-pressed="${au.atone.includes(i)}">${t}</button>`).join('')}</div>${next(au.ist >= 3, 'أغلق الدفتر')}`
        : `<h1>وفيتَ، فاشكر</h1><p>لم يكن هذا بقوتك وحدك. قل: الحمد لله، ثم نم مطمئنًا.</p>${text('h:2.279')}${next(1, 'أغلق الدفتر')}`; }][au.s]();
  return `${top(k === today() ? 'المحاسبة' : 'حساب ' + dateName(k))}<main class="page stack rise" style="gap:26px">${bar}${body}</main>${scene()}`;
};
A.pr = a => { const [i, j] = a.split('.'); au.pr[i] = +j; keep(); snd(500 + (3 - j) * 60, .06); draw(); };
A.kp = a => { const [i, v] = a.split('.'); au.kept[i] = +v; keep(); snd(+v ? 700 : 300, .08); draw(); };
const tog = (l, x) => l.includes(x) ? l.splice(l.indexOf(x), 1) : l.push(x);
A.gn = i => { tog(au.gain, +i); keep(); snd(640, .07); draw(); }; A.sl = i => { tog(au.slip, i); keep(); snd(300, .07); draw(); }; A.at = i => { tog(au.atone, +i); keep(); draw(); };
A.aist = () => { if (au.ist < 3) { au.ist++; keep(); snd(420 + au.ist * 80, .3); buzz(20); draw(); } };
A.aprev = () => { au.s--; keep(); draw(1); scrollTo(0, 0); };
A.anext = () => {
  if (au.s < 4) { au.s++; keep(); draw(1); return scrollTo(0, 0); }
  clearTimeout(lazy); lazy = 0; const D = day(au.k), miss = au.pr.map((x, i) => x === 3 ? i : -1).filter(i => i >= 0); miss.forEach(i => S.debt.p[i]++);
  D.audit = { at: +now(), pr: au.pr, kept: au.kept, gain: au.gain, slip: au.slip, note: au.note, atone: au.atone, miss: miss.length }; delete S.drafts?.[au.k]; for (const k of Object.keys(S.drafts ?? {})) if (gap(k, today()) > 40) delete S.drafts[k]; au = null;
  save(); snd(330, .6, 'triangle', .1); draw(1); scrollTo(0, 0); burst(innerWidth / 2, innerHeight / 3, 60);
};
function auditDone(k, D) {
  const a = D.audit, ks = Object.values(a.kept), kept = ks.filter(Boolean).length, l = Object.values(D.v), row = (t, v) => `<div><span>${t}</span><b>${v}</b></div>`;
  return `${top(dateName(k))}<main class="page gap rise"><div><h1>أُغلق الدفتر</h1><p>${kept === ks.length && !a.slip.length ? 'يوم يُشكر الله عليه. وغدًا يكون الوفاء أيسر بإذنه.' : 'نقص اليوم معروف ومكتوب، والاستغفار مكتوب معه. غدًا تعاهد من جديد.'}</p></div>
  <div class="pan ledger">${row('رأس المال: صلوات في وقتها', `${ar(a.pr.filter(x => x < 2).length)} من ${ar(5 - a.pr.filter(x => x === 4).length)}`)}${ks.length ? row('عهود وفيتَ بها', `${ar(kept)} من ${ar(ks.length)}`) : ''}${row('الربح: أعمال زائدة', ar(a.gain.length))}${row('خزائن النور', ar(l.filter(x => x === 'l').length))}${row('جبهات أُتيت منها', ar(a.slip.length))}</div>
  ${a.miss ? `<p>أُضيفت الصلاة الفائتة إلى <button class="lnk" data-a="go:debt">الذمّة</button> حتى تقضيها.</p>` : ''}${a.atone.length ? `<div><h2>ألزمتَ نفسك</h2><p>${a.atone.map(i => DB.ATONE[i]).join('، ')}</p></div>` : ''}${a.note ? `<blockquote class="pan">${esc(a.note)}</blockquote>` : ''}${text('h:2.2056', 0)}<p><button class="btn" data-a="go:today">إلى الباب</button></p></main>${scene()}`;
}

/* ---------- النزال ---------- */
let du = null;
const wins = id => Object.values(S.days).reduce((n, d) => n + d.win.filter(w => w.f === id).length, 0);
V.war = () => { const l = [...DB.FRONTS].sort((a, b) => S.fronts.includes(b.id) - S.fronts.includes(a.id));
  return `<main class="gap rise"><div class="page" style="margin:0"><h1>من الذي يوسوس لك الآن؟</h1><p>ثلاث وساوس وثلاثة ردود، ثم تصمد. أقل من دقيقتين.</p></div>
  <div class="fronts">${l.map(f => { const w = wins(f.id); return `<button class="front" data-a="go:duel/${f.id}"><b>${f.n}</b><span class="mut">${f.foe}${w ? `<br>غلبتَه ${w === 1 ? 'مرة' : w === 2 ? 'مرتين' : ar(w) + (w < 11 ? ' مرات' : ' مرة')}` : ''}</span></button>`; }).join('')}</div>
  <div class="cols">${text('q:4:76|إن كيد|ضعيفا')}<div class="stack"><h2>وقع ما وقع؟</h2><p>لا تنشغل بلوم نفسك أكثر من انشغالك بالرجوع.</p><p><button class="btn" data-a="go:mercy">إلى باب الرحمة</button></p></div></div></main>${scene()}`; };
V.duel = id => {
  const f = DB.FRONTS.find(x => x.id === id); if (!f) return V.war();
  if (!du || du.id !== id) du = { id, r: 0, t: 50, st: 'ask', bad: [], o: f.r.map(r => shuffle([r.ok, ...r.x])) };
  const r = f.r[du.r], tug = `<div class="tug" role="img" aria-label="كفّتك ${ar(du.t)} من مئة"><i style="width:${du.t}%"></i><span>أنت</span><span>${f.foe}</span></div>`;
  const b = du.st === 'ask' ? `${tug}<p class="whisper" aria-live="polite">${esc(r.w)}</p>${du.joke ? `<p style="text-align:center">${du.joke}</p>` : ''}<div class="stack">${du.o[du.r].map((t, i) => `<button class="ans ${du.bad.includes(i) ? 'bad' : ''}" data-a="ans:${i}">${esc(t)}</button>`).join('')}</div>`
    : du.st === 'hit' ? `${tug}<p class="ans good">${esc(r.ok)}</p><div class="strike">${text(r.s)}</div><p><button class="btn" data-a="dnext">${du.r < 2 ? 'ماذا يقول الآن؟' : 'بقي الصمود'}</button></p>`
      : du.st === 'hold' ? `<h1 style="text-align:center">الآن اصمد</h1><p style="text-align:center">ضع إصبعك ولا ترفعه حتى تكتمل الدائرة. وأعِد في قلبك: يا رب.</p><button class="seal" data-hold="stand" data-ms="7000"><span>يا رب</span></button><p style="text-align:center"><button class="lnk" data-a="go:mercy/${f.id}">زللتُ</button></p>`
        : `<div style="text-align:center"><h1>انصرف مهزومًا</h1><p>سيعود. وحين يعود يجدك أعرف بصوته.</p></div>${text(f.h)}<h2>قبل أن تقوم</h2>${f.arms.map(a => `<div class="pan"><p>${esc(a[0])}</p><p class="src">${ar(esc(a[1]))}</p></div>`).join('')}${NB}<p class="row wrap"><button class="btn" data-a="go:today">عد إلى يومك</button><button class="btn line" data-a="again">جولة أخرى</button></p>`;
  return `${top(f.n, 'war')}<main class="page stack" style="gap:26px">${b}${du.st === 'ask' || du.st === 'hold' ? `<p style="text-align:center"><button class="lnk" data-a="arms:${f.id}">أعطني السلاح مباشرة</button></p>` : ''}</main>${scene()}`;
};
const NB = '<p class="chk">الإرشادات المأخوذة من الكتب بتصرف، ولم تُقابَل بعد بأصولها.</p>';
const JOKE = ['هذا صوته لا صوتك. جرّب غيره.', 'صفّق لك. وهذه ليست علامة جيدة.', 'كاد يكتبها عنك بنفسه.', 'أعجبته كثيرًا. انظر في الأخرى.'];
A.ans = i => { const f = DB.FRONTS.find(x => x.id === du.id), r = f.r[du.r]; i = +i;
  if (du.o[du.r][i] === r.ok) { du.st = 'hit'; du.t = Math.min(100, du.t + 17); du.joke = ''; snd(170, .35, 'sawtooth', .05); snd(760, .4); buzz([30, 30, 60]); draw(); burst(innerWidth / 2, 190, 26, ['#e9b949', '#f6d58a', '#5cc596']); }
  else { du.bad.push(i); du.t = Math.max(12, du.t - 9); du.joke = pick(JOKE.filter(j => j !== du.joke)); snd(130, .3, 'square', .03); buzz(80); draw(); if (!still()) $('.whisper').classList.add('shake'); } };
A.dnext = () => { du.bad = []; du.joke = ''; if (du.r < 2) { du.r++; du.st = 'ask'; } else du.st = 'hold'; draw(1); scrollTo(0, 0); };
A.stand = () => { day().win.push({ f: du.id, at: +now() }); du.st = 'won'; save(); snd(520, .8, 'triangle', .1); buzz([60, 40, 60, 40, 160]); draw(1); scrollTo(0, 0); burst(innerWidth / 2, innerHeight / 3, 90); };
A.again = () => { du = null; draw(1); scrollTo(0, 0); };
A.arms = id => { const f = DB.FRONTS.find(x => x.id === id); open(`<h2>سلاحك في ${f.n}</h2>${f.arms.map(a => `<p style="margin-top:14px">${esc(a[0])}</p><p class="src">${ar(esc(a[1]))}</p>`).join('')}${NB}<div style="margin-top:22px">${text(f.q, 0)}</div>`); };

/* ---------- باب الرحمة ---------- */
let mc = null;
const SEVEN = 7 * 36e5;
const openFall = () => { for (const k of [today(), back(today(), 1)]) { const f = S.days[k]?.fall.find(f => !f.mend); if (f) return f; } };
V.mercy = id => {
  const F = openFall();
  if (!F && !mc?.done) { mc ??= { f: DB.FRONTS.some(x => x.id === id) ? id : '' };
    return `${top('', 'today')}<main class="page gap rise"><div style="text-align:center">${gate()}<h1 style="margin-top:22px">أحسنتَ أنك جئت إلى هنا</h1><p>كان بإمكانك أن تهرب. قف قليلًا، فهذا الباب لا يُغلق في وجه راجع.</p></div>${text('q:39:53')}<div class="stack"><h2>من أين أُتيت؟</h2>${chipsFronts([mc.f], 'mf')}<p class="mut">لا تكتب الذنب. يكفي أن تعرف الجبهة، ويمكنك ألا تختار.</p></div><p style="text-align:center"><button class="btn" data-a="repent">أريد أن أرجع</button></p></main>${scene()}`; }
  if (mc?.done) return `${top('', 'today')}<main class="page gap rise"><div style="text-align:center">${gate('soon')}<h1 style="margin-top:22px">قُم، يومك لم ينكسر</h1><p>يُكتب في سجلّك «مجبور»، بخيط ذهبي مكان الكسر. والقبول عند أكرم الأكرمين، فأحسن الظن به.</p></div>${text('h:2.1511')}<div class="stack"><h2>أتبِعها بحسنة الآن</h2><div class="chips">${DB.ATONE.map((t, i) => `<button class="chip" data-a="md:${i}" aria-pressed="${mc.deed === i}">${t}</button>`).join('')}</div>${text('q:11:114|إن الحسنات|للذاكرين', 0)}</div><p style="text-align:center"><button class="btn" data-a="mout">إلى يومي</button></p></main>${scene()}`;
  mc ??= { f: F.f }; mc.i ??= 0; mc.p ??= [];
  const PK = ['نادم على ما مضى', 'عازم ألا أعود إليه'];
  return `${top('', 'today')}<main class="page gap rise"><div style="text-align:center"><p>${now() - F.at < SEVEN ? 'بقي من المهلة التي في الرواية' : 'مضت الساعات السبع، والباب ما زال مفتوحًا'}</p><p class="clock" id="cd" dir="ltr">${left(F)}</p><p class="mut sm">الساعة في الروايات قد لا تطابق ساعتنا، فلا تنتظر آخرها. وإن مضت فباب التوبة لا يُغلق بمضيّها.</p></div>
  <div class="stack" style="text-align:center"><h1>قلها ثلاثًا</h1><p class="txt big">${DB.DHIKR[2].t}</p><button class="bead" style="--m-p:${mc.i / 3}" data-a="mist" aria-label="استغفار"><b>${ar(mc.i)}</b></button></div>
  ${text('h:2.1523')}
  <div class="pan"><h2>ركنا التوبة</h2><p>الندم والعزم. اللسان بلا قلب لا يكفي، فضع يدك على ما هو صادق فيك.</p>${PK.map((t, i) => pickb('mp:' + i, t, mc.p.includes(i))).join('')}<p class="src">بتصرف عن: الأربعون حديثًا، السيد الخميني، الحديث السابع عشر، أركان التوبة. لم تُقابَل بعد بالأصل</p></div>
  <div class="stack"><h2>هل لأحدٍ حقّ فيما جرى؟</h2><p>حق الناس يحتاج ردًّا أو استرضاءً مع الاستغفار. وإن كانت صلاة أو صيامًا فقضاؤه.</p><p><button class="btn line" data-a="go:debt">أكتبه في الذمّة</button></p></div>
  <p style="text-align:center"><button class="btn" data-a="mend" ${mc.i >= 3 && mc.p.length === 2 ? '' : 'disabled'}>رجعتُ إليك يا رب</button></p></main>${scene()}`;
};
const left = f => { const s = Math.max(0, Math.ceil((SEVEN - (now() - f.at)) / 1000)); return ar([s / 3600 | 0, (s % 3600) / 60 | 0, s % 60].map(x => String(x).padStart(2, '0')).join(':')); };
After.mercy = () => { const g = $('.gate.soon'); if (g) setTimeout(() => g.classList.add('open'), still() ? 0 : 350); };
A.mf = id => { mc.f = mc.f === id ? '' : id; draw(); };
A.repent = () => { day().fall.push({ f: mc.f, at: +now() }); mc = { f: mc.f }; save(); snd(300, .5, 'triangle'); draw(1); scrollTo(0, 0); };
A.mist = () => { if (mc.i < 3) { mc.i++; snd(420 + mc.i * 90, .35); buzz(20); draw(); } };
A.mp = i => { tog(mc.p, +i); snd(600, .08); draw(); };
A.mend = () => { const f = openFall(); if (f) { f.mend = +now(); save(); } mc = { done: 1 }; snd(392, .9, 'triangle', .1); draw(1); scrollTo(0, 0); burst(innerWidth / 2, innerHeight / 3, 70, ['#FFE96B', '#F7B89C', '#fff']); };
A.md = i => { mc.deed = mc.deed === +i ? null : +i; draw(); };
A.mout = () => { if (mc?.deed != null) toast('اذهب الآن إلى: ' + DB.ATONE[mc.deed]); mc = null; go('today'); };

/* ---------- الأربعين ---------- */
let fd = { mode: 'flex', kind: 'path', t: '' };
function fortyNow() { const f = S.forty; if (!f) return null; const n = f.done.length, last = f.done[n - 1], t = last === today(); return { n, today: t, i: t ? n - 1 : n, full: n >= 40, broken: f.mode === 'row' && n > 0 && n < 40 && gap(last, today()) > 1, m: f.kind === 'own' ? [f.t, 'عهدك الذي اخترته لأربعين يومًا. افعله اليوم، ولو بأقل صورة منه.', 'h:3.1020|وأحب الأعمال|وإن قل'] : DB.FORTY[Math.min(39, t ? n - 1 : n)] }; }
V.forty = () => {
  const f = S.forty, F = fortyNow();
  if (!f) return `<main class="page gap rise"><div><h1>أربعون يومًا على باب واحد</h1><p>كل يوم مهمة واحدة تُنجز قبل النوم. بعضها يأخذ دقيقة، وبعضها يأخذ منك أكثر مما تتوقع.</p></div>${text('q:7:142|وواعدنا موسى|أربعين ليلة')}
  <div class="stack"><h2>أي طريق؟</h2><div class="two">${opt('kind', 'path', 'أربعينية المرابطة', 'أربعون مهمة مرتبة: يقظة، ثم تطهير، ثم بناء، ثم إتمام.')}${opt('kind', 'own', 'أربعينيتي', 'عادة واحدة تختارها أنت، تتركها أو تلزمها.')}</div>${fd.kind === 'own' ? `<label>ما الذي تعاهد عليه أربعين يومًا؟<input type="text" maxlength="70" data-in="own40" value="${esc(fd.t)}" placeholder="مثال: صلاة الفجر في وقتها"></label>` : ''}</div>
  <div class="stack"><h2>وإذا فات يوم؟</h2><div class="two">${opt('mode', 'flex', 'أكمل من حيث وقفت', 'اليوم الفائت لا يُحسب ولا يهدم ما قبله.')}${opt('mode', 'row', 'متتابعة', 'إن انقطعت خُيّرت بين البدء من جديد والإكمال.')}</div></div>
  <p><button class="btn" data-a="f40">ابدأ اليوم الأول</button></p><p class="mut sm">الأربعون هنا نظام تدريب مأخوذ من عدد ميقات موسى (عليه السلام).</p></main>${scene()}`;
  const card = F.full ? `<div class="pan stack"><h2>تمّت الأربعون</h2><p>لا تفتّش عن مكافأة هنا. انظر إلى نفسك قبل أربعين يومًا، ثم خذ منها عملًا واحدًا لا تتركه.</p>${text('h:2.120', 0)}<p><button class="btn" data-a="re40">أربعينية جديدة</button></p></div>`
    : F.broken ? `<div class="pan stack"><h2>انقطع التتابع</h2><p>وصلت إلى ${ar(F.n)}، ولم يضع منها شيء عند الله. ماذا تختار؟</p><p class="row wrap"><button class="btn" data-a="flex40">أكمل من حيث وقفت</button><button class="btn line" data-a="zero40">أبدأ من الأول</button></p></div>`
      : `<div class="pan stack"><p class="mut">اليوم ${ar(F.i + 1)} من ٤٠</p><h2>${esc(F.m[0])}</h2><p>${esc(F.m[1])}</p>${text(F.m[2], 0)}<p>${F.today ? '<b>أنجزتَ مهمة اليوم. غدًا تُفتح التالية.</b>' : '<button class="btn" data-a="do40">أنجزتُها</button>'}</p></div>`;
  const cell = i => { const k = f.done[i], d = k && peek(k), mend = d && d.fall.length && d.fall.every(x => x.mend), cur = !F.full && !F.broken && i === F.i && !F.today; return `<button class="cell ${k ? mend ? 'mend' : 'done' : ''} ${cur ? 'now' : ''}" data-a="c40:${i}" aria-label="اليوم ${ar(i + 1)}${k ? '، تمّ' : ''}">${ar(i + 1)}</button>`; };
  return `<main class="gap"><div class="cols rise"><div><h1 class="row sp">${f.kind === 'own' ? esc(f.t) : F.full ? 'وصلت' : DB.STAGES[Math.min(3, F.i / 10 | 0)][0]}<button class="lnk sm" data-a="end40">إنهاء</button></h1><p>${F.n ? `أنجزت ${count(F.n, 'يومًا واحدًا', 'يومين', 'أيام', 'يومًا')} وبقي ${ar(40 - F.n)}.` : 'أول خطوة اليوم.'}</p></div>${card}</div>
  <div>${DB.STAGES.map((s, j) => `<div class="stg"><div><h3>${s[0]}</h3><p class="mut sm">${s[1]}</p></div><div class="map">${[...Array(10)].map((_, i) => cell(j * 10 + i)).join('')}</div></div>`).join('')}</div></main>${scene()}`;
};
const opt = (k, v, t, s) => `<button class="front" data-a="fo:${k}.${v}" aria-pressed="${fd[k] === v}"><b>${t}</b><span class="mut sm">${s}</span></button>`;
A.fo = a => { const [k, v] = a.split('.'); fd[k] = v; snd(560, .07); draw(); };
A.f40 = () => { if (fd.kind === 'own' && !fd.t.trim()) { toast('اكتب ما تعاهد عليه'); return $('[data-in=own40]').focus(); } S.forty = { start: today(), mode: fd.mode, kind: fd.kind, t: fd.t.trim(), done: [] }; save(); snd(260, .5, 'triangle', .1); draw(1); scrollTo(0, 0); };
A.do40 = (x, e) => { const F = fortyNow(); if (F.today || F.full) return; S.forty.done.push(today()); if (S.forty.done.length === 40) S.forties++; save(); snd(620, .5); draw(); burst(px, py, 40); toast(pick(['ثبّتك الله', 'خطوة لا تُنسى عنده', 'واحدة أخرى خلفك'])); if (S.forty.done.length === 40) { draw(1); scrollTo(0, 0); burst(innerWidth / 2, innerHeight / 3, 150); } };
A.c40 = i => { i = +i; const f = S.forty, F = fortyNow(), k = f.done[i], m = f.kind === 'own' ? [f.t, '', 'h:3.1020|وأحب الأعمال|وإن قل'] : DB.FORTY[i];
  if (!k && i > F.i || (!k && F.today && i > F.i)) return open(`<h2>اليوم ${ar(i + 1)}</h2><p>هذا الباب يُفتح حين تصل إليه.</p>`);
  open(`<p class="mut">اليوم ${ar(i + 1)}${k ? '، ' + dateName(k) : ''}</p><h2>${esc(m[0])}</h2><p>${esc(m[1])}</p>${text(m[2], 0)}`); };
A.flex40 = () => { S.forty.mode = 'flex'; save(); draw(1); }; A.zero40 = () => { S.forty.done = []; S.forty.start = today(); save(); draw(1); };
A.re40 = () => { S.forty = null; fd = { mode: 'flex', kind: 'path', t: '' }; save(); draw(1); scrollTo(0, 0); };
A.end40 = () => open(`<h2>تنهي هذه الأربعينية؟</h2><p>يُمحى تقدّمك فيها (${ar(S.forty.done.length)} من ٤٠)، ويبقى بقية سجلّك كما هو.</p><p class="row wrap" style="margin-top:20px"><button class="btn" data-a="close">أبقى فيها</button><button class="btn line" data-a="re40x">أنهِها</button></p>`);
A.re40x = () => { sheet.close(); A.re40(); };

/* ---------- الذكر ---------- */
let dk = 'garden';
function garden(n) { const c = Math.min(n, 84); let s = ''; for (let i = 0; i < c; i++) { const row = i % 4, col = (i * 13 + row * 5) % 21, k = .5 + row * .17; s += `<use href="#t${i % 3}" x="0" y="0" style="--m-k:1" transform="translate(${18 + col * 28.5 + (i * 7 % 11)} ${118 + row * 30 + (i * 5 % 9)}) scale(${k})"/>`; }
  return `<svg class="garden" viewBox="0 0 620 230" role="img" aria-label="بستان فيه ${ar(n)} شجرة"><defs><g id="t0"><path fill="var(--m-near)" d="M-3 0h6v-30h-6z"/><path fill="#1F8A5B" d="M0-92c26 14 26 62 0 66-26-4-26-52 0-66z"/></g><g id="t1"><path fill="var(--m-near)" d="M-3 0h6v-28h-6z"/><circle cy="-48" r="27" fill="#2FA66A"/><g fill="#E23D55"><circle cx="-10" cy="-54" r="4.5"/><circle cx="9" cy="-44" r="4.5"/><circle cx="2" cy="-63" r="4.5"/></g></g><g id="t2"><path fill="var(--m-near)" d="M-3 0C0-25-3-40 0-62h5C3-40 5-25 4 0z"/><g fill="#1F8A5B">${[-160, -125, -90, -55, -20].map(a => `<path transform="translate(2 -62) rotate(${a})" d="M0 0C12-11 28-11 40 4 26-3 13 0 0 4z"/>`).join('')}</g></g></defs><circle cx="520" cy="48" r="25" fill="var(--m-sun)"/><path fill="#8FD3A1" d="M0 104q150-34 310-6t310-10v142H0z"/>${s}</svg>`; }
V.dhikr = () => { const d = DB.DHIKR.find(x => x.id === dk), n = peek(today()).dh[dk] || 0, m = n % d.goal, full = n && !m; let t = d.t, lab = '';
  if (d.steps) { let a = full ? 99 : m; for (const [x, c] of d.steps) { if (a < c) { t = x; lab = `${ar(a)} من ${ar(c)}`; break; } a -= c; } }
  return `${top('الذكر')}<main class="page stack rise" style="gap:26px"><div class="scroll" role="group" aria-label="الأذكار">${DB.DHIKR.map(x => `<button class="chip" data-a="dk:${x.id}" aria-pressed="${dk === x.id}">${x.n}</button>`).join('')}</div>
  <h1 id="dt" class="txt big" style="text-align:center;font-weight:500">${t}</h1><button class="bead" style="--m-p:${full ? 1 : m / d.goal}" data-a="bead" aria-label="سبّح"><b>${ar(full ? d.goal : m)}</b></button><p style="text-align:center" class="mut" id="dl">${lab || (n >= d.goal ? `أتممتها ${ar(n / d.goal | 0)} مرة اليوم` : `حتى ${ar(d.goal)}`)}</p>
  ${dk === 'garden' ? `<div id="gd">${garden(S.garden)}</div><p class="mut sm">في بستانك ${ar(S.garden)}. كل ذكر تكمله يضيف شجرة إلى الرسم، والرسم للتذكير. أما الغرس الحقيقي فعند الله.</p>` : ''}${dk === 'salawat' ? '<p class="mut sm">العدد هنا للمتابعة فقط، زِد ما شئت.</p>' : ''}${text(d.r, 0)}</main>${scene()}`; };
A.dk = id => { dk = id; draw(1); };
A.bead = () => { const D = day(), d = DB.DHIKR.find(x => x.id === dk); D.dh[dk] = (D.dh[dk] || 0) + 1; if (dk === 'garden') S.garden++; const end = D.dh[dk] % d.goal === 0; save(); snd(end ? 880 : 480, end ? .5 : .05); buzz(end ? [30, 40, 80] : 10); draw(); if (end) { save(); burst(innerWidth / 2, innerHeight / 2.5, 34, ['#2FA66A', '#8FD3A1', '#FFE96B', '#E23D55']); } };

/* ---------- الذمّة ---------- */
V.debt = () => { const row = (t, n, a) => `<div class="li row sp"><b>${t}</b><span class="row"><button class="ic" data-a="dm:${a}" aria-label="قضيت ${t}" ${n ? '' : 'disabled'}><svg class="i"><path d="M5 12h14"/></svg></button><input type="text" maxlength="5" inputmode="numeric" class="num" data-in="debt.${a}" value="${ar(n)}" aria-label="${t}"><button class="ic" data-a="dp:${a}" aria-label="زيادة ${t}"><svg class="i"><path d="M5 12h14M12 5v14"/></svg></button></span></div>`;
  return `${top('الذمّة')}<main class="gap rise"><div class="page" style="margin:0"><h1>ما عليك، مكتوبًا</h1><p>ما كُتب يمكن أن ينقص. قدّر العدد إن لم تعرفه، وارجع في كيفية القضاء والتقدير إلى مرجعك.</p></div><div class="cols"><div class="pan"><h2>لله: صلاة وصيام</h2>${PR.map((p, i) => row(p, S.debt.p[i], i)).join('')}${row('صيام يوم', S.debt.s, 's')}</div>
  <div class="stack"><div class="pan"><h2>للناس</h2>${S.debt.r.map((r, i) => `<div class="li">${pickb('rd:' + i, r.t, r.ok)}<button class="lnk sm" data-a="rx:${i}">حذف</button></div>`).join('') || '<p>مال، أو أمانة، أو كلمة جرحت أحدًا. اكتبه بصيغة تفهمها أنت وحدك.</p>'}<div class="row" style="margin-top:16px"><input type="text" id="right" data-in="right" value="${esc(rightT)}" maxlength="80" placeholder="حق لفلان" aria-label="حق جديد"><button class="btn" data-a="ra">أضف</button></div></div>${text('q:4:58', 0)}</div></div></main>${scene()}`; };
const setD = (a, f) => { if (a === 's') S.debt.s = Math.max(0, f(S.debt.s)); else S.debt.p[a] = Math.max(0, f(S.debt.p[a])); save(); };
A.dm = a => { setD(a, x => x - 1); save(); snd(700, .2); draw(); burst(px, py, 18); toast('نقصت واحدة. تقبّل الله'); }; A.dp = a => { setD(a, x => x + 1); draw(); };
A.ra = () => { const t = $('#right').value.trim(); if (!t) return $('#right').focus(); S.debt.r.push({ t, ok: 0 }); rightT = ''; save(); draw(); };
A.rd = i => { const r = S.debt.r[i]; r.ok = r.ok ? 0 : 1; if (r.ok) { if (!r.x) save(); r.x = 1; burst(px, py, 40); snd(700, .4); toast('أبرأتَ ذمتك'); } save(); draw(); }; A.rx = i => { S.debt.r.splice(+i, 1); save(); draw(); };

/* ---------- المكتبة ---------- */
let lb = { t: 'h', q: '', k: '' };
const bare = s => s.replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
V.lib = () => `<main class="page stack rise" style="gap:22px;width:100%"><div class="scroll" role="group" aria-label="أقسام المكتبة">${[['h', 'الروايات'], ['q', 'الآيات'], ['n', 'نفحات'], ['b', 'الكتب'], ['f', 'المحفوظات']].map(([k, n]) => `<button class="chip" data-a="lt:${k}" aria-pressed="${lb.t === k}">${n}</button>`).join('')}</div>${'hqn'.includes(lb.t) ? `<input type="search" data-in="find" value="${esc(lb.q)}" placeholder="ابحث في النص" aria-label="ابحث">` : ''}${lb.t === 'h' ? `<div class="scroll" role="group" aria-label="الموضوعات">${['', ...DB.TOPICS].map(k => `<button class="chip" data-a="lk:${k}" aria-pressed="${lb.k === k}">${k || 'الكل'}</button>`).join('')}</div>` : ''}${lb.t === 'n' ? `<div class="scroll" role="group" aria-label="أنواع النفحات">${[['', 'الكل'], ['s', 'شعر'], ['m', 'مناجاة'], ['w', 'حِكَم'], ['l', 'لمحات']].map(([k, n]) => `<button class="chip" data-a="lk:${k}" aria-pressed="${lb.k === k}">${n}</button>`).join('')}</div>` : ''}<div id="res">${results()}</div></main>${scene()}`;
const acts = r => { const on = S.fav.includes(r); return `<button class="ic" data-a="fav:${r}" aria-pressed="${on}" aria-label="${on ? 'إزالة من المحفوظات' : 'حفظ'}">${ic('star', on ? 'full' : '')}</button><button class="ic" data-a="copy:${r}" aria-label="نسخ">${ic('copy')}</button>`; };
const had = r => { const o = R(r); return `<article class="had">${o.title ? `<h2>${esc(o.title)}</h2>` : ''}${text(r, 0)}<p class="row" style="margin-top:8px">${acts(r)}</p></article>`; };
function results() {
  const q = bare(lb.q.trim());
  if (lb.t === 'h') { const l = Object.entries(DB.H).filter(([k, m]) => (!lb.k || m[1].split(' ').includes(lb.k)) && (!q || bare(DB.T.h[k].t + ' ' + m[2]).includes(q))); return (l.length ? `<p class="mut">${count(l.length, 'رواية واحدة', 'روايتان', 'روايات', 'رواية')}</p>` : '<p>لا توجد رواية بهذا اللفظ هنا. جرّب كلمة أقصر.</p>') + l.map(([k]) => had('h:' + k)).join(''); }
  if (lb.t === 'q') { const l = Object.entries(DB.T.q).filter(([, t]) => !q || bare(t).includes(q)); return l.map(([k]) => had('q:' + k)).join('') || '<p>لا توجد آية بهذا اللفظ بين آيات النظام.</p>'; }
  if (lb.t === 'f') return S.fav.map(had).join('') || '<p>ما تحفظه من الروايات والآيات يظهر هنا.</p>';
  if (lb.t === 'b') return '<p class="chk">خلاصات بعبارة التطبيق، لم تُقابَل بعد بأصول الكتب. فلا تنقلها عن المؤلفين قبل الرجوع إليها.</p>' + DB.BOOKS.map(b => `<section class="had"><h2>${b.b}</h2><p class="mut">${b.a}</p>${b.items.map(i => `<div style="margin-top:22px"><h3>${i[0]}</h3><p>${i[1]}</p><p class="src">${ar(i[2])}</p></div>`).join('')}</section>`).join('');
  const l = Object.entries(DB.N).filter(([, n]) => (!lb.k || n.k === lb.k) && (!q || bare([n.n, n.by, n.t, ...(n.b || []).flat()].join(' ')).includes(q)));
  if (!l.length) return '<p>لا توجد نفحة بهذا اللفظ. جرّب كلمة أقصر.</p>';
  if (!l.some(([k]) => k === lb.n)) lb.n = l[Math.random() * l.length | 0][0];
  return `${q ? '' : `<section class="pan nafha"><h2>${DB.N[lb.n].n}</h2>${text('n:' + lb.n)}<p class="row wrap">${l.length > 1 ? '<button class="btn" data-a="nf">نفحة أخرى</button>' : ''}${acts('n:' + lb.n)}</p></section>`}${l.filter(([k]) => q || k !== lb.n).map(([k]) => had('n:' + k)).join('')}`;
}
A.lt = t => { lb = { t, q: '', k: '' }; draw(1); }; A.lk = k => { lb.k = k; const s = $$('.scroll')[1].scrollLeft; draw(); $$('.scroll')[1].scrollLeft = s; };
A.nf = () => { const l = Object.keys(DB.N).filter(k => k !== lb.n && (!lb.k || DB.N[k].k === lb.k)); lb.n = l[Math.random() * l.length | 0]; snd(560, .1); $('#res').innerHTML = results(); $('.nafha .btn')?.focus({ preventScroll: true }); };
A.fav = r => { tog(S.fav, r); save(); snd(640, .1); const y = scrollY; $('#res').innerHTML = results(); scrollTo(0, y); };
A.copy = async r => { const o = R(r), t = (o.q ? `﴿${o.t}﴾` : o.n ? (o.n.b || !o.who ? o.t + (o.who ? '\n' + o.who : '') : `${o.who}: «${o.t}»`) : `${o.who}: «${o.t}»`) + `\n${o.src}${o.u ? '\n' + o.u : ''}`; try { await navigator.clipboard.writeText(t); toast('نُسخ النص مع مصدره'); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); toast(ok ? 'نُسخ النص مع مصدره' : 'تعذّر النسخ من هذا المتصفح'); } };

/* ---------- السجلّ ---------- */
const FL = [['أول عهد', 'ختمتَ مشارطة', s => s.pact >= 1], ['سبع محاسبات', 'سبع ليالٍ أغلقت فيها الدفتر', s => s.aud >= 7], ['أول نصر', 'رددت وسوسة حتى انصرفت', s => s.win >= 1], ['عشرة نزالات', 'عشر مرات غلبته', s => s.win >= 10], ['راجع', 'زللتَ ثم رجعت', s => s.mend >= 1], ['مئة خزانة نور', 'مئة ساعة شهدت لك', s => s.light >= 100], ['البستان', 'مئة شجرة في الرسم', () => S.garden >= 100], ['ذمة أخف', 'أديت حقًا لإنسان', () => S.debt.r.some(r => r.ok)], ['الأربعون', 'أتممت أربعين يومًا', () => S.forties >= 1]];
function stats() { const s = { pact: 0, aud: 0, win: 0, mend: 0, light: 0, org: {}, fr: {} }; for (const d of Object.values(S.days)) { if (d.pact) s.pact++; if (d.audit) { s.aud++; d.pact?.c.forEach((c, i) => { if (!Array.isArray(c) || d.audit.kept[i] === undefined) return; const o = s.org[c[0]] ??= [0, 0]; o[1]++; o[0] += d.audit.kept[i]; }); } s.win += d.win.length; s.mend += d.fall.filter(f => f.mend).length; s.light += Object.values(d.v).filter(x => x === 'l').length; for (const f of new Set([...d.fall.map(f => f.f), ...(d.audit?.slip || [])])) if (f) s.fr[f] = (s.fr[f] || 0) + 1; } return s; }
V.log = () => { const s = stats(), w = Object.entries(s.fr).sort((a, b) => b[1] - a[1])[0], wf = w && DB.FRONTS.find(f => f.id === w[0]);
  const cells = [...Array(40)].map((_, i) => { const k = back(today(), 39 - i), d = S.days[k], c = !d ? '' : d.fall.length && d.fall.every(f => f.mend) ? 'mend' : d.audit ? 'done' : ''; return `<button class="cell ${c} ${i === 39 ? 'now' : ''}" data-a="dday:${k}" aria-label="${dateName(k)}${c === 'mend' ? '، مجبور' : c ? '، محاسَب' : ''}">${ar(+k.slice(8))}</button>`; }).join('');
  return `<main class="gap rise"><div class="stack"><h1>ما مضى من طريقك</h1><div class="big3"><div><b>${ar(s.aud)}</b>ليلة محاسبة</div><div><b>${ar(s.win)}</b>نزال ربحته</div><div><b>${ar(s.light)}</b>خزانة نور</div></div></div>
  <section><h2>آخر أربعين يومًا</h2><p class="mut sm" style="margin-bottom:14px">الممتلئ يوم حاسبتَ فيه نفسك. وصاحب الخيط الذهبي يوم زللتَ فيه ورجعت.</p><div class="map m40">${cells}</div></section>
  <div class="cols"><section class="stack"><h2>الوفاء بحسب الجارحة</h2>${Object.keys(s.org).length ? `<div class="bars">${DB.ORGANS.filter(o => s.org[o.id]).map(o => { const [a, b] = s.org[o.id]; return `<div class="bar"><b>${o.n}</b><i style="--m-w:${a / b * 100}%"></i><span>${ar(a)}/${ar(b)}</span></div>`; }).join('')}</div>` : '<p>بعد أول محاسبة ترى هنا أي جارحة أوفى وأيها تحتاج عهدًا أشد.</p>'}</section>
  <section class="stack">${wf ? `<h2>الثغرة الأكثر فتحًا</h2><p>أُتيتَ من جهة «${wf.n}» في ${count(w[1], 'يوم واحد', 'يومين', 'أيام', 'يومًا')}. ضع عهد الغد عليها، وتدرّب على ردّها وأنت هادئ.</p><p><button class="btn" data-a="go:duel/${wf.id}">تدرّب الآن</button></p>` : `<h2>الثغرات</h2><p>لم تسجّل شيئًا بعد. حين تحاسب نفسك ليلًا تظهر الجهة التي تُؤتى منها أكثر.</p>`}</section></div>
  <section class="stack"><h2>الرايات</h2><div class="flags">${FL.map(([n, d, f]) => `<div class="flag ${f(s) ? 'has' : 'off'}"><b>${n}</b><span class="sm">${d}</span></div>`).join('')}</div></section></main>${scene()}`; };
A.dday = k => { const d = S.days[k]; if (d?.audit) return go('audit/' + (k === today() ? '' : k)); open(`<h2>${dateName(k)}</h2><p>${!d ? 'لا شيء مكتوب في هذا اليوم.' : `${d.pact ? 'عقدت عهدًا' : 'بلا عهد'}، ولم يُغلق الحساب.`}</p>${d && k < today() ? `<p style="margin-top:18px"><button class="btn" data-a="go:audit/${k}">أغلق حسابه الآن</button></p>` : ''}`); };

/* ---------- الإعدادات ---------- */
V.settings = () => { const T = S.set, sw = (k, t) => pickb('sw:' + k, t, T[k]);
  return `${top('ضبط المرابطة')}<main class="gap rise"><h1 class="sr">ضبط المرابطة</h1><div class="cols"><div class="stack"><div class="pan stack"><div class="two"><label>المشارطة${timeSel('wake')}</label><label>المحاسبة${timeSel('night')}</label></div>${pickb('amb', 'أصوات الطبيعة', T.amb)}${sw('sound', 'أصوات خفيفة عند اللمس')}${sw('calm', 'إيقاف الحركة')}</div>
  <div class="pan stack"><h2>الجبهات التي تتابعها</h2>${chipsFronts(S.fronts, 'front')}</div></div>
  <div class="stack"><div class="pan stack"><h2>الاسم والمظهر والقفل والنسخة</h2><p>هذه في إعدادات بُنيان لأنها تعم التطبيق كله. القفل هناك يشفّر سجلّك هنا أيضًا، والنسخة الاحتياطية تشمله.</p><p><button class="btn" data-a="prefs">إعدادات بُنيان</button></p></div>
  <div class="pan stack"><h2>كنت تستعمل تطبيق المرابطة؟</h2><p>احفظ نسخة من إعداداته، ثم افتح ملفها هنا. تُضاف أيامك منها، ولا يُستبدل يوم سجّلته في بُنيان.</p><p><button class="btn line" data-a="imp">افتح ملف النسخة</button></p><input type="file" id="file" accept=".json,application/json" hidden></div>
  <div class="pan stack"><h2>ما المرابطة؟</h2><p>فكرة النظام وكيف تمشي معه خطوة خطوة.</p><p><button class="btn line" data-a="go:about">افتح الصفحة</button></p></div>
  <p><button class="lnk" data-a="wipe">امحُ سجلّ المرابطة وابدأ من جديد</button></p></div></div></main>${scene()}`; };
A.prefs = () => host.prefs();
A.sw = k => { S.set[k] = S.set[k] ? 0 : 1; save(); snd(600); draw(); };
A.imp = () => $('#file').click();
A.wipe = () => open(`<h2>يُمحى سجلّ المرابطة؟</h2><p>العهود والحسابات والأربعين والذمّة. لا يمكن التراجع عن هذا، فاحفظ نسخة قبله إن شئت.</p><p class="row wrap" style="margin-top:20px"><button class="btn" data-a="close">لا، أبقِه</button><button class="btn line" data-a="wipe2">امحُ الكل</button></p>`);
A.wipe2 = () => { sheet.close(); S = blank(); pd = au = du = mc = null; save(); go('today'); };

/* ---------- عن النظام ---------- */
V.about = () => `${top('', 'settings')}<main class="page gap rise"><div><h1>ما المرابطة؟</h1><p>نظام يومي لمجاهدة النفس على طريقة علماء الأخلاق: تشارطها صباحًا، وتراقبها نهارًا، وتحاسبها ليلًا.</p></div>${text('q:3:200')}
  <section class="pan stack"><h2>النصوص ومصادرها</h2><p>الآيات من المصحف، والروايات من الكافي ونهج البلاغة، وتحت كل نص موضعه. لا يُدرج التطبيق حكمًا على الأسانيد، فالحكم عليها مما تختلف فيه مباني العلماء.</p><p>الحوارات والمهام والعهود واللمحات من عبارة التطبيق، وليست نصوصًا مروية. وخلاصات الكتب والإرشادات المأخوذة منها بعبارة التطبيق أيضًا، ولم تُقابَل بعد بأصولها. والقصائد قوبل أكثرها بنسخ منشورة على الشبكة لا بطبعات محققة، وتحت كل قصيدة حالها.</p></section></main>${scene()}`;

/* ---------- الأحداث ---------- */
A.go = p => { if (sheet.open) sheet.close(); if (p === 'pact') { pd = null; org = ''; } if (p.startsWith('duel')) du = null; if (p === 'mercy' && !openFall()) mc = null; if (p === 'today') sel = null; go(p); };
A.close = () => sheet.close();
function act(e, el) { const s = el.dataset.a, i = s.indexOf(':'); A[i < 0 ? s : s.slice(0, i)]?.(i < 0 ? '' : s.slice(i + 1), e); }
on(root, 'click', e => { if (e.clientX || e.clientY) { px = e.clientX; py = e.clientY; } const el = e.target.closest('[data-a]'); if (el && !el.disabled) act(e, el); else if (e.target === sheet) { const b = sheet.getBoundingClientRect(); if (e.clientY < b.top || e.clientY > b.bottom || e.clientX < b.left || e.clientX > b.right) sheet.close(); } });
let hold = null;
function endHold(ok) { if (!hold) return; const { el, id, a } = hold; cancelAnimationFrame(id); hold = null; el.classList.remove('hold'); el.style.setProperty('--m-p', ok ? 1 : 0); if (ok) A[a](); }
function startHold(el) { if (hold) return; hold = { el, a: el.dataset.hold }; el.classList.add('hold'); const t0 = performance.now(), ms = +el.dataset.ms; let bz = 0; snd(200, .2, 'triangle'); const f = t => { if (!hold) return; if (!el.isConnected) return endHold(); const p = Math.max(0, Math.min(1, (t - t0) / ms)); el.style.setProperty('--m-p', p); if (p * 6 > bz + 1) { bz++; buzz(14); snd(220 + bz * 55, .12, 'triangle'); } if (p >= 1) endHold(1); else hold.id = requestAnimationFrame(f); }; hold.id = requestAnimationFrame(f); }
on(root, 'pointerdown', e => { const el = e.target.closest('[data-hold]'); if (el && !e.button) { px = e.clientX; py = e.clientY; startHold(el); } });
for (const n of ['pointerup', 'pointercancel', 'blur']) on(window, n, () => endHold());
on(root, 'contextmenu', e => { if (e.target.closest('[data-hold],.bead')) e.preventDefault(); });
on(root, 'keydown', e => { const t = e.target; if (!t.closest) return; if (e.key === ' ' || e.key === 'Enter') { const h = t.closest('[data-hold]'); if (h) { e.preventDefault(); if (!e.repeat) startHold(h); } else if (t.classList.contains('niche')) { e.preventDefault(); act(e, t); } else if (e.key === 'Enter') { const m = { own: 'own', right: 'ra' }[t.id]; if (m) { e.preventDefault(); A[m](); } } } });
on(root, 'keyup', e => { if (e.key === ' ' || e.key === 'Enter') endHold(); });
on(root, 'input', e => { const k = e.target.dataset.in, v = e.target.value; if (!k) return;
  if (k === 'wake' || k === 'night') { if (v) host.setTime(k, v); return; } else if (k === 'note') { au.note = v; typing(); return; } else if (k === 'own') { ownT = v; return; } else if (k === 'right') { rightT = v; return; } else if (k === 'own40') { fd.t = v; return; } else if (k === 'find') { lb.q = v; $('#res').innerHTML = results(); return; } else if (k.startsWith('debt.')) { const n = Math.min(99999, parseInt(latin(v).replace(/\D/g, '')) || 0); setD(k.slice(5), () => n); e.target.value = v && ar(n); $(`[data-a="dm:${k.slice(5)}"]`).disabled = !n; return; } save(); });
on(root, 'change', async e => { if (e.target.id !== 'file' || !e.target.files[0]) return; try { const o = JSON.parse(await e.target.files[0].text()); if (o?.v !== 1 || typeof o.days !== 'object') throw 0; S = join(S, o); save(); draw(1); toast('أُضيف سجلّك'); } catch { toast('هذا الملف ليس نسخة من المرابطة'); } });
on(window, 'hashchange', () => { if (/^#spirit(-|$)/.test(location.hash)) render(1); });
let hr = now().getHours();
const clockId = setInterval(() => { const c = $('#cd'), F = c && openFall(); if (F) c.textContent = left(F); if (now().getHours() !== hr) { hr = now().getHours(); if (page === 'today') { sel = null; draw(); } amb(); } }, 1000);

render();
return {
  /** تغيّر الاسم أو الموعد أو المظهر، أو وصل سجل أحدث من جهاز آخر. */
  update(next) { if (next) S = adopt(next); if (!['audit', 'pact', 'duel'].includes(page) && !root.activeElement?.matches?.('input,textarea,select')) draw(); },
  destroy() { settle(); ends.abort(); clearInterval(clockId); hold = null; cancelAnimationFrame(raf); if (sheet.open) sheet.close(); NT?.play(null); AC?.close().catch(() => { }); }
};
}
