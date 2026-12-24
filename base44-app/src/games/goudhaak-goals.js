// Goudgraai: the goal of levels 1 to 100, worked out beforehand by the computer player in goudhaak-sim.js
// (computeGoal with 40 runs per level). Made again whenever the levels or the claw change:
//   node -e "import('./goudhaak-sim.js').then((m) => console.log(JSON.stringify(Array.from({ length: 100 }, (_, i) => m.computeGoal(i + 1, 40)))))"
export const GOALS = [210,340,290,260,260,220,260,270,260,250,310,390,350,440,290,390,390,500,350,340,420,370,330,400,450,390,340,320,350,410,350,350,390,370,490,560,450,530,550,500,480,480,350,450,470,500,530,540,480,390,480,450,390,470,500,510,580,530,540,640,460,620,750,550,520,580,580,470,610,600,620,600,540,610,540,400,580,490,380,430,560,380,630,460,410,390,570,450,580,390,530,430,420,530,370,580,430,520,450,540];
