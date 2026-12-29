// Anonymous usage count: how many devices open the app, and how many put it on their home screen.
// Only a random device code (no names, no profiles), the kind of device and whether it runs as an app.
import { base44 } from "@/api/base44Client";

const KEY = "gg-device", DAY = "gg-device-day", HOME = "gg-device-home";
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

function info() {
  const ua = navigator.userAgent || "";
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const small = Math.min(screen.width, screen.height) < 600;
  const touch = navigator.maxTouchPoints > 0;
  const app = !!(window.matchMedia?.("(display-mode: standalone)").matches || window.matchMedia?.("(display-mode: fullscreen)").matches || navigator.standalone);
  return { app, os: ios ? "ios" : android ? "android" : "anders", toestel: !touch ? "computer" : small ? "telefoon" : "tablet" };
}
function send(kind, did) {
  base44.entities.AppVisit.create({ did, kind, ...info() }).catch(() => {});
}
export function countUsage() {
  if (typeof window === "undefined" || window.__ebTest || window.__wsTest) return () => {};
  let did = get(KEY);
  if (!did) { did = (crypto.randomUUID?.() || String(Math.random()).slice(2)); set(KEY, did); }
  const today = new Date().toISOString().slice(0, 10);
  if (get(DAY) !== today) { set(DAY, today); send("dag", did); }
  if (info().app && !get(HOME)) { set(HOME, "1"); send("beginscherm", did); }
  const onInstall = () => send("installatie", did);
  window.addEventListener("appinstalled", onInstall);
  return () => window.removeEventListener("appinstalled", onInstall);
}
