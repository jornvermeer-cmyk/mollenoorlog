// Restaurantje (route: restaurantje): play restaurant. Tap pictures of food and drinks on the menu to take an
// order for a table, send it to the order list, tick off what has been served, and let the table pay with
// play money or a play card. No winning or losing; everything stays on this device for the active player.
import { injectCss, store, tone, esc, dialog } from './common.js';

const MENU = [
  { id: 'eten', name: 'Eten', icon: '🍽️', color: '#ff7a59', items: [
    ['🍕', 'Pizza', 6], ['🍔', 'Hamburger', 5], ['🍝', 'Spaghetti', 6], ['🍟', 'Patat', 3], ['🌭', 'Hotdog', 4], ['🥞', 'Pannenkoek', 4],
    ['🍗', 'Kippenpoot', 5], ['🥗', 'Salade', 4], ['🍜', 'Soep', 3], ['🌮', 'Taco', 4], ['🍣', 'Sushi', 7], ['🥪', 'Tosti', 3],
  ] },
  { id: 'snack', name: 'Snacks', icon: '🍿', color: '#f2a516', items: [
    ['🍿', 'Popcorn', 2], ['🥨', 'Pretzel', 1], ['🧀', 'Kaas', 2], ['🥐', 'Croissant', 2], ['🍞', 'Broodje', 2], ['🥚', 'Eitje', 1],
    ['🍎', 'Appel', 1], ['🍌', 'Banaan', 1], ['🥕', 'Worteltjes', 1], ['🍇', 'Druiven', 1], ['🥒', 'Komkommer', 1], ['🍅', 'Tomaatjes', 1],
  ] },
  { id: 'toet', name: 'Toetjes', icon: '🍦', color: '#ff5f9e', items: [
    ['🍦', 'IJsje', 2], ['🍰', 'Taart', 3], ['🧁', 'Cupcake', 2], ['🍩', 'Donut', 2], ['🍪', 'Koekje', 1], ['🍫', 'Chocola', 1],
    ['🍓', 'Aardbeien', 2], ['🥧', 'Appeltaart', 3], ['🍮', 'Pudding', 2], ['🍉', 'Watermeloen', 2], ['🍭', 'Lolly', 1], ['🧇', 'Wafel', 2],
  ] },
  { id: 'drink', name: 'Drinken', icon: '🥤', color: '#3a86ff', items: [
    ['🥤', 'Limonade', 2], ['🧃', 'Sapje', 1], ['🥛', 'Melk', 1], ['🫖', 'Thee', 2], ['☕', 'Koffie', 2], ['🧋', 'Bubbelthee', 3],
    ['💧', 'Water', 1], ['🍹', 'Fruitcocktail', 3], ['🍋', 'Citroensap', 2], ['🥥', 'Kokosmelk', 2], ['🍊', 'Sinaasappelsap', 2], ['🍵', 'Groene thee', 2],
  ] },
];
const ITEM = {};
MENU.forEach((c) => c.items.forEach(([e, n, p]) => { ITEM[n] = { e, n, p, c: c.id }; }));
const TABLES = 8;
const MONEY = [[1, 'coin'], [2, 'coin'], [5, 'bill'], [10, 'bill'], [20, 'bill']];

const CSS = `
.rs{position:absolute;inset:0;display:flex;flex-direction:column;background:#fff4e2 repeating-linear-gradient(45deg,rgba(230,57,70,.05) 0 22px,transparent 22px 44px);font-family:Nunito,system-ui,sans-serif;color:#2b2140;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.rs *{box-sizing:border-box}
.rs button{font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.rs-main{flex:1;min-height:0;position:relative}
.rs-page{position:absolute;inset:0;display:flex;flex-direction:column}
.rs-scroll{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;padding:12px}
.rs-top{display:flex;align-items:center;gap:8px;padding:10px 12px 0;flex:none}
.rs-table{border:0;border-radius:18px;background:#2b2140;color:#fff;font-weight:900;font-size:18px;min-height:50px;padding:0 16px;box-shadow:0 4px 0 #000}
.rs-tabs{display:flex;gap:8px;overflow-x:auto;flex:1;padding:2px 2px 6px;touch-action:pan-x;scrollbar-width:none}
.rs-tabs::-webkit-scrollbar{display:none}
.rs-tabs button{flex:none;border:0;border-radius:999px;padding:0 14px;min-height:50px;background:#fff;color:#2b2140;font-weight:900;font-size:17px;box-shadow:0 4px 0 rgba(0,0,0,.14)}
.rs-tabs button.on{color:#fff}
.rs-tabs b{font-size:22px;margin-right:4px;vertical-align:-2px}
.rs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:12px}
.rs-dish{position:relative;border:0;border-radius:24px;background:#fff;padding:10px 6px 8px;display:flex;flex-direction:column;align-items:center;gap:2px;box-shadow:0 5px 0 rgba(0,0,0,.13);transition:transform .08s}
.rs-dish:active{transform:translateY(3px) scale(.97);box-shadow:0 2px 0 rgba(0,0,0,.13)}
.rs-dish .e{font-size:58px;line-height:1.1}
.rs-dish .n{font-weight:900;font-size:16px;text-align:center;line-height:1.1}
.rs-dish .p{font-weight:800;font-size:14px;color:#8a7a6a}
.rs-dish .q{position:absolute;top:6px;right:6px;min-width:30px;height:30px;border-radius:15px;background:#e63946;color:#fff;font-weight:900;font-size:17px;display:grid;place-items:center;padding:0 6px;box-shadow:0 2px 0 rgba(0,0,0,.25)}
.rs-bon{flex:none;margin:0 10px 8px;background:#fffdf7;border-radius:20px;box-shadow:0 4px 0 rgba(0,0,0,.15);display:flex;align-items:center;gap:8px;padding:6px 6px 6px 12px;min-height:64px}
.rs-bon .items{flex:1;min-width:0;display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;font-size:26px;align-items:center;touch-action:pan-x}
.rs-bon .items span{flex:none;position:relative;display:inline-block}
.rs-bon .items small{position:absolute;right:-4px;bottom:-4px;font-size:12px;font-weight:900;background:#2b2140;color:#fff;border-radius:8px;padding:0 4px}
.rs-bon .empty{font-size:16px;font-weight:800;color:#9a8a7a}
.rs-go{border:0;border-radius:16px;background:#2fb24a;color:#fff;font-weight:900;font-size:18px;min-height:52px;padding:0 14px;box-shadow:0 4px 0 #1d7a31;white-space:nowrap}
.rs-go:disabled{opacity:.4}
.rs-go.red{background:#e63946;box-shadow:0 4px 0 #9e1f2a}
.rs-go.blue{background:#3a86ff;box-shadow:0 4px 0 #1f56b0}
.rs-go.grey{background:#8a7f95;box-shadow:0 4px 0 #5a5066}
.rs-nav{flex:none;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px 10px calc(10px + env(safe-area-inset-bottom));background:#2b2140}
.rs-nav button{position:relative;border:0;border-radius:18px;background:#40335e;color:#fff;font-weight:900;font-size:16px;min-height:66px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;line-height:1.1}
.rs-nav button b{font-size:30px}
.rs-nav button.on{background:#ffd23f;color:#2b2140}
.rs-nav i{position:absolute;top:4px;right:10px;font-style:normal;min-width:24px;height:24px;border-radius:12px;background:#e63946;color:#fff;font-size:14px;display:grid;place-items:center;padding:0 5px}
.rs-h{font-weight:900;font-size:22px;margin:4px 2px 10px}
.rs-note{background:#fffdf7;border-radius:6px 6px 18px 18px;box-shadow:0 5px 0 rgba(0,0,0,.12);padding:12px 12px 10px;margin-bottom:16px;position:relative;background-image:repeating-linear-gradient(#fffdf7 0 33px,#d8e6f5 33px 35px);background-position:0 46px}
.rs-note:before{content:'';position:absolute;left:0;right:0;top:-8px;height:10px;background:radial-gradient(circle at 8px 0,transparent 7px,#fffdf7 8px) -8px 0/16px 10px repeat-x}
.rs-note.open{outline:4px dashed #2fb24a;outline-offset:-4px}
.rs-note .hd{display:flex;align-items:center;gap:8px;font-weight:900;font-size:20px;margin-bottom:4px;min-height:40px}
.rs-note .hd span{flex:1}
.rs-note .hd em{font-style:normal;font-size:14px;color:#8a7a6a;font-weight:800}
.rs-line{display:flex;align-items:center;gap:8px;min-height:35px;font-weight:800;font-size:18px}
.rs-line .e{font-size:28px;width:36px;text-align:center}
.rs-line .t{flex:1}
.rs-line.done .t{text-decoration:line-through;color:#9a8a7a}
.rs-line.done .e{opacity:.45}
.rs-tick{width:44px;height:44px;border-radius:14px;border:3px solid #2b2140;background:#fff;font-size:24px;display:grid;place-items:center;padding:0}
.rs-line.done .rs-tick{background:#2fb24a;border-color:#2fb24a;color:#fff}
.rs-pm{width:44px;height:44px;border-radius:14px;border:0;background:#efe4d2;font-weight:900;font-size:24px;color:#2b2140}
.rs-qty{min-width:28px;text-align:center;font-weight:900;font-size:20px}
.rs-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.rs-empty{text-align:center;font-weight:800;font-size:18px;color:#8a7a6a;padding:40px 10px}
.rs-empty b{display:block;font-size:64px;margin-bottom:8px}
.rs-bill{background:#fffdf7;border-radius:18px;box-shadow:0 5px 0 rgba(0,0,0,.12);padding:14px;max-width:560px;margin:0 auto 14px}
.rs-bill .ln{display:flex;gap:8px;font-weight:800;font-size:18px;padding:3px 0;align-items:center}
.rs-bill .ln .e{font-size:24px}
.rs-bill .ln .t{flex:1}
.rs-bill .tot{display:flex;justify-content:space-between;border-top:3px dashed #d8cbb8;margin-top:8px;padding-top:8px;font-weight:900;font-size:26px}
.rs-pay{max-width:560px;margin:0 auto}
.rs-ways{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.rs-way{border:0;border-radius:22px;background:#fff;min-height:110px;font-weight:900;font-size:20px;box-shadow:0 5px 0 rgba(0,0,0,.13);display:flex;flex-direction:column;align-items:center;justify-content:center}
.rs-way b{font-size:50px;line-height:1.1}
.rs-money{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:12px 0}
.rs-coin{width:76px;height:76px;border-radius:50%;border:0;font-weight:900;font-size:22px;color:#5a3d00;background:radial-gradient(circle at 35% 30%,#fff3b0,#f0c23a 55%,#c9952a);box-shadow:0 4px 0 #8a6416,inset 0 0 0 5px rgba(255,255,255,.35)}
.rs-coin.c2{background:radial-gradient(circle,#f5cf55 0 52%,#e9edf2 54% 100%);box-shadow:0 4px 0 #8f97a3,inset 0 0 0 3px rgba(0,0,0,.08)}
.rs-note2{width:118px;height:70px;border-radius:10px;border:0;font-weight:900;font-size:22px;color:#fff;box-shadow:0 4px 0 rgba(0,0,0,.25);position:relative;overflow:hidden}
.rs-note2:after{content:'';position:absolute;inset:6px;border:2px solid rgba(255,255,255,.55);border-radius:6px}
.rs-st{display:flex;justify-content:space-between;font-weight:900;font-size:20px;background:#fff;border-radius:16px;padding:10px 14px;margin:6px 0;box-shadow:0 3px 0 rgba(0,0,0,.1)}
.rs-st.ok{background:#d9f7df}
.rs-paid{display:flex;flex-wrap:wrap;gap:4px;min-height:34px;justify-content:center;font-size:14px}
.rs-paid span{background:#fff;border-radius:8px;padding:4px 8px;font-weight:900;box-shadow:0 2px 0 rgba(0,0,0,.1)}
.rs-term{margin:10px auto;width:220px;background:#2b2140;border-radius:24px;padding:14px;color:#fff;text-align:center;box-shadow:0 6px 0 #000}
.rs-term .scr{background:#bfe7c6;color:#123;border-radius:10px;padding:12px 6px;font-weight:900;font-size:22px;min-height:70px;display:grid;place-items:center}
.rs-term .card{margin:12px auto 2px;width:150px;height:92px;border-radius:12px;border:0;background:linear-gradient(135deg,#ff5f9e,#7b2ff7);color:#fff;font-weight:900;font-size:16px;text-align:left;padding:10px;position:relative;box-shadow:0 4px 0 rgba(0,0,0,.35)}
.rs-term .card:before{content:'';position:absolute;left:12px;top:36px;width:30px;height:22px;border-radius:5px;background:#f0c23a}
.rs-fly{position:absolute;z-index:20;font-size:44px;pointer-events:none}
.rs-pop{position:absolute;inset:0;z-index:25;display:grid;place-items:center;pointer-events:none}
.rs-pop div{max-width:86%;background:#fff;border-radius:28px;padding:20px 28px;text-align:center;font-weight:900;font-size:26px;box-shadow:0 8px 0 rgba(0,0,0,.2)}
.rs-pop b{display:block;font-size:72px}
.rs-tbls{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:12px 0}
.rs-tbls button{border:0;border-radius:18px;min-height:70px;font-weight:900;font-size:26px;background:#efe4d2;color:#2b2140}
.rs-tbls button.on{background:#2b2140;color:#fff}
@media (max-width:520px){.rs-grid{grid-template-columns:repeat(3,1fr);gap:8px}.rs-dish .e{font-size:46px}.rs-dish .n{font-size:14px}.rs-nav button{font-size:14px;min-height:60px}.rs-nav button b{font-size:26px}.rs-table{font-size:18px;padding:0 10px}.rs-table .tl{display:none}.rs-tabs button{padding:0 11px;font-size:15px}}
@media (prefers-reduced-motion:reduce){.rs-fly{display:none}}
`;

const euro = (n) => '€ ' + n;
const sum = (o) => o.items.reduce((s, [n, q]) => s + (ITEM[n]?.p || 0) * q, 0);
const count = (o) => o.items.reduce((s, [, q]) => s + q, 0);
const clock = (t) => { const d = new Date(t); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); };

export function mount(root) {
  const el = document.createElement('div');
  el.className = 'rs';
  root.appendChild(el);
  const KEY = 'rs-state';
  const st = Object.assign({ page: 'kaart', cat: 'eten', table: 1, bon: [], orders: [], no: 1, pay: null }, store.get(KEY, {}));
  st.pay = null;
  const save = () => store.set(KEY, { cat: st.cat, table: st.table, bon: st.bon, orders: st.orders, no: st.no, page: st.page === 'betalen' ? 'lijst' : st.page });
  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  // sounds
  const ding = () => { tone(1320, 0.5, 'sine', 0.14); later(() => tone(1760, 0.6, 'sine', 0.1), 120); };
  const blip = (i = 0) => tone(500 + i * 40, 0.07, 'triangle', 0.13);
  const kaching = () => { tone(1500, 0.08, 'square', 0.06); later(() => tone(2000, 0.25, 'triangle', 0.12), 90); later(() => tone(2600, 0.3, 'triangle', 0.08), 180); };
  const beep = () => tone(1800, 0.09, 'square', 0.07);

  el.innerHTML = `<div class="rs-main"></div><nav class="rs-nav">
    <button data-nav="kaart"><b>📖</b>Kaart</button>
    <button data-nav="lijst"><b>📝</b>Lijstjes</button>
    <button data-nav="betalen"><b>💶</b>Betalen</button></nav>`;
  injectCss(el, CSS);
  const main = el.querySelector('.rs-main'), nav = el.querySelector('.rs-nav');
  nav.onclick = (e) => { const b = e.target.closest('[data-nav]'); if (!b) return; blip(); st.page = b.dataset.nav; st.pay = null; render(); };

  function bonQty(n) { return st.bon.find((x) => x[0] === n)?.[1] || 0; }
  function addToBon(n) { const x = st.bon.find((y) => y[0] === n); if (x) x[1]++; else st.bon.push([n, 1]); save(); }
  function changeBon(n, d) { const x = st.bon.find((y) => y[0] === n); if (!x) return; x[1] += d; if (x[1] <= 0) st.bon = st.bon.filter((y) => y !== x); save(); }

  function render() {
    nav.querySelectorAll('[data-nav]').forEach((b) => {
      b.classList.toggle('on', b.dataset.nav === st.page);
      b.querySelector('i')?.remove();
      const n = b.dataset.nav === 'lijst' ? st.orders.filter((o) => o.items.some(([, , d]) => !d)).length + (st.bon.length ? 1 : 0) : b.dataset.nav === 'betalen' ? st.orders.length : 0;
      if (n) b.insertAdjacentHTML('beforeend', `<i>${n}</i>`);
    });
    if (st.page === 'kaart') kaart(); else if (st.page === 'lijst') lijst(); else betalen();
  }

  // ---------- the menu ----------
  function kaart() {
    const cat = MENU.find((c) => c.id === st.cat) || MENU[0];
    main.innerHTML = `<div class="rs-page">
      <div class="rs-top"><button class="rs-table" data-act="table">🪑 <span class="tl">Tafel </span>${st.table}</button>
        <div class="rs-tabs">${MENU.map((c) => `<button data-cat="${c.id}" class="${c.id === cat.id ? 'on' : ''}" style="${c.id === cat.id ? `background:${c.color}` : ''}"><b>${c.icon}</b>${c.name}</button>`).join('')}</div></div>
      <div class="rs-scroll"><div class="rs-grid">${cat.items.map(([e, n, p]) => { const q = bonQty(n); return `<button class="rs-dish" data-dish="${esc(n)}"><span class="e">${e}</span><span class="n">${esc(n)}</span><span class="p">${euro(p)}</span>${q ? `<span class="q">${q}</span>` : ''}</button>`; }).join('')}</div></div>
      <div class="rs-bon"><div class="items">${st.bon.length ? st.bon.map(([n, q]) => `<span>${ITEM[n].e}${q > 1 ? `<small>${q}</small>` : ''}</span>`).join('') : '<span class="empty">Tik op eten of drinken 👆</span>'}</div>
        <button class="rs-go" data-act="send" ${st.bon.length ? '' : 'disabled'}>✔ Op lijstje</button></div></div>`;
    main.onclick = (e) => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.cat) { blip(2); st.cat = t.dataset.cat; save(); kaart(); return; }
      if (t.dataset.dish) {
        const n = t.dataset.dish; addToBon(n); blip(Math.min(10, count({ items: st.bon })));
        const r = t.querySelector('.e').getBoundingClientRect(), to = main.querySelector('.rs-bon .items').getBoundingClientRect(), box = el.getBoundingClientRect();
        const f = document.createElement('div'); f.className = 'rs-fly'; f.textContent = ITEM[n].e; f.style.left = r.left - box.left + 'px'; f.style.top = r.top - box.top + 'px'; el.appendChild(f);
        const dx = to.left + Math.min(to.width - 40, st.bon.length * 34) - r.left, dy = to.top - r.top;
        const a = f.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${dx / 2}px,${dy / 2 - 60}px) scale(.9)`, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) scale(.45)`, opacity: 0.6 }], { duration: 450, easing: 'ease-in' });
        a.onfinish = () => f.remove();
        const sc = main.querySelector('.rs-scroll').scrollTop; kaart(); main.querySelector('.rs-scroll').scrollTop = sc;
        return;
      }
      if (t.dataset.act === 'table') { blip(); pickTable(); return; }
      if (t.dataset.act === 'send') send();
    };
  }
  function pickTable(then) {
    const ov = document.createElement('div'); ov.className = 'sd-ov';
    ov.innerHTML = `<div class="sd-card"><h2 style="color:#2b2140">Welke tafel?</h2><div class="rs-tbls">${Array.from({ length: TABLES }, (_, i) => `<button data-t="${i + 1}" class="${st.table === i + 1 ? 'on' : ''}">${i + 1}</button>`).join('')}</div></div>`;
    ov.onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { st.table = +b.dataset.t; blip(st.table); save(); ov.remove(); then ? then() : render(); } else if (e.target === ov) ov.remove(); };
    el.appendChild(ov);
  }
  function send() {
    if (!st.bon.length) return;
    st.orders.push({ no: st.no++, table: st.table, t: Date.now(), items: st.bon.map(([n, q]) => [n, q, false]) });
    st.bon = []; save(); ding();
    pop('🛎️', `Tafel ${st.table} staat op het lijstje!`);
    render();
  }
  function pop(icon, text, ms = 1300) {
    const p = document.createElement('div'); p.className = 'rs-pop'; p.innerHTML = `<div><b>${icon}</b>${esc(text)}</div>`; el.appendChild(p);
    p.firstChild.animate([{ transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.25 }, { transform: 'scale(1)', opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: ms });
    later(() => p.remove(), ms);
  }

  // ---------- the order lists ----------
  function lijst() {
    const open = st.bon.length ? `<div class="rs-note open"><div class="hd"><span>✏️ Nieuw · Tafel ${st.table}</span><em>nog niet klaar</em></div>
      ${st.bon.map(([n, q]) => `<div class="rs-line"><span class="e">${ITEM[n].e}</span><span class="t">${esc(n)}</span><button class="rs-pm" data-bm="${esc(n)}">−</button><span class="rs-qty">${q}</span><button class="rs-pm" data-bp="${esc(n)}">+</button></div>`).join('')}
      <div class="rs-acts"><button class="rs-go" data-act="send">✔ Op lijstje</button><button class="rs-go blue" data-act="more">📖 Meer erbij</button><button class="rs-go grey" data-act="clear">🗑️ Weg</button></div></div>` : '';
    const list = st.orders.slice().reverse().map((o) => {
      const all = o.items.every(([, , d]) => d);
      return `<div class="rs-note"><div class="hd"><span>${all ? '✅' : '🧾'} Tafel ${o.table}</span><em>nr. ${o.no} · ${clock(o.t)}</em></div>
        ${o.items.map(([n, q, d], i) => `<div class="rs-line ${d ? 'done' : ''}"><span class="e">${ITEM[n]?.e || '🍽️'}</span><span class="t">${q} × ${esc(n)}</span><button class="rs-tick" data-o="${o.no}" data-i="${i}" aria-label="Gebracht">${d ? '✓' : ''}</button></div>`).join('')}
        <div class="rs-acts"><button class="rs-go" data-pay="${o.no}">💶 Betalen · ${euro(sum(o))}</button><button class="rs-go grey" data-del="${o.no}">🗑️</button></div></div>`;
    }).join('');
    main.innerHTML = `<div class="rs-page"><div class="rs-scroll"><div class="rs-h">📝 Bestellingen</div>${open}${list || (open ? '' : '<div class="rs-empty"><b>📝</b>Nog geen bestellingen.<br>Ga naar de kaart en neem een bestelling op!</div>')}</div></div>`;
    main.onclick = (e) => {
      const t = e.target.closest('button'); if (!t) return;
      const sc = main.querySelector('.rs-scroll').scrollTop, again = () => { lijst(); main.querySelector('.rs-scroll').scrollTop = sc; render(); main.querySelector('.rs-scroll').scrollTop = sc; };
      if (t.dataset.bm) { changeBon(t.dataset.bm, -1); blip(); again(); return; }
      if (t.dataset.bp) { changeBon(t.dataset.bp, 1); blip(4); again(); return; }
      if (t.dataset.act === 'send') { send(); return; }
      if (t.dataset.act === 'more') { blip(); st.page = 'kaart'; render(); return; }
      if (t.dataset.act === 'clear') { dialog(el, { title: 'Bestelling weggooien?', buttons: [{ label: 'Ja, weg', onClick: () => { st.bon = []; save(); render(); } }, { label: 'Nee', alt: true }] }); return; }
      if (t.dataset.o) {
        const o = st.orders.find((x) => x.no === +t.dataset.o), it = o?.items[+t.dataset.i]; if (!it) return;
        it[2] = !it[2]; save(); it[2] ? tone(880, 0.1, 'triangle', 0.14) : blip();
        if (it[2] && o.items.every(([, , d]) => d)) { later(() => ding(), 150); pop('😋', `Alles is gebracht aan tafel ${o.table}!`); }
        again(); return;
      }
      if (t.dataset.pay) { blip(); st.page = 'betalen'; st.pay = { no: +t.dataset.pay, way: null, got: [] }; render(); return; }
      if (t.dataset.del) {
        const o = st.orders.find((x) => x.no === +t.dataset.del); if (!o) return;
        dialog(el, { title: `Bestelling van tafel ${o.table} weggooien?`, buttons: [{ label: 'Ja, weg', onClick: () => { st.orders = st.orders.filter((x) => x !== o); save(); render(); } }, { label: 'Nee', alt: true }] });
      }
    };
  }

  // ---------- paying ----------
  function betalen() {
    const o = st.pay && st.orders.find((x) => x.no === st.pay.no);
    if (!o) {
      st.pay = null;
      main.innerHTML = `<div class="rs-page"><div class="rs-scroll"><div class="rs-h">💶 Wie wil er betalen?</div>${st.orders.length ? `<div class="rs-ways">${st.orders.map((x) => `<button class="rs-way" data-pick="${x.no}"><b>🧾</b>Tafel ${x.table}<span style="font-size:16px;color:#8a7a6a">nr. ${x.no} · ${euro(sum(x))}</span></button>`).join('')}</div>` : '<div class="rs-empty"><b>💶</b>Er hoeft nog niemand te betalen.</div>'}</div></div>`;
      main.onclick = (e) => { const t = e.target.closest('[data-pick]'); if (t) { blip(); st.pay = { no: +t.dataset.pick, way: null, got: [] }; betalen(); } };
      return;
    }
    const total = sum(o), p = st.pay, got = p.got.reduce((s, v) => s + v, 0);
    const bill = `<div class="rs-bill"><div class="rs-h" style="margin:0 0 6px">🧾 Rekening tafel ${o.table}</div>
      ${o.items.map(([n, q]) => `<div class="ln"><span class="e">${ITEM[n]?.e || ''}</span><span class="t">${q} × ${esc(n)}</span><span>${euro((ITEM[n]?.p || 0) * q)}</span></div>`).join('')}
      <div class="tot"><span>Totaal</span><span>${euro(total)}</span></div></div>`;
    let body = '';
    if (!p.way) body = `<div class="rs-pay"><div class="rs-h" style="text-align:center">Hoe wil je betalen?</div><div class="rs-ways"><button class="rs-way" data-way="cash"><b>💶</b>Met geld</button><button class="rs-way" data-way="pin"><b>💳</b>Met de pas</button></div></div>`;
    else if (p.way === 'cash') {
      const left = total - got;
      body = `<div class="rs-pay"><div class="rs-paid">${p.got.length ? p.got.map((v) => `<span>${euro(v)}</span>`).join('') : '<span style="opacity:.6">Tik op het geld</span>'}</div>
        <div class="rs-money">${MONEY.map(([v, k]) => k === 'coin' ? `<button class="rs-coin ${v === 2 ? 'c2' : ''}" data-m="${v}">€${v}</button>` : `<button class="rs-note2" data-m="${v}" style="background:${{ 5: '#7a8f9e', 10: '#d9534f', 20: '#4f7fd9' }[v]}">€ ${v}</button>`).join('')}</div>
        <div class="rs-st"><span>Gegeven</span><span>${euro(got)}</span></div>
        ${left > 0 ? `<div class="rs-st"><span>Nog betalen</span><span>${euro(left)}</span></div>` : `<div class="rs-st ok"><span>Wisselgeld terug</span><span>${euro(-left)}</span></div>`}
        <div class="rs-acts" style="justify-content:center"><button class="rs-go" data-act="done" ${left > 0 ? 'disabled' : ''}>✔ Betaald</button><button class="rs-go grey" data-act="undo" ${p.got.length ? '' : 'disabled'}>↩️ Terug</button><button class="rs-go blue" data-act="back">Anders betalen</button></div></div>`;
    } else {
      body = `<div class="rs-pay"><div class="rs-term"><div class="scr" id="rs-scr">${p.busy ? 'Even wachten…' : `${euro(total)}<br><small style="font-size:14px">Houd de pas hier</small>`}</div>
        <button class="card" data-act="card" ${p.busy ? 'disabled' : ''}>Speelpas<br><br><br>Tik hier!</button></div>
        <div class="rs-acts" style="justify-content:center"><button class="rs-go blue" data-act="back">Anders betalen</button></div></div>`;
    }
    main.innerHTML = `<div class="rs-page"><div class="rs-scroll">${bill}${body}</div></div>`;
    main.onclick = (e) => {
      const t = e.target.closest('button'); if (!t || t.disabled) return;
      if (t.dataset.way) { blip(); p.way = t.dataset.way; p.got = []; betalen(); return; }
      if (t.dataset.m) { p.got.push(+t.dataset.m); tone(t.classList.contains('rs-coin') ? 1400 : 700, 0.08, 'triangle', 0.12); betalen(); return; }
      if (t.dataset.act === 'undo') { p.got.pop(); blip(); betalen(); return; }
      if (t.dataset.act === 'back') { blip(); p.way = null; p.got = []; betalen(); return; }
      if (t.dataset.act === 'card') {
        p.busy = true; beep(); betalen();
        later(() => beep(), 500); later(() => beep(), 1000);
        later(() => { p.busy = false; paid(o, 0); }, 1500);
        return;
      }
      if (t.dataset.act === 'done') paid(o, got - total);
    };
  }
  function paid(o, change) {
    kaching();
    st.orders = st.orders.filter((x) => x !== o); save();
    pop('🎉', change > 0 ? `Betaald! ${euro(change)} terug. Dank je wel!` : 'Betaald! Dank je wel!', 1800);
    st.pay = null;
    later(() => { if (st.page === 'betalen') render(); }, 300);
  }

  st.page = st.page === 'betalen' ? 'lijst' : st.page;
  render();
  if (typeof window !== 'undefined') window.__rs = st;
  return { destroy() { timers.forEach(clearTimeout); timers = []; el.remove(); } };
}
