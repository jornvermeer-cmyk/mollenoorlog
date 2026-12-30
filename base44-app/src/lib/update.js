// Keeps every device on the newest version. A home-screen app on an iPad can stay open for days and keeps
// running the version it started with (and its game files stay in the browser cache), so a new version would
// never show. This looks now and then whether a newer version is online; if so it reloads, but only on the
// main menu, never in the middle of a game.
const ENTRY = /\/assets\/index-[\w-]+\.js/;
let mine = null, pending = false, lastCheck = 0, hiddenAt = 0;

async function newest() {
  const r = await fetch(`/?_check=${Date.now()}`, { cache: "no-store", credentials: "same-origin" });
  if (!r.ok) return null;
  return (await r.text()).match(ENTRY)?.[0] || null;
}
function reloadFresh() {
  try {
    const last = Number(sessionStorage.getItem("gg-update") || 0);
    if (Date.now() - last < 60000) return; // never loop
    sessionStorage.setItem("gg-update", String(Date.now()));
  } catch { /* reload anyway */ }
  const u = new URL(location.href); u.searchParams.set("_v", String(Date.now()));
  location.replace(u.toString());
}
const onMenu = () => location.pathname === "/" && !document.querySelector("[role=dialog]");
async function check() {
  if (!mine || pending || Date.now() - lastCheck < 20000) return;
  lastCheck = Date.now();
  try {
    const n = await newest();
    if (n && n !== mine) { pending = true; if (onMenu()) reloadFresh(); }
  } catch { /* offline: try later */ }
}

export function keepUpToDate() {
  if (typeof window === "undefined" || window.__ebTest || window.__wsTest) return undefined;
  // after an update reload, tidy the address again
  const u = new URL(location.href);
  if (u.searchParams.has("_v")) { u.searchParams.delete("_v"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); }
  mine = document.documentElement.outerHTML.match(ENTRY)?.[0] || null;
  if (!mine) return undefined;
  const t0 = setTimeout(check, 4000);
  const every = setInterval(() => { if (!document.hidden) check(); }, 15 * 60000);
  const menuWatch = setInterval(() => { if (pending && onMenu()) reloadFresh(); }, 2000);
  const vis = () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (Date.now() - hiddenAt > 60000) { lastCheck = 0; check(); }
  };
  document.addEventListener("visibilitychange", vis);
  return () => { clearTimeout(t0); clearInterval(every); clearInterval(menuWatch); document.removeEventListener("visibilitychange", vis); };
}
