import { createFileRoute, Link } from "@tanstack/react-router";
import { Mole } from "@/components/Brand";
import {
  TowerArt, CardsArt, FruitArt, DokuArt, TubesArt, PenguinArt, MinerArt, MarbleArt, BowArt, SledArt, TossArt, WallArt, HeadsArt, MotoArt, BallArt, PlayArt, PinballArt, BoomerArt, StapelArt, MergeArt, SnakeArt, BeeArt, SwitchArt, BlocksArt, TileArt, MemoryArt, CardsSolArt, DominoArt, LudoArt, DroneArt, GuessArt, ArenaArt, SweetsArt,
} from "@/components/GameArt";
import { useState } from "react";
import { Highscores, PlayerMenu, PlayerPicker, useFavorites, useMostPlayed, usePlayer, useScoreSink } from "@/components/Players";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Goeie Games" }, { name: "description", content: "WitteCross, SlangenPit, Pek-NonBinair, TedRizz, Mollenoorlog en nog veel meer spelletjes. Kies je speler en jaag op de highscores!" }, { property: "og:title", content: "Goeie Games" }, { property: "og:description", content: "WitteCross, SlangenPit, Pek-NonBinair, TedRizz, Mollenoorlog en nog veel meer spelletjes. Kies je speler en jaag op de highscores!" }, { property: "og:site_name", content: "Goeie Games" }] }),
  component: Hub,
});

const GAMES = [
  { to: "/stapeldorp", name: "Boer zoekt Taart", text: "Pluk appels, melk koeien en bak taarten. Stapel alles op je rug, verkoop het aan de dieren en bouw je eigen dorp!", bg: "from-[#a8e07a] to-[#2b8a3e]", Art: StapelArt },
  { to: "/snoepfeest", name: "Zoete Inval", text: "Wissel snoepjes en maak rijtjes van drie: drop, spekjes, winegums en meer. 20 levels, steeds een beetje moeilijker!", bg: "from-[#ffb3d6] to-[#ff7a59]", Art: SweetsArt },
  { to: "/slangenarena", name: "SlangenPit", text: "Eet lichtbolletjes en word de langste slang. Snij de andere slangen af en pak al hun bolletjes!", bg: "from-[#3b4f8f] to-[#121a33]", Art: ArenaArt },
  { to: "/bessenjacht", name: "Pek-NonBinair", text: "Een mini-non in de Matrix. Eet alle enen en nullen, ontwijk de drones en zap ze met een grote 1!", bg: "from-[#1b2a6b] to-[#04050d]", Art: DroneArt },
  { to: "/wieishet", name: "Wie ben ik", text: "Raad wie de computer is! Stel vragen als 'heeft je persoon een hoed?' en klap de kaartjes om.", bg: "from-[#ffe08a] to-[#e09a36]", Art: GuessArt },
  { to: "/fruitdrie", name: "Appeltje Eitje", text: "Tik het fruit naar het bakje. Drie dezelfde verdwijnen. Maak het bord leeg voor het bakje vol is!", bg: "from-[#5aa1e6] to-[#1f4a80]", Art: TileArt },
  { to: "/memory", name: "Memory", text: "Zoek de paren! Elk level een ander thema: dieren, bloemen, pizza en ijs, voertuigen en meer. Alleen of samen.", bg: "from-[#ffb3cc] to-[#d63f8c]", Art: MemoryArt },
  { to: "/pionnenrace", name: "Mens Erger Je Wel", text: "Gooi zes om te beginnen en race je pionnen rond. Spring op een ander en hij moet terug! Met 1 tot 4 kinderen.", bg: "from-[#ffe3a8] to-[#d99a2b]", Art: LudoArt },
  { to: "/domino", name: "Domino", text: "Leg de stenen met hetzelfde aantal stipjes tegen elkaar. Wie is het eerst door zijn stenen heen?", bg: "from-[#5cc08a] to-[#1d5c3d]", Art: DominoArt },
  { to: "/patience", name: "Patience", text: "Het bekende kaartspel. Leg alle kaarten op volgorde, van aas tot heer.", bg: "from-[#3fae6c] to-[#14572f]", Art: CardsSolArt },
  { to: "/blokkenval", name: "TedRizz", text: "Vallende blokken met rizz. Maak rijen vol, vier tegelijk is een W! 😏🔥", bg: "from-[#4d7cff] to-[#1b2350]", Art: BlocksArt },
  { to: "/verdubbel", name: "2 Halen 1 Betalen", text: "Schuif de tegels. Twee dezelfde getallen worden er één. Kom jij tot 2048?", bg: "from-[#ffe1a8] to-[#c98a3e]", Art: MergeArt },
  { to: "/slang", name: "Snakes", text: "De klassieker van de oude Nokia. Eet appels en word steeds langer, maar bijt niet in je eigen staart!", bg: "from-[#9bd977] to-[#2b7a3d]", Art: SnakeArt },
  { to: "/fladderbij", name: "Bijna Raak", text: "Tik om de bij te laten fladderen en vlieg tussen de bloemen door.", bg: "from-[#a8dcff] to-[#3c8ed6]", Art: BeeArt },
  { to: "/kleurstuiter", name: "ColourBounce", text: "Tik om te springen. Je mag alleen door je eigen kleur!", bg: "from-[#6a4fc2] to-[#21163f]", Art: SwitchArt },
  { to: "/boomerman", name: "BoomerMan", text: "Mopperopa met rollator legt bommen. Blaas kratten op, pak de telefoons en e-steps en vind de bingodeur!", bg: "from-[#7ccf4f] to-[#2f6b2f]", Art: BoomerArt },
  { to: "/torenval", name: "Torenval", text: "Draai de toren en laat de bal door de gaten zakken. Pas op voor rood!", bg: "from-[#6fc3ff] to-[#2f6fd0]", Art: TowerArt },
  { to: "/pinguinmep", name: "Pinguïnmeppen", text: "Vier spellen: klassiek, met een albatros, stuiteren op zeehonden of door een mijnenveld!", bg: "from-[#9ed8ff] to-[#1f6fb2]", Art: PenguinArt },
  { to: "/kleursorteer", name: "Glaasje Op", text: "Giet de kleuren over tot elk buisje één kleur heeft.", bg: "from-[#a68bff] to-[#5b3fd1]", Art: TubesArt },
  { to: "/fruitstapel", name: "Appels & Peren", text: "Twee dezelfde fruitjes worden groter. Van bes tot watermeloen!", bg: "from-[#ffd27a] to-[#e0782a]", Art: FruitArt },
  { to: "/dierdoku", name: "Beestenboel", text: "Sudoku met dieren. Elk dier één keer per rij, kolom en blok.", bg: "from-[#8ee6c4] to-[#13876a]", Art: DokuArt },
  { to: "/kleurkaart", name: "Trio", text: "Leg dezelfde kleur of hetzelfde teken. Wie het eerst geen kaarten meer heeft wint.", bg: "from-[#45c486] to-[#14724a]", Art: CardsArt },
  { to: "/muurwacht", name: "De Nachtwacht", text: "Boogschutters op drie muren houden de vijand tegen. Verdien munten en koop meer schutters en betere pijlen!", bg: "from-[#d9b98a] to-[#6b4a2b]", Art: WallArt },
  { to: "/goudhaak", name: "Goudgraai", text: "Laat de grijper zakken en graai goud en diamanten uit de diepe mijn. Koop dynamiet en een spierdrankje in de winkel!", bg: "from-[#f0b04a] to-[#8a5228]", Art: MinerArt },
  { to: "/knikkerkikker", name: "Bellenblaas", text: "Blaas zeepbellen in de rij. Drie of meer dezelfde? Plop! Voor ze de schelp in rollen.", bg: "from-[#3fb7e0] to-[#0b3d6b]", Art: MarbleArt },
  { to: "/boogschieter", name: "Robin Hoed", text: "Trek je boog naar achteren en schiet. Tegen de computer of met z'n tweeën.", bg: "from-[#9fdcff] to-[#1f6fb2]", Art: BowArt },
  { to: "/sleelijn", name: "Sleeridder", text: "Teken een baan met je vinger en kijk hoe de ridder op zijn slee naar beneden racet.", bg: "from-[#c2c9ff] to-[#3b4a8f]", Art: SledArt },
  { to: "/propgooien", name: "Kantoorkampioen", text: "Gooi het propje in de prullenbak. Pas op voor de wind van de ventilator!", bg: "from-[#f6d9a8] to-[#b07a45]", Art: TossArt },
  { to: "/koppenvoetbal", name: "KopBal", text: "Voetbal met grote hoofden: koppen, schoppen en power-ups. Tegen de computer of met z'n tweeën.", bg: "from-[#8fe08a] to-[#2b8a3e]", Art: HeadsArt },
  { to: "/speelhoek", name: "Speelhoek", text: "Voor de kleintjes: kleurplaten inkleuren, muziek maken op een xylofoon, tellen en een doolhof waarin je de bal laat rollen door je iPad te kantelen.", bg: "from-[#ffd6e0] to-[#ff8fa3]", Art: PlayArt },
  { to: "/rolbal", name: "RolBal", text: "Stuur een rollende bal door de baan: ontwijk blokken en gaten en pak edelstenen. Kies Neon, Dino-land of Regenboogland!", bg: "from-[#ff8fd0] to-[#3a0ca3]", Art: BallArt },
  { to: "/crossmotor", name: "WitteCross", text: "Een echte crossbaan: leun achterover om over banden, boomstammen en treden te komen. Maak salto's voor tijdbonus!", bg: "from-[#ffd08a] to-[#b5834c]", Art: MotoArt },
  { to: "/flipperkast", name: "Flipperkast", text: "Drie flipperkasten: ruimte, piraten en circus. Raak de bumpers en haal een record!", bg: "from-[#a68bff] to-[#2a1a5e]", Art: PinballArt },
  { to: "/mollenoorlog", name: "Mollenoorlog", text: "Mollen met wapens op een eiland. Tegen de computer of samen op één scherm.", bg: "from-[#8fd0ee] to-[#2f80c4]", Art: () => <Mole className="h-full w-full drop-shadow-lg" color="#e63946" /> },
];

function Hub() {
  useScoreSink();
  const { ready, active, list } = usePlayer();
  const [switching, setSwitching] = useState(false);
  const [scores, setScores] = useState(false);
  const [favs, toggleFav] = useFavorites(active?.pid);
  const most = useMostPlayed(5);
  const id = (g) => g.to.slice(1);
  const favList = favs.map((f) => GAMES.find((g) => id(g) === f)).filter(Boolean);
  const topList = most.map((m) => GAMES.find((g) => id(g) === m)).filter((g) => g && !favs.includes(id(g))).slice(0, 5);
  const shown = new Set([...favList, ...topList]);
  const rest = GAMES.filter((g) => !shown.has(g));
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
        <main>
        {favList.length > 0 && <Section title="❤️ Jouw favorieten" games={favList} favs={favs} onFav={toggleFav} />}
        {topList.length > 0 && <Section title="🔥 Meest gespeeld" games={topList} favs={favs} onFav={toggleFav} />}
        <Section title={favList.length || topList.length ? "🎮 Alle spellen" : null} games={rest} favs={favs} onFav={toggleFav} />
        </main>
      </div>
    </div>
  );
}

// A row of game cards with an optional heading (favourites, most played, all games).
function Section({ title, games, favs, onFav }) {
  return (
    <section className="mb-7">
      {title && <h2 className="mb-3 font-['Bungee',sans-serif] text-[clamp(20px,4.5vw,28px)] leading-none text-white [text-shadow:0_3px_0_rgba(0,0,0,.3)]">{title}</h2>}
      {/* two game cards side by side on phones */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {games.map((g) => <GameCard key={g.to} game={g} fav={favs.includes(g.to.slice(1))} onFav={() => onFav(g.to.slice(1))} />)}
      </div>
    </section>
  );
}

function GameCard({ game: { to, name, text, bg, Art, online }, fav, onFav }) {
  return (
    <div className="relative">
      <Link
        to={to}
        className={`group flex h-full flex-col overflow-hidden rounded-[22px] sm:rounded-[28px] bg-gradient-to-b ${bg} shadow-[0_10px_0_rgba(0,0,0,.25)] transition active:translate-y-[4px] active:shadow-[0_6px_0_rgba(0,0,0,.25)] focus-visible:outline focus-visible:outline-[4px] focus-visible:outline-[#ffbe0b]`}
      >
        <div className="flex h-[92px] items-center justify-center p-2 sm:h-[130px] sm:p-3 transition group-hover:scale-[1.04]"><Art /></div>
        <div className="flex-1 bg-black/15 px-3 pb-3 pt-2 sm:px-4 sm:pb-4">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h3 className="font-['Nunito',sans-serif] font-black text-[clamp(13px,3.9vw,23px)] leading-tight [overflow-wrap:anywhere] [text-shadow:0_2px_0_rgba(0,0,0,.2)]">{name}</h3>
            {online && <span className="rounded-full bg-white/25 px-2 py-0.5 text-xs font-black">ook online</span>}
          </div>
          <p className="mt-1 line-clamp-3 text-[12px] font-bold leading-snug text-white/90 sm:text-[14px]">{text}</p>
        </div>
      </Link>
      <button
        onClick={onFav}
        aria-label={fav ? `${name} geen favoriet meer` : `${name} als favoriet`}
        aria-pressed={fav}
        className={`absolute right-1.5 top-1.5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full text-[22px] leading-none transition active:scale-90 sm:right-2.5 sm:top-2.5 ${fav ? "bg-white/90 shadow-[0_3px_0_rgba(0,0,0,.2)]" : "bg-black/20 text-white/80 hover:bg-black/30"}`}
      >
        {fav ? "❤️" : "🤍"}
      </button>
    </div>
  );
}
