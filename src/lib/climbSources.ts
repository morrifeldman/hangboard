import type { ClimbRecord } from "./climbs";

/*
 * Mountain Project and 8a.nu ticks live side by side in the climbs store, each
 * import replacing only its own. Someone who logs an ascent on both sites
 * would see it twice, so reads hide the 8a.nu copy of any ascent Mountain
 * Project also has. That happens on read, not on import, so the order of the
 * two imports doesn't matter and nothing is lost: if the Mountain Project tick
 * goes away, the 8a.nu one shows again.
 */

/** True for a tick imported from 8a.nu; everything else came from Mountain Project. */
export function isEightAClimb(c: ClimbRecord): boolean {
  return c.source === "8a";
}

/**
 * A route's name reduced for matching across sites: case, accents, punctuation,
 * spacing and trailing quality stars ("Route ***") ignored.
 */
export function routeMatchKey(name: string): string {
  return name
    .replace(/\*+\s*$/, "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const ascentKey = (c: ClimbRecord) => `${c.date}|${routeMatchKey(c.route)}`;

/** True for an 8a.nu tick that one of `mountainProject` records: same day, same route name. */
function duplicateFinder(mountainProject: readonly ClimbRecord[]): (c: ClimbRecord) => boolean {
  const seen = new Set(mountainProject.map(ascentKey));
  return (c) => isEightAClimb(c) && seen.has(ascentKey(c));
}

/** Every stored climb except 8a.nu ticks that repeat a Mountain Project tick. Order is kept. */
export function visibleClimbs<T extends ClimbRecord>(stored: readonly T[]): T[] {
  const isDuplicate = duplicateFinder(stored.filter((c) => !isEightAClimb(c)));
  return stored.filter((c) => !isDuplicate(c));
}

/** How many of `eightA` are hidden as repeats of `mountainProject`. */
export function countMountainProjectDuplicates(
  eightA: readonly ClimbRecord[],
  mountainProject: readonly ClimbRecord[],
): number {
  return eightA.filter(duplicateFinder(mountainProject)).length;
}
