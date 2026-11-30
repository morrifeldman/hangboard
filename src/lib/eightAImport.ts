import { normalizeGrade } from "./climbGradeUtils";
import { readTable } from "./csv";
import { isIndoor } from "./mountainProjectImport";
import type { ClimbRecord } from "./climbs";
import type { ClimbStyle } from "../constants/climbGrades";

/*
 * 8a.nu's logbook export (Profile → edit → "Logbook export (CSV)"). One row per
 * ascent, with these columns:
 *
 *   route_boulder, name, location_name, sector_name, area_name, country_code,
 *   date, type, sub_type, rating, project, tries, repeats, difficulty,
 *   perceived_hardness, comment, height, recommended, sits
 *
 * `route_boulder` is ROUTE or BOULDER, `type` is the ascent style code (os, fl,
 * rp, …), `difficulty` is a French route grade ("7a+") or a Font boulder grade
 * ("7A"), and `date` is "YYYY-MM-DD HH:MM:SS". Only `name` and `difficulty` are
 * required, so a reordered or trimmed export still reads.
 */

/**
 * French sport grade → YDS. The inverse of `frenchGrade`'s display table, so a
 * grade shown in French reads back as the grade 8a.nu logged.
 */
const FRENCH_TO_YDS: Record<string, string> = {
  "1": "5.0", "2": "5.1", "2+": "5.2", "3": "5.3", "3+": "5.4",
  "4": "5.5", "4a": "5.5", "4+": "5.6", "4b": "5.6", "4c": "5.7",
  "5": "5.7", "5a": "5.7", "5+": "5.8", "5b": "5.8", "5c": "5.9",
  "6a": "5.10a", "6a+": "5.10b", "6b": "5.10c", "6b+": "5.10d",
  "6c": "5.11a", "6c+": "5.11c", "7a": "5.11d", "7a+": "5.12a",
  "7b": "5.12b", "7b+": "5.12c", "7c": "5.12d", "7c+": "5.13a",
  "8a": "5.13b", "8a+": "5.13c", "8b": "5.13d", "8b+": "5.14a",
  "8c": "5.14b", "8c+": "5.14c", "9a": "5.14d", "9a+": "5.15a",
  "9b": "5.15b", "9b+": "5.15c", "9c": "5.15d",
};

/** Fontainebleau boulder grade → V grade, by the usual conversion chart. */
const FONT_TO_V: Record<string, string> = {
  "3": "VB", "4": "V0", "4+": "V0", "5": "V1", "5+": "V2",
  "6a": "V3", "6a+": "V3", "6b": "V4", "6b+": "V4", "6c": "V5", "6c+": "V5",
  "7a": "V6", "7a+": "V7", "7b": "V8", "7b+": "V8", "7c": "V9", "7c+": "V10",
  "8a": "V11", "8a+": "V12", "8b": "V13", "8b+": "V14", "8c": "V15", "8c+": "V16",
  "9a": "V17",
};

/** Look one grade up, taking the harder side of a slash grade ("6c/6c+", "7a/+"). */
function convertGrade(raw: string, table: Record<string, string>, ladder: readonly string[]): string | null {
  const parts = raw.toLowerCase().replace(/\s+/g, "").split("/");
  let best: string | null = null;
  let prev = "";
  for (let part of parts) {
    // A half without a number borrows from the half before: "7a/+" is 7a+,
    // "7a/b" is 7b.
    if (prev && part === "+") part = prev.replace(/\+$/, "") + "+";
    else if (prev && /^[a-c]\+?$/.test(part)) part = prev.replace(/[a-c]?\+?$/, "") + part;
    const hit = table[part];
    if (!hit) continue;
    if (best === null || ladder.indexOf(hit) > ladder.indexOf(best)) best = hit;
    prev = part;
  }
  return best;
}

const YDS_LADDER = [...new Set(Object.values(FRENCH_TO_YDS))];
const V_LADDER = [...new Set(Object.values(FONT_TO_V))];

/**
 * Turn an 8a.nu difficulty into the app's grade: YDS for routes, V for
 * boulders. A grade already in YDS or V (an account set to show those) passes
 * through `normalizeGrade`. Null when it can't be read.
 */
export function eightAGrade(raw: string | undefined, isBoulder: boolean): string | null {
  const g = raw?.trim();
  if (!g) return null;
  if (/^5\.\d/.test(g) || /^V(?:\d|B)/i.test(g)) return normalizeGrade(g);
  return isBoulder ? convertGrade(g, FONT_TO_V, V_LADDER) : convertGrade(g, FRENCH_TO_YDS, YDS_LADDER);
}

/**
 * 8a.nu's ascent style. Its logbook holds ascents, so an unrecognised style is
 * read as a redpoint; only a row marked as a project counts as an attempt.
 * "Go" is 8a.nu's second-go ascent, which is a redpoint.
 */
export function eightAStyle(type: string | undefined, project?: string): ClimbStyle {
  if (project && project !== "0" && project.toLowerCase() !== "false") return "attempt";
  const t = (type ?? "").trim().toLowerCase().replace(/[\s_-]+/g, "");
  if (t === "os" || t === "onsight") return "onsight";
  if (t === "f" || t === "fl" || t === "flash") return "flash";
  if (t === "tr" || t === "toprope") return "toprope";
  return "redpoint";
}

/** "Remember Wadi Rum ***" → "Remember Wadi Rum": 8a.nu sometimes keeps quality stars in names. */
function cleanName(name: string): string {
  return name.replace(/\s*\*+\s*$/, "").trim();
}

/** "2024-08-04 12:00:00" (or a bare date, or ISO) → "2024-08-04"; null if unrecognised. */
function parseDate(value: string | undefined): string | null {
  const m = value?.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

let countryNames: Intl.DisplayNames | null | undefined;

/** "CH" → "Switzerland" where the runtime knows it; otherwise the code as given. */
function countryName(code: string): string {
  if (!/^[A-Za-z]{2}$/.test(code)) return code;
  if (countryNames === undefined) {
    try {
      countryNames = new Intl.DisplayNames(["en"], { type: "region" });
    } catch {
      countryNames = null;
    }
  }
  return countryNames?.of(code.toUpperCase()) ?? code;
}

/** Broadest first, like Mountain Project's Location: "Greece > Kalymnos > Ghost Kitchen > Ghost Kitchen main". */
function locationOf(row: Record<string, string>): string {
  const parts = [
    row.country_code ? countryName(row.country_code) : "",
    row.area_name,
    row.location_name,
    row.sector_name,
  ].filter((p): p is string => !!p);
  // Drop a part that only repeats the one before it ("Ghost Kitchen > Ghost Kitchen").
  return parts.filter((p, i) => p !== parts[i - 1]).join(" > ");
}

/**
 * True when `csvText` has the header row of an 8a.nu logbook export. Like the
 * Mountain Project check, this is what stops an unrelated file from being read
 * as "no climbs" and wiping the 8a.nu ticks.
 */
export function hasEightAHeaders(csvText: string): boolean {
  const { headers } = readTable(csvText);
  return headers.includes("name") && headers.includes("difficulty");
}

/** Parse an 8a.nu logbook CSV into ClimbRecords tagged `source: "8a"`. */
export function parseEightACSV(csvText: string): ClimbRecord[] {
  const { headers, rows } = readTable(csvText);
  const climbs: ClimbRecord[] = [];

  for (const values of rows) {
    const row: Record<string, string> = {};
    headers.forEach((header, idx) => {
      row[header] = (values[idx] ?? "").trim();
    });

    const route = cleanName(row.name ?? "");
    if (!route) continue;
    const kind = (row.route_boulder ?? "").toUpperCase();
    // No route_boulder column: a Font grade ("7A", capital letter) means a boulder.
    const isBoulder = kind ? kind === "BOULDER" : /^\d[A-C]/.test(row.difficulty ?? "");
    const grade = eightAGrade(row.difficulty, isBoulder);
    if (!grade) continue;
    const date = parseDate(row.date);
    if (!date) continue;

    const location = locationOf(row);
    const tries = parseInt(row.tries ?? "", 10);
    climbs.push({
      id: crypto.randomUUID(),
      route,
      grade,
      location,
      type: isBoulder ? "boulder" : "sport",
      // 8a.nu doesn't tell trad from sport; Mountain Project's rule makes it sport.
      ...(isBoulder ? {} : { discipline: "sport" as const }),
      setting: isIndoor(location) ? "indoor" : "outdoor",
      style: eightAStyle(row.type, row.project),
      climbs: Number.isFinite(tries) && tries > 0 ? tries : 1,
      date,
      notes: row.comment ?? "",
      source: "8a",
    });
  }

  return climbs;
}

/** A route's name reduced for matching across sites: case, punctuation and spacing ignored. */
export function routeMatchKey(name: string): string {
  return cleanName(name).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
}

/**
 * Drop 8a.nu ticks that Mountain Project already has: same date, same route
 * name. Logging one ascent on both sites would otherwise count it twice.
 */
export function withoutMountainProjectDuplicates(
  eightA: ClimbRecord[],
  mountainProject: ClimbRecord[],
): { kept: ClimbRecord[]; duplicates: number } {
  const seen = new Set(mountainProject.map((c) => `${c.date}|${routeMatchKey(c.route)}`));
  const kept = eightA.filter((c) => !seen.has(`${c.date}|${routeMatchKey(c.route)}`));
  return { kept, duplicates: eightA.length - kept.length };
}
