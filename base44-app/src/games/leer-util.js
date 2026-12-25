// Leerhoek: small helpers shared by the question makers.
export const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// n answer buttons around the right number, all different and between lo and hi
export function options(right, n = 3, spread = 3, lo = 0, hi = 99999) {
  const s = new Set([right]);
  let tries = 0;
  while (s.size < n && tries++ < 200) { const v = right + r(-spread, spread); if (v >= lo && v <= hi) s.add(v); }
  for (let v = lo; s.size < n && v <= hi; v++) s.add(v);
  return shuffle([...s]);
}
// the right answer plus some wrong ones from a list (strings), shuffled
export function choices(right, pool, n = 3) {
  const wrong = shuffle(pool.filter((x) => x !== right)).slice(0, n - 1);
  return shuffle([right, ...wrong]);
}
export const THINGS = ['🍎', '🐟', '⭐', '🐞', '🍓', '🚗', '🎈', '🐤', '🌸', '🍪'];
export const NUMW = ['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien', 'twintig'];
// Dutch number formatting: 2,5 and € 3,50
export const nl = (x) => String(Math.round(x * 1000) / 1000).replace('.', ',');
export const euro = (c) => '€ ' + (c / 100).toFixed(2).replace('.', ',');
// a skill from a list of fixed items: each item is [key, makeQuestion]; wrong ones come back via focus
export function fromList(items, make) {
  return (focus) => {
    const it = (focus != null && items.find((x) => String(x[0]) === String(focus))) || pick(items);
    return { key: String(it[0]), ...make(it) };
  };
}
