import { createFileRoute, Link } from "@tanstack/react-router";
import { Mole } from "@/components/Brand";
import { animalSvg } from "@/games/animals";
import { useState } from "react";
import { Highscores, PlayerMenu, PlayerPicker, usePlayer, useScoreSink } from "@/components/Players";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Goeie Games" }, { name: "description", content: "Neonknal, Goudgraai, Bubbelbaai, Sleelijn, Mollenoorlog en nog veel meer spelletjes. Kies je speler en jaag op de highscores!" }, { property: "og:title", content: "Goeie Games" }, { property: "og:description", content: "Neonknal, Goudgraai, Bubbelbaai, Sleelijn, Mollenoorlog en nog veel meer spelletjes. Kies je speler en jaag op de highscores!" }, { property: "og:site_name", content: "Goeie Games" }] }),
  component: Hub,
});

function TowerArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect x="70" y="0" width="20" height="120" fill="#fff7d6" />
      {[22, 56, 90].map((y, i) => (
        <g key={y}>
          <path d={`M30 ${y} a50 16 0 0 0 100 0 v8 a50 16 0 0 1 -100 0z`} fill="#3a7bd5" />
          <ellipse cx="80" cy={y} rx="50" ry="16" fill="#8fd3ff" />
          <path d={i === 1 ? `M80 ${y} L130 ${y} A50 16 0 0 1 112 ${y + 12}Z` : `M80 ${y} L44 ${y + 11} A50 16 0 0 1 30 ${y}Z`} fill={i === 1 ? "#ff3b3b" : "#2f6fd0"} />
          <ellipse cx="80" cy={y} rx="11" ry="4" fill="#fff7d6" />
        </g>
      ))}
      <circle cx="80" cy="44" r="8" fill="#ffcc00" stroke="#d9a400" strokeWidth="2" />
    </svg>
  );
}
function CardsArt() {
  const card = (x, r, c, t) => (
    <g transform={`translate(${x} 60) rotate(${r})`}>
      <rect x="-22" y="-32" width="44" height="64" rx="7" fill={c} stroke="#fff" strokeWidth="4" />
      <ellipse rx="15" ry="22" fill="#fff" transform="rotate(-28)" />
      <text y="9" textAnchor="middle" fontFamily="Bungee,sans-serif" fontSize="24" fill={c}>{t}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      {card(52, -18, "#ef3b3b", "7")}{card(80, 0, "#ffc81f", "+2")}{card(108, 18, "#2f7cf6", "3")}
    </svg>
  );
}
function FruitArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect x="28" y="10" width="104" height="104" rx="8" fill="#fff6e6" stroke="#c98a4b" strokeWidth="4" />
      <circle cx="62" cy="80" r="28" fill="#3fae4a" /><path d="M50 55 q-6 25 0 50 M62 52 v56 M74 55 q6 25 0 50" stroke="#1b5a22" strokeWidth="3" fill="none" />
      <circle cx="108" cy="92" r="18" fill="#ff9a1f" />
      <circle cx="106" cy="62" r="12" fill="#ff3d3d" />
      <circle cx="84" cy="40" r="7" fill="#4b4fd6" /><circle cx="68" cy="22" r="6" fill="#e3203a" />
    </svg>
  );
}
function DokuArt() {
  const cells = [0, null, 3, null, 5, 0, 5, 0, null];
  return (
    <div className="grid h-full w-[min(100%,120px)] grid-cols-3 gap-1 rounded-xl bg-[#17324d] p-1">
      {cells.map((a, i) => (
        <div key={i} className="aspect-square rounded-md bg-[#fffdf6] p-[2px]" dangerouslySetInnerHTML={{ __html: a == null ? "" : animalSvg(a) }} />
      ))}
    </div>
  );
}
function TubesArt() {
  const tubes = [["#ff4d4d", "#2f8cff", "#ffe23d", "#ff4d4d"], ["#2f8cff", "#ffe23d", "#3ccf4e", "#2f8cff"], ["#3ccf4e", "#3ccf4e"]];
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      {tubes.map((t, i) => (
        <g key={i} transform={`translate(${40 + i * 40} 14)`}>
          {t.map((c, k) => <rect key={k} x="-12" y={78 - k * 20} width="24" height="20" fill={c} />)}
          <path d="M-14 0 V86 a14 14 0 0 0 28 0 V0" fill="none" stroke="#fff" strokeWidth="4" />
        </g>
      ))}
    </svg>
  );
}

function PenguinArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect x="0" y="96" width="160" height="24" fill="#fff" />
      <path d="M16 96 a22 26 0 0 1 44 0z" fill="#f4f8fb" stroke="#c9d8e4" strokeWidth="2" />
      <circle cx="38" cy="58" r="15" fill="#f4f8fb" stroke="#c9d8e4" strokeWidth="2" /><circle cx="46" cy="56" r="2.5" fill="#111" /><circle cx="52" cy="61" r="3" fill="#111" />
      <path d="M24 52 a14 11 0 0 1 28 0z" fill="#e63946" /><rect x="23" y="50" width="30" height="4" fill="#fff" /><circle cx="38" cy="40" r="4" fill="#fff" />
      <ellipse cx="38" cy="74" rx="15" ry="4" fill="#e63946" />
      <g transform="rotate(-25 44 74)"><rect x="44" y="72" width="40" height="4" fill="#d9a35b" /><rect x="78" y="74" width="12" height="9" fill="#20242e" /><rect x="78" y="77" width="12" height="2" fill="#fff" /></g>
      <g transform="translate(112 40) rotate(-30)">
        <ellipse rx="14" ry="18" fill="#1f2533" /><ellipse cy="4" rx="9" ry="12" fill="#fff" />
        <circle cx="-4" cy="-8" r="2" fill="#111" /><circle cx="4" cy="-8" r="2" fill="#111" /><path d="M-3 -4 h6 l-3 4z" fill="#ff9a1f" />
        <path d="M-11 -10 a11 8 0 0 1 22 0z" fill="#2f7cf6" /><rect x="-1.2" y="-18" width="2.4" height="8" fill="#ffd23f" />
      </g>
      <path d="M70 70 q14 -20 30 -24" stroke="#123a63" strokeWidth="2" strokeDasharray="3 4" fill="none" />
    </svg>
  );
}

function MinerArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect y="30" width="160" height="90" fill="#8a5228" /><rect y="28" width="160" height="4" fill="#7ec848" />
      <rect x="66" y="16" width="28" height="10" fill="#6b4a2b" /><circle cx="80" cy="12" r="8" fill="#5d4a43" /><path d="M72 9 a8 6 0 0 1 16 0z" fill="#ffbe0b" />
      <path d="M80 26 L104 78" stroke="#2b1a0e" strokeWidth="2" /><path d="M104 78 q-6 4 -4 9 M104 78 q6 3 6 9" stroke="#4b5563" strokeWidth="3" fill="none" />
      <path d="M30 70 l10 -8 l12 4 l2 12 l-12 6 l-12 -4z" fill="#ffd23f" stroke="#c98a00" strokeWidth="2" />
      <path d="M118 96 l6 -6 l8 2 l2 8 l-8 4z" fill="#ffd23f" stroke="#c98a00" strokeWidth="2" />
      <path d="M50 100 l8 -6 l10 3 l-2 9 l-12 2z" fill="#8d8a85" /><path d="M130 52 l5 -5 l5 5 l-5 8z" fill="#7ff3ff" stroke="#fff" />
    </svg>
  );
}
function MarbleArt() {
  const cols = ["#ff4d4d", "#ffd23f", "#3ccf4e", "#2f8cff", "#ff4d4d", "#ff4d4d", "#2f8cff", "#ffd23f", "#3ccf4e"];
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <path d="M20 20 C140 0 160 100 80 104 C20 106 30 50 80 52" stroke="#f0dca0" strokeWidth="16" fill="none" strokeLinecap="round" />
      {cols.map((c, i) => { const t = i / 9; const x = 20 + 120 * t + Math.sin(t * 3) * 10; const y = 18 + t * 30 + Math.sin(t * 6) * 4; return <circle key={i} cx={x} cy={y} r="7" fill={c} stroke="#ffffff88" strokeWidth="1.5" />; })}
      <g stroke="#d9468f" strokeWidth="5" strokeLinecap="round" fill="none"><path d="M68 80 q-8 8 -4 16" /><path d="M76 84 q-2 10 2 14" /><path d="M86 84 q4 9 0 14" /><path d="M93 80 q8 7 5 15" /></g>
      <ellipse cx="80" cy="70" rx="17" ry="16" fill="#ee5fa6" /><circle cx="73" cy="66" r="5" fill="#fff" /><circle cx="87" cy="66" r="5" fill="#fff" /><circle cx="73" cy="65" r="2.5" fill="#111" /><circle cx="87" cy="65" r="2.5" fill="#111" /><circle cx="80" cy="54" r="5" fill="#2f8cff" />
    </svg>
  );
}
function BowArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <path d="M0 120 L0 92 Q30 70 50 92 T110 90 T160 84 L160 120z" fill="#7ec848" />
      <g stroke="#10203a" strokeWidth="2.5" strokeLinecap="round"><path d="M30 82 l-4 8 M30 82 l4 8" /><path d="M130 78 l-4 8 M130 78 l4 8" /></g>
      <rect x="25" y="66" width="10" height="16" rx="3" fill="#e63946" /><circle cx="30" cy="60" r="6" fill="#ffd9b3" /><path d="M23 57 h14 l-7 -9z" fill="#e63946" />
      <rect x="125" y="62" width="10" height="16" rx="3" fill="#2f7cf6" /><circle cx="130" cy="56" r="6" fill="#ffd9b3" /><path d="M123 53 h14 l-7 -9z" fill="#2f7cf6" />
      <path d="M40 62 a10 10 0 0 1 0 16" stroke="#8a5a2b" strokeWidth="3" fill="none" />
      <path d="M50 58 Q80 20 112 52" stroke="#10203a" strokeWidth="2" strokeDasharray="3 5" fill="none" /><path d="M106 46 l8 8 M110 50 l6 -2" stroke="#6b3a14" strokeWidth="2.5" />
    </svg>
  );
}
function SledArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect width="160" height="120" fill="#fdfcf7" rx="12" />
      <path d="M10 30 C50 40 60 90 100 86 S140 70 156 96" stroke="#1d2340" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M100 86 Q120 84 130 76" stroke="#e63946" strokeWidth="4" fill="none" strokeLinecap="round" />
      <g transform="translate(58 66) rotate(40)"><rect x="-12" y="4" width="22" height="4" fill="#c98a4b" /><ellipse cx="-3" cy="-4" rx="6" ry="7" fill="#2f7cf6" /><circle cx="-2" cy="-15" r="5" fill="#ffd9b3" /><path d="M-8 -17 a6 6 0 0 1 12 0z" fill="#e63946" /></g>
      <path d="M118 30 l14 -14" stroke="#1d2340" strokeWidth="4" strokeLinecap="round" /><path d="M114 34 l4 -4 l6 6 l-4 4z" fill="#ffc81f" />
    </svg>
  );
}
function TossArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <path d="M58 56 h44 l-6 46 h-32z" fill="#5b8def" /><ellipse cx="80" cy="56" rx="22" ry="6" fill="#2c4f9e" />
      <path d="M30 100 Q60 0 82 46" stroke="#3b2a1a" strokeWidth="2" strokeDasharray="3 5" fill="none" />
      <circle cx="58" cy="22" r="10" fill="#fff" stroke="#b9c2cf" strokeWidth="2" /><path d="M52 20 l6 4 l4 -6" stroke="#b9c2cf" strokeWidth="1.5" fill="none" />
      <g transform="translate(130 60)"><rect x="-2" y="0" width="4" height="40" fill="#4a5568" /><ellipse rx="9" ry="20" fill="none" stroke="#4a5568" strokeWidth="3" /><ellipse rx="5" ry="12" fill="#9fd3ff" /></g>
      <path d="M118 50 h-16 M118 62 h-20 M118 74 h-14" stroke="#1f6fb2" strokeWidth="2" opacity=".5" />
    </svg>
  );
}

function WallArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect y="100" width="160" height="20" fill="#9a6235" /><rect y="98" width="160" height="3" fill="#7ec848" />
      <rect x="10" y="40" width="22" height="58" fill="#a8a29a" /><rect x="32" y="58" width="22" height="40" fill="#a8a29a" /><rect x="54" y="74" width="22" height="24" fill="#a8a29a" />
      <g stroke="#1d2340" strokeWidth="2.5" strokeLinecap="round">
        <path d="M21 40 v-10 M21 40 l-3 0 M21 30 a2 2 0 0 0 0 0" /><circle cx="21" cy="26" r="3.5" fill="#1d2340" />
        <path d="M43 58 v-10" /><circle cx="43" cy="44" r="3.5" fill="#1d2340" />
        <path d="M65 74 v-10" /><circle cx="65" cy="60" r="3.5" fill="#1d2340" />
      </g>
      <g stroke="#3a3a3a" strokeWidth="2.5" strokeLinecap="round">
        <path d="M110 98 l3 -8 l3 8 M113 90 v-9" /><circle cx="113" cy="77" r="3.5" fill="#3a3a3a" />
        <path d="M130 98 l3 -8 l3 8 M133 90 v-9" /><circle cx="133" cy="77" r="3.5" fill="#3a3a3a" />
        <path d="M148 98 l3 -12 l3 12 M151 86 v-13" stroke="#8b2d2d" strokeWidth="3.5" /><circle cx="151" cy="67" r="5" fill="#8b2d2d" />
      </g>
      <path d="M28 30 Q60 20 104 74" stroke="#5a3a1a" strokeWidth="1.5" strokeDasharray="3 4" fill="none" />
    </svg>
  );
}

function HeadsArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect y="94" width="160" height="26" fill="#3fa34d" /><path d="M0 94 h160" stroke="#fff" strokeWidth="2" />
      <path d="M4 94 V40 h16" stroke="#fff" strokeWidth="3" fill="none" /><path d="M156 94 V40 h-16" stroke="#fff" strokeWidth="3" fill="none" />
      <circle cx="52" cy="66" r="18" fill="#ffd9b3" /><path d="M34 62 a18 18 0 0 1 36 0z" fill="#ff8a00" /><circle cx="60" cy="66" r="2.5" fill="#10203a" />
      <path d="M44 90 h16 l2 6 h-20z" fill="#ff8a00" />
      <circle cx="112" cy="66" r="18" fill="#c68b59" /><path d="M94 62 a18 18 0 0 1 36 0z" fill="#ffd400" /><rect x="94" y="56" width="36" height="5" fill="#2f9e44" /><circle cx="104" cy="66" r="2.5" fill="#10203a" />
      <path d="M100 90 h16 l2 6 h-20z" fill="#2f9e44" />
      <circle cx="82" cy="30" r="9" fill="#fff" stroke="#10203a" strokeWidth="2" /><path d="M78 26 l4 3 l4 -3 l-1 5 h-6z" fill="#10203a" />
    </svg>
  );
}
function MotoArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <path d="M0 120 V96 H60 L112 66 V120z" fill="#b5834c" /><path d="M0 96 H60 L112 66" stroke="#4cae4f" strokeWidth="4" fill="none" />
      <g transform="translate(96 40) rotate(-22)">
        <circle cx="-26" cy="12" r="11" fill="none" stroke="#1d2340" strokeWidth="5" /><circle cx="24" cy="12" r="11" fill="none" stroke="#1d2340" strokeWidth="5" />
        <path d="M-26 12 L-6 0 H14 L24 12" stroke="#e63946" strokeWidth="5" fill="none" strokeLinejoin="round" /><path d="M-8 -2 h18 l-4 -6 h-12z" fill="#e63946" />
        <path d="M-2 -6 L4 -24 L14 -10" stroke="#2f7cf6" strokeWidth="5" fill="none" strokeLinecap="round" />
        <circle cx="6" cy="-30" r="8" fill="#ffd400" /><rect x="8" y="-32" width="7" height="4" rx="2" fill="#10203a" />
      </g>
      <path d="M128 20 l6 -10 l6 10z" fill="#2fb24a" /><path d="M128 20 v30" stroke="#555" strokeWidth="2" />
    </svg>
  );
}
function PinballArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect x="38" y="4" width="84" height="116" rx="38" fill="#2a1a5e" stroke="#7fd8ff" strokeWidth="4" />
      <circle cx="64" cy="38" r="10" fill="#ff8a3d" /><circle cx="96" cy="38" r="10" fill="#4cc9f0" /><circle cx="80" cy="60" r="10" fill="#b5179e" />
      <path d="M50 92 L66 104" stroke="#fff" strokeWidth="7" strokeLinecap="round" /><path d="M110 92 L94 104" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      <circle cx="84" cy="84" r="6" fill="#dfe6ee" stroke="#8090a0" strokeWidth="1.5" />
      <path d="M58 22 h44" stroke="#ffd400" strokeWidth="3" strokeDasharray="4 6" />
    </svg>
  );
}

function NeonArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect width="160" height="120" fill="#0d0f1a" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={8 + i * 40} y="8" width="24" height="24" rx="3" fill="#2a3044" stroke="#3cf0ff" strokeWidth="2" />)}
      <rect x="88" y="48" width="24" height="24" fill="#3b2a52" stroke="#ff3fd2" strokeWidth="2" /><path d="M92 52 L108 68 M108 52 L92 68" stroke="#ff3fd2" strokeWidth="3" />
      <rect x="40" y="88" width="80" height="12" fill="#ffae5a" opacity="0.9" /><rect x="74" y="54" width="12" height="46" fill="#ffae5a" opacity="0.9" /><circle cx="80" cy="94" r="10" fill="#fff6d0" />
      <g transform="translate(40 60)"><circle r="11" fill="#5b21b6" /><circle cy="1" r="7" fill="#f2c29b" /><circle cx="-2.5" r="1.3" fill="#111" /><circle cx="2.5" r="1.3" fill="#111" /><rect x="-10" y="9" width="20" height="14" rx="5" fill="#6d28d9" /><rect x="12" y="2" width="6" height="10" rx="1.5" fill="#111522" /><rect x="13" y="3" width="4" height="7" fill="#ff3fd2" /></g>
      <g transform="translate(134 60)"><circle r="9" fill="#20253a" stroke="#ff2f6d" strokeWidth="2" /><circle r="3.5" fill="#ff2f6d" /></g>
    </svg>
  );
}

function StapelArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect width="160" height="120" fill="#8ed16f" />
      <ellipse cx="40" cy="96" rx="40" ry="14" fill="#7fc463" /><ellipse cx="130" cy="30" rx="36" ry="12" fill="#7fc463" />
      <ellipse cx="118" cy="88" rx="22" ry="6" fill="rgba(30,50,20,.18)" />
      <rect x="114" y="62" width="8" height="26" rx="3" fill="#8b5a2b" />
      <circle cx="104" cy="56" r="15" fill="#2f9a46" /><circle cx="132" cy="56" r="15" fill="#2f9a46" /><circle cx="118" cy="44" r="18" fill="#3fb257" />
      {[[106, 54], [126, 46], [132, 60], [114, 62]].map(([x, y]) => <circle key={x + "-" + y} cx={x} cy={y} r="4.5" fill="#e63946" />)}
      <ellipse cx="62" cy="104" rx="14" ry="5" fill="rgba(30,50,20,.18)" />
      <rect x="55" y="88" width="6" height="15" rx="3" fill="#3a6ea5" /><rect x="63" y="88" width="6" height="15" rx="3" fill="#3a6ea5" />
      <rect x="52" y="72" width="20" height="20" rx="8" fill="#ffd166" /><rect x="55" y="82" width="14" height="10" rx="4" fill="#3a6ea5" />
      <circle cx="62" cy="62" r="12" fill="#ffd3b0" /><path d="M49 59 A13 13 0 0 1 75 59 Z" fill="#e63946" /><ellipse cx="70" cy="58" rx="7" ry="2.5" fill="#c1121f" />
      <circle cx="58" cy="63" r="1.6" fill="#2b2d42" /><circle cx="66" cy="63" r="1.6" fill="#2b2d42" /><path d="M58 67 Q62 70 66 67" stroke="#7a3b2e" strokeWidth="1.4" fill="none" />
      {[0, 1, 2, 3, 4].map((i) => <g key={i}><circle cx={46 - i * 0.8} cy={62 - i * 11} r="6" fill="#e63946" /><circle cx={44 - i * 0.8} cy={60 - i * 11} r="1.6" fill="#ff8a8a" /></g>)}
      <rect x="10" y="20" width="36" height="16" rx="8" fill="#fff" /><circle cx="20" cy="28" r="5" fill="#ffd23f" /><rect x="28" y="25" width="12" height="6" rx="3" fill="#7a4b00" />
    </svg>
  );
}

function MergeArt() {
  const t = [[2, "#fff4e0", "#7a5230"], [4, "#ffe5b4", "#7a5230"], [8, "#ffbe76", "#fff"], [16, "#ff9f43", "#fff"], [32, "#ff7a59", "#fff"], [64, "#ff5252", "#fff"], [128, "#ffd23f", "#fff"], [256, "#f7c600", "#fff"], [2048, "#6a4c93", "#fff"]];
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect x="38" y="8" width="104" height="104" rx="12" fill="#b08a5a" />
      {t.map(([v, bg, fg], i) => <g key={i} transform={`translate(${44 + (i % 3) * 32} ${14 + Math.floor(i / 3) * 32})`}><rect width="28" height="28" rx="6" fill={bg} /><text x="14" y="19" textAnchor="middle" fontSize={v > 999 ? 9 : v > 99 ? 11 : 14} fontWeight="900" fill={fg}>{v}</text></g>)}
    </svg>
  );
}

function SnakeArt() {
  const pts = [[30, 90], [44, 90], [58, 90], [72, 90], [86, 90], [86, 76], [86, 62], [100, 62], [114, 62], [114, 48]];
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={8 - i * 0.2} fill={i % 2 ? "#3a86ff" : "#4d96ff"} />)}
      <circle cx="114" cy="40" r="9" fill="#4d96ff" /><circle cx="110" cy="37" r="3" fill="#fff" /><circle cx="118" cy="37" r="3" fill="#fff" /><circle cx="110" cy="36" r="1.4" fill="#1b2140" /><circle cx="118" cy="36" r="1.4" fill="#1b2140" />
      <circle cx="108" cy="16" r="7" fill="#e63946" /><circle cx="116" cy="16" r="7" fill="#e63946" /><path d="M112 10 l2 -6" stroke="#6b4226" strokeWidth="2" />
    </svg>
  );
}

function BeeArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect x="112" y="0" width="18" height="38" fill="#4cb85a" /><rect x="112" y="80" width="18" height="40" fill="#4cb85a" />
      <circle cx="121" cy="38" r="12" fill="#ff8fab" /><circle cx="121" cy="38" r="5" fill="#ffd23f" /><circle cx="121" cy="80" r="12" fill="#ff8fab" /><circle cx="121" cy="80" r="5" fill="#ffd23f" />
      <ellipse cx="58" cy="50" rx="12" ry="7" fill="#e6f4ff" transform="rotate(-30 58 50)" /><ellipse cx="70" cy="48" rx="10" ry="6" fill="#e6f4ff" transform="rotate(25 70 48)" />
      <ellipse cx="64" cy="64" rx="20" ry="15" fill="#ffcf33" /><rect x="52" y="50" width="5" height="28" fill="#2b2d42" /><rect x="62" y="49" width="5" height="30" fill="#2b2d42" />
      <circle cx="76" cy="60" r="5" fill="#fff" /><circle cx="77.5" cy="60" r="2.5" fill="#1b2140" />
      <path d="M20 96 q14 -30 30 -20" stroke="#fff" strokeWidth="2" strokeDasharray="3 4" fill="none" />
    </svg>
  );
}

function SwitchArt() {
  const c = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4"];
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      {c.map((col, i) => { const a0 = (i * Math.PI) / 2, a1 = a0 + Math.PI / 2 - 0.06; return <path key={i} d={`M${80 + Math.cos(a0) * 40} ${52 + Math.sin(a0) * 40} A40 40 0 0 1 ${80 + Math.cos(a1) * 40} ${52 + Math.sin(a1) * 40}`} stroke={col} strokeWidth="9" fill="none" />; })}
      <path d="M80 40 l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1z" fill="#fff" />
      <circle cx="80" cy="106" r="8" fill="#ffca3a" />
    </svg>
  );
}

function BlocksArt() {
  const cells = [[0, 3, "#ff5d73"], [1, 3, "#ff5d73"], [1, 2, "#ff5d73"], [2, 2, "#ff5d73"], [2, 3, "#ffd23f"], [3, 3, "#ffd23f"], [3, 2, "#ffd23f"], [4, 2, "#ffd23f"], [4, 3, "#5ccf6a"], [5, 3, "#5ccf6a"], [5, 2, "#5ccf6a"], [5, 1, "#5ccf6a"], [2, 0, "#b15cff"], [3, 0, "#b15cff"], [4, 0, "#b15cff"], [3, -1, "#b15cff"]];
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      {cells.map(([x, y, c], i) => <g key={i} transform={`translate(${32 + x * 16} ${56 + y * 16})`}><rect width="15" height="15" rx="4" fill={c} /><ellipse cx="5" cy="4.5" rx="2.6" ry="1.5" fill="#fff" opacity=".45" /></g>)}
    </svg>
  );
}

function TileArt() {
  const t = [[30, 20, "🍎"], [62, 20, "🍐"], [94, 20, "🥕"], [46, 44, "🍇"], [78, 44, "🍌"], [62, 68, "🍓"]];
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      {t.map(([x, y, e], i) => <g key={i}><rect x={x} y={y} width="30" height="30" rx="6" fill="#c9c3b0" /><rect x={x} y={y - 3} width="30" height="30" rx="6" fill="#fffdf6" /><text x={x + 15} y={y + 19} textAnchor="middle" fontSize="18">{e}</text></g>)}
      <rect x="20" y="100" width="120" height="16" rx="6" fill="#1f4a80" />
    </svg>
  );
}

function MemoryArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      {[0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${18 + i * 32} ${i % 2 ? 22 : 30}) rotate(${(i - 1.5) * 6})`}><rect width="28" height="28" rx="6" fill={i % 3 ? "#e63971" : "#fff"} /><text x="14" y="19" textAnchor="middle" fontSize="16">{["🐶", "", "", "🐶"][i] || "🍓"}</text></g>)}
      {[0, 1, 2, 3].map((i) => <rect key={i} x={18 + i * 32} y="72" width="28" height="28" rx="6" fill="#e63971" opacity=".85" />)}
    </svg>
  );
}

function CardsSolArt() {
  const c = [["A", "♠", "#1b2140"], ["K", "♥", "#d62839"], ["7", "♦", "#d62839"], ["3", "♣", "#1b2140"]];
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      {c.map(([r, s, col], i) => <g key={i} transform={`translate(${22 + i * 30} ${14 + i * 14})`}><rect width="40" height="56" rx="5" fill="#fff" stroke="#ccc" /><text x="5" y="15" fontSize="13" fontWeight="900" fill={col}>{r}</text><text x="20" y="44" textAnchor="middle" fontSize="22" fill={col}>{s}</text></g>)}
    </svg>
  );
}

function DominoArt() {
  const d = (x, y, a, b, v) => <g transform={`translate(${x} ${y}) ${v ? "" : ""}`}><rect width={v ? 22 : 44} height={v ? 44 : 22} rx="4" fill="#fffdf7" stroke="#b9ad94" />{[a, b].map((n, k) => [...Array(n)].map((_, j) => <circle key={k + "" + j} cx={(v ? 11 : 11 + k * 22) + ((j % 2) * 8 - 4)} cy={(v ? 11 + k * 22 : 11) + (Math.floor(j / 2) * 7 - 4)} r="2.4" fill="#1b2140" />))}</g>;
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      {d(14, 50, 1, 3)}{d(60, 50, 3, 4)}{d(106, 39, 4, 4, true)}{d(60, 82, 2, 2, false)}
    </svg>
  );
}

function LudoArt() {
  const cols = ["#e63946", "#ffbe0b", "#2a9d4b", "#3a86ff"];
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect x="30" y="4" width="100" height="100" rx="10" fill="#fff7e6" />
      {cols.map((c, i) => <rect key={i} x={i % 3 ? 100 : 34} y={i < 2 ? 8 : 70} width="26" height="26" rx="6" fill={c} opacity=".35" />)}
      {[...Array(9)].map((_, i) => <circle key={i} cx={48 + i * 8} cy="54" r="3.2" fill="#fff" stroke="#b08a5a" />)}
      {cols.map((c, i) => <path key={i} d={`M${60 + i * 12} 112 q6 -24 12 0z`} fill={c} />)}
      <rect x="118" y="80" width="30" height="30" rx="7" fill="#fff" stroke="#ddd" /><circle cx="126" cy="88" r="3" fill="#1b2140" /><circle cx="133" cy="95" r="3" fill="#1b2140" /><circle cx="140" cy="102" r="3" fill="#1b2140" />
    </svg>
  );
}

function DroneArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect x="8" y="8" width="144" height="104" rx="14" fill="#04050d" />
      <g fill="none" stroke="#2d6bff" strokeWidth="3" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 4px #2d6bff)" }}>
        <rect x="16" y="16" width="128" height="88" rx="10" />
        <path d="M40 38 H72 M88 38 H120 M40 82 H120 M80 52 V68" />
      </g>
      {[30, 44, 58, 72, 86, 100].map((x) => <rect key={x} x={x - 2} y="58" width="4" height="4" fill="#ffd8b0" />)}
      <circle cx="122" cy="60" r="6" fill="#ffb3ef" />
      <path d="M26 60 L40 52 A16 16 0 1 0 40 68 Z" fill="#56f5a0" transform="rotate(180 33 60)" />
      <g transform="translate(116 28)">
        <path d="M-10 -7 L10 7 M10 -7 L-10 7" stroke="#8a93b8" strokeWidth="2.5" />
        <rect x="-8" y="-6" width="16" height="12" rx="5" fill="#ff3b5c" />
        <circle cx="0" cy="0" r="3.5" fill="#0a0d1c" /><circle cx="-1" cy="0" r="1.5" fill="#fff" />
      </g>
    </svg>
  );
}

function GuessArt() {
  const c = ["#f5c84c", "#8a5a2b", "#2b2118", "#d9582b"];
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      {c.map((h, i) => <g key={i} transform={`translate(${14 + i * 35} ${i % 2 ? 26 : 16})`}><rect width="30" height="40" rx="5" fill="#fff" /><circle cx="15" cy="18" r="9" fill="#f1c27d" /><path d={`M6 16 Q6 6 15 6 Q24 6 24 16 Q20 11 15 11 Q10 11 6 16Z`} fill={h} /><circle cx="12" cy="18" r="1.3" fill="#1b2140" /><circle cx="18" cy="18" r="1.3" fill="#1b2140" /></g>)}
      <text x="80" y="104" textAnchor="middle" fontSize="30" fontWeight="900" fill="#fff">?</text>
    </svg>
  );
}

function ArenaArt() {
  const s = (pts, a, b) => pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill={i % 2 ? b : a} />);
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <circle cx="80" cy="60" r="56" fill="#1b2a52" stroke="#ff4d6d" strokeWidth="3" />
      {[[50, 40], [110, 70], [70, 90], [95, 30], [40, 75], [120, 45]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" fill={["#ffd23f", "#4cc9f0", "#ff8fab"][i % 3]} />)}
      {s([[40, 60], [48, 56], [56, 53], [64, 52], [72, 54], [80, 58]], "#ff595e", "#ffca3a")}
      {s([[120, 90], [112, 86], [104, 80], [98, 72], [94, 64]], "#8ac926", "#1982c4")}
      <circle cx="82" cy="57" r="2" fill="#fff" />
    </svg>
  );
}

function RollArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      {[[6, 30, 22, "#6c8ebf"], [30, 50, 18, "#e38b6f"], [118, 36, 20, "#8fb9a8"], [136, 56, 20, "#b08ad9"]].map(([x, y, w, c], i) => <rect key={i} x={x} y={y} width={w} height="70" fill={c} />)}
      <path d="M72 46 L88 46 L130 120 L30 120Z" fill="#ffb3c6" /><path d="M72 46 L76 46 L40 120 L30 120Z M84 46 L88 46 L130 120 L120 120Z" fill="#ff6b6b" />
      <rect x="74" y="62" width="12" height="4" fill="#2b3a67" /><circle cx="80" cy="96" r="12" fill="#ff7aa8" /><ellipse cx="80" cy="96" rx="12" ry="3" fill="none" stroke="#fff" strokeWidth="2" opacity=".6" />
    </svg>
  );
}

function SweetsArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect x="14" y="10" width="132" height="100" rx="16" fill="#fff" opacity=".55" />
      <rect x="26" y="24" width="30" height="24" rx="10" fill="#e8202a" /><ellipse cx="35" cy="31" rx="7" ry="3" fill="#fff" opacity=".6" />
      <g transform="translate(80 36)"><rect x="-10" y="-15" width="20" height="30" rx="9" fill="#fff4f8" /><path d="M-10 -6 L10 -14 L10 -9 L-10 -1Z M-10 6 L10 -2 L10 3 L-10 11Z" fill="#ff7eb6" /></g>
      <path d="M108 30 A18 18 0 0 0 136 30" stroke="#ffd23f" strokeWidth="9" fill="none" strokeLinecap="round" />
      <rect x="24" y="62" width="34" height="22" rx="5" fill="#5ad15a" />
      <rect x="70" y="60" width="22" height="22" rx="4" fill="#2b232b" transform="rotate(45 81 71)" />
      <g transform="translate(122 74)"><circle r="17" fill="#d48c32" /><path d="M-11 -11 L11 11 M-11 0 L0 11 M0 -11 L11 0 M11 -11 L-11 11 M0 -11 L-11 0 M11 0 L0 11" stroke="#8c4b14" strokeWidth="2" opacity=".6" /></g>
      <g transform="translate(80 98) rotate(-12)"><rect x="-34" y="-6" width="68" height="12" rx="6" fill="#ff5fa2" /><path d="M-26 -6 L-20 6 M-12 -6 L-6 6 M2 -6 L8 6 M16 -6 L22 6" stroke="#fff" strokeWidth="4" /></g>
    </svg>
  );
}

const GAMES = [
  { to: "/stapeldorp", name: "Stapeldorp", text: "Pluk appels, melk koeien en bak taarten. Stapel alles op je rug, verkoop het aan de dieren en bouw je eigen dorp!", bg: "from-[#a8e07a] to-[#2b8a3e]", Art: StapelArt },
  { to: "/snoepfeest", name: "Snoepfeest", text: "Wissel snoepjes en maak rijtjes van drie: drop, spekjes, winegums en meer. 20 levels, steeds een beetje moeilijker!", bg: "from-[#ffb3d6] to-[#ff7a59]", Art: SweetsArt },
  { to: "/stadsrol", name: "Stadsrol", text: "Je bal rolt over een baan hoog boven de stad. Schuif naar links en rechts, spring over gaten en pak de munten!", bg: "from-[#9fd8ff] to-[#3d7fd0]", Art: RollArt },
  { to: "/slangenarena", name: "Slangenarena", text: "Eet lichtbolletjes en word de langste slang. Snij de andere slangen af en pak al hun bolletjes!", bg: "from-[#3b4f8f] to-[#121a33]", Art: ArenaArt },
  { to: "/bessenjacht", name: "Dronejacht", text: "Arcade-doolhof in neon. Eet alle stipjes en ontwijk de vier drones. Pak een energiekern en zap ze terug naar hun dock!", bg: "from-[#1b2a6b] to-[#04050d]", Art: DroneArt },
  { to: "/wieishet", name: "Wie ben ik", text: "Raad wie de computer is! Stel vragen als 'heeft je persoon een hoed?' en klap de kaartjes om.", bg: "from-[#ffe08a] to-[#e09a36]", Art: GuessArt },
  { to: "/fruitdrie", name: "Fruitdrie", text: "Tik het fruit naar het bakje. Drie dezelfde verdwijnen. Maak het bord leeg voor het bakje vol is!", bg: "from-[#5aa1e6] to-[#1f4a80]", Art: TileArt },
  { to: "/memory", name: "Memory", text: "Zoek de paren! Elk level een ander thema: dieren, bloemen, pizza en ijs, voertuigen en meer. Alleen of samen.", bg: "from-[#ffb3cc] to-[#d63f8c]", Art: MemoryArt },
  { to: "/pionnenrace", name: "Pionnenrace", text: "Gooi zes om te beginnen en race je pionnen rond. Spring op een ander en hij moet terug! Met 1 tot 4 kinderen.", bg: "from-[#ffe3a8] to-[#d99a2b]", Art: LudoArt },
  { to: "/domino", name: "Domino", text: "Leg de stenen met hetzelfde aantal stipjes tegen elkaar. Wie is het eerst door zijn stenen heen?", bg: "from-[#5cc08a] to-[#1d5c3d]", Art: DominoArt },
  { to: "/patience", name: "Patience", text: "Het bekende kaartspel. Leg alle kaarten op volgorde, van aas tot heer.", bg: "from-[#3fae6c] to-[#14572f]", Art: CardsSolArt },
  { to: "/blokkenval", name: "Blokkenval", text: "Vallende blokken van vier vierkantjes. Draai en schuif ze tot een rij helemaal vol is!", bg: "from-[#4d7cff] to-[#1b2350]", Art: BlocksArt },
  { to: "/verdubbel", name: "Verdubbel", text: "Schuif de tegels. Twee dezelfde getallen worden er één. Kom jij tot 2048?", bg: "from-[#ffe1a8] to-[#c98a3e]", Art: MergeArt },
  { to: "/slang", name: "Slang", text: "De klassieke slang. Eet appels en word steeds langer, maar bijt niet in je eigen staart!", bg: "from-[#9bd977] to-[#2b7a3d]", Art: SnakeArt },
  { to: "/fladderbij", name: "Fladderbij", text: "Tik om de bij te laten fladderen en vlieg tussen de bloemen door.", bg: "from-[#a8dcff] to-[#3c8ed6]", Art: BeeArt },
  { to: "/kleurstuiter", name: "Kleurstuiter", text: "Tik om te springen. Je mag alleen door je eigen kleur!", bg: "from-[#6a4fc2] to-[#21163f]", Art: SwitchArt },
  { to: "/neonknal", name: "Neonknal", text: "Leg bommen in de neonstad, laat ze knallen met je telefoon en vind de geheime metropoort!", bg: "from-[#ff3fd2] to-[#3b1a7a]", Art: NeonArt },
  { to: "/torenval", name: "Torenval", text: "Draai de toren en laat de bal door de gaten zakken. Pas op voor rood!", bg: "from-[#6fc3ff] to-[#2f6fd0]", Art: TowerArt },
  { to: "/pinguinmep", name: "Pinguïnmeppen", text: "Vier spellen: klassiek, met een albatros, stuiteren op zeehonden of door een mijnenveld!", bg: "from-[#9ed8ff] to-[#1f6fb2]", Art: PenguinArt },
  { to: "/kleursorteer", name: "Kleursorteer", text: "Giet de kleuren over tot elk buisje één kleur heeft.", bg: "from-[#a68bff] to-[#5b3fd1]", Art: TubesArt },
  { to: "/fruitstapel", name: "Fruitstapel", text: "Twee dezelfde fruitjes worden groter. Van bes tot watermeloen!", bg: "from-[#ffd27a] to-[#e0782a]", Art: FruitArt },
  { to: "/dierdoku", name: "Dierdoku", text: "Sudoku met dieren. Elk dier één keer per rij, kolom en blok.", bg: "from-[#8ee6c4] to-[#13876a]", Art: DokuArt },
  { to: "/kleurkaart", name: "Kleurkaart", text: "Leg dezelfde kleur of hetzelfde teken. Wie het eerst geen kaarten meer heeft wint.", bg: "from-[#45c486] to-[#14724a]", Art: CardsArt },
  { to: "/muurwacht", name: "Muurwacht", text: "Boogschutters op drie muren houden de vijand tegen. Verdien munten en koop meer schutters en betere pijlen!", bg: "from-[#d9b98a] to-[#6b4a2b]", Art: WallArt },
  { to: "/goudhaak", name: "Goudgraai", text: "Laat de grijper zakken en graai goud en diamanten uit de diepe mijn. Koop dynamiet en een spierdrankje in de winkel!", bg: "from-[#f0b04a] to-[#8a5228]", Art: MinerArt },
  { to: "/knikkerkikker", name: "Bubbelbaai", text: "Help de octopus: schiet bubbels in de rij. Drie dezelfde knappen, voor ze de schelp in rollen!", bg: "from-[#3fb7e0] to-[#0b3d6b]", Art: MarbleArt },
  { to: "/boogschieter", name: "Boogschieter", text: "Trek je boog naar achteren en schiet. Tegen de computer of met z'n tweeën.", bg: "from-[#9fdcff] to-[#1f6fb2]", Art: BowArt },
  { to: "/sleelijn", name: "Sleelijn", text: "Teken een baan met je vinger en kijk hoe het sleetje naar beneden racet.", bg: "from-[#c2c9ff] to-[#3b4a8f]", Art: SledArt },
  { to: "/propgooien", name: "Propgooien", text: "Gooi het propje in de prullenbak. Pas op voor de wind van de ventilator!", bg: "from-[#f6d9a8] to-[#b07a45]", Art: TossArt },
  { to: "/koppenvoetbal", name: "Koppenvoetbal", text: "Voetbal met grote hoofden: koppen, schoppen en power-ups. Tegen de computer of met z'n tweeën.", bg: "from-[#8fe08a] to-[#2b8a3e]", Art: HeadsArt },
  { to: "/crossmotor", name: "Crossmotor", text: "Rij over schansen, ravijnen en wipwaps. Maak flips voor tijdbonus, maar land niet op je helm!", bg: "from-[#ffd08a] to-[#b5834c]", Art: MotoArt },
  { to: "/flipperkast", name: "Flipperkast", text: "Drie flipperkasten: ruimte, piraten en circus. Raak de bumpers en haal een record!", bg: "from-[#a68bff] to-[#2a1a5e]", Art: PinballArt },
  { to: "/mollenoorlog", name: "Mollenoorlog", text: "Mollen met wapens op een eiland. Tegen de computer of samen op één scherm.", bg: "from-[#8fd0ee] to-[#2f80c4]", Art: () => <Mole className="h-full w-full drop-shadow-lg" color="#e63946" /> },
];

function Hub() {
  useScoreSink();
  const { ready, active, list } = usePlayer();
  const [switching, setSwitching] = useState(false);
  const [scores, setScores] = useState(false);
  return (
    <div className="min-h-[100dvh] bg-[radial-gradient(120%_60%_at_50%_0%,#2b3570_0%,#141a33_60%)] font-[Nunito,system-ui,sans-serif] text-white">
      {ready && (!active || switching) && <PlayerPicker list={list} onClose={active ? () => setSwitching(false) : null} />}
      {scores && <Highscores list={list} onClose={() => setScores(false)} />}
      <div className="mx-auto w-full max-w-[1100px] px-4 pb-[calc(28px+env(safe-area-inset-bottom))] pt-[calc(22px+env(safe-area-inset-top))] sm:px-6">
        {active && (
          <div className="mb-2 flex justify-end">
            <PlayerMenu active={active} onSwitch={() => setSwitching(true)} onScores={() => setScores(true)} />
          </div>
        )}
        <header className="mb-6 text-center">
          <h1 className="font-['Bungee',sans-serif] text-[clamp(40px,9vw,72px)] leading-none text-[#ffbe0b] [text-shadow:0_4px_0_#b5452a,0_8px_18px_rgba(0,0,0,.35)]">Speeldoos</h1>
          <p className="mt-2 text-lg font-bold text-white/80">{active ? `Hoi ${active.name}! Kies een spelletje` : "Kies een spelletje"}</p>
        </header>
        <main className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map(({ to, name, text, bg, Art, online }) => (
            <Link
              key={to}
              to={to}
              className={`group flex flex-col overflow-hidden rounded-[28px] bg-gradient-to-b ${bg} shadow-[0_10px_0_rgba(0,0,0,.25)] transition active:translate-y-[4px] active:shadow-[0_6px_0_rgba(0,0,0,.25)] focus-visible:outline focus-visible:outline-[4px] focus-visible:outline-[#ffbe0b]`}
            >
              <div className="flex h-[150px] items-center justify-center p-3 transition group-hover:scale-[1.04]"><Art /></div>
              <div className="bg-black/15 px-5 pb-5 pt-3">
                <div className="flex items-center gap-2">
                  <h2 className="font-['Bungee',sans-serif] text-[24px] leading-tight [text-shadow:0_2px_0_rgba(0,0,0,.2)]">{name}</h2>
                  {online && <span className="rounded-full bg-white/25 px-2 py-0.5 text-xs font-black">ook online</span>}
                </div>
                <p className="mt-1 text-[15px] font-bold leading-snug text-white/90">{text}</p>
              </div>
            </Link>
          ))}
        </main>
      </div>
    </div>
  );
}
