export interface MurState { ready: number; days: Record<string, unknown>; [k: string]: unknown }
export interface Host { save: (s: MurState) => void; toast: (m: string) => void; theme: () => 'auto' | 'light' | 'dark'; name: () => string; times: () => { wake: string; night: string }; setTime: (k: 'wake' | 'night', v: string) => void; prefs: () => void }
export interface Handle { update: (next?: MurState) => void; destroy: () => void }
export function blank(): MurState; export function adopt(o: unknown): MurState; export function join(s: MurState, o: unknown): MurState;
export function mount(root: ShadowRoot, host: Host, state: MurState): Handle;
