import type { ClimbStyle, ClimbType, ClimbSetting, RouteDiscipline } from "../constants/climbGrades";
import { recordStore, replaceStores } from "./db";
import { isEightAClimb, visibleClimbs } from "./climbSources";

// ─── Types ───────────────────────────────────────────────────────────────────

export type ClimbRecord = {
  id: string;
  route: string;
  grade: string;
  location: string;
  type: ClimbType;
  setting: ClimbSetting;
  /** Routes only. Absent means sport (records imported before trad was kept). */
  discipline?: RouteDiscipline;
  style: ClimbStyle;
  climbs: number;
  date: string; // YYYY-MM-DD
  notes: string;
  /** Mountain Project route page, from the tick export's URL column. */
  url?: string;
  /** Your Mountain Project star rating for the route (0–4), from "Your Stars". */
  stars?: number;
  /** Mountain Project's average star rating (0–4) as of the export, from "Avg Stars". */
  avgStars?: number;
  /** Where the tick came from. Absent means Mountain Project (every record before 8a.nu import). */
  source?: ClimbSource;
};

/** A tick source other than Mountain Project. */
export type ClimbSource = "8a";

// ─── CRUD ────────────────────────────────────────────────────────────────────

const climbs = recordStore<ClimbRecord>("climbs");

/** Insert or replace a climb. */
export const saveClimb = climbs.put;
export const deleteClimb = climbs.remove;

/**
 * Every stored climb, newest first, including 8a.nu ticks hidden as repeats of
 * a Mountain Project tick. For backups and imports; screens use `getClimbs`.
 */
export async function getStoredClimbs(): Promise<ClimbRecord[]> {
  return (await climbs.allBy("by-date")).reverse(); // newest first
}

/** The climbs to show, newest first: 8a.nu repeats of Mountain Project ticks left out. */
export async function getClimbs(): Promise<ClimbRecord[]> {
  return visibleClimbs(await getStoredClimbs());
}

/**
 * Replace every climb from one source with `records`, keeping the other
 * source's climbs. Each import owns its own ticks: a Mountain Project refresh
 * never deletes 8a.nu climbs, and an 8a.nu upload never deletes Mountain
 * Project ones. Repeats across the two are hidden on read (`getClimbs`), not
 * dropped here, so the order of imports doesn't matter.
 */
export async function replaceClimbsFrom(source: "mp" | "8a", records: ClimbRecord[]): Promise<void> {
  const fromEightA = source === "8a";
  const kept = (await getStoredClimbs()).filter((c) => isEightAClimb(c) !== fromEightA);
  await replaceStores({ climbs: [...kept, ...records] });
}

/** The Mountain Project page for a route: the first of its ticks that has one. */
export function routeUrl(sessions: ClimbRecord[]): string | undefined {
  return sessions.find((c) => c.url)?.url;
}

/** A usable star rating: a number from 0 to 4. Anything else (a bad backup) is none. */
export function validStars(v: unknown): number | undefined {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 4 ? v : undefined;
}

/**
 * A route's star ratings: the first of its ticks (newest first) that has each.
 * Mountain Project repeats the route's ratings on every tick, so any will do.
 */
export function routeStars(sessions: ClimbRecord[]): { stars?: number; avgStars?: number } {
  const pick = (key: "stars" | "avgStars") => {
    for (const c of sessions) {
      const v = validStars(c[key]);
      if (v !== undefined) return v;
    }
    return undefined;
  };
  return { stars: pick("stars"), avgStars: pick("avgStars") };
}

/**
 * The rating the pyramid sorts by: yours, or Mountain Project's average when
 * you haven't rated the route. Undefined when it has neither.
 */
export function sortRating(c: Pick<ClimbRecord, "stars" | "avgStars">): number | undefined {
  return validStars(c.stars) ?? validStars(c.avgStars);
}
