/** مشهد الرأس مرسوم بالشيفرة: لا صورة تُحمَّل ولا رخصة تلزم، ويعمل دون إنترنت. */
export type Cover = 'hills' | 'dome';
const STARS = [[40, 34], [92, 62], [150, 26], [205, 58], [262, 30], [318, 70], [366, 24], [402, 52], [120, 96], [236, 92], [348, 104]];
export const Scene = ({ cover }: { cover: Cover }) => <svg className="scene" viewBox="0 0 430 260" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f2b2b" /><stop offset=".55" stopColor="#1f4a43" /><stop offset=".85" stopColor="#8a7446" /><stop offset="1" stopColor="#c99a4e" /></linearGradient><linearGradient id="gilt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f6d58a" /><stop offset=".5" stopColor="#d9a441" /><stop offset="1" stopColor="#8f6420" /></linearGradient></defs>
  <rect width="430" height="260" fill="url(#sky)" />{STARS.map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 3 ? 1 : 1.6} fill="#f4eddd" opacity={i % 2 ? 0.45 : 0.75} />)}
  {cover === 'hills' && <><circle cx="96" cy="128" r="19" fill="#f3d48c" /><circle cx="96" cy="128" r="36" fill="#f3d48c" opacity=".12" /></>}
  <path d="M0 176 58 142l46 26 54-44 62 50 52-30 70 40 88-28v104H0Z" fill="#2c5a4b" opacity=".75" />
  {cover === 'dome' && <g><path d="M62 184v-15c-13-11-15-27-3-39 9-9 24-14 31-26 7 12 22 17 31 26 12 12 10 28-3 39v15Z" fill="url(#gilt)" /><path d="M90 104V84" stroke="#e9c06a" strokeWidth="2" /><path d="M90 84l17 5-17 6Z" fill="#b9342a" /><path d="M54 184h72v9H54Z" fill="#b98836" /><path d="M147 193V96h12v97Z" fill="url(#gilt)" /><path d="M143 112h20v7h-20ZM145 96c0-9 8-11 8-20 0 9 8 11 8 20Z" fill="#e9c06a" /><path d="M36 193h138v40H36Z" fill="#17392e" /><path d="M50 233v-18a8 8 0 0 1 16 0v18ZM82 233v-22a8 8 0 0 1 16 0v22ZM114 233v-18a8 8 0 0 1 16 0v18Z" fill="#e5bd6a" opacity=".55" /></g>}
  <path d="M0 214c54-22 104-12 158 2s112 4 160-10 82-6 112 0v54H0Z" fill="#143528" /></svg>;
