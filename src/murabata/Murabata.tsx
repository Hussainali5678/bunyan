import { useEffect, useRef, useState } from 'react';
import { DEFAULTS, savePrefs, useApp, useVaulted, type Prefs } from '../state';
import { onAnyChange } from '../store';
import { Unlock } from '../ui';
import { isOpen, onVault } from '../vault';
import { mount, type Handle } from './engine.js';
import { Locked, changedOutside, load, save } from './keep';
import css from './style.css?inline';
import icons from './icons.html?raw';
/** قسم المرابطة. يُرسم في ظل مستقل (Shadow DOM) كي لا تختلط أنماطه ببقية بُنيان، وألوانه من متغيرات بُنيان نفسها. */
export default function Murabata() {
  const { prefs, toast, go } = useApp(), vaulted = useVaulted(), el = useRef<HTMLDivElement>(null), api = useRef<Handle | null>(null), now = useRef({ prefs, toast, go }), [open, setOpen] = useState(isOpen()), [bad, setBad] = useState(false), locked = vaulted && !open;
  now.current = { prefs, toast, go };
  useEffect(() => onVault(() => { setOpen(isOpen()); setBad(false); }), []);
  useEffect(() => {
    if (locked || bad) return; let dead = false, off = () => {}, timer: ReturnType<typeof setTimeout>;
    const root = el.current!.shadowRoot ?? el.current!.attachShadow({ mode: 'open' }), say = (e: unknown) => now.current.toast(e instanceof Error && e.message ? e.message : 'تعذر حفظ سجلّ المرابطة'), P = (): Prefs => now.current.prefs;
    void load().then(state => {
      if (dead) return; root.innerHTML = `<style>${css}</style><div class="mur">${icons}<canvas id="fx" aria-hidden="true"></canvas><p class="ttl" role="heading" aria-level="1">المرابطة</p><nav id="nav" aria-label="شاشات المرابطة"></nav><div id="app"></div><dialog id="sheet" aria-label="نافذة"></dialog></div>`;
      api.current = mount(root, { save: s => void save(s).catch(say), toast: m => now.current.toast(m), name: () => P().name, times: () => ({ wake: P().remind.pact || DEFAULTS.remind.pact, night: P().remind.audit || DEFAULTS.remind.audit }), setTime: (k, v) => void savePrefs({ remind: { ...P().remind, [k === 'wake' ? 'pact' : 'audit']: v } }), prefs: () => now.current.go('prefs') }, state);
      off = onAnyChange(() => { clearTimeout(timer); timer = setTimeout(() => void changedOutside().then(async yes => { if (yes && !dead) { const s = await load(); if (!dead) api.current?.update(s); } }).catch(() => {}), 250); });
    }).catch(e => { if (dead) return; if (e instanceof Locked) setBad(true); else say(e); });
    return () => { dead = true; clearTimeout(timer); off(); api.current?.destroy(); api.current = null; if (el.current?.shadowRoot) el.current.shadowRoot.innerHTML = ''; };
  }, [locked, bad]);
  useEffect(() => { api.current?.update(); }, [prefs]);
  return locked || bad ? <><header className="bar"><h1>المرابطة</h1></header><main><Unlock /></main></> : <div ref={el} className="mur-host" />;
}
