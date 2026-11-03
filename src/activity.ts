// public/data/activity.json (scripts/data.sh): commits a day in the kit and its apps, read from their git logs at
// build time. One fetch per page load, shared; quiet (lib/io): nobody waits on it, the zoo's specimens show their own state.
import { useEffect, useState } from "react";
import { io } from "@tinymachines/kit/lib/io";

export interface Activity {
  generated: string;
  what: string;
  days: { t: string; v: number }[];
  repos: Record<string, { repo: string; commits60: number; tag: string | null }>;
}

let pending: Promise<Activity | null> | null = null;
const load = () => (pending ??= io("/data/activity.json", { cache: "no-cache", quiet: true }).then((r) => (r.ok ? (r.json() as Promise<Activity>) : null)).catch(() => null));

export function useActivity(): Activity | null {
  const [a, setA] = useState<Activity | null>(null);
  useEffect(() => { let dead = false; void load().then((x) => { if (!dead) setA(x); }); return () => { dead = true; }; }, []);
  return a;
}

// public/data/apps.json (scripts/data.sh): the apps on the kit, from apps/*.yaml and their checkouts.
export interface KitApp {
  id: string; name: string; site?: string; what: string; kit: string | null; commits60: number; last: string | null;
  /** the app's mark (its logo, and the one it draws for a dark theme), copied from its checkout to /data/apps/<id>/ */
  logo: string | null; logoDark: string | null;
  /** the theme a new reader of the app sees: its id and name, and enough of its colours to draw it small */
  theme: { id: string; name: string; ground: string; sheet: string; ink: string; brand: string; dark: boolean } | null;
  /** the app's hue in the Meatball Labs family (meatball.ai/family), if it has one */
  family: { hue: string; name: string; hex: string; page: string; mark: string | null } | null;
}
export interface Apps { generated: string; kit: string | null; apps: KitApp[] }

let pendingApps: Promise<Apps | null> | null = null;
const loadApps = () => (pendingApps ??= io("/data/apps.json", { cache: "no-cache", quiet: true }).then((r) => (r.ok ? (r.json() as Promise<Apps>) : null)).catch(() => null));

export function useApps(): Apps | null {
  const [a, setA] = useState<Apps | null>(null);
  useEffect(() => { let dead = false; void loadApps().then((x) => { if (!dead) setA(x); }); return () => { dead = true; }; }, []);
  return a;
}
