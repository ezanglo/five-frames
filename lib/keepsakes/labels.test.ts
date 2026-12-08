import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FAMILY_CHOICE_LABELS, KEEPSAKE_CONTROLS, NO_SHARE_SHEET_LINE } from "./labels";

/**
 * "A guest-facing label says what the control does" (design-direction.md → "Guest keepsake flow",
 * amended 2026-12-08). Pilot guests read Share and Save buttons that only opened the picker as
 * "it just downloads". This holds each label to its action, and keeps the old labels out of the
 * guest components.
 */

const ROOT = path.resolve(import.meta.dirname, "../..");
const read = (file: string) => readFileSync(path.join(ROOT, file), "utf8");

describe("keepsake control labels match their actions", () => {
  it("an entry point opens the picker and never claims to share or save", () => {
    for (const control of Object.values(KEEPSAKE_CONTROLS)) {
      if (control.action !== "openPicker") continue;
      expect(control.label).not.toMatch(/share|save|download/i);
      expect(control.label).toMatch(/keepsake/i);
    }
  });

  it("only the share-sheet control says Share; the download is always Save image", () => {
    for (const control of Object.values(KEEPSAKE_CONTROLS)) {
      expect(/share/i.test(control.label)).toBe(control.action === "shareSheet");
      expect(/save/i.test(control.label)).toBe(control.action === "download");
    }
    expect(KEEPSAKE_CONTROLS.save.label).toBe("Save image");
  });

  it("the no-share-sheet line never suggests another browser", () => {
    expect(NO_SHARE_SHEET_LINE).not.toMatch(/open .*(in|another) browser|chrome|safari/i);
    expect(NO_SHARE_SHEET_LINE).toContain("Save the image");
  });

  it("the family choice is This photo · Your five, with no count or progress", () => {
    expect(FAMILY_CHOICE_LABELS).toEqual({ single: "This photo", fullSet: "Your five" });
    for (const label of Object.values(FAMILY_CHOICE_LABELS)) expect(label).not.toMatch(/\d|unlock|complete|full set/i);
  });

  it("the guest components carry none of the old labels and read the registry", () => {
    const ownPhotos = read("app/(guest)/e/[token]/own-photos.tsx");
    const picker = read("components/ff/keepsakes/keepsake-picker.tsx");
    for (const source of [ownPhotos, picker]) {
      expect(source).not.toContain("Save keepsake");
      expect(source).not.toMatch(/>\s*Save\s*</);
      expect(source).not.toMatch(/>\s*Share\s*</);
    }
    // The row and viewer entry points are labelled buttons, not a bare share icon.
    expect(ownPhotos).toContain("KEEPSAKE_CONTROLS.rowEntry.label");
    expect(ownPhotos).toContain("KEEPSAKE_CONTROLS.viewerEntry.label");
    expect(ownPhotos).not.toMatch(/<Share\b/);
    expect(picker).toContain("KEEPSAKE_CONTROLS.share.label");
    expect(picker).toContain("KEEPSAKE_CONTROLS.save.label");
  });
});
