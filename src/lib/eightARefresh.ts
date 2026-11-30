import { getClimbs, isEightAClimb, replaceClimbsFrom } from "./climbs";
import { hasEightAHeaders, parseEightACSV, withoutMountainProjectDuplicates } from "./eightAImport";

const LEFT_ALONE = "Your saved climbs were left alone.";

export type EightAImportResult = {
  /** Ticks now stored from 8a.nu. */
  imported: number;
  /** Ticks left out because Mountain Project already has them (same day, same route). */
  duplicates: number;
};

/**
 * Parse an 8a.nu logbook CSV and replace every stored 8a.nu climb with it.
 * Mountain Project climbs are kept, and 8a.nu ticks that repeat one of them are
 * skipped. Throws a message the UI can show as-is, having changed nothing, when
 * the file isn't a usable export.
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

  const mountainProject = (await getClimbs()).filter((c) => !isEightAClimb(c));
  const { kept, duplicates } = withoutMountainProjectDuplicates(parsed, mountainProject);
  await replaceClimbsFrom("8a", kept);
  return { imported: kept.length, duplicates };
}

/** How many 8a.nu climbs are stored. */
export async function countEightAClimbs(): Promise<number> {
  return (await getClimbs()).filter(isEightAClimb).length;
}

/** Delete every 8a.nu climb, leaving Mountain Project ones. */
export async function removeEightAClimbs(): Promise<void> {
  await replaceClimbsFrom("8a", []);
}
