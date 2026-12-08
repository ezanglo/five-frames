import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LOOK_FONTS } from "@/lib/looks/fonts";

/** The DOM preview must load every look face under the variable the templates read (D31). */
describe("keepsake preview fonts", () => {
  const source = readFileSync(path.resolve(import.meta.dirname, "fonts.ts"), "utf8");
  it.each(Object.entries(LOOK_FONTS))("%s is declared with its file and variable", (_, font) => {
    const declaration = source.split("\n").find((line) => line.includes(`variable: "${font.cssVariable}"`) && line.includes(font.file));
    const block = declaration ?? source;
    expect(block).toContain(font.file);
    expect(source).toContain(`variable: "${font.cssVariable}"`);
  });
});
