import { describe, it, expect } from "vitest";
import {
  eightAGrade,
  eightAStyle,
  hasEightAHeaders,
  parseEightACSV,
  routeMatchKey,
  withoutMountainProjectDuplicates,
} from "../eightAImport";
import { frenchGrade } from "../climbGradeUtils";
import { SPORT_GRADES } from "../../constants/climbGrades";
import type { ClimbRecord } from "../climbs";

const HEADER =
  "route_boulder,name,location_name,sector_name,area_name,country_code,date,type,sub_type,rating,project,tries,repeats,difficulty,perceived_hardness,comment,height,recommended,sits";

const EXPORT = [
  HEADER,
  "BOULDER,Globetrotter,Chironico,Boogalagga,Ticino,CH,2024-08-04 12:00:00,rp,,4,0,20,0,7A,0,\"\",,0,",
  "ROUTE,Remember Wadi Rum ***,Ghost Kitchen,Ghost Kitchen,Kalymnos,GR,2024-08-31 12:00:00,os,\"\",5,0,1,0,6c,0,\"Pumpy, but good\",25,0,0",
].join("\n");

describe("eightAGrade", () => {
  it("converts French route grades to YDS", () => {
    expect(eightAGrade("6a", false)).toBe("5.10a");
    expect(eightAGrade("7a+", false)).toBe("5.12a");
    expect(eightAGrade("8b+", false)).toBe("5.14a");
    expect(eightAGrade("5c", false)).toBe("5.9");
  });
  it("reads back every grade the French display table shows", () => {
    for (const yds of SPORT_GRADES) {
      const french = frenchGrade(yds);
      if (!french || french.includes("/")) continue;
      expect(eightAGrade(french, false), french).toBe(yds);
    }
  });
  it("converts Font boulder grades to V grades, in either case", () => {
    expect(eightAGrade("6A", true)).toBe("V3");
    expect(eightAGrade("7A", true)).toBe("V6");
    expect(eightAGrade("7a+", true)).toBe("V7");
    expect(eightAGrade("8A", true)).toBe("V11");
  });
  it("takes the harder side of a slash grade", () => {
    expect(eightAGrade("6c/6c+", false)).toBe("5.11c");
    expect(eightAGrade("7a/+", false)).toBe("5.12a");
    expect(eightAGrade("7a/b", false)).toBe("5.12b");
    expect(eightAGrade("7B/7B+", true)).toBe("V8");
  });
  it("passes YDS and V grades through", () => {
    expect(eightAGrade("5.11c", false)).toBe("5.11c");
    expect(eightAGrade("V5", true)).toBe("V5");
  });
  it("returns null for blanks and nonsense", () => {
    expect(eightAGrade("", false)).toBeNull();
    expect(eightAGrade(undefined, true)).toBeNull();
    expect(eightAGrade("hard", false)).toBeNull();
  });
});

describe("eightAStyle", () => {
  it("maps 8a.nu ascent codes and words", () => {
    expect(eightAStyle("os")).toBe("onsight");
    expect(eightAStyle("Onsight")).toBe("onsight");
    expect(eightAStyle("f")).toBe("flash");
    expect(eightAStyle("fl")).toBe("flash");
    expect(eightAStyle("rp")).toBe("redpoint");
    expect(eightAStyle("go")).toBe("redpoint");
    expect(eightAStyle("tr")).toBe("toprope");
    expect(eightAStyle("Top rope")).toBe("toprope");
  });
  it("reads a logged ascent of unknown style as a redpoint", () => {
    expect(eightAStyle("")).toBe("redpoint");
    expect(eightAStyle("something-new")).toBe("redpoint");
  });
  it("reads a project as an attempt", () => {
    expect(eightAStyle("rp", "1")).toBe("attempt");
    expect(eightAStyle("rp", "0")).toBe("redpoint");
  });
});

describe("hasEightAHeaders", () => {
  it("accepts an 8a.nu export", () => {
    expect(hasEightAHeaders(EXPORT)).toBe(true);
    expect(hasEightAHeaders("﻿" + EXPORT)).toBe(true);
  });
  it("refuses a Mountain Project export and HTML", () => {
    expect(hasEightAHeaders("Date,Route,Rating,Notes\n2024-01-01,X,5.10a,")).toBe(false);
    expect(hasEightAHeaders("<!DOCTYPE html><html></html>")).toBe(false);
  });
});

describe("parseEightACSV", () => {
  const [boulder, route] = parseEightACSV(EXPORT);

  it("reads a boulder", () => {
    expect(boulder).toMatchObject({
      route: "Globetrotter",
      grade: "V6",
      type: "boulder",
      setting: "outdoor",
      style: "redpoint",
      climbs: 20,
      date: "2024-08-04",
      location: "Switzerland > Ticino > Chironico > Boogalagga",
      source: "8a",
    });
    expect(boulder.discipline).toBeUndefined();
  });

  it("reads a route, dropping name stars and a repeated sector", () => {
    expect(route).toMatchObject({
      route: "Remember Wadi Rum",
      grade: "5.11a",
      type: "sport",
      discipline: "sport",
      style: "onsight",
      climbs: 1,
      date: "2024-08-31",
      location: "Greece > Kalymnos > Ghost Kitchen",
      notes: "Pumpy, but good",
      source: "8a",
    });
  });

  it("skips rows without a name, a readable grade or a date", () => {
    const csv = [
      HEADER,
      "ROUTE,,Crag,,,,2024-01-01 12:00:00,rp,,0,0,1,0,6a,0,,,0,0",
      "ROUTE,No grade,Crag,,,,2024-01-01 12:00:00,rp,,0,0,1,0,?,0,,,0,0",
      "ROUTE,No date,Crag,,,,,rp,,0,0,1,0,6a,0,,,0,0",
      "ROUTE,Good,Crag,,,,2024-01-01 12:00:00,rp,,0,0,1,0,6a,0,,,0,0",
    ].join("\n");
    expect(parseEightACSV(csv).map((c) => c.route)).toEqual(["Good"]);
  });

  it("tells a boulder by its Font grade when there is no route_boulder column", () => {
    const csv = "name,date,type,difficulty\nA,2024-01-01,fl,7B+\nB,2024-01-01,os,7b+";
    const [a, b] = parseEightACSV(csv);
    expect(a).toMatchObject({ type: "boulder", grade: "V8", style: "flash" });
    expect(b).toMatchObject({ type: "sport", grade: "5.12c", style: "onsight" });
  });
});

describe("withoutMountainProjectDuplicates", () => {
  const tick = (route: string, date: string): ClimbRecord => ({
    id: route + date,
    route,
    grade: "5.10a",
    location: "",
    type: "sport",
    setting: "outdoor",
    style: "redpoint",
    climbs: 1,
    date,
    notes: "",
  });

  it("drops 8a.nu ticks Mountain Project has on the same day", () => {
    const eightA = [tick("Remember Wadi Rum ***", "2024-08-31"), tick("Other", "2024-08-31")];
    const mp = [tick("Remember wadi rum", "2024-08-31"), tick("Other", "2024-09-01")];
    const { kept, duplicates } = withoutMountainProjectDuplicates(eightA, mp);
    expect(kept.map((c) => c.route)).toEqual(["Other"]);
    expect(duplicates).toBe(1);
  });

  it("matches names regardless of case, accents and punctuation", () => {
    expect(routeMatchKey("La Rambla!")).toBe(routeMatchKey("la rambla"));
    expect(routeMatchKey("Biographie")).not.toBe(routeMatchKey("Biographie 2"));
  });
});
