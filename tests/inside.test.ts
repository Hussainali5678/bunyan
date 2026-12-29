import { expect, test } from 'vitest';
import { chromeUrl, insideApp } from '../src/install';
const A = 'Mozilla/5.0 (Linux; Android 15; SM-A566B', K = 'AppleWebKit/537.36 (KHTML, like Gecko)', I = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
test('يميّز نافذة التطبيق من المتصفح', () => {
  expect(insideApp(`${A}) ${K} Chrome/143.0.0.0 Mobile Safari/537.36`, {})).toBe(null);
  expect(insideApp(`${A}) ${K} SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36`, {})).toBe(null);
  expect(insideApp(`${A}; wv) ${K} Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36 Instagram 400.0`, {})).toBe('android');
  expect(insideApp(`${A}) ${K} Chrome/143.0.0.0 Mobile Safari/537.36`, { TelegramWebviewProxy: {} })).toBe('android');
  expect(insideApp(`${I} Version/18.1 Mobile/15E148 Safari/604.1`, {})).toBe(null);
  expect(insideApp(`${I} CriOS/143.0 Mobile/15E148 Safari/604.1`, {})).toBe(null);
  expect(insideApp(`${I} Mobile/15E148 [FBAN/FBIOS;FBAV/500]`, {})).toBe('ios');
  expect(chromeUrl({ host: 'x.github.io', pathname: '/bunyan/' })).toMatch(/^intent:\/\/x\.github\.io\/bunyan\/#Intent;scheme=https;.*package=com\.android\.chrome;end$/);
});
