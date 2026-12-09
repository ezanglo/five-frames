import { ACCENTS } from "@/lib/theme/accents";
import { LOOK_DEFINITIONS } from "@/lib/looks/registry";
import { OCCASIONS } from "@/lib/looks/occasions";
import { accentForLook, viewHref, type DesignView } from "@/lib/design-system/catalog";
import { ChoiceLink } from "./shared";

/**
 * The page's view controls, held in the URL (`?look=garden&accent=teal…`), so a view can be
 * linked to the designer. They drive the Looks, Keepsakes and Signage sections.
 */
export function Controls({ view }: { view: DesignView }) {
  const here = (change: Partial<DesignView>) => viewHref(view, change, "looks");
  const suggested = accentForLook(view.look, null);
  return (
    <div className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-2 px-5 py-3 lg:px-10">
        <Row label="Occasion">
          {OCCASIONS.map((o) => (
            <ChoiceLink key={o.key} href={viewHref(view, { occasion: o.key }, "keepsakes")} active={o.key === view.occasion}>
              {o.label}
            </ChoiceLink>
          ))}
        </Row>
        <Row label="Look">
          {LOOK_DEFINITIONS.map((look) => (
            <ChoiceLink key={look.id} href={here({ look })} active={view.mode === "one" && look.id === view.look.id}>
              {look.label}
            </ChoiceLink>
          ))}
          <ChoiceLink href={here({ mode: view.mode === "all" ? "one" : "all" })} active={view.mode === "all"}>
            All looks side by side
          </ChoiceLink>
        </Row>
        <Row label="Accent">
          <ChoiceLink href={here({ accent: null })} active={view.accent === null}>
            Look’s suggestion{view.mode === "one" ? ` (${ACCENTS.find((a) => a.key === suggested)?.label})` : ""}
          </ChoiceLink>
          {ACCENTS.map((accent) => (
            <ChoiceLink key={accent.key} href={here({ accent: accent.key })} active={view.accent === accent.key}>
              <span aria-hidden className="size-3 rounded-full" style={{ background: accent.roles.base }} />
              {accent.label}
            </ChoiceLink>
          ))}
          <span className="mx-1 h-6 w-px bg-line" aria-hidden />
          <ChoiceLink href={here({ image: !view.image })} active={view.image}>
            Theme image
          </ChoiceLink>
          <ChoiceLink href={here({ guides: !view.guides })} active={view.guides}>
            Signage guides
          </ChoiceLink>
        </Row>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-20 shrink-0 text-micro font-bold tracking-[0.06em] text-ink-muted uppercase">{label}</span>
      <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1">{children}</div>
    </div>
  );
}
