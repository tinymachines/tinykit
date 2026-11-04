// Moss paper and Moss night: tinykit's own themes, a light one and a dark one on the kit's fifteen tokens: Moss,
// TinyKit's hue in the Meatball Labs family, with the kit's Deep as the footer. The kit checks every pairing for
// contrast (lib/theme.ts checks()) and drops a theme that fails, so a failing one never shows; app.config.ts offers
// them (theme.extra) and opens in Moss paper.
import type { Theme } from "@tinymachines/kit/lib/theme-types";

export const THEMES: Theme[] = [
  { id: "tinykit-paper", name: "Moss paper", colors: {
    ground: "#e3e7df", sheet: "#f7f9f5", ink: "#161f16", ink2: "#2a352a", mute: "#56634f", line: "#c3cbbd", tint: "#e2ecd6", brand: "#55632d", brandBg: "#112658", onInk: "#eef1f4", onInkMute: "#a9b3bd", alert: "#b3261e", mapSea: "#dbe7f3", mapLand: "#f4f1ea", mapLine: "#8a8f98" } },
  { id: "tinykit-night", name: "Moss night", colors: {
    ground: "#0f1620", sheet: "#18222e", ink: "#e8edf2", ink2: "#cdd6df", mute: "#9aa8b5", line: "#34414f", tint: "#263622", brand: "#a3b86a", brandBg: "#0a1633", onInk: "#eef1f4", onInkMute: "#a9b3bd", alert: "#ff8a7a", mapSea: "#142233", mapLand: "#2a3644", mapLine: "#6b7888" } },
];
