// The types of read/qubit.js (tinykit #16): the one-qubit port of mathematics' api/quantum.py that read/bloch.js runs on
// when it is given no simulator of its own. Beside the module, as read/<kind>.d.ts are.

import type { Sim } from "./bloch.js";

/** a complex number as [re, im] */
export type Complex = [number, number];
/** a 2x2 complex matrix, rows of entries */
export type Matrix = [[Complex, Complex], [Complex, Complex]];
/** the gates with no angle: x y z h s sdg t tdg */
export const FIXED: Record<string, Matrix>;
/** the gates that take an angle */
export const ROTATIONS: string[];
/** rx, ry, rz or phase turned by a radians */
export function rotation(name: string, a: number): Matrix;
/** A number, pi, or a product and quotient of them with a sign in front (pi/4, -2*pi/3, 0.25); a token it cannot
 *  read throws, its words naming the line. */
export function angle(tok: string, line: number): number;
/** the product of two complex numbers */
export const cmul: (a: Complex, b: Complex) => Complex;
/** Run a one-qubit circuit: its amplitudes, probabilities and Bloch vector, or its refusal in api/quantum.py's words. */
export const simulate: Sim;
