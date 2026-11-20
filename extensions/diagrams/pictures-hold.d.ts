// The types of pictures-hold.js (tinykit #17): the pictures held to the picture fixture and its ahead list.

export interface PictureEntry { kind: string; id: string; svgs: string[]; pixels: string[] }
export interface Pictures { from: string; taken: string; width: number; lang: string; theme: string; colours: Record<string, number[]>; entries: PictureEntry[] }
export interface PicturesAhead { rule?: string; changes: { kind: string; name: string; what: string; why: string; awaits?: string; new?: boolean; entries: { id: string; svgs: string[]; pixels: string[] }[] }[] }
export interface Taken { kind: string; id: string; svgs: string[]; pixels: (string | null)[] }
export function expected(pictures: Pictures, ahead?: PicturesAhead): Map<string, { svgs: string[]; pixels: string[]; change: string | null }>;
export function holdPictures(pictures: Pictures, ahead: PicturesAhead, taken: Taken[]): { held: number; ahead: number; entries: number; failed: { kind: string; id: string; why: string }[]; changes: string[] };
