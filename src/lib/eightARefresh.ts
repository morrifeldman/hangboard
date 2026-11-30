import { getStoredClimbs, replaceClimbsFrom } from "./climbs";
import { countMountainProjectDuplicates, isEightAClimb, visibleClimbs } from "./climbSources";
import { hasEightAHeaders, parseEightACSV } from "./eightAImport";

const LEFT_ALONE = "Your saved climbs were left alone.";

export type EightAImportResult = {
  /** 8a.nu ticks that show in the app. */
  imported: number;
  /** 8a.nu ticks hidden because Mountain Project has the same ascent (same day, same route). */
  duplicates: number;
};

/**
 * Parse an 8a.nu logbook CSV and replace every stored 8a.nu climb with it,
 * keeping Mountain Project climbs. Every tick is stored; ones that repeat a
 * Mountain Project tick are hidden on read. Throws a message the UI can show
 * as-is, having changed nothing, when the file isn't a usable export.
 */
export async function importEightAFromFile(file: File): Promise<EightAImportResult> {
  const text = await file.text();
  if (!text.trim()) throw new Error(`"${file.name}" was empty. ${LEFT_ALONE}`);
  if (!hasEightAHeaders(text)) {
    throw new Error(
      `"${file.name}" isn't an 8a.nu logbook export — there is no name or difficulty column in it. ${LEFT_ALONE}`,
    );
  }
  const parsed = parseEightACSV(text);
  if (parsed.length === 0) throw new Error(`No climbs were found in "${file.name}". ${LEFT_ALONE}`);

  const mountainProject = (await getStoredClimbs()).filter((c) => !isEightAClimb(c));
  const duplicates = countMountainProjectDuplicates(parsed, mountainProject);
  await replaceClimbsFrom("8a", parsed);
  return { imported: parsed.length - duplicates, duplicates };
}

export type EightACounts = {
  /** 8a.nu ticks that show in the app. */
  shown: number;
  /** 8a.nu ticks hidden as repeats of Mountain Project ticks. */
  hidden: number;
};

/** How many 8a.nu climbs are stored, split into shown and hidden as Mountain Project repeats. */
export async function countEightAClimbs(): Promise<EightACounts> {
  const stored = await getStoredClimbs();
  const all = stored.filter(isEightAClimb).length;
  const shown = visibleClimbs(stored).filter(isEightAClimb).length;
  return { shown, hidden: all - shown };
}

/** Delete every 8a.nu climb, leaving Mountain Project ones. */
export async function removeEightAClimbs(): Promise<void> {
  await replaceClimbsFrom("8a", []);
}
