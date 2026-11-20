// The types of pictures.js (tinykit #17): what an element has drawn, in a page.

export function sha256(bytes: BufferSource): Promise<string>;
export function picturesOf(el: Element): Promise<{ svgs: string[]; pixels: (string | null)[] }>;
export function colours(el: Element, tokens?: Record<string, string>): Record<string, number[] | null>;
export function draw(el: Element & { source: string | null }, text: string): Promise<{ svgs: string[]; pixels: (string | null)[] }>;
