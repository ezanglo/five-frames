import { describe, expect, it } from "vitest";
import { ageOf, corpParts, familyOf, honoreeOf, initialOf } from "./names";

const AWKWARD = [
  "",
  "   ",
  "★",
  "!!!",
  "30",
  "2026",
  "Summer Party",
  "誕生日パーティー",
  "생일 축하해",
  "عيد ميلاد سعيد",
  "Zoë’s",
  "’s 30th",
  "turns 30",
  "Family",
  "The Family",
  "A".repeat(400),
  "The Reyes–Villanueva Family Homecoming Weekend and Grand Reunion 2026 2027",
  "Bea turns 30 and Marco turns 31",
  "🎉🎂",
] as const;

describe("collection name parts never throw and fall back cleanly", () => {
  it.each(AWKWARD)("%s", (name) => {
    expect(() => [ageOf(name), honoreeOf(name), familyOf(name), corpParts(name), initialOf(name)]).not.toThrow();
    const who = honoreeOf(name);
    const family = familyOf(name);
    if (who) expect(who.length).toBeLessThanOrEqual(40);
    if (family) expect(family.length).toBeLessThanOrEqual(40);
    expect(initialOf(name).length).toBeGreaterThan(0);
  });

  it("handles inputs that aren't strings", () => {
    const bad = null as unknown as string;
    expect(ageOf(bad)).toBeNull();
    expect(honoreeOf(bad)).toBeNull();
    expect(familyOf(bad)).toBeNull();
    expect(corpParts(bad)).toEqual({ org: "", rest: "", year: null });
    expect(initialOf(bad)).toBe("★");
  });
});

describe("birthday", () => {
  it("reads the honoree and the age when the name says them", () => {
    expect([honoreeOf("Bea turns 30"), ageOf("Bea turns 30")]).toEqual(["Bea", "30"]);
    expect([honoreeOf("Lola Ising’s 80th"), ageOf("Lola Ising’s 80th")]).toEqual(["Lola Ising", "80"]);
    expect([honoreeOf("Miguel's 7th Birthday"), ageOf("Miguel's 7th Birthday")]).toEqual(["Miguel", "7"]);
  });

  it("gives null rather than a guess", () => {
    expect(honoreeOf("Summer Party")).toBeNull();
    expect(ageOf("Summer Party")).toBeNull();
    // A year is not an age; a bare number is not a person.
    expect(ageOf("Christmas 2026")).toBeNull();
    expect(honoreeOf("30 turns 30")).toBeNull();
    expect(ageOf("誕生日パーティー")).toBeNull();
    expect(honoreeOf("A".repeat(60) + " turns 30")).toBeNull();
  });
});

describe("christmas and corporate", () => {
  it("reads a family name only from '<name> Family'", () => {
    expect(familyOf("Santos Family Christmas")).toBe("Santos");
    expect(familyOf("The Reyes Family Noche Buena")).toBe("Reyes");
    expect(familyOf("Office Christmas Party")).toBeNull();
    expect(familyOf("Family")).toBeNull();
  });

  it("splits a company name into org, rest and year, and keeps a one-word or year-less name whole", () => {
    expect(corpParts("Northwind Annual Gala 2026")).toEqual({ org: "Northwind", rest: "Annual Gala", year: "2026" });
    expect(corpParts("Offsite")).toEqual({ org: "Offsite", rest: "", year: null });
    expect(corpParts("2026")).toEqual({ org: "2026", rest: "", year: "2026" });
    expect(corpParts("株式会社 忘年会")).toEqual({ org: "株式会社", rest: "忘年会", year: null });
  });

  it("initials come from the first letter or digit", () => {
    expect(initialOf("  zoë")).toBe("Z");
    expect(initialOf("🎉 Bea")).toBe("B");
    expect(initialOf("🎉🎂")).toBe("★");
  });
});
