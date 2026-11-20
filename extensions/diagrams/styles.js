// The diagrams' styles with no DOM (tinykit #17): cell.js puts them in each element's shadow on a page, and a picture
// that stands alone (an SVG file, a server's picture) carries DG_CSS in a <style> with its tokens put as a theme's
// colours (the vector layer's toSVG({ css, theme })).

/** The styles every kind shares, inside its shadow: the page's tokens with plain fallbacks, so a bare page reads too.
 *  The type (tinykit #16): the picture names IBM Plex itself (Sans for its words, Mono for its numbers), so it is the
 *  same drawing on every page and in a file; the words around it (title, list, problems, buttons) take the page's
 *  family, so they read like the page they sit in, and its numbers stay Plex Mono. The page serves the faces (the kit's
 *  base.css, or fonts/ beside this sheet). */
export const BASE_CSS = `
:host { display: block; color: var(--ink, #14181f); font-size: 16px; line-height: 1.5; font-family: inherit;
  --dg-ground: var(--ground, var(--sheet, #fff)); }
:host([hidden]) { display: none; }
[hidden] { display: none !important; }
* { box-sizing: border-box; }
code, .dg-num { font-family: "IBM Plex Mono", "IBM Plex Math", var(--mono, ui-monospace, monospace); }
.note { margin: 6px 0 0; color: var(--ink2, #3a4250); font-size: 15px; }
.dg-title { margin: 0 0 6px; font-weight: 600; color: var(--ink, #14181f); }
.dg-remark { margin: 6px 0 0; }
.dg-problems { margin: 10px 0 0; padding: 10px 12px; list-style: none; display: grid; gap: 4px; border: 2px solid var(--alert, #b3261e); border-radius: 8px; }
.btn { min-height: 44px; padding: 6px 14px; border: 1.5px solid var(--ink, #14181f); border-radius: 6px; background: var(--ink, #14181f); color: var(--sheet, #fff); font-weight: 600; font-size: 15px; line-height: 1.2; font-family: inherit; cursor: pointer; }
.btn.quiet { background: none; color: var(--ink, #14181f); border-color: var(--line, #b8bfcc); }
.btn:disabled { opacity: .45; cursor: default; }
.btn:focus-visible, input:focus-visible, summary:focus-visible { outline: 3px solid var(--c3, #e0a800); outline-offset: 2px; }
`;

/** The drawings' own styles: mathematics' src/styles/globals.css, its dg rules, at 043fb4f, each token with a fallback.
 *  Each font is written out long (weight, size, line height, family), not as the font shorthand, which resvg does not
 *  read, so a picture that stands alone is set as on a page; and each family list names IBM Plex Math after Plex, for
 *  the signs Plex lacks (⟩ and ⁻, Greek in Mono: the kit's MATH_SIGNS, v0.3.205). */
export const DG_CSS = `
.dg-title { margin: 0 0 6px; font-weight: 600; color: var(--ink, #14181f); }
.dg-panels { display: flex; flex-wrap: wrap; gap: 10px; }
.dg-panel { display: block; width: 100%; max-width: 360px; height: auto; background: var(--ground, #f6f7f9); border-radius: 6px; flex: 1 1 300px; }
.dg-level line { stroke: var(--ink, #14181f); stroke-width: 2.5; }
.dg-name { font-weight: 600; font-size: 15px; line-height: 1; font-family: "IBM Plex Sans", "IBM Plex Math", var(--sans, system-ui, sans-serif); fill: var(--ink, #14181f); }
.dg-given { font-weight: 400; font-size: 13px; line-height: 1; font-family: "IBM Plex Mono", "IBM Plex Math", var(--mono, ui-monospace, monospace); fill: var(--ink2, #3a4250); }
.dg-panel marker path { fill: var(--brand, #1f5fbf); }
.dg-panel marker.decay path { fill: var(--c2, #b8460e); }
.dg-panel marker.forbidden path { fill: var(--mute, #6b7280); }
.dg-arrow path { fill: none; stroke: var(--brand, #1f5fbf); stroke-width: 2; }
.dg-arrow.strong path { stroke-width: 3.5; }
.dg-arrow.weak path { stroke-width: 1.2; }
.dg-arrow.decay path { stroke: var(--c2, #b8460e); }
.dg-arrow.forbidden path { stroke: var(--mute, #6b7280); stroke-dasharray: 5 4; }
.dg-arrow.forbidden path.x { stroke: var(--alert, #b3261e); stroke-dasharray: none; stroke-width: 2.5; }
.dg-arrow.coherence path { stroke: var(--ink2, #3a4250); stroke-dasharray: 1.5 4; stroke-linecap: round; stroke-width: 2.5; }
.dg-arrow.coherence circle { fill: var(--ink2, #3a4250); }
.dg-arrow .virtual { stroke: var(--ink2, #3a4250); stroke-width: 1.5; stroke-dasharray: 3 3; }
.dg-tlabel { font-weight: 400; font-size: 12px; line-height: 1; font-family: "IBM Plex Mono", "IBM Plex Math", var(--mono, ui-monospace, monospace); fill: var(--ink, #14181f); paint-order: stroke; stroke: var(--ground, #f6f7f9); stroke-width: 4px; stroke-linejoin: round; }
.dg-break rect { fill: var(--ground, #f6f7f9); }
.dg-break path { fill: none; stroke: var(--ink2, #3a4250); stroke-width: 1.5; }
.dg-list { list-style: none; margin: 10px 0 0; padding: 0; display: grid; gap: 6px; }
.dg-list li { overflow-wrap: anywhere; }
.dg-list li.no b { text-decoration: line-through; text-decoration-color: var(--alert, #b3261e); }
.dg-list small { display: block; color: var(--ink2, #3a4250); }
.dg-num { font-family: "IBM Plex Mono", "IBM Plex Math", var(--mono, ui-monospace, monospace); font-size: 15px; }
.dg-pair { margin: 10px 0 0; font-weight: 600; }
.dg-remark { margin: 6px 0 0; }
.dg-problems { margin-top: 10px; list-style: none; display: grid; gap: 4px; }
.dg-sphere { display: block; width: 100%; max-width: 340px; height: auto; margin: 0 auto; background: var(--ground, #f6f7f9); border-radius: 6px; touch-action: pan-y; cursor: grab; user-select: none; }
.dg-ball { fill: none; stroke: var(--ink2, #3a4250); stroke-width: 1.5; }
.dg-ring { stroke: var(--ink2, #3a4250); stroke-width: 1.2; }
.dg-ring.faint { opacity: .45; }
.dg-ring.back { stroke-dasharray: 3 4; opacity: .4; }
.dg-axis line { stroke: var(--line, #b8bfcc); stroke-width: 1; }
.dg-axis text { font-weight: 400; font-size: 14px; line-height: 1; font-family: "IBM Plex Mono", "IBM Plex Math", var(--mono, ui-monospace, monospace); fill: var(--ink2, #3a4250); }
.dg-path { stroke: var(--c2, #b8460e); stroke-width: 2.5; stroke-linecap: round; opacity: .55; }
.dg-path.now { opacity: 1; stroke-width: 3; }
.dg-path.back { opacity: .3; }
.dg-vec { stroke: var(--brand, #1f5fbf); stroke-width: 2.5; }
.dg-point { fill: var(--brand, #1f5fbf); stroke: var(--ground, #f6f7f9); stroke-width: 2; }
.dg-point.back { opacity: .55; }
.dg-steps { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 10px 0; }
.dg-steps .btn { min-height: 44px; }
.dg-at { flex: 1 1 100%; color: var(--ink2, #3a4250); overflow-wrap: anywhere; }
.dg-state { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 4px 12px; margin: 0; }
.dg-state dt { color: var(--ink2, #3a4250); }
.dg-state dd { margin: 0; overflow-wrap: anywhere; }
.dg-grid { display: block; width: 100%; max-width: 420px; height: auto; background: var(--ground, #f6f7f9); border-radius: 6px; }
.dg-dot { fill: var(--line, #b8bfcc); }
.dg-beam { stroke: var(--c2, #b8460e); stroke-linecap: round; }
.dg-beam.dark { stroke: var(--mute, #6b7280); stroke-width: 1.2; stroke-dasharray: 3 4; opacity: .7; }
.dg-part rect, .dg-part circle, .dg-part path { fill: none; stroke: var(--ink, #14181f); stroke-width: 2.5; }
.dg-part.laser rect { fill: var(--brand, #1f5fbf); stroke: var(--brand, #1f5fbf); }
.dg-part.laser .tip { stroke: var(--brand, #1f5fbf); stroke-width: 3; }
.dg-part.mirror path { stroke-width: 4.5; stroke-linecap: round; }
.dg-part.splitter path { stroke: var(--ink2, #3a4250); stroke-width: 3; stroke-dasharray: 4 3; }
.dg-part.plate rect { stroke: var(--c3, #a37800); fill: var(--ground, #f6f7f9); }
.dg-part.plate.block rect { fill: var(--alert, #b3261e); stroke: var(--alert, #b3261e); }
.dg-part.detector circle { fill: var(--c3, #a37800); stroke: var(--c3, #a37800); }
.dg-part.screen rect { stroke: var(--c3, #a37800); stroke-width: 3; fill: var(--ground, #f6f7f9); }
.dg-pname { font-weight: 600; font-size: 12px; line-height: 1; font-family: "IBM Plex Mono", "IBM Plex Math", var(--mono, ui-monospace, monospace); fill: var(--ink, #14181f); paint-order: stroke; stroke: var(--ground, #f6f7f9); stroke-width: 4px; stroke-linejoin: round; }
.dg-phase { margin-top: 10px; }
.dg-total { color: var(--ink2, #3a4250); }
.dg-beams { margin-top: 10px; }
.dg-beams summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; color: var(--ink2, #3a4250); }
.dg-beams ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.dg-beams code { overflow-wrap: anywhere; }
.dg-fields { display: flex; flex-wrap: wrap; gap: 12px; }
.dg-fig { flex: 1 1 200px; max-width: 300px; margin: 0; }
.dg-field { position: relative; margin: 0; aspect-ratio: 1; border-radius: 6px; overflow: hidden; background: var(--ground, #f6f7f9); }
.dg-field canvas, .dg-field svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.dg-field canvas { image-rendering: auto; }
.dg-node { fill: none; stroke: var(--ink, #14181f); stroke-width: .006; stroke-dasharray: .015 .012; opacity: .85; }
.dg-diag { stroke: var(--ink, #14181f); stroke-width: .006; stroke-dasharray: .02 .015; }
.dg-cap { margin: 4px 0 0; color: var(--ink2, #3a4250); font-size: 15px; }
.dg-radial { display: block; width: 100%; max-width: 420px; height: auto; background: var(--ground, #f6f7f9); border-radius: 6px; margin-top: 10px; }
.dg-radial .axis { stroke: var(--line, #b8bfcc); }
.dg-radial polyline { fill: none; stroke-width: 2.5; }
.dg-radial .c0 { stroke: var(--brand, #1f5fbf); fill: var(--brand, #1f5fbf); }
.dg-radial .c1 { stroke: var(--c2, #b8460e); fill: var(--c2, #b8460e); }
.dg-radial .c2 { stroke: var(--c3, #a37800); fill: var(--c3, #a37800); }
.dg-radial polyline.c0, .dg-radial polyline.c1, .dg-radial polyline.c2 { fill: none; }
.dg-radial .peak { stroke-dasharray: 3 4; stroke-width: 1.2; }
.dg-radial .node { stroke: var(--ground, #f6f7f9); stroke-width: 1.5; }
.dg-radial text { font-weight: 600; font-size: 13px; line-height: 1; font-family: "IBM Plex Mono", "IBM Plex Math", var(--mono, ui-monospace, monospace); stroke: none; }
.dg-radial text.unit { fill: var(--ink2, #3a4250); font-weight: 400; }
.dg-st { display: block; width: 100%; max-width: 420px; height: auto; background: var(--ground, #f6f7f9); border-radius: 6px; }
.dg-st line, .dg-st polyline { fill: none; }
.dg-st-axis line { stroke: var(--line, #b8bfcc); stroke-width: 1.2; }
.dg-st-cone line { stroke: var(--c2, #b8460e); stroke-width: 1.5; }
.dg-st-cone .fill { fill: var(--c2, #b8460e); opacity: .14; }
.dg-st-cone text { font-weight: 600; font-size: 13px; line-height: 1; font-family: "IBM Plex Sans", "IBM Plex Math", var(--sans, system-ui, sans-serif); fill: var(--ink2, #3a4250); }
.dg-st-light line, polyline.dg-st-light { stroke: var(--c2, #b8460e); stroke-width: 2; stroke-dasharray: 6 4; }
.dg-st-boost line { stroke: var(--c3, #a37800); stroke-width: 1.8; }
.dg-st-boost .same line { stroke-width: 1; stroke-dasharray: 2 5; opacity: .7; }
.dg-st-boost text { font-weight: 600; font-size: 14px; line-height: 1; font-family: "IBM Plex Mono", "IBM Plex Math", var(--mono, ui-monospace, monospace); fill: var(--c3, #a37800); }
.dg-st-wl polyline, line.dg-st-wl, polyline.dg-st-wl { stroke: var(--brand, #1f5fbf); stroke-width: 3; stroke-linejoin: round; }
.dg-st-wl text, .dg-st-ev text { font-weight: 600; font-size: 13px; line-height: 1; font-family: "IBM Plex Mono", "IBM Plex Math", var(--mono, ui-monospace, monospace); fill: var(--ink, #14181f); paint-order: stroke; stroke: var(--ground, #f6f7f9); stroke-width: 4px; }
.dg-st-ev circle { fill: var(--ink, #14181f); }
.dg-st-inside { fill: var(--alert, #b3261e); opacity: .08; }
.dg-st-horizon { stroke: var(--alert, #b3261e); stroke-width: 2; stroke-dasharray: 8 5; }
.dg-st-centre { stroke: var(--ink2, #3a4250); stroke-width: 3; stroke-dasharray: 2 3; }
.dg-st-flash { stroke: var(--c2, #b8460e); stroke-width: 1.2; opacity: .7; }
.dg-st-unit { font-weight: 400; font-size: 13px; line-height: 1; font-family: "IBM Plex Mono", "IBM Plex Math", var(--mono, ui-monospace, monospace); fill: var(--ink2, #3a4250); }
.dg-radial text { stroke: none; }   /* tinykit: a label in a curve's colour is filled, not outlined */
`;
