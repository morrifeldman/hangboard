import { describe, it, expect } from "vitest";
import { countMountainProjectDuplicates, routeMatchKey, visibleClimbs } from "../climbSources";
import type { ClimbRecord } from "../climbs";

const tick = (route: string, date: string, source?: "8a"): ClimbRecord => ({
  id: `${source ?? "mp"}-${route}-${date}`,
  route,
  grade: "5.10a",
  location: source ? "Greece > Kalymnos" : "Kalymnos > Grande Grotta",
  type: "sport",
  setting: "outdoor",
  style: "redpoint",
  climbs: 1,
  date,
  notes: "",
  ...(source ? { source } : {}),
});

const ids = (list: ClimbRecord[]) => list.map((c) => c.id).sort();

describe("visibleClimbs", () => {
  const mp = [tick("DNA", "2024-08-31"), tick("Aegialis", "2024-09-02")];
  const eightA = [tick("DNA ***", "2024-08-31", "8a"), tick("dna", "2024-09-01", "8a"), tick("Priapos", "2024-08-31", "8a")];

  it("hides 8a.nu ticks of an ascent Mountain Project has: same day, same route name", () => {
    expect(ids(visibleClimbs([...mp, ...eightA]))).toEqual(
      ["8a-dna-2024-09-01", "8a-Priapos-2024-08-31", "mp-Aegialis-2024-09-02", "mp-DNA-2024-08-31"].sort(),
    );
  });

  it("gives the same answer whatever order the climbs are stored in", () => {
    const a = visibleClimbs([...mp, ...eightA]);
    const b = visibleClimbs([...eightA, ...mp]);
    const c = visibleClimbs([eightA[0], mp[1], eightA[2], mp[0], eightA[1]]);
    expect(ids(b)).toEqual(ids(a));
    expect(ids(c)).toEqual(ids(a));
  });

  it("keeps the order it was given", () => {
    const list = [eightA[2], mp[1], eightA[0], mp[0]];
    expect(visibleClimbs(list)).toEqual([eightA[2], mp[1], mp[0]]);
  });

  it("never hides a Mountain Project tick, even a repeat of another", () => {
    const twice = [tick("DNA", "2024-08-31"), { ...tick("DNA", "2024-08-31"), id: "second" }];
    expect(visibleClimbs(twice)).toHaveLength(2);
  });

  it("shows the 8a.nu tick again once the Mountain Project one is gone", () => {
    expect(visibleClimbs(eightA)).toHaveLength(3);
  });
});

describe("countMountainProjectDuplicates", () => {
  it("counts the 8a.nu ticks Mountain Project already has", () => {
    const eightA = [tick("DNA", "2024-08-31", "8a"), tick("Other", "2024-08-31", "8a")];
    expect(countMountainProjectDuplicates(eightA, [tick("dna", "2024-08-31")])).toBe(1);
  });
});

describe("routeMatchKey", () => {
  it("ignores case, accents, punctuation and trailing stars", () => {
    expect(routeMatchKey("La Rambla!")).toBe(routeMatchKey("la rambla"));
    expect(routeMatchKey("Él Niño")).toBe(routeMatchKey("el nino"));
    expect(routeMatchKey("Remember Wadi Rum ***")).toBe(routeMatchKey("Remember Wadi Rum"));
  });
  it("keeps different routes apart", () => {
    expect(routeMatchKey("Biographie")).not.toBe(routeMatchKey("Biographie 2"));
  });
});
