import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Link rotate/revoke actions are called from a client component, so the page does not
// re-render by itself. Without a revalidate (or redirect) the Links page kept showing the dead
// link and join code after Rotate (e2e, criterion 107). This guard makes sure every host action
// that rotates or revokes a link tells Next to re-render.
const source = readFileSync(path.join(__dirname, "actions.ts"), "utf8");

function exportedActions(): Map<string, string> {
  const bodies = new Map<string, string>();
  const starts = [...source.matchAll(/^export async function (\w+)\(/gm)];
  starts.forEach((match, i) => {
    const end = i + 1 < starts.length ? starts[i + 1].index : source.length;
    bodies.set(match[1], source.slice(match.index, end));
  });
  return bodies;
}

describe("link rotate/revoke actions", () => {
  const linkActions = [...exportedActions()].filter(([, body]) =>
    /await (rotate|revoke)\w*Token\(/.test(body),
  );

  it("finds the four link actions", () => {
    expect(linkActions.map(([name]) => name).sort()).toEqual([
      "revokeEventTokenAction",
      "revokeGalleryTokenAction",
      "rotateEventTokenAction",
      "rotateGalleryTokenAction",
    ]);
  });

  it.each(linkActions)("%s re-renders the page after the mutation", (_name, body) => {
    expect(body).toMatch(/revalidatePath\(|redirect\(|refresh\(/);
  });
});
