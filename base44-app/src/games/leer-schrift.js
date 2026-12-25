// Leerhoek: the shapes children trace with a finger: print letters (small and capital), digits and warm-up lines.
// Every glyph is a list of strokes in writing order; a stroke is a list of pieces (lines, arcs) drawn in that direction.
// Coordinates: x 0..100, y on school lines: top 10 (capitals, tall letters), middle 45 (small letters), base 90, tail 120.
// Angles are in degrees on screen (0 = right, 90 = down), so a negative sweep turns anticlockwise, like the round of an a.

const L = (...xy) => ({ t: 'l', xy });
const A = (cx, cy, r, a0, sweep, ry = r) => ({ t: 'a', cx, cy, rx: r, ry, a0, sweep });
const DOT = (x, y) => [{ t: 'dot', x, y }];

const SMALL = {
  a: [[A(50, 67.5, 22.5, -20, -330)], [L(72.5, 45, 72.5, 90)]],
  b: [[L(28, 10, 28, 90)], [A(50, 67.5, 22.5, 180, 360)]],
  c: [[A(52, 67.5, 22.5, -40, -280)]],
  d: [[A(50, 67.5, 22.5, -20, -330)], [L(72.5, 10, 72.5, 90)]],
  e: [[L(28, 67.5, 72.5, 67.5), A(50, 67.5, 22.5, 0, -300)]],
  f: [[A(62, 22, 12, -10, -170), L(50, 22, 50, 90)], [L(34, 45, 68, 45)]],
  g: [[A(50, 67.5, 22.5, -20, -330)], [L(72.5, 45, 72.5, 102), A(51, 102, 21.5, 0, 160)]],
  h: [[L(28, 10, 28, 90)], [L(28, 66, 28, 66.01), A(50, 66, 22, 180, 180), L(72, 66, 72, 90)]],
  i: [[L(50, 45, 50, 90)], DOT(50, 27)],
  j: [[L(60, 45, 60, 106), A(45, 106, 15, 0, 170)], DOT(60, 27)],
  k: [[L(30, 10, 30, 90)], [L(70, 45, 30, 70, 70, 90)]],
  l: [[L(50, 10, 50, 90)]],
  m: [[L(20, 45, 20, 90)], [L(20, 60, 20, 60.01), A(35, 60, 15, 180, 180), L(50, 60, 50, 90)], [L(50, 60, 50, 60.01), A(65, 60, 15, 180, 180), L(80, 60, 80, 90)]],
  n: [[L(28, 45, 28, 90)], [L(28, 66, 28, 66.01), A(50, 66, 22, 180, 180), L(72, 66, 72, 90)]],
  o: [[A(50, 67.5, 22.5, -90, -360)]],
  p: [[L(28, 45, 28, 120)], [A(50, 67.5, 22.5, 180, 360)]],
  q: [[A(50, 67.5, 22.5, -20, -330)], [L(72.5, 45, 72.5, 120)]],
  r: [[L(32, 45, 32, 90)], [L(32, 64, 32, 64.01), A(52, 64, 20, 180, 125)]],
  s: [[A(50, 56.25, 11.25, -20, -250), A(50, 78.75, 11.25, -90, 250)]],
  t: [[L(46, 18, 46, 80), A(56, 80, 10, 180, -120)], [L(32, 45, 64, 45)]],
  u: [[L(28, 45, 28, 68), A(50, 68, 22, 180, -180), L(72, 68, 72, 45)], [L(72, 45, 72, 90)]],
  v: [[L(25, 45, 50, 90, 75, 45)]],
  w: [[L(14, 45, 32, 90, 50, 55, 68, 90, 86, 45)]],
  x: [[L(28, 45, 72, 90)], [L(72, 45, 28, 90)]],
  y: [[L(28, 45, 50, 88)], [L(72, 45, 38, 120)]],
  z: [[L(28, 45, 72, 45, 28, 90, 72, 90)]],
};

const BIG = {
  A: [[L(50, 10, 20, 90)], [L(50, 10, 80, 90)], [L(32, 62, 68, 62)]],
  B: [[L(28, 10, 28, 90)], [L(28, 10, 50, 10), A(50, 29.5, 19.5, -90, 180), L(50, 49, 28, 49, 54, 49), A(54, 69.5, 20.5, -90, 180), L(54, 90, 28, 90)]],
  C: [[A(54, 50, 38, -45, -270, 40)]],
  D: [[L(28, 10, 28, 90)], [L(28, 10, 42, 10), A(42, 50, 36, -90, 180, 40), L(42, 90, 28, 90)]],
  E: [[L(30, 10, 30, 90)], [L(30, 10, 72, 10)], [L(30, 50, 66, 50)], [L(30, 90, 72, 90)]],
  F: [[L(30, 10, 30, 90)], [L(30, 10, 72, 10)], [L(30, 50, 66, 50)]],
  G: [[A(54, 50, 38, -45, -270, 40), L(80.9, 78.3, 80.9, 54, 58, 54)]],
  H: [[L(25, 10, 25, 90)], [L(75, 10, 75, 90)], [L(25, 50, 75, 50)]],
  I: [[L(50, 10, 50, 90)]],
  J: [[L(64, 10, 64, 68), A(44, 68, 20, 0, 180)]],
  K: [[L(28, 10, 28, 90)], [L(72, 10, 28, 55, 72, 90)]],
  L: [[L(30, 10, 30, 90, 72, 90)]],
  M: [[L(18, 90, 18, 10, 50, 62, 82, 10, 82, 90)]],
  N: [[L(25, 90, 25, 10, 75, 90, 75, 10)]],
  O: [[A(50, 50, 36, -90, -360, 40)]],
  P: [[L(28, 10, 28, 90)], [L(28, 10, 50, 10), A(50, 30, 20, -90, 180), L(50, 50, 28, 50)]],
  Q: [[A(50, 50, 36, -90, -360, 40)], [L(56, 68, 80, 94)]],
  R: [[L(28, 10, 28, 90)], [L(28, 10, 50, 10), A(50, 30, 20, -90, 180), L(50, 50, 28, 50)], [L(46, 50, 74, 90)]],
  S: [[A(50, 30, 20, -25, -245), A(50, 70, 20, -90, 245)]],
  T: [[L(20, 10, 80, 10)], [L(50, 10, 50, 90)]],
  U: [[L(25, 10, 25, 63), A(50, 63, 25, 180, -180, 27), L(75, 63, 75, 10)]],
  V: [[L(20, 10, 50, 90, 80, 10)]],
  W: [[L(10, 10, 29, 90, 50, 32, 71, 90, 90, 10)]],
  X: [[L(25, 10, 75, 90)], [L(75, 10, 25, 90)]],
  Y: [[L(25, 10, 50, 50)], [L(75, 10, 50, 50, 50, 90)]],
  Z: [[L(22, 10, 78, 10, 22, 90, 78, 90)]],
};

const DIGITS = {
  0: [[A(50, 50, 26, -90, -360, 40)]],
  1: [[L(34, 28, 56, 10, 56, 90)]],
  2: [[A(50, 32, 22, 200, 190), L(69, 43, 26, 90, 78, 90)]],
  3: [[A(48, 30, 20, 205, 245), A(48, 70, 20, -90, 250)]],
  4: [[L(58, 10, 22, 64, 80, 64)], [L(62, 36, 62, 90)]],
  5: [[L(70, 10, 34, 10, 33, 48), A(48, 67, 22, 240, 235)]],
  6: [[L(64, 10, 32, 58), A(51, 68, 20, 210, -360)]],
  7: [[L(22, 10, 78, 10, 42, 90)]],
  8: [[A(50, 29, 19, -30, -240), A(50, 69, 21, -90, 360), A(50, 29, 19, 90, -120)]],
  9: [[A(50, 31, 20, -10, -360), L(69.7, 27.5, 64, 90)]],
};

// warm-up lines before letters: big simple movements
const LINES = {
  'streep omlaag': [[L(50, 10, 50, 90)]],
  'streep opzij': [[L(15, 50, 85, 50)]],
  'schuine streep': [[L(25, 10, 75, 90)]],
  'rondje': [[A(50, 50, 34, -90, -360)]],
  'golf': [[A(22, 50, 12, 180, 180), A(46, 50, 12, 180, -180), A(70, 50, 12, 180, 180)]],
  'bergjes': [[L(10, 80, 25, 25, 40, 80, 55, 25, 70, 80, 85, 25)]],
};

// a word with a picture for every letter, and how to say it ("b, van beer")
export const LETTER_WORD = {
  a: ['aap', '🐒'], b: ['beer', '🐻'], c: ['citroen', '🍋'], d: ['dolfijn', '🐬'], e: ['eend', '🦆'], f: ['fiets', '🚲'],
  g: ['geit', '🐐'], h: ['huis', '🏠'], i: ['inktvis', '🐙'], j: ['jas', '🧥'], k: ['kat', '🐱'], l: ['leeuw', '🦁'],
  m: ['maan', '🌙'], n: ['neus', '👃'], o: ['olifant', '🐘'], p: ['peer', '🍐'], q: ['aquarium', '🐠'], r: ['roos', '🌹'],
  s: ['sok', '🧦'], t: ['tomaat', '🍅'], u: ['uil', '🦉'], v: ['vis', '🐟'], w: ['wolk', '☁️'], x: ['xylofoon', '🎶'],
  y: ['yoghurt', '🥣'], z: ['zon', '☀️'],
};

// turn the pieces into points about 1.5 units apart, so the trace check can follow them in order
function sample(stroke) {
  const pts = [];
  const push = (x, y) => { const p = pts[pts.length - 1]; if (!p || Math.hypot(p.x - x, p.y - y) > 0.01) pts.push({ x, y }); };
  for (const s of stroke) {
    if (s.t === 'dot') { pts.push({ x: s.x, y: s.y, dot: true }); continue; }
    if (s.t === 'l') {
      for (let i = 0; i + 3 < s.xy.length; i += 2) {
        const [x0, y0, x1, y1] = s.xy.slice(i, i + 4), n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 1.5));
        for (let k = 0; k <= n; k++) push(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n);
      }
    } else {
      const n = Math.max(2, Math.ceil((Math.abs(s.sweep) * Math.PI / 180) * Math.max(s.rx, s.ry) / 1.5));
      for (let k = 0; k <= n; k++) {
        const a = ((s.a0 + (s.sweep * k) / n) * Math.PI) / 180;
        push(s.cx + s.rx * Math.cos(a), s.cy + s.ry * Math.sin(a));
      }
    }
  }
  return pts;
}

const cache = new Map();
// kind: 'klein' | 'groot' | 'cijfer' | 'lijn'; returns a list of strokes, each a list of points
export function glyph(kind, ch) {
  const key = kind + ':' + ch;
  if (!cache.has(key)) {
    const src = kind === 'klein' ? SMALL : kind === 'groot' ? BIG : kind === 'cijfer' ? DIGITS : LINES;
    cache.set(key, (src[ch] || []).map(sample));
  }
  return cache.get(key);
}

export const LINE_NAMES = Object.keys(LINES);
export const ALL_SMALL = Object.keys(SMALL);
