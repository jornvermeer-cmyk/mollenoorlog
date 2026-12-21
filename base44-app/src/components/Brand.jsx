// Shared look for the non-game pages: sky, hills and a mole.
export function Mole({ className = "", color = "#e63946" }) {
  return (
    <svg viewBox="-14 -14 36 26" className={className} aria-hidden="true">
      <ellipse cx="-4" cy="7" rx="3.2" ry="1.8" fill="#e9b8a8" />
      <ellipse cx="4" cy="7" rx="3.2" ry="1.8" fill="#e9b8a8" />
      <ellipse cx="0" cy="1" rx="9" ry="8" fill="#5d4a43" />
      <ellipse cx="2" cy="3" rx="5" ry="4.6" fill="#8f7569" />
      <ellipse cx="7" cy="0" rx="5" ry="3.4" fill="#5d4a43" />
      <circle cx="11.5" cy="0.5" r="2.6" fill="#ff8fa3" />
      <circle cx="4.5" cy="-3" r="2.2" fill="#fff" />
      <circle cx="5.2" cy="-3" r="1.3" fill="#111" />
      <path d="M-8.9 -4.2 A8.6 8.6 0 0 1 7.2 -4.2 Z" fill={color} />
      <rect x="-10" y="-3.6" width="17" height="2.2" fill={color} />
      <rect x="7" y="-2" width="12" height="3" rx="1" fill="#2b2f3a" transform="rotate(-25 7 -1)" />
    </svg>
  );
}

export function Sky({ children }) {
  return (
    <div className="relative min-h-[100dvh] overflow-x-clip bg-[linear-gradient(180deg,#2f80c4_0%,#8fd0ee_55%,#ffe3a8_100%)] font-[Nunito,system-ui,sans-serif] text-[#10203a]">
      <div aria-hidden="true" className="pointer-events-none absolute right-[8%] top-[6%] h-40 w-40 rounded-full bg-[radial-gradient(circle,#fff8d6_0%,rgba(255,238,170,.85)_30%,rgba(255,238,170,0)_70%)]" />
      <svg aria-hidden="true" viewBox="0 0 1200 300" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-[38vh] w-full">
        <path d="M0 140 C150 60 300 70 420 120 S700 40 860 110 1100 60 1200 100 V300 H0Z" fill="#9cc3d6" />
        <path d="M0 210 C180 150 330 170 480 200 S760 140 920 190 1120 160 1200 180 V300 H0Z" fill="#79a98f" />
        <path d="M0 250 C200 225 420 260 620 240 S980 225 1200 245 V300 H0Z" fill="#9a6235" />
        <path d="M0 250 C200 225 420 260 620 240 S980 225 1200 245" stroke="#7ec848" strokeWidth="10" fill="none" />
        <rect y="286" width="1200" height="14" fill="#1d4e8c" />
      </svg>
      <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-[1100px] flex-col px-4 pb-[calc(24px+env(safe-area-inset-bottom))] pt-[calc(16px+env(safe-area-inset-top))] sm:px-6">
        {children}
      </div>
    </div>
  );
}

export const btn = "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl px-5 text-[17px] font-black transition active:translate-y-[2px] disabled:opacity-50 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#ffbe0b]";
export const btnRed = `${btn} bg-[#e63946] text-white shadow-[0_5px_0_#8d1b24] active:shadow-[0_2px_0_#8d1b24]`;
export const btnLight = `${btn} bg-white/90 text-[#10203a] shadow-[0_4px_0_rgba(16,32,58,.25)]`;
export const card = "rounded-3xl bg-white/90 p-5 shadow-[0_10px_30px_rgba(16,32,58,.18)] backdrop-blur";
export const title = "font-['Bungee',sans-serif] leading-[1.02] text-[#ffbe0b] [text-shadow:0_4px_0_#b5452a,0_8px_18px_rgba(0,0,0,.35)]";
