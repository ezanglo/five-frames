import { KEEPSAKE_STYLES, occasionStyleEntries, occasionStyleGroups, viewHref, type DesignView } from "@/lib/design-system/catalog";
import { OCCASION_LABELS } from "@/lib/looks/occasions";
import { LOOK_DEFINITIONS } from "@/lib/looks/registry";
import { KeepsakeGrid, type KeepsakeCell } from "./keepsake-grid";
import { ChoiceLink, Section, SubHeading } from "./shared";

export function KeepsakesSection({ view }: { view: DesignView }) {
  const styleKey = (s: (typeof KEEPSAKE_STYLES)[number]) => `${s.family}:${s.id}`;
  const cells: KeepsakeCell[] =
    view.mode === "one"
      ? occasionStyleEntries(view.occasion).map((s) => ({ lookId: view.look.id, style: styleKey(s), occasion: view.occasion }))
      : LOOK_DEFINITIONS.map((l) => ({ lookId: l.id, style: styleKey(view.style), occasion: view.occasion }));
  const occasion = OCCASION_LABELS[view.occasion];
  const groups = occasionStyleGroups(view.occasion);
  const collections = groups.some((g) => g.label);

  return (
    <Section
      id="keepsakes"
      intro={
        <p>
          The DOM previews of the export templates in <code className="font-mono text-label">lib/keepsakes/templates/</code>,
          with sample photos. The occasion decides which styles exist (D33; each occasion’s own designs live in{" "}
          <code className="font-mono text-label">lib/keepsakes/occasions/</code>); the look dresses them. The exported
          JPEG is drawn from the same component; after a template change, check that the export matches. Guests pick
          only the style. The look, accent, hashtag and theme image come from the host.
        </p>
      }
    >
      {view.mode === "one" && collections ? (
        // An occasion with collections (D34): the anchors, then each collection on its own.
        groups.map((g) => (
          <div key={g.key} className="flex flex-col gap-3">
            <SubHeading>
              {occasion} in {view.look.label}: {g.label ?? "Print and Signature"}
            </SubHeading>
            <KeepsakeGrid
              cells={g.styles.map((s) => ({ lookId: view.look.id, style: styleKey(s), occasion: view.occasion }))}
              accent={view.accent}
              image={view.image}
            />
          </div>
        ))
      ) : view.mode === "one" ? (
        <SubHeading>
          {occasion} in {view.look.label}: its Single-photo styles, then its Full Set styles
        </SubHeading>
      ) : (
        <div className="flex flex-col gap-3">
          <SubHeading>
            {occasion} · {view.style.label} in every look
          </SubHeading>
          <div className="flex flex-wrap gap-1.5">
            {occasionStyleEntries(view.occasion).map((s) => (
              <ChoiceLink key={styleKey(s)} href={viewHref(view, { style: s }, "keepsakes")} active={styleKey(s) === styleKey(view.style)}>
                {s.label}
                <span className="text-[11px] opacity-70">{s.family === "single" ? "Single" : "Full Set"}</span>
              </ChoiceLink>
            ))}
          </div>
        </div>
      )}
      {!(view.mode === "one" && collections) && <KeepsakeGrid cells={cells} accent={view.accent} image={view.image} />}
    </Section>
  );
}
