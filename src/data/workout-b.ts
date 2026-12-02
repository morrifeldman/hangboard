import { HOLDS, isWarmup } from "./holds";
import type { HoldDefinition } from "./holds";

export const HOLDS_B: HoldDefinition[] = [
  // ── Warm-up ─────────────────────────────────────────────────────────────
  {
    id: "b-jug",
    name: "Jug",
    defaultSet1Weight: 0, defaultSet2Weight: 0, set1Reps: 1, set2Reps: 1,
    hangSecs: 10, breakSecs: 30, numSets: 1, repsPerSet: 3, restSecs: 30,
    skipProgression: true, warmup: true, prepBetweenReps: true,
  },
  {
    id: "b-jug-20",
    name: "Jug — 20s",
    defaultSet1Weight: 0, defaultSet2Weight: 0, set1Reps: 1, set2Reps: 1,
    hangSecs: 20, breakSecs: 30, numSets: 2, repsPerSet: 1,
    skipProgression: true, warmup: true,
  },
  {
    id: "b-big-chisel",
    name: "Big Edge — Chisel",
    defaultSet1Weight: 0, defaultSet2Weight: 0, set1Reps: 1, set2Reps: 1,
    hangSecs: 10, breakSecs: 45, numSets: 1, repsPerSet: 3, restSecs: 45,
    skipProgression: true, warmup: true, prepBetweenReps: true,
  },
  {
    id: "b-big-hc",
    name: "Big Edge — Half Crimp",
    defaultSet1Weight: 0, defaultSet2Weight: 0, set1Reps: 1, set2Reps: 1,
    hangSecs: 10, breakSecs: 45, numSets: 1, repsPerSet: 3, restSecs: 45,
    skipProgression: true, warmup: true, prepBetweenReps: true,
  },
  {
    id: "b-big-open",
    name: "Big Edge — Open",
    defaultSet1Weight: 0, defaultSet2Weight: 0, set1Reps: 1, set2Reps: 1,
    hangSecs: 10, breakSecs: 45, numSets: 1, repsPerSet: 3, restSecs: 45,
    skipProgression: true, warmup: true, prepBetweenReps: true,
  },
  {
    id: "b-small-chisel-wu",
    name: "Small Edge — Chisel",
    defaultSet1Weight: 0, defaultSet2Weight: 0, set1Reps: 1, set2Reps: 1,
    hangSecs: 10, breakSecs: 45, numSets: 1, repsPerSet: 1,
    skipProgression: true, warmup: true,
  },
  {
    id: "b-small-hc-wu",
    name: "Small Edge — Half Crimp",
    defaultSet1Weight: 0, defaultSet2Weight: 0, set1Reps: 1, set2Reps: 1,
    hangSecs: 10, breakSecs: 45, numSets: 1, repsPerSet: 1,
    skipProgression: true, warmup: true,
  },
  {
    id: "b-small-open-wu",
    name: "Small Edge — Open",
    defaultSet1Weight: 0, defaultSet2Weight: 0, set1Reps: 1, set2Reps: 1,
    hangSecs: 10, breakSecs: 120, numSets: 1, repsPerSet: 1,
    skipProgression: true, warmup: true,
  },
  // ── Main hangs (Small Edge) ──────────────────────────────────────────────
  {
    id: "b-chisel",
    name: "Chisel",
    defaultSet1Weight: 0, defaultSet2Weight: 0, set1Reps: 1, set2Reps: 1,
    hangSecs: 10, breakSecs: 120, numSets: 3, repsPerSet: 1, setIncrement: 5,
  },
  {
    id: "b-hc",
    name: "Half Crimp",
    defaultSet1Weight: 0, defaultSet2Weight: 0, set1Reps: 1, set2Reps: 1,
    hangSecs: 10, breakSecs: 120, numSets: 3, repsPerSet: 1, setIncrement: 5,
  },
  {
    id: "b-open",
    name: "Open",
    defaultSet1Weight: 0, defaultSet2Weight: 0, set1Reps: 1, set2Reps: 1,
    hangSecs: 10, breakSecs: 120, numSets: 3, repsPerSet: 1, setIncrement: 5,
  },
];

const WARMUP_IDS = new Set([...HOLDS, ...HOLDS_B].filter(isWarmup).map((h) => h.id));

/** For saved sessions, which only keep the hold id. */
export function isWarmupHoldId(holdId: string): boolean {
  return WARMUP_IDS.has(holdId);
}
