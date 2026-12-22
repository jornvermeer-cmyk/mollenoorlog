import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Gamepad2, Globe2, LogIn } from "lucide-react";
import { Mole, Sky, btnLight, btnRed, title } from "@/components/Brand";
import { useAuth } from "@/lib/AuthContext";
import { displayName } from "@/lib/player";

export const Route = createFileRoute("/mollenoorlog")({
  head: () => ({ meta: [{ title: "Mollenoorlog · Goeie Games" }, { name: "description", content: "Beurtspel met teams mollen, tien wapens en een eiland dat kapot gaat. Speel tegen de computer of online tegen je vrienden." }] }),
  component: HomePage,
});

const WEAPONS = ["Bazooka", "Granaat", "Clusterbom", "Zoekraket", "Jachtgeweer", "Knuppel", "Dynamiet", "Mijn", "Luchtaanval", "Teleport"];

function HomePage() {
  const { user, isLoadingAuth, navigateToLogin, logout } = useAuth();
  return (
    <Sky>
      <header className="flex items-center justify-end gap-3 text-sm font-extrabold text-white">
        <Link to="/" className="mr-auto inline-flex items-center gap-1 rounded-xl bg-white/20 px-3 py-2 hover:bg-white/30"><ArrowLeft className="h-4 w-4" />Alle spellen</Link>
        {!isLoadingAuth && (user ? (
          <>
            <span className="truncate">Ingelogd als {displayName(user)}</span>
            <button onClick={logout} className="rounded-xl bg-white/20 px-3 py-2 hover:bg-white/30">Uitloggen</button>
          </>
        ) : (
          <button onClick={navigateToLogin} className="inline-flex items-center gap-2 rounded-xl bg-white/20 px-3 py-2 hover:bg-white/30"><LogIn className="h-4 w-4" />Inloggen</button>
        ))}
      </header>

      <main className="grid flex-1 items-center gap-6 py-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)]">
        <div className="flex flex-col gap-5">
          <h1 className={`${title} text-[clamp(44px,10vw,84px)]`}>Mollen&shy;oorlog</h1>
          <p className="max-w-[34ch] text-lg font-bold text-white [text-shadow:0_1px_2px_rgba(0,0,0,.25)]">
            Twee legers mollen, één eiland. Mik, vuur en blaas de tegenpartij de zee in.
          </p>
          <div className="flex flex-col gap-3 sm:max-w-[420px]">
            <Link to="/online" className={btnRed}><Globe2 className="h-5 w-5" />Online spelen tegen vrienden</Link>
            <Link to="/lokaal" className={btnLight}><Gamepad2 className="h-5 w-5" />Tegen de computer of op één scherm</Link>
          </div>
          {!isLoadingAuth && !user && (
            <p className="text-sm font-bold text-white/95">
              Voor online spelen heb je een account nodig.{" "}
              <Link to="/register" className="underline underline-offset-2">Maak er gratis een aan</Link>.
            </p>
          )}
        </div>
        <div className="relative hidden h-full min-h-[260px] md:block" aria-hidden="true">
          <Mole className="absolute bottom-[18%] left-[8%] w-[46%] drop-shadow-xl" color="#e63946" />
          <Mole className="absolute bottom-[34%] right-[4%] w-[30%] -scale-x-100 drop-shadow-xl" color="#ffbe0b" />
        </div>
      </main>

      <footer className="relative flex flex-wrap gap-2 pb-2">
        {WEAPONS.map((w) => (
          <span key={w} className="rounded-full bg-[#10203a]/75 px-3 py-1 text-xs font-extrabold text-white">{w}</span>
        ))}
      </footer>
    </Sky>
  );
}
