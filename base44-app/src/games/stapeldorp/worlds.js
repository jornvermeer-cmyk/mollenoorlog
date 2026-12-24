// Stapeldorp (Boer zoekt Taart) worlds. Every world uses the same engine; a world is only this data.
//
// stations:
//   counter  { x, y, spots }                        the shop; customers wait south of it
//   tree | bush | cocoa | forest | cow  { x, y, item, grow (s per item), max }
//   field    { x, y, w, h, item, grow, max }         ground you walk over to harvest
//   machine  { x, y, look: wheel|blades|chimney|mixer|saw, color, in: { item: n }, make, time }
//   gate     { x, y, to }                            rainbow to the next world
//   bin      { x, y }                                compost heap: takes only what you can't use anywhere right now, so a full stack never gets stuck
//   locked: true  hides it until an unlock opens it
// unlocks: { id, cost, opens: [station ids] | capacity: n | spots: n | speed: k, after: [unlock ids], at: [x, y], icon, info: { title, text, recipe: station id } }
//   a whole production chain opens in one go, so a raw product never waits for a machine that isn't there yet
//   the spot appears on the ground once all `after` unlocks are done; walk onto it to pay.
// products: { key: { price } }  only products with a price are sold in the shop.

const BASE = { size: [1400, 1100], start: [700, 720], road: 1020, capacity: 6 };
const BIN = { id: 'bin', kind: 'bin', x: 1130, y: 935 };

export const WORLDS = {
  appel: {
    ...BASE, id: 'appel', name: 'Appelboerderij', emoji: '🍎', card: '#e63946',
    theme: { grass: '#8ed16f', patch: '#7fc463', path: '#f0d9a0', awning: '#e63946' },
    song: { bpm: 96, root: 261.6, mel: [0, 2, 4, null, 4, 5, 4, 2, 0, null, 2, 4, 2, 0, -1, null], bass: [0, 3, 4, 3] },
    paths: [[640, 560, 120, 300], [240, 640, 560, 80], [760, 640, 500, 80]],
    products: { apple: { price: 2 }, slice: { price: 4 }, wheat: {}, flour: {}, pie: { price: 12 } },
    stations: [
      { id: 'shop', kind: 'counter', x: 700, y: 900, spots: 2 },
      BIN,
      { id: 't1', kind: 'tree', x: 300, y: 340, item: 'apple', grow: 2.2, max: 6 },
      { id: 't2', kind: 'tree', x: 470, y: 270, item: 'apple', grow: 2.2, max: 6 },
      { id: 't3', kind: 'tree', x: 300, y: 540, item: 'apple', grow: 2.2, max: 6, locked: true },
      { id: 't4', kind: 'tree', x: 480, y: 470, item: 'apple', grow: 2.2, max: 6, locked: true },
      { id: 't5', kind: 'tree', x: 140, y: 430, item: 'apple', grow: 2.2, max: 6, locked: true },
      { id: 't6', kind: 'tree', x: 150, y: 640, item: 'apple', grow: 2.2, max: 6, locked: true },
      { id: 'cut', kind: 'machine', x: 960, y: 330, look: 'wheel', color: '#4cc9f0', in: { apple: 1 }, make: 'slice', time: 1.4, locked: true },
      { id: 'f1', kind: 'field', x: 1050, y: 620, w: 230, h: 140, item: 'wheat', grow: 1.6, max: 6, locked: true },
      { id: 'mill', kind: 'machine', x: 1230, y: 400, look: 'blades', color: '#f4a261', in: { wheat: 1 }, make: 'flour', time: 1.6, locked: true },
      { id: 'oven', kind: 'machine', x: 720, y: 460, look: 'chimney', color: '#e76f51', in: { apple: 1, flour: 1 }, make: 'pie', time: 2.4, locked: true },
      { id: 'gate', kind: 'gate', x: 1280, y: 880, to: 'melk', locked: true },
    ],
    unlocks: [
      { id: 't3', cost: 10, opens: ['t3'] },
      { id: 'cut', cost: 24, opens: ['cut'], after: ['t3'] },
      { id: 't4', cost: 30, opens: ['t4'], after: ['cut'] },
      { id: 'shopA', cost: 20, spots: 1, at: [930, 790], icon: 'shop', after: ['cut'] },
      { id: 'shoes', cost: 40, speed: 0.25, at: [1100, 790], icon: 'shoes', after: ['t4'] },
      { id: 'bag1', cost: 36, capacity: 4, at: [520, 780], icon: 'bag', after: ['cut'] },
      // grain, mill and bakery in one go: wheat -> mill -> sack of flour -> bakery: apple + flour -> apple pie
      { id: 'f1', cost: 100, opens: ['f1', 'mill', 'oven'], after: ['t4'],
        info: { title: 'Graanveld, molen en bakkerij', text: 'Oogst graan op het veld. De molen maalt het tot een zak meel. De bakkerij bakt van 1 appel en meel een appeltaart. Verkoop die voor 12 munten!', recipe: 'oven' } },
      { id: 'shop', cost: 120, spots: 2, at: [930, 790], icon: 'shop', after: ['f1', 'shopA'] },
      { id: 't56', cost: 80, opens: ['t5', 't6'], after: ['f1'] },
      { id: 'bag2', cost: 140, capacity: 5, at: [520, 780], icon: 'bag', after: ['bag1', 'shop'] },
      { id: 'gate', cost: 200, opens: ['gate'], after: ['shop', 't56'] },
    ],
  },

  melk: {
    ...BASE, id: 'melk', name: 'Melkboerderij', emoji: '🐄', card: '#3a86ff',
    theme: { grass: '#9bd677', patch: '#89c865', path: '#ead7a6', awning: '#3a86ff' },
    song: { bpm: 88, root: 293.7, mel: [4, null, 2, 0, 2, 4, 4, null, 2, 2, 4, 7, 4, 2, 0, null], bass: [0, 4, 3, 4] },
    paths: [[640, 560, 120, 300], [760, 600, 520, 80]],
    pens: [[80, 200, 560, 520]],
    products: { milk: { price: 3 }, cheese: { price: 9 }, yoghurt: { price: 6 } },
    stations: [
      { id: 'shop', kind: 'counter', x: 700, y: 900, spots: 2 },
      BIN,
      { id: 'c1', kind: 'cow', x: 260, y: 330, item: 'milk', grow: 2.6, max: 5 },
      { id: 'c2', kind: 'cow', x: 470, y: 300, item: 'milk', grow: 2.6, max: 5 },
      { id: 'c3', kind: 'cow', x: 260, y: 520, item: 'milk', grow: 2.6, max: 5, locked: true },
      { id: 'c4', kind: 'cow', x: 470, y: 500, item: 'milk', grow: 2.6, max: 5, locked: true },
      { id: 'c5', kind: 'cow', x: 160, y: 680, item: 'milk', grow: 2.6, max: 5, locked: true },
      { id: 'c6', kind: 'cow', x: 380, y: 690, item: 'milk', grow: 2.6, max: 5, locked: true },
      { id: 'cheese', kind: 'machine', x: 960, y: 340, look: 'wheel', color: '#ffd166', in: { milk: 2 }, make: 'cheese', time: 2.2, locked: true },
      { id: 'yog', kind: 'machine', x: 1200, y: 540, look: 'mixer', color: '#ff8fab', fill: '#ffd1dc', in: { milk: 1 }, make: 'yoghurt', time: 1.8, locked: true },
      { id: 'gate', kind: 'gate', x: 1280, y: 880, to: 'bakker', locked: true },
    ],
    unlocks: [
      { id: 'c3', cost: 12, opens: ['c3'] },
      { id: 'cheese', cost: 28, opens: ['cheese'], after: ['c3'] },
      { id: 'bag1', cost: 36, capacity: 4, at: [560, 790], icon: 'bag', after: ['cheese'] },
      { id: 'c4', cost: 40, opens: ['c4'], after: ['cheese'] },
      { id: 'shopA', cost: 22, spots: 1, at: [930, 790], icon: 'shop', after: ['cheese'] },
      { id: 'shoes', cost: 45, speed: 0.25, at: [1100, 790], icon: 'shoes', after: ['c4'] },
      { id: 'yog', cost: 60, opens: ['yog'], after: ['c4'] },
      { id: 'shop', cost: 100, spots: 2, at: [930, 790], icon: 'shop', after: ['yog', 'shopA'] },
      { id: 'c56', cost: 80, opens: ['c5', 'c6'], after: ['yog'] },
      { id: 'bag2', cost: 130, capacity: 5, at: [560, 790], icon: 'bag', after: ['bag1', 'shop'] },
      { id: 'gate', cost: 200, opens: ['gate'], after: ['shop', 'c56'] },
    ],
  },

  bakker: {
    ...BASE, id: 'bakker', name: 'Bakkerij', emoji: '🥐', card: '#e09a36',
    theme: { grass: '#a7d77c', patch: '#95ca6c', path: '#e9cfa3', awning: '#f4a261' },
    song: { bpm: 100, root: 246.9, mel: [0, 4, 7, 4, 5, null, 4, 2, 0, 2, 4, 2, 0, null, null, null], bass: [0, 0, 3, 4] },
    paths: [[640, 560, 120, 300], [200, 650, 1050, 80]],
    products: { flour: { price: 2 }, bread: { price: 6 }, croissant: { price: 8 }, strawberry: { price: 2 }, cake: { price: 15 }, wheat: {} },
    stations: [
      { id: 'shop', kind: 'counter', x: 700, y: 900, spots: 2 },
      BIN,
      { id: 'f1', kind: 'field', x: 320, y: 320, w: 230, h: 140, item: 'wheat', grow: 1.5, max: 6 },
      { id: 'f2', kind: 'field', x: 320, y: 530, w: 230, h: 140, item: 'wheat', grow: 1.5, max: 6, locked: true },
      { id: 'mill', kind: 'machine', x: 720, y: 360, look: 'blades', color: '#f4a261', in: { wheat: 1 }, make: 'flour', time: 1.4 },
      { id: 'oven', kind: 'machine', x: 1000, y: 330, look: 'chimney', color: '#e76f51', in: { flour: 1 }, make: 'bread', time: 2 },
      { id: 'croi', kind: 'machine', x: 1230, y: 560, look: 'mixer', color: '#f4a261', fill: '#ffe1a8', in: { flour: 2 }, make: 'croissant', time: 2.2, locked: true },
      { id: 'b1', kind: 'bush', x: 180, y: 790, item: 'strawberry', grow: 2, max: 6, locked: true },
      { id: 'b2', kind: 'bush', x: 330, y: 800, item: 'strawberry', grow: 2, max: 6, locked: true },
      { id: 'cake', kind: 'machine', x: 980, y: 560, look: 'mixer', color: '#ff9ec4', fill: '#fff6fa', in: { flour: 1, strawberry: 2 }, make: 'cake', time: 2.8, locked: true },
      { id: 'gate', kind: 'gate', x: 1280, y: 880, to: 'ijs', locked: true },
    ],
    unlocks: [
      { id: 'f2', cost: 12, opens: ['f2'] },
      { id: 'bag1', cost: 30, capacity: 4, at: [540, 790], icon: 'bag', after: ['f2'] },
      { id: 'croi', cost: 45, opens: ['croi'], after: ['f2'] },
      { id: 'shopA', cost: 22, spots: 1, at: [930, 790], icon: 'shop', after: ['f2'] },
      { id: 'shoes', cost: 45, speed: 0.25, at: [1100, 790], icon: 'shoes', after: ['croi'] },
      { id: 'bush', cost: 55, opens: ['b1', 'b2'], after: ['croi'] },
      { id: 'cake', cost: 85, opens: ['cake'], after: ['bush'] },
      { id: 'shop', cost: 110, spots: 2, at: [930, 790], icon: 'shop', after: ['cake', 'shopA'] },
      { id: 'bag2', cost: 140, capacity: 5, at: [540, 790], icon: 'bag', after: ['bag1', 'shop'] },
      { id: 'gate', cost: 200, opens: ['gate'], after: ['shop'] },
    ],
  },

  ijs: {
    ...BASE, id: 'ijs', name: 'IJssalon', emoji: '🍦', card: '#ff8fab',
    theme: { grass: '#a6e3a1', patch: '#94d68f', path: '#ffd6e0', awning: '#ff8fab' },
    song: { bpm: 108, root: 277.2, mel: [7, 4, 7, 9, 7, 4, 2, null, 4, 2, 4, 7, 4, null, 0, null], bass: [0, 3, 1, 4] },
    paths: [[640, 560, 120, 300], [200, 640, 1060, 80]],
    products: { milk: { price: 2 }, strawberry: { price: 2 }, cocoa: {}, ice_v: { price: 6 }, ice_s: { price: 9 }, ice_c: { price: 11 } },
    stations: [
      { id: 'shop', kind: 'counter', x: 700, y: 900, spots: 2 },
      BIN,
      { id: 'c1', kind: 'cow', x: 280, y: 320, item: 'milk', grow: 2.2, max: 5 },
      { id: 'c2', kind: 'cow', x: 470, y: 300, item: 'milk', grow: 2.2, max: 5, locked: true },
      { id: 'vani', kind: 'machine', x: 740, y: 400, look: 'mixer', color: '#8ecae6', fill: '#fff2c2', in: { milk: 1 }, make: 'ice_v', time: 1.5, locked: true },
      { id: 'b1', kind: 'bush', x: 240, y: 560, item: 'strawberry', grow: 2, max: 6, locked: true },
      { id: 'b2', kind: 'bush', x: 410, y: 560, item: 'strawberry', grow: 2, max: 6, locked: true },
      { id: 'aard', kind: 'machine', x: 1000, y: 360, look: 'mixer', color: '#ff8fab', fill: '#ff8fab', in: { milk: 1, strawberry: 1 }, make: 'ice_s', time: 1.9, locked: true },
      { id: 'k1', kind: 'cocoa', x: 1060, y: 610, item: 'cocoa', grow: 2.4, max: 5, locked: true },
      { id: 'k2', kind: 'cocoa', x: 1240, y: 600, item: 'cocoa', grow: 2.4, max: 5, locked: true },
      { id: 'choc', kind: 'machine', x: 1240, y: 340, look: 'mixer', color: '#9a5530', fill: '#7b4a2e', in: { milk: 1, cocoa: 1 }, make: 'ice_c', time: 2.1, locked: true },
      { id: 'gate', kind: 'gate', x: 1280, y: 880, to: 'hout', locked: true },
    ],
    unlocks: [
      { id: 'vani', cost: 12, opens: ['vani'] },
      { id: 'c2', cost: 25, opens: ['c2'], after: ['vani'] },
      { id: 'shopA', cost: 22, spots: 1, at: [930, 790], icon: 'shop', after: ['vani'] },
      { id: 'shoes', cost: 45, speed: 0.25, at: [1100, 790], icon: 'shoes', after: ['c2'] },
      { id: 'bag1', cost: 35, capacity: 4, at: [540, 790], icon: 'bag', after: ['vani'] },
      { id: 'bush', cost: 45, opens: ['b1', 'b2'], after: ['c2'] },
      { id: 'aard', cost: 60, opens: ['aard'], after: ['bush'] },
      // cocoa trees and the chocolate machine together: cocoa beans can't be sold on their own
      { id: 'cocoa', cost: 150, opens: ['k1', 'k2', 'choc'], after: ['aard'],
        info: { title: 'Cacaobomen en chocolade-ijs', text: 'Pluk cacaobonen. De machine mixt melk en een cacaoboon tot een chocolade-ijsje. Verkoop het voor 11 munten!', recipe: 'choc' } },
      { id: 'shop', cost: 120, spots: 2, at: [930, 790], icon: 'shop', after: ['cocoa', 'shopA'] },
      { id: 'bag2', cost: 140, capacity: 5, at: [540, 790], icon: 'bag', after: ['bag1', 'shop'] },
      { id: 'gate', cost: 200, opens: ['gate'], after: ['shop'] },
    ],
  },

  hout: {
    ...BASE, id: 'hout', name: 'Houtwerkplaats', emoji: '🪵', card: '#8b5a2b',
    theme: { grass: '#7fc26a', patch: '#6db35a', path: '#d9c09a', awning: '#2a9d8f' },
    song: { bpm: 92, root: 220, mel: [0, null, 4, 2, 0, null, 7, null, 5, 4, 2, null, 4, 2, 0, null], bass: [0, 3, 4, 0] },
    paths: [[640, 560, 120, 300], [560, 640, 700, 80]],
    products: { log: { price: 2 }, plank: { price: 4 }, toy: { price: 9 }, chair: { price: 15 } },
    stations: [
      { id: 'shop', kind: 'counter', x: 700, y: 900, spots: 2 },
      BIN,
      { id: 'ft1', kind: 'forest', x: 260, y: 330, item: 'log', grow: 2.4, max: 4 },
      { id: 'ft2', kind: 'forest', x: 440, y: 290, item: 'log', grow: 2.4, max: 4 },
      { id: 'ft3', kind: 'forest', x: 260, y: 540, item: 'log', grow: 2.4, max: 4, locked: true },
      { id: 'ft4', kind: 'forest', x: 450, y: 500, item: 'log', grow: 2.4, max: 4, locked: true },
      { id: 'ft5', kind: 'forest', x: 130, y: 720, item: 'log', grow: 2.4, max: 4, locked: true },
      { id: 'saw', kind: 'machine', x: 760, y: 380, look: 'saw', color: '#90be6d', in: { log: 1 }, make: 'plank', time: 1.5, locked: true },
      { id: 'toy', kind: 'machine', x: 1020, y: 340, look: 'wheel', color: '#ef476f', in: { plank: 1 }, make: 'toy', time: 2, locked: true },
      { id: 'chair', kind: 'machine', x: 1220, y: 560, look: 'saw', color: '#b07a45', in: { plank: 2 }, make: 'chair', time: 2.6, locked: true },
    ],
    unlocks: [
      { id: 'saw', cost: 12, opens: ['saw'] },
      { id: 'ft3', cost: 25, opens: ['ft3'], after: ['saw'] },
      { id: 'shopA', cost: 22, spots: 1, at: [930, 790], icon: 'shop', after: ['saw'] },
      { id: 'shoes', cost: 45, speed: 0.25, at: [1100, 790], icon: 'shoes', after: ['ft3'] },
      { id: 'bag1', cost: 35, capacity: 4, at: [540, 790], icon: 'bag', after: ['saw'] },
      { id: 'toy', cost: 50, opens: ['toy'], after: ['ft3'] },
      { id: 'ft4', cost: 60, opens: ['ft4'], after: ['toy'] },
      { id: 'chair', cost: 90, opens: ['chair'], after: ['toy'] },
      { id: 'shop', cost: 110, spots: 2, at: [930, 790], icon: 'shop', after: ['chair', 'shopA'] },
      { id: 'ft5', cost: 80, opens: ['ft5'], after: ['chair'] },
      { id: 'bag2', cost: 140, capacity: 5, at: [540, 790], icon: 'bag', after: ['bag1', 'shop'] },
    ],
  },
};
export const ORDER = ['appel', 'melk', 'bakker', 'ijs', 'hout'];

// Dutch names, for the little explanation card at each new upgrade
export const NL = { apple: 'appel', slice: 'appelpartjes', wheat: 'graan', flour: 'meel', pie: 'appeltaart', milk: 'melk', cheese: 'kaas', yoghurt: 'yoghurt',
  bread: 'brood', croissant: 'croissant', strawberry: 'aardbei', cake: 'aardbeientaart', cocoa: 'cacaoboon', ice_v: 'vanille-ijsje', ice_s: 'aardbeienijsje',
  ice_c: 'chocolade-ijsje', log: 'boomstam', plank: 'plank', toy: 'speelgoed', chair: 'stoel' };
export const NO_ARTICLE = new Set(['flour', 'cheese', 'yoghurt', 'slice', 'toy', 'milk', 'wheat']);
export const MACHINE_NL = { slice: 'Appelsnijder', flour: 'Molen', pie: 'Taartenbakkerij', cheese: 'Kaasmakerij', yoghurt: 'Yoghurtmaker', bread: 'Broodoven',
  croissant: 'Croissantbakker', cake: 'Taartenmixer', ice_v: 'Vanille-ijsmachine', ice_s: 'Aardbeien-ijsmachine', ice_c: 'Chocolade-ijsmachine',
  plank: 'Zaagmachine', toy: 'Speelgoedmaker', chair: 'Stoelenmaker' };
export const VERB_NL = { chimney: 'bakt', mixer: 'mixt', wheel: 'maakt', blades: 'maalt', saw: 'zaagt' };
export const SOURCE_NL = {
  tree: ['Appelboom', 'Een boom vol appels. Loop ernaartoe om ze te plukken.'],
  cocoa: ['Cacaoboom', 'Aan deze boom groeien cacaobonen voor chocolade.'],
  bush: ['Aardbeienstruik', 'Hier groeien aardbeien. Loop ernaartoe om ze te plukken.'],
  forest: ['Dennenboom', 'Hak boomstammen. Daar zaag je planken van.'],
  cow: ['Koe', 'Een koe geeft melk. Loop ernaartoe om de flessen te pakken.'],
  field: ['Graanveld', 'Loop over het veld om graan te oogsten.'],
};
