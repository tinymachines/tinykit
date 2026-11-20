// The diagram readings' types (tinykit #16), compiled by TinyKit's typecheck: every reading imported by its .d.ts
// beside it (extensions/diagrams/read/<kind>.d.ts, cell.d.ts, starters.d.ts, words.d.ts) and used as a page would use
// it, so a .d.ts that breaks, or loses a name a page reads, fails `tsc -b`. Nothing runs this file. The check-site
// holds the other side: every name a .js exports is declared in its .d.ts.
import { readLevels, panels, si, type Levels, type Transition } from "../extensions/diagrams/read/levels.js";
import { readBloch, turn, turnOf, type Bloch, type Sim } from "../extensions/diagrams/read/bloch.js";
import { readBench, DIRS, type Bench } from "../extensions/diagrams/read/bench.js";
import { readOrbital, hydrogen, pairPsi, type Orbital, type HItem } from "../extensions/diagrams/read/orbital.js";
import { readSpacetime, fallTimes, fallPath, type Spacetime } from "../extensions/diagrams/read/spacetime.js";
import { simulate, angle, type Matrix } from "../extensions/diagrams/read/qubit.js";
import { langOf, problemText, words, DiagramCell, STARTERS } from "../extensions/diagrams/cell.js";
import WORDS from "../extensions/diagrams/words.js";

const lv: Levels = readLevels(STARTERS.levels[0].lines.join("\n"));
const beta: Transition | undefined = lv.transitions.find((t) => t.no_photon);
const tall: number = panels(lv)[0]?.height ?? 0;
const shown: string = si(beta?.energy_ev ?? 0, "eV");
const sim: Sim = simulate;
const bl: Bloch = readBloch("x\nstart 0\nh", sim);
const pole = turn([0, 0, 1], turnOf("h")?.axis ?? [1, 0, 0], Math.PI);
const be: Bench = readBench(STARTERS.bench[0].lines.join("\n"));
const east: [number, number] = DIRS.east;
const orb: Orbital = readOrbital("x\nhydrogen n=2 l=1 m=0");
const nodes: number = (orb.items[0] as HItem).radial_nodes + hydrogen(3, 1, 0).angular_nodes + pairPsi(1, 2, false, 0.2, 0.4);
const st: Spacetime = readSpacetime("x\nschwarzschild\nfall from 6");
const [toHorizon]: [number, number] = fallTimes(6);
const path: [number, number][] = fallPath(6);
const h: Matrix | undefined = undefined;
const said: string = problemText(langOf(null), "levels", { code: "up", data: { line: 4 } }) + words("es", "levels.title");
const kind: string = DiagramCell.kind;
export const used = [lv, beta, tall, shown, bl, pole, be, east, orb, nodes, st, toHorizon, path, h, said, kind, WORDS, angle("pi/2", 1)];
