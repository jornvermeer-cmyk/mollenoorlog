// Stapeldorp drawings: products, people, animals, trees, machines and the shop.
// Everything is in world units and anchored at its base (feet, bottom of a pile),
// with soft round cartoon shapes and a small shadow instead of real 3D.
const TAU = Math.PI * 2;

function circ(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function ell(c, x, y, rx, ry, fill, rot = 0) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); }
export function rrect(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function box(c, x, y, w, h, r, fill) { rrect(c, x, y, w, h, r); c.fillStyle = fill; c.fill(); }
function line(c, x1, y1, x2, y2, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
export function shadow(c, x, y, rx, ry, a = 0.17) { ell(c, x, y, rx, ry, `rgba(25,45,15,${a})`); }
// lighter / darker version of a #rrggbb colour
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

// ---- products: height of one item when stacked ----
export const H = { apple: 15, slice: 10, wheat: 14, flour: 15, pie: 9, milk: 19, cheese: 12, yoghurt: 13, bread: 11, croissant: 10,
  cake: 16, strawberry: 13, cocoa: 15, ice_v: 21, ice_s: 21, ice_c: 21, log: 11, plank: 7, toy: 13, chair: 19 };

// draw one product with its bottom centre at (x, y)
export function item(c, key, x, y, s = 1) {
  c.save(); c.translate(x, y); if (s !== 1) c.scale(s, s);
  switch (key) {
    case 'apple':
      circ(c, -3.4, -7.5, 7.3, '#e63946'); circ(c, 3.4, -7.5, 7.3, '#e63946'); circ(c, 0, -6.5, 7, '#d62839');
      ell(c, -3.5, -10.5, 2.4, 1.6, 'rgba(255,255,255,.55)', -0.5);
      line(c, 0, -13, 1.2, -17, '#7a4a22', 1.8); ell(c, 4, -16, 3.6, 1.8, '#52b043', -0.5);
      break;
    case 'slice':
      ell(c, 0, -2.5, 11.5, 3.6, '#ffffff'); ell(c, 0, -2.5, 11.5, 3.6, 'rgba(0,0,0,0)');
      for (const dx of [-5.5, 0, 5.5]) {
        c.fillStyle = '#e63946'; c.beginPath(); c.arc(dx, -4, 4.6, Math.PI, TAU); c.fill();
        c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(dx, -3.6, 3.5, Math.PI, TAU); c.fill();
        circ(c, dx, -5.4, 0.8, '#5c3a1e');
      }
      break;
    case 'wheat':
      for (let i = -3; i <= 3; i++) line(c, i * 0.6, -2, i * 2.1, -11, '#c9a13a', 1.3);
      for (let i = -3; i <= 3; i++) ell(c, i * 2.1, -12, 1.6, 3.2, '#f4c542', i * 0.12);
      box(c, -3.4, -6.5, 6.8, 2.6, 1, '#b5662b');
      break;
    case 'flour': // a burlap sack of flour, tied at the top, with an ear of wheat printed on it
      c.fillStyle = '#e8d3a8'; c.beginPath(); c.moveTo(-5, -12); c.quadraticCurveTo(-11, -6, -9.5, -1); c.quadraticCurveTo(0, 1.2, 9.5, -1); c.quadraticCurveTo(11, -6, 5, -12); c.closePath(); c.fill();
      c.strokeStyle = '#b89a66'; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#e8d3a8'; c.beginPath(); c.moveTo(-4.5, -12.5); c.lineTo(-6.5, -16.5); c.lineTo(-1.5, -14.5); c.lineTo(0, -17); c.lineTo(1.5, -14.5); c.lineTo(6.5, -16.5); c.lineTo(4.5, -12.5); c.closePath(); c.fill(); c.stroke();
      line(c, -5, -12.6, 5, -12.6, '#8a5a2b', 1.6);
      ell(c, 0, -14.6, 4, 1.2, '#ffffff'); // a puff of flour on top
      line(c, 0, -2.5, 0, -9.5, '#c9a13a', 0.9);
      for (const k of [0, 1, 2]) { ell(c, -1.4, -4.5 - k * 2, 1, 1.7, '#e0a82e', 0.5); ell(c, 1.4, -4.5 - k * 2, 1, 1.7, '#e0a82e', -0.5); }
      break;
    case 'pie':
      ell(c, 0, -3.5, 11.5, 4.6, '#b9692e'); ell(c, 0, -4.8, 10.4, 3.9, '#f0b35a');
      c.strokeStyle = '#c97b3a'; c.lineWidth = 1.2;
      for (const dx of [-5, 0, 5]) { c.beginPath(); c.moveTo(dx - 2, -8); c.lineTo(dx + 2, -1.5); c.stroke(); }
      for (const dy of [-6.5, -3.5]) { c.beginPath(); c.moveTo(-8, dy); c.lineTo(8, dy); c.stroke(); }
      break;
    case 'milk':
      box(c, -5.3, -15, 10.6, 15, 4, '#ffffff'); rrect(c, -5.3, -15, 10.6, 15, 4); c.strokeStyle = '#cfe0ef'; c.lineWidth = 1; c.stroke();
      box(c, -3, -18, 6, 4.5, 1.5, '#ffffff'); box(c, -3.3, -19.5, 6.6, 2.6, 1, '#3a86ff');
      box(c, -5.3, -10, 10.6, 4, 0.5, '#8ec5ff');
      break;
    case 'cheese':
      c.fillStyle = '#ffe08a'; c.beginPath(); c.moveTo(-10, -7); c.lineTo(10, -7); c.lineTo(5, -12); c.closePath(); c.fill();
      box(c, -10, -7, 20, 7, 1.5, '#f9c74f');
      circ(c, -5, -3.5, 1.6, '#e3a92a'); circ(c, 2, -4.5, 1.2, '#e3a92a'); circ(c, 6.5, -2.5, 1.4, '#e3a92a');
      break;
    case 'yoghurt':
      c.fillStyle = '#ff8fab'; c.beginPath(); c.moveTo(-7, -11.5); c.lineTo(7, -11.5); c.lineTo(5.2, 0); c.lineTo(-5.2, 0); c.closePath(); c.fill();
      box(c, -6.4, -8, 12.8, 3.4, 1, '#ffd1dc'); ell(c, 0, -11.8, 7.6, 2.4, '#ffffff');
      break;
    case 'bread':
      ell(c, 0, -5.2, 11.5, 5.4, '#c27a3c'); ell(c, -0.5, -6.3, 10, 4.2, '#e3a05b');
      for (const dx of [-5, 0, 5]) line(c, dx - 1.5, -8, dx + 1.5, -4.5, '#f6d29a', 1.4);
      break;
    case 'croissant':
      for (let i = -2; i <= 2; i++) ell(c, i * 4.3, -4.5 + Math.abs(i) * 1.3, 3.8 - Math.abs(i) * 0.5, 4.6 - Math.abs(i) * 0.7, i % 2 ? '#e09a36' : '#efb04b', i * 0.4);
      break;
    case 'cake':
      box(c, -10, -10.5, 20, 10.5, 4, '#ff9ec4'); box(c, -10, -6.5, 20, 2.2, 0, '#ffffff');
      ell(c, 0, -10.5, 10, 3.2, '#fff6fa');
      for (const dx of [-6, -1, 4]) ell(c, dx, -8.6, 1.3, 2, '#fff6fa');
      circ(c, 0, -14, 2.6, '#e63946'); line(c, 0, -16, 1.5, -18.5, '#3d7a2a', 1);
      break;
    case 'strawberry':
      c.fillStyle = '#ef3b4a'; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-9, -5, -7.5, -12, 0, -11); c.bezierCurveTo(7.5, -12, 9, -5, 0, 0); c.fill();
      for (const [dx, dy] of [[-3, -7], [2.5, -8], [0, -4], [-4, -4.5], [3.5, -4.2]]) circ(c, dx, dy, 0.7, '#ffe066');
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.55; ell(c, Math.cos(a) * 2.6, -11 + Math.sin(a) * 1.6, 2.6, 1.1, '#3fa34d', a); }
      break;
    case 'cocoa':
      ell(c, 0, -7.5, 5.6, 7.4, '#9a5530');
      c.strokeStyle = '#c47a48'; c.lineWidth = 1.1; for (const dx of [-2.5, 0, 2.5]) { c.beginPath(); c.ellipse(dx * 0.6, -7.5, 1.2, 6.6, 0, 0, TAU); c.stroke(); }
      line(c, 0, -14.5, 0, -16.5, '#5a7a2a', 1.5);
      break;
    case 'ice_v': case 'ice_s': case 'ice_c': {
      const col = key === 'ice_v' ? '#fff2c2' : key === 'ice_s' ? '#ff8fab' : '#7b4a2e';
      c.fillStyle = '#e0a458'; c.beginPath(); c.moveTo(-5.5, -11); c.lineTo(5.5, -11); c.lineTo(0, 0); c.closePath(); c.fill();
      c.strokeStyle = '#c4843a'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-3, -11); c.lineTo(2, -3); c.moveTo(3, -11); c.lineTo(-2, -3); c.stroke();
      circ(c, 0, -14.5, 6.6, col); circ(c, -2.2, -16.5, 1.8, 'rgba(255,255,255,.45)');
      if (key === 'ice_s') circ(c, 2, -19.5, 1.8, '#e63946');
      if (key === 'ice_c') { circ(c, 1.5, -19.8, 1.4, '#ffd166'); circ(c, -2.5, -18.5, 1, '#ff8fab'); }
      break;
    }
    case 'log':
      box(c, -11, -10, 19, 10, 5, '#9c6a3a'); line(c, -8, -6, 4, -6, '#7d5229', 1);
      ell(c, 8, -5, 3.6, 5, '#e8c08a'); c.strokeStyle = '#b98a54'; c.lineWidth = 0.9; c.beginPath(); c.ellipse(8, -5, 1.8, 2.6, 0, 0, TAU); c.stroke();
      break;
    case 'plank':
      box(c, -12, -6.5, 24, 6.5, 2, '#e3b67e'); line(c, -9, -3.5, 7, -3.5, '#c8955a', 0.9); line(c, -4, -5, 9, -5, '#c8955a', 0.7);
      break;
    case 'toy':
      box(c, -10, -9, 20, 6.5, 3, '#ef476f'); box(c, -5, -13, 10, 5, 2, '#ffd166'); box(c, -3, -12, 6, 3, 1, '#bde0fe');
      circ(c, -6, -2.6, 2.8, '#2b2d42'); circ(c, 6, -2.6, 2.8, '#2b2d42'); circ(c, -6, -2.6, 1, '#d9d9d9'); circ(c, 6, -2.6, 1, '#d9d9d9');
      break;
    case 'chair':
      line(c, -6, 0, -6, -8, '#8a5a32', 2); line(c, 6, 0, 6, -8, '#8a5a32', 2);
      box(c, -8, -10, 16, 3.5, 1.5, '#c08552'); box(c, -7.5, -19, 15, 8, 2.5, '#d29a62'); line(c, -6, -10, -6, -12, '#8a5a32', 2); line(c, 6, -10, 6, -12, '#8a5a32', 2);
      break;
    default:
      circ(c, 0, -7, 7, '#999');
  }
  c.restore();
}
// centred version, for bubbles, signs and flying
export function itemC(c, key, x, y, s = 1) { item(c, key, x, y + ((H[key] || 12) * s) / 2, s); }

// ---- icons for the unlock spots ----
export function icon(c, name, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  switch (name) {
    case 'tree': case 'cocoa': case 'forest':
      box(c, -3, -2, 6, 12, 2, '#8b5a2b'); circ(c, -7, -6, 9, '#3fa34d'); circ(c, 7, -6, 9, '#3fa34d'); circ(c, 0, -13, 10, '#4cb85a');
      if (name === 'tree') { circ(c, -5, -8, 2.6, '#e63946'); circ(c, 5, -11, 2.6, '#e63946'); circ(c, 1, -4, 2.6, '#e63946'); }
      if (name === 'cocoa') { ell(c, -5, -6, 2, 3, '#9a5530'); ell(c, 5, -9, 2, 3, '#9a5530'); }
      break;
    case 'bush': circ(c, -7, 0, 8, '#3fa34d'); circ(c, 7, 0, 8, '#3fa34d'); circ(c, 0, -6, 9, '#4cb85a'); item(c, 'strawberry', -4, 2, 0.7); item(c, 'strawberry', 5, -2, 0.7); break;
    case 'field': box(c, -14, -6, 28, 16, 4, '#a8763e'); for (let i = -2; i <= 2; i++) item(c, 'wheat', i * 5.5, 6, 0.7); break;
    case 'cow': drawCow(c, 0, 10, { face: 1, t: 0 }, 0.5); break;
    case 'bag':
      box(c, -10, -12, 20, 22, 7, '#2a9d8f'); box(c, -7, -3, 14, 8, 3, '#21867a'); line(c, -6, -12, -6, -16, '#1d6f66', 3); line(c, 6, -12, 6, -16, '#1d6f66', 3);
      c.strokeStyle = '#1d6f66'; c.lineWidth = 3; c.beginPath(); c.arc(0, -15, 6, Math.PI, TAU); c.stroke();
      c.fillStyle = '#fff'; c.font = '900 12px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('+', 0, 1.5);
      break;
    case 'shop':
      box(c, -14, -2, 28, 12, 3, '#c98d4e');
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#fff' : '#e63946'; c.beginPath(); c.moveTo(-14 + i * 7, -12); c.lineTo(-7 + i * 7, -12); c.lineTo(-7 + i * 7, -4); c.arc(-10.5 + i * 7, -4, 3.5, 0, Math.PI); c.fill(); }
      c.fillStyle = '#fff'; c.font = '900 11px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('+', 0, 4.5);
      break;
    case 'gate': rainbow(c, 0, 10, 0.42); break;
    case 'shoes': // a sneaker with speed lines
      for (const dy of [-6, 0, 6]) line(c, -20, dy, -13, dy, 'rgba(255,255,255,.9)', 2.4);
      box(c, -11, -8, 14, 12, 6, '#e63946'); box(c, -4, -2, 18, 8, 4, '#e63946');
      box(c, -12, 4, 27, 5, 2.5, '#ffffff'); line(c, -6, -5, 0, -1, '#fff', 1.6); line(c, -6, -1, 0, -5, '#fff', 1.6);
      break;
    default: itemC(c, name, 0, 0, 1.3);
  }
  c.restore();
}

// ---- people ----
// o: { face: -1|1, back, phase, walk 0..1, shirt, pants, skin, hair, cap }
export function person(c, x, y, o) {
  const sw = Math.sin(o.phase) * o.walk, sw2 = Math.sin(o.phase + Math.PI) * o.walk;
  shadow(c, x, y, 15, 5.5);
  // legs
  box(c, x - 7, y - 15 - Math.max(0, sw) * 4, 6.5, 14, 3, o.pants); box(c, x + 0.5, y - 15 - Math.max(0, sw2) * 4, 6.5, 14, 3, o.pants);
  ell(c, x - 3.8, y - 1.5 - Math.max(0, sw) * 4, 4.6, 2.6, '#4a3426'); ell(c, x + 3.8, y - 1.5 - Math.max(0, sw2) * 4, 4.6, 2.6, '#4a3426');
  // arms behind body edges
  ell(c, x - 11.5, y - 22 + sw * 3, 3.8, 6.5, o.shirt); ell(c, x + 11.5, y - 22 + sw2 * 3, 3.8, 6.5, o.shirt);
  circ(c, x - 11.8, y - 16 + sw * 3, 3, o.skin); circ(c, x + 11.8, y - 16 + sw2 * 3, 3, o.skin);
  // body
  box(c, x - 10.5, y - 33, 21, 21, 8, o.shirt);
  if (o.overall) { box(c, x - 8, y - 23, 16, 11, 4, o.pants); line(c, x - 6, y - 23, x - 6, y - 31, o.pants, 2.4); line(c, x + 6, y - 23, x + 6, y - 31, o.pants, 2.4); }
  // head
  const hx = x, hy = y - 45;
  circ(c, hx, hy, 13, o.skin);
  if (o.back) {
    c.fillStyle = o.hair; c.beginPath(); c.arc(hx, hy, 13.2, Math.PI * 0.85, Math.PI * 2.15); c.lineTo(hx + 11, hy + 6); c.lineTo(hx - 11, hy + 6); c.closePath(); c.fill();
  } else {
    c.fillStyle = o.hair; c.beginPath(); c.arc(hx, hy, 13.2, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); c.fill();
    const ex = hx + o.face * 3;
    circ(c, ex - 4.2, hy + 1, 1.9, '#2b2d42'); circ(c, ex + 4.2, hy + 1, 1.9, '#2b2d42');
    circ(c, ex - 4.6, hy + 0.4, 0.6, '#fff'); circ(c, ex + 3.8, hy + 0.4, 0.6, '#fff');
    circ(c, ex - 7.5, hy + 5, 2.4, 'rgba(255,120,120,.35)'); circ(c, ex + 7.5, hy + 5, 2.4, 'rgba(255,120,120,.35)');
    c.strokeStyle = '#7a3b2e'; c.lineWidth = 1.4; c.beginPath(); c.arc(ex, hy + 4.5, 3, 0.2, Math.PI - 0.2); c.stroke();
  }
  if (o.cap) {
    c.fillStyle = o.cap; c.beginPath(); c.arc(hx, hy - 3, 13.6, Math.PI, TAU); c.closePath(); c.fill();
    if (!o.back) ell(c, hx + o.face * 9, hy - 3.5, 8, 2.8, shade(o.cap, -0.2));
    circ(c, hx, hy - 16, 2, shade(o.cap, 0.3));
  }
}

// customers are friendly animals: bear, bunny, cat, pig, dog
export function animal(c, x, y, o) {
  const sw = Math.sin(o.phase) * o.walk, sw2 = Math.sin(o.phase + Math.PI) * o.walk;
  const T = { bear: ['#b07a45', '#e2b98c'], bunny: ['#f4efe8', '#ffd6e0'], cat: ['#f4a259', '#ffe1c2'], pig: ['#ffb3c6', '#ff8fab'], dog: ['#d9a066', '#fff3e0'] }[o.type];
  shadow(c, x, y, 14, 5);
  box(c, x - 7, y - 14 - Math.max(0, sw) * 4, 6, 13, 3, shade(T[0], -0.15)); box(c, x + 1, y - 14 - Math.max(0, sw2) * 4, 6, 13, 3, shade(T[0], -0.15));
  ell(c, x - 11, y - 21 + sw * 2, 3.6, 6, o.shirt); ell(c, x + 11, y - 21 + sw2 * 2, 3.6, 6, o.shirt);
  box(c, x - 10, y - 31, 20, 19, 8, o.shirt);
  const hx = x, hy = y - 43;
  if (o.type === 'bunny') { ell(c, hx - 5, hy - 16, 3.6, 10, T[0], -0.15); ell(c, hx + 5, hy - 16, 3.6, 10, T[0], 0.15); ell(c, hx - 5, hy - 16, 1.8, 7, T[1], -0.15); ell(c, hx + 5, hy - 16, 1.8, 7, T[1], 0.15); }
  if (o.type === 'bear') { circ(c, hx - 9, hy - 9, 4.6, T[0]); circ(c, hx + 9, hy - 9, 4.6, T[0]); circ(c, hx - 9, hy - 9, 2.4, T[1]); circ(c, hx + 9, hy - 9, 2.4, T[1]); }
  if (o.type === 'cat' || o.type === 'pig') {
    c.fillStyle = T[0]; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(hx + s * 11, hy - 3); c.lineTo(hx + s * 9, hy - 15); c.lineTo(hx + s * 3, hy - 9); c.closePath(); c.fill(); }
  }
  if (o.type === 'dog') { ell(c, hx - 11, hy + 1, 4, 8, '#8a5a32', 0.25); ell(c, hx + 11, hy + 1, 4, 8, '#8a5a32', -0.25); }
  circ(c, hx, hy, 12, T[0]);
  if (o.type === 'dog') circ(c, hx + 4, hy - 3, 5, '#fff3e0');
  const ex = hx;
  circ(c, ex - 4.2, hy - 1, 1.8, '#2b2d42'); circ(c, ex + 4.2, hy - 1, 1.8, '#2b2d42');
  if (o.type === 'pig') { ell(c, hx, hy + 4, 4.6, 3.2, T[1]); circ(c, hx - 1.5, hy + 4, 0.9, '#c9577a'); circ(c, hx + 1.5, hy + 4, 0.9, '#c9577a'); }
  else {
    ell(c, hx, hy + 4.5, 4.4, 3.3, o.type === 'bear' ? T[1] : '#fff'); ell(c, hx, hy + 3, 1.7, 1.2, '#4a3426');
    if (o.type === 'cat') { c.strokeStyle = 'rgba(80,50,30,.6)'; c.lineWidth = 0.8; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(hx + s * 4, hy + 4); c.lineTo(hx + s * 10, hy + 3); c.moveTo(hx + s * 4, hy + 5); c.lineTo(hx + s * 10, hy + 6.5); c.stroke(); } }
  }
  circ(c, hx - 7.5, hy + 3, 2, 'rgba(255,110,130,.35)'); circ(c, hx + 7.5, hy + 3, 2, 'rgba(255,110,130,.35)');
}

// thought bubble with the wanted product (or a heart once served)
export function bubble(c, x, y, key, heart, t) {
  const b = Math.sin(t * 3) * 1.5;
  y += b;
  c.fillStyle = 'rgba(40,60,90,.12)'; c.beginPath(); c.arc(x + 2, y + 3, 17, 0, TAU); c.fill();
  circ(c, x - 9, y + 20, 2.6, '#fff'); circ(c, x - 5, y + 15, 3.8, '#fff');
  circ(c, x, y, 17, '#fff'); circ(c, x - 11, y + 4, 9, '#fff'); circ(c, x + 11, y + 4, 9, '#fff');
  if (heart) {
    c.fillStyle = '#ff4d6d'; c.beginPath(); c.moveTo(x, y + 8); c.bezierCurveTo(x - 14, y - 2, x - 6, y - 13, x, y - 5); c.bezierCurveTo(x + 6, y - 13, x + 14, y - 2, x, y + 8); c.fill();
  } else itemC(c, key, x, y + 1, 1.25);
}

// wider thought bubble for a customer who wants several things: [[key, count], ...]
export function bubbleList(c, x, y, list, t) {
  y += Math.sin(t * 3) * 1.5;
  const cell = 36, w = Math.max(44, list.length * cell + 10), h = 40, x0 = x - w / 2;
  c.fillStyle = 'rgba(40,60,90,.12)'; rrect(c, x0 + 2, y - h / 2 + 3, w, h, 18); c.fill();
  circ(c, x - 9, y + 26, 2.6, '#fff'); circ(c, x - 5, y + 21, 3.8, '#fff');
  box(c, x0, y - h / 2, w, h, 18, '#fff');
  list.forEach(([key, n], i) => {
    const cx = x0 + 5 + cell * (i + 0.5);
    itemC(c, key, cx, y + 1, 1.1);
    if (n > 1) { circ(c, cx + 12, y - 12, 8, '#2fb24a'); c.fillStyle = '#fff'; c.font = '900 11px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, cx + 12, y - 11.5); }
  });
}

// recipe board above a machine: what goes in (with counts) and what comes out
export function recipe(c, x, y, inp, out) {
  const keys = Object.keys(inp), cell = 30, w = keys.length * cell + (keys.length - 1) * 12 + 30 + cell + 16, h = 36, x0 = x - w / 2;
  line(c, x, y + h / 2, x, y + h / 2 + 12, '#8b5a2b', 4);
  box(c, x0 - 2, y - h / 2 + 2, w + 4, h + 2, 12, 'rgba(0,0,0,.12)');
  box(c, x0, y - h / 2, w, h, 12, '#fffaf0'); rrect(c, x0, y - h / 2, w, h, 12); c.strokeStyle = '#e0c9a0'; c.lineWidth = 2; c.stroke();
  let px = x0 + 8;
  c.font = '900 13px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  keys.forEach((k, i) => {
    itemC(c, k, px + cell / 2, y + 1, 0.95);
    if (inp[k] > 1) { circ(c, px + cell - 3, y - 10, 7, '#3a86ff'); c.fillStyle = '#fff'; c.fillText(inp[k], px + cell - 3, y - 9.5); }
    px += cell;
    if (i < keys.length - 1) { c.fillStyle = '#7a6a55'; c.fillText('+', px + 6, y + 1); px += 12; }
  });
  // arrow
  c.fillStyle = '#2fb24a'; c.beginPath(); c.moveTo(px + 4, y - 4); c.lineTo(px + 16, y - 4); c.lineTo(px + 16, y - 9); c.lineTo(px + 26, y); c.lineTo(px + 16, y + 9); c.lineTo(px + 16, y + 4); c.lineTo(px + 4, y + 4); c.closePath(); c.fill();
  px += 30;
  circ(c, px + cell / 2, y, 16, '#fff3c4');
  itemC(c, out, px + cell / 2, y + 1, 1.05);
}

// ---- nature ----
export const FRUIT_SPOTS = [[-20, -2], [18, -6], [-4, -24], [10, 10], [-14, 14], [22, 12], [4, -8], [-24, -16], [16, -24], [-2, 18]];
export function tree(c, x, y, o) {
  const sway = Math.sin(o.t * 1.3 + x * 0.01) * 1.6 + (o.shake ? Math.sin(o.t * 40) * o.shake * 4 : 0);
  shadow(c, x, y + 2, 40, 13);
  box(c, x - 7, y - 36, 14, 37, 5, '#8b5a2b'); box(c, x - 3, y - 34, 4, 30, 2, '#a06a37');
  const cx = x + sway, cy = y - 68, dark = o.dark || '#2f9a46', mid = o.mid || '#3fb257', light = o.light || '#6cd07a';
  circ(c, cx - 22, cy + 8, 25, dark); circ(c, cx + 22, cy + 8, 25, dark); circ(c, cx, cy + 14, 26, dark);
  circ(c, cx - 20, cy + 2, 23, mid); circ(c, cx + 20, cy + 2, 23, mid); circ(c, cx, cy - 12, 28, mid);
  circ(c, cx - 8, cy - 18, 14, light); circ(c, cx - 22, cy - 2, 8, light);
  for (let i = 0; i < o.n; i++) { const p = FRUIT_SPOTS[i % FRUIT_SPOTS.length]; item(c, o.key, cx + p[0], cy + p[1] + 7, 0.95); }
}
export function bush(c, x, y, o) {
  const sw = Math.sin(o.t * 1.6 + x) * 0.8 + (o.shake ? Math.sin(o.t * 40) * o.shake * 3 : 0);
  shadow(c, x, y + 1, 30, 10);
  circ(c, x - 16 + sw, y - 14, 16, '#2f9a46'); circ(c, x + 16 + sw, y - 14, 16, '#2f9a46'); circ(c, x + sw, y - 24, 19, '#3fb257'); circ(c, x - 6 + sw, y - 30, 8, '#6cd07a');
  const spots = [[-16, -12], [12, -20], [-2, -30], [18, -8], [-8, -22], [4, -12]];
  for (let i = 0; i < o.n; i++) item(c, o.key, x + sw + spots[i % 6][0], y + spots[i % 6][1] + 6, 0.85);
}
export function pine(c, x, y, o) {
  const sway = Math.sin(o.t * 1.1 + x * 0.02) * 1.4 + (o.shake ? Math.sin(o.t * 45) * o.shake * 5 : 0);
  shadow(c, x, y + 2, 34, 12);
  box(c, x - 6, y - 26, 12, 27, 4, '#7d5229');
  const layers = [[0, -32, 34, '#2b8a4b'], [0, -54, 28, '#349a55'], [0, -74, 21, '#3fae62'], [0, -90, 13, '#57c276']];
  for (const [dx, dy, r, col] of layers) { c.fillStyle = col; c.beginPath(); c.moveTo(x + sway * (-dy / 90) - r, y + dy + 8); c.quadraticCurveTo(x + sway * (-dy / 90), y + dy - r * 1.05, x + sway * (-dy / 90) + r, y + dy + 8); c.closePath(); c.fill(); }
  // log pile next to the tree
  for (let i = 0; i < o.n; i++) item(c, 'log', x + 34 + (i % 2) * 6, y + 6 - Math.floor(i / 1) * 8, 1);
}
export function field(c, f, n, max, t) {
  const x = f.x - f.w / 2, y = f.y - f.h / 2;
  box(c, x - 4, y - 4, f.w + 8, f.h + 8, 14, '#8a5f31'); box(c, x, y, f.w, f.h, 12, '#a8763e');
  const cols = Math.max(3, Math.round(f.w / 30)), rows = Math.max(2, Math.round(f.h / 34));
  for (let r = 0; r < rows; r++) box(c, x + 8, y + 10 + r * (f.h - 20) / Math.max(1, rows - 1) - 3, f.w - 16, 6, 3, '#946531');
  const total = cols * rows, full = Math.round((n / max) * total);
  let k = 0;
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++, k++) {
    const px = x + 16 + q * (f.w - 32) / Math.max(1, cols - 1), py = y + 14 + r * (f.h - 20) / Math.max(1, rows - 1);
    const sw = Math.sin(t * 2 + q * 0.7 + r) * 1.5;
    if (k < full) { for (let i = -2; i <= 2; i++) line(c, px + i * 2, py, px + i * 3 + sw, py - 16, '#c9a13a', 1.4); for (let i = -2; i <= 2; i++) ell(c, px + i * 3 + sw, py - 17, 1.6, 3.4, '#f4c542'); }
    else { line(c, px - 2, py, px - 3, py - 5, '#6cbf4a', 1.6); line(c, px + 2, py, px + 3, py - 6, '#6cbf4a', 1.6); }
  }
}
export function drawCow(c, x, y, o, s = 1) {
  c.save(); c.translate(x, y); c.scale(s * o.face, s);
  const bob = Math.sin(o.t * 2) * 0.8, tail = Math.sin(o.t * 2.6) * 0.5;
  if (s === 1) shadow(c, 0, 2, 36, 11);
  for (const lx of [-18, -8, 10, 20]) box(c, lx - 3, -16, 6, 16, 2.5, '#efe9e1');
  for (const lx of [-18, -8, 10, 20]) box(c, lx - 3, -4, 6, 4, 1.5, '#5a4a3f');
  c.strokeStyle = '#efe9e1'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-28, -26); c.quadraticCurveTo(-36, -18 + tail * 6, -34 + tail * 4, -8); c.stroke(); circ(c, -34 + tail * 4, -8, 3, '#4a3a30');
  ell(c, 0, -27 + bob, 29, 15, '#fbf8f3');
  ell(c, -10, -31 + bob, 8, 6, '#3b3330', 0.3); ell(c, 9, -24 + bob, 7, 5, '#3b3330', -0.2); ell(c, -18, -21 + bob, 4, 3.5, '#3b3330');
  ell(c, 4, -14, 7, 4, '#ffb3c6');
  // head
  const hx = 30, hy = -34 + bob + Math.sin(o.t * 1.2) * 1.2;
  ell(c, hx - 6, hy - 10, 5, 2.5, '#fbf8f3', -0.5); ell(c, hx + 8, hy - 10, 5, 2.5, '#fbf8f3', 0.5);
  line(c, hx - 4, hy - 11, hx - 6, hy - 17, '#e9d8a6', 2.2); line(c, hx + 6, hy - 11, hx + 8, hy - 17, '#e9d8a6', 2.2);
  ell(c, hx + 1, hy - 1, 11, 10.5, '#fbf8f3'); ell(c, hx + 2, hy + 6, 9, 6, '#ffc7d4');
  circ(c, hx - 1, hy + 6, 1.2, '#c9577a'); circ(c, hx + 5, hy + 6, 1.2, '#c9577a');
  circ(c, hx - 3, hy - 3, 1.8, '#2b2d42'); circ(c, hx + 6, hy - 3, 1.8, '#2b2d42');
  c.restore();
}

// ---- machines, shop, spots, gate ----
// m: { x, y, look, color, busy, prog, make, t }
export function machine(c, m, t) {
  const x = m.x, y = m.y, col = m.color, busy = m.busy;
  const bump = busy ? Math.abs(Math.sin(t * 9)) * 1.5 : 0;
  shadow(c, x, y + 2, 58, 12);
  if (m.look === 'blades') { // a little windmill tower behind the box
    c.fillStyle = shade(col, -0.1); c.beginPath(); c.moveTo(x - 24, y - 56); c.lineTo(x - 14, y - 118); c.lineTo(x + 14, y - 118); c.lineTo(x + 24, y - 56); c.closePath(); c.fill();
    c.fillStyle = '#c1121f'; c.beginPath(); c.moveTo(x - 20, y - 116); c.lineTo(x, y - 136); c.lineTo(x + 20, y - 116); c.closePath(); c.fill();
  }
  if (m.look === 'chimney') { box(c, x + 22, y - 104, 16, 48, 3, '#b5483a'); box(c, x + 19, y - 108, 22, 7, 2, '#8d3329'); }
  box(c, x - 50, y - 46 - bump, 100, 46 + bump, 12, shade(col, -0.18));
  box(c, x - 50, y - 64 - bump, 100, 26, 12, shade(col, 0.25));
  box(c, x - 44, y - 40 - bump, 88, 4, 2, 'rgba(255,255,255,.25)');
  if (m.look === 'wheel' || m.look === 'saw') {
    const gx = m.look === 'saw' ? x + 14 : x + 26, gy = m.look === 'saw' ? y - 66 - bump : y - 22 - bump, r = m.look === 'saw' ? 15 : 11;
    c.save(); c.translate(gx, gy); c.rotate(busy ? t * 6 : 0);
    c.fillStyle = m.look === 'saw' ? '#d9dde3' : '#7d8597';
    c.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, rr2 = i % 2 ? r : r + 4; c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } c.closePath(); c.fill();
    circ(c, 0, 0, 4, '#4a5060'); c.restore();
  }
  if (m.look === 'mixer') {
    const dx = x + 18, dy = y - 64 - bump;
    c.fillStyle = 'rgba(200,235,255,.85)'; c.beginPath(); c.arc(dx, dy, 20, Math.PI, TAU); c.closePath(); c.fill();
    c.save(); c.beginPath(); c.arc(dx, dy, 19, Math.PI, TAU); c.closePath(); c.clip();
    const a = busy ? t * 5 : 0;
    c.fillStyle = m.fill || '#fff2c2'; c.beginPath(); c.ellipse(dx + Math.cos(a) * 4, dy - 4, 15, 9, Math.sin(a) * 0.4, 0, TAU); c.fill();
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(dx, dy, 15, Math.PI * 1.15, Math.PI * 1.45); c.stroke();
  }
  if (m.look === 'blades') {
    c.save(); c.translate(x, y - 112); c.rotate(busy ? t * 2.4 : t * 0.3);
    for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); box(c, -3, -46, 6, 42, 2, '#8b5a2b'); box(c, 2, -46, 12, 34, 2, '#fff8ec'); }
    circ(c, 0, 0, 5, '#5c3a1e'); c.restore();
  }
  if (m.look === 'chimney') { // oven door that glows while baking
    box(c, x + 2, y - 36 - bump, 34, 26, 8, '#3d2b25');
    box(c, x + 6, y - 32 - bump, 26, 18, 6, busy ? `rgba(255,${150 + Math.sin(t * 8) * 40 | 0},60,1)` : '#5a3a2e');
    if (busy) itemC(c, m.make, x + 19, y - 23 - bump, 0.8);
  }
  // sign with what it makes, ring shows progress
  const sx = x - 22, sy = y - 25 - bump;
  circ(c, sx, sy, 15, '#fff');
  if (busy) { c.strokeStyle = '#2fb24a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(sx, sy, 15, -Math.PI / 2, -Math.PI / 2 + TAU * m.prog); c.stroke(); }
  itemC(c, m.make, sx, sy, 1.05);
}

export function counter(c, k, t) {
  const x = k.x, y = k.y, w = k.w;
  // striped awning with scallops
  const n = Math.max(4, Math.round((w + 20) / 24)), sw = (w + 20) / n, ax = x - w / 2 - 10, ay = y - 134;
  c.save(); if (k.see) c.globalAlpha = 0.35;
  for (const px of [x - w / 2 + 8, x + w / 2 - 8]) box(c, px - 3, y - 118, 6, 70, 3, '#8b5a2b');
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 2 ? '#ffffff' : (k.awning || '#e63946');
    c.beginPath(); c.moveTo(ax + i * sw, ay); c.lineTo(ax + (i + 1) * sw, ay); c.lineTo(ax + (i + 1) * sw, ay + 20); c.arc(ax + (i + 0.5) * sw, ay + 20, sw / 2, 0, Math.PI); c.closePath(); c.fill();
  }
  box(c, ax - 2, ay - 6, w + 24, 8, 4, shade(k.awning || '#e63946', -0.2));
  c.restore();
  shadow(c, x, y + 3, w / 2 + 10, 10);
  box(c, x - w / 2, y - 36, w, 36, 9, '#c98d4e');
  for (let i = 1; i < 5; i++) line(c, x - w / 2 + 6, y - 36 + i * 7, x + w / 2 - 6, y - 36 + i * 7, 'rgba(120,70,30,.18)', 1.2);
  box(c, x - w / 2 - 4, y - 56, w + 8, 24, 9, '#ecc48d');
  box(c, x - w / 2, y - 53, w, 4, 2, 'rgba(255,255,255,.35)');
}

// unlock spot on the ground; frac = how much has been paid
export function spot(c, s, t, affordable) {
  const x = s.x, y = s.y, S = 46, pulse = affordable ? 1 + Math.sin(t * 5) * 0.04 : 1;
  c.save(); c.translate(x, y); c.scale(pulse, pulse);
  rrect(c, -S, -S, S * 2, S * 2, 18); c.fillStyle = 'rgba(255,255,255,.28)'; c.fill();
  c.save(); rrect(c, -S, -S, S * 2, S * 2, 18); c.clip();
  const f = Math.min(1, s.paid / s.cost); c.fillStyle = 'rgba(47,178,74,.55)'; c.fillRect(-S, S - f * S * 2, S * 2, f * S * 2); c.restore();
  c.setLineDash([12, 9]); c.lineDashOffset = -t * 20; c.lineWidth = 4.5; c.strokeStyle = '#fff'; rrect(c, -S, -S, S * 2, S * 2, 18); c.stroke(); c.setLineDash([]);
  icon(c, s.icon, 0, -8, 1.35);
  // price
  const left = Math.max(0, s.cost - s.paid), txt = String(left);
  c.font = '900 17px Nunito, system-ui, sans-serif'; const tw = c.measureText(txt).width;
  const bw = tw + 34; box(c, -bw / 2, 20, bw, 24, 12, affordable ? '#2fb24a' : 'rgba(40,50,80,.75)');
  coin(c, -bw / 2 + 13, 32, 8, 0); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(txt, -bw / 2 + 25, 33);
  c.restore();
}

// compost heap: a wooden crate with leaves, apple cores and a little shovel; it bounces when there is something for it
export function compost(c, x, y, shake, call, t) {
  const b = call ? Math.abs(Math.sin(t * 5)) * 4 : 0, wob = shake ? Math.sin(t * 40) * shake * 3 : 0;
  c.save(); c.translate(x + wob, y);
  shadow(c, 0, 2, 34, 9);
  ell(c, -6, -30 - b, 22, 12, '#5fa83a'); ell(c, 10, -32 - b, 16, 10, '#7cc46a'); ell(c, -14, -34 - b, 9, 6, '#a3d977');
  circ(c, 6, -40 - b, 3.2, '#f6e7b4'); circ(c, 6, -44 - b, 1.6, '#e63946'); circ(c, -10, -38 - b, 2.6, '#ffca3a');
  box(c, -30, -30, 60, 30, 4, '#a8743f');
  for (const yy of [-20, -10]) line(c, -29, yy, 29, yy, '#7a4f2a', 1.6);
  for (const xx of [-28, 28]) line(c, xx, -30, xx, 0, '#7a4f2a', 3);
  line(c, 24, -24, 34, -54, '#7a4f2a', 2.5); box(c, 30, -62, 9, 11, 3, '#9aa3b2');
  c.restore();
}

export function rainbow(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const cols = ['#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'];
  cols.forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 58 - i * 7, Math.PI, TAU); c.stroke(); });
  for (const sx of [-1, 1]) { circ(c, sx * 40, 2, 16, '#fff'); circ(c, sx * 52, 4, 12, '#fff'); circ(c, sx * 28, 6, 11, '#fff'); }
  c.restore();
}
export function gate(c, g, t) {
  shadow(c, g.x, g.y + 2, 60, 12);
  rainbow(c, g.x, g.y - 6, 1);
  c.save(); c.globalAlpha = 0.55 + Math.sin(t * 3) * 0.2; ell(c, g.x, g.y - 30, 26, 24, '#e0f7ff'); c.restore();
  if (g.next) { const b = Math.sin(t * 2.5) * 4; circ(c, g.x, g.y - 34 + b, 19, '#fff'); itemC(c, g.next, g.x, g.y - 34 + b, 1.3); }
  for (let i = 0; i < 4; i++) { const a = t * 1.5 + i * 1.6; star(c, g.x + Math.cos(a) * 44, g.y - 30 + Math.sin(a) * 26, 4, '#fff6a0'); }
}

export function coin(c, x, y, r, spin) {
  const w = Math.max(0.25, Math.abs(Math.cos(spin)));
  ell(c, x, y + r * 0.15, r * w, r, '#d99a1e'); ell(c, x, y, r * w, r, '#ffd23f'); ell(c, x, y, r * w * 0.62, r * 0.62, '#ffe27a');
  if (w > 0.5) ell(c, x - r * 0.25 * w, y - r * 0.3, r * 0.2 * w, r * 0.28, 'rgba(255,255,255,.8)');
}
export function star(c, x, y, r, col) {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr2 = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
  c.closePath(); c.fill();
}
export function arrow(c, x, y, t) {
  const b = Math.abs(Math.sin(t * 4)) * 10;
  c.save(); c.translate(x, y - b);
  c.fillStyle = '#ffbe0b'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-9, -26); c.lineTo(9, -26); c.lineTo(9, -10); c.lineTo(18, -10); c.lineTo(0, 8); c.lineTo(-18, -10); c.lineTo(-9, -10); c.closePath(); c.stroke(); c.fill();
  c.restore();
}

// ---- decoration ----
export function flower(c, x, y, col) {
  line(c, x, y, x, y - 6, '#4c9a3b', 1.4);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; circ(c, x + Math.cos(a) * 3, y - 7 + Math.sin(a) * 3, 2.3, col); }
  circ(c, x, y - 7, 1.8, '#ffd23f');
}
export function tuft(c, x, y, col) { for (let i = -2; i <= 2; i++) line(c, x + i * 2, y, x + i * 3.2, y - 7 + Math.abs(i), col, 1.6); }
export function rock(c, x, y, s) { shadow(c, x, y + 1, 10 * s, 3.5 * s); ell(c, x, y - 4 * s, 10 * s, 7 * s, '#b8b8c2'); ell(c, x - 2 * s, y - 6 * s, 5 * s, 3 * s, '#d6d6de'); }
export function fence(c, x1, y1, x2, y2, col = '#c99a62') {
  const len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(len / 34));
  line(c, x1, y1 - 10, x2, y2 - 10, col, 4); line(c, x1, y1 - 20, x2, y2 - 20, col, 4);
  for (let i = 0; i <= n; i++) { const px = x1 + ((x2 - x1) * i) / n, py = y1 + ((y2 - y1) * i) / n; box(c, px - 3.5, py - 28, 7, 28, 3, shade(col, -0.15)); }
}
