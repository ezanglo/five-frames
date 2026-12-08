import { describe, expect, it } from "vitest";
import {
  formatJoinCode,
  formatJoinCodeInput,
  isWellFormedJoinCode,
  JOIN_CODE_ALPHABET,
  JOIN_CODE_PLACEHOLDER,
  normalizeJoinCode,
} from "./code";

describe("join code text", () => {
  it("has no look-alike characters", () => {
    for (const c of ["0", "O", "1", "I", "L"]) expect(JOIN_CODE_ALPHABET).not.toContain(c);
    expect(new Set(JOIN_CODE_ALPHABET).size).toBe(31);
  });

  it("ignores case, spaces and dashes when typed (criterion 106)", () => {
    for (const typed of ["k7q-m4x", "K7Q M4X", " k7qm4x ", "K7Q–M4X", "k 7 q - m 4 x"]) {
      expect(normalizeJoinCode(typed)).toBe("K7QM4X");
    }
  });

  it("is always shown grouped", () => {
    expect(formatJoinCode("K7QM4X")).toBe("K7Q-M4X");
    expect(formatJoinCode("k7q-m4x")).toBe("K7Q-M4X");
  });

  it("formats while typing, capped at six characters", () => {
    expect(formatJoinCodeInput("k7")).toBe("K7");
    expect(formatJoinCodeInput("k7qm")).toBe("K7Q-M");
    expect(formatJoinCodeInput("k7q-m4x99")).toBe("K7Q-M4X");
  });

  it("knows a well-formed code from anything else", () => {
    expect(isWellFormedJoinCode("K7QM4X")).toBe(true);
    expect(isWellFormedJoinCode("K7QM4")).toBe(false);
    expect(isWellFormedJoinCode("K0QM4X")).toBe(false);
    expect(isWellFormedJoinCode("k7qm4x")).toBe(false);
  });

  it("never lets the preview placeholder pass as a code (criterion 105)", () => {
    expect(isWellFormedJoinCode(normalizeJoinCode(JOIN_CODE_PLACEHOLDER))).toBe(false);
  });
});
