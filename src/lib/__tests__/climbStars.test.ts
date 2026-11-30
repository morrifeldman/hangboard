import { describe, it, expect } from "vitest";
import { routeStars, sortRating, type ClimbRecord } from "../climbs";
import { buildPyramid } from "../climbUtils";
import { deduplicateForPyramid } from "../deduplication";

const tick = (extra: Partial<ClimbRecord>): ClimbRecord => ({
  id: "x", route: "R", grade: "5.10a", location: "", type: "sport", setting: "outdoor",
  style: "redpoint", climbs: 1, date: "2024-01-01", notes: "", ...extra,
});

describe("routeStars", () => {
  it("takes the first valid rating of each kind", () => {
    expect(routeStars([tick({}), tick({ stars: 3 }), tick({ avgStars: 2.7, stars: 1 })])).toEqual({ stars: 3, avgStars: 2.7 });
  });
  it("ignores out-of-range values from a bad backup", () => {
    expect(routeStars([tick({ stars: 9, avgStars: NaN })])).toEqual({ stars: undefined, avgStars: undefined });
  });
});

describe("sortRating", () => {
  it("is your rating, else the average", () => {
    expect(sortRating({ stars: 1, avgStars: 3.5 })).toBe(1);
    expect(sortRating({ stars: 0, avgStars: 3.5 })).toBe(0); // a bomb is a rating
    expect(sortRating({ avgStars: 3.5 })).toBe(3.5);
    expect(sortRating({ stars: 9 })).toBeUndefined();
  });
});

describe("buildPyramid order", () => {
  const row = [
    tick({ id: "old-unrated", date: "2024-01-01" }),
    tick({ id: "avg-3.4", date: "2024-02-01", avgStars: 3.4 }),
    tick({ id: "mine-2", date: "2024-03-01", stars: 2, avgStars: 3.9 }),
    tick({ id: "mine-3-later", date: "2024-05-01", stars: 3 }),
    tick({ id: "mine-3", date: "2024-04-01", stars: 3 }),
    tick({ id: "mine-3-avg-2", date: "2024-07-01", stars: 3, avgStars: 2 }),
    tick({ id: "mine-3-avg-3.6", date: "2024-08-01", stars: 3, avgStars: 3.6 }),
    tick({ id: "avg-3", date: "2024-09-01", avgStars: 3 }),
    tick({ id: "new-unrated", date: "2024-06-01" }),
  ];
  const ids = (order?: "date" | "stars") => buildPyramid(row, "outdoor-sport", order)[0].climbs.map((c) => c.id);

  it("is oldest first by default", () => {
    expect(ids()).toEqual([
      "old-unrated", "avg-3.4", "mine-2", "mine-3", "mine-3-later", "new-unrated", "mine-3-avg-2", "mine-3-avg-3.6", "avg-3",
    ]);
  });
  it("by stars: best first, yours over the average; ties by the average, then date; unrated last", () => {
    expect(ids("stars")).toEqual([
      "avg-3.4",
      "mine-3-avg-3.6",
      "avg-3",
      "mine-3-avg-2",
      "mine-3", // no average: date breaks the tie
      "mine-3-later",
      "mine-2",
      "old-unrated",
      "new-unrated",
    ]);
  });
  it("a pyramid tile carries its route's rating from any of its ticks", () => {
    const [tile] = deduplicateForPyramid([
      tick({ id: "a", date: "2024-02-01" }),
      tick({ id: "b", date: "2024-01-01", style: "attempt", stars: 4, avgStars: 2.1 }),
    ]);
    expect(tile).toMatchObject({ stars: 4, avgStars: 2.1 });
  });
});
