import type { KeepsakeTarget } from "../templates/target";
import type { CollectionInput, Face } from "./collection-kit";
import { fitSize, Tx } from "./collection-kit";
import { familyOf } from "./names";

/**
 * The family and the rest of the name: "Santos Family Christmas" → "Santos" + "Family Christmas".
 * Null when the name names no family; templates then set the whole name.
 */
export function familyParts(name: string): { fam: string; rest: string } | null {
  const fam = familyOf(name);
  if (!fam) return null;
  const tail = name.trim().replace(/^the\s+/i, "");
  return { fam, rest: tail.slice(fam.length).trim() };
}

/** The family large with the rest in small capitals beneath; the whole name otherwise. */
export function FamilyName({ input, t, face, restFace = "cinzel-400", size, color, sub, w, grad, align = "center" }: { input: CollectionInput; t: KeepsakeTarget; face: Face; restFace?: Face; size: number; color: string; sub: string; w: number; grad?: string; align?: "center" | "left" }) {
  const p = familyParts(input.event.name);
  if (!p) {
    return (
      <Tx t={t} face={face} size={fitSize(input.event.name, Math.round(size * 0.62), w * 1.6, 0.5)} color={color} grad={grad} align={align} lines={2} lh={1.1} w={w}>
        {input.event.name}
      </Tx>
    );
  }
  const rs = Math.round(size * 0.24);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align === "center" ? "center" : "flex-start", maxWidth: w }}>
      <Tx t={t} face={face} size={fitSize(p.fam, size, w, 0.5)} color={color} grad={grad} align={align} lh={1.08} w={w} style={{ paddingLeft: 6, paddingRight: 6 }}>
        {p.fam}
      </Tx>
      {p.rest && (
        <Tx t={t} face={restFace} size={rs} color={sub} align={align} ls={Math.round(size * 0.07)} w={w} style={{ marginTop: 6 }}>
          {p.rest.toLocaleUpperCase("en")}
        </Tx>
      )}
    </div>
  );
}
