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
import { words as say, sayer } from "../extensions/diagrams/say.js";
import { DG_CSS, BASE_CSS } from "../extensions/diagrams/styles.js";
import { holdPictures, expected, type Pictures, type PicturesAhead } from "../extensions/diagrams/pictures-hold.js";
import { picturesOf, colours, draw, sha256 } from "../extensions/diagrams/pictures.js";
import { SCENES, MOVED, scenesOf, drawn } from "../extensions/diagrams/scene/all.js";
import { levelsScenes, photon, fitLabel } from "../extensions/diagrams/scene/levels.js";
import { spacetimeScene, spacetimeSays } from "../extensions/diagrams/scene/spacetime.js";
import { benchScene, benchLabel, pc } from "../extensions/diagrams/scene/bench.js";
import { blochScene, blochLabel, arc, VIEW } from "../extensions/diagrams/scene/bloch.js";
import { orbitalScenes, sliceScene, pairScene, radialScene, says, nameOf, span, PX } from "../extensions/diagrams/scene/orbital.js";
// the vector layer (tinykit #17)
import { toSVG, toNodes, toPoints, measure, place, textBox, pixels, png, paint, type Scene } from "../extensions/vector/scene.js";
import { normal, differ } from "../extensions/vector/same.js";
import METRICS from "../extensions/vector/metrics.js";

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
const scene: Scene = { w: 10, h: 10, label: "x", items: [{ line: [0, 0, 10, 10], class: "a" }, { text: ["a", { t: "2", shift: "sup" }], x: 1, y: 9, face: "mono", size: 12 }, { g: [{ circle: [5, 5, 1] }], at: [1, 1], turn: 30 }] };
const svgText: string = toSVG(scene, { css: DG_CSS, theme: { ink: "#000" } }) + normal(toSVG(scene)) + (differ("<svg></svg>", "<svg></svg>")?.was ?? "");
const wide: number = measure("486.3 nm", { face: "mono", size: 12 }).width + textBox({ text: "a", x: 0, y: 0 }).w + toPoints(scene).length;
const spot: number = place([{ at: [[0, 0]], w: 1, h: 1 }])[0].index;
const pics: Pictures | null = null, ahead: PicturesAhead = { changes: [] };
export const moved = [levelsScenes(lv).length, photon, fitLabel, spacetimeScene(st, sayer("en")).w, spacetimeSays(st, sayer("en")), benchScene(be, sayer("en"))?.w, benchLabel(be, sayer("en")), pc(0.5), blochScene(bl, 0, 1, VIEW, blochLabel(bl, 0, sayer("en"))).h, arc([0, 0, 1], [1, 0, 0], "h").length, bl.poles[0], orbitalScenes(orb, sayer("en")).length, sliceScene(orb.items[0] as HItem).w, pairScene, radialScene([orb.items[0] as HItem], says(sayer("en")).h(orb.items[0] as HItem)).h, nameOf, span, PX];
export const later = [toNodes, pixels, png, paint, holdPictures, expected, picturesOf, colours, draw, sha256, SCENES, MOVED, scenesOf, drawn, METRICS.upm, say, sayer("en"), BASE_CSS, pics, ahead];
export const used = [svgText, wide, spot, lv, beta, tall, shown, bl, pole, be, east, orb, nodes, st, toHorizon, path, h, said, kind, WORDS, angle("pi/2", 1)];
