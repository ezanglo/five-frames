import { ACCENTS } from "@/lib/theme/accents";
import { LOOK_DEFINITIONS } from "@/lib/looks/registry";
import { OCCASIONS } from "@/lib/looks/occasions";
import { signDesignOptions } from "@/lib/media/signage-occasions";
import { accentForLook, viewHref, type DesignView } from "@/lib/design-system/catalog";
import { ChoiceLink } from "./shared";
import { SectionNav } from "./sidebar";

/**
 * The page's sidebar content: the section links, then the view filters. The filters are held in
 * the URL (`?look=garden&accent=teal…`), so a view can be linked to the designer, and are plain
 * links that work without JS. They drive the Looks, Keepsakes and Signage sections.
 */
export function Controls({ view }: { view: DesignView }) {
  const here = (change: Partial<DesignView>) => viewHref(view, change, "looks");
  const suggested = accentForLook(view.look, null);
  return (
    <div className="flex flex-col gap-6">
      <SectionNav />
      <div className="flex flex-col gap-5 border-t border-line pt-5">
        <Group label="Occasion">
          {OCCASIONS.map((o) => (
            <ChoiceLink key={o.key} size="sm" href={viewHref(view, { occasion: o.key }, "keepsakes")} active={o.key === view.occasion}>
              {o.label}
            </ChoiceLink>
          ))}
        </Group>
        {signDesignOptions(view.occasion).length > 1 && (
          <Group label="Sign design">
            {signDesignOptions(view.occasion).map((o, i) => (
              <ChoiceLink
                key={o.key}
                size="sm"
                href={viewHref(view, { signDesign: i === 0 ? null : o.key }, "signage")}
                active={(view.signDesign ?? signDesignOptions(view.occasion)[0].key) === o.key}
              >
                {o.label}
              </ChoiceLink>
            ))}
          </Group>
        )}
        <Group label="Look">
          {LOOK_DEFINITIONS.map((look) => (
            <ChoiceLink key={look.id} size="sm" href={here({ look })} active={view.mode === "one" && look.id === view.look.id}>
              {look.label}
            </ChoiceLink>
          ))}
          <ChoiceLink size="sm" href={here({ mode: view.mode === "all" ? "one" : "all" })} active={view.mode === "all"}>
            All looks side by side
          </ChoiceLink>
        </Group>
        <Group label="Accent">
          <ChoiceLink size="sm" href={here({ accent: null })} active={view.accent === null}>
            Look’s suggestion{view.mode === "one" ? ` (${ACCENTS.find((a) => a.key === suggested)?.label})` : ""}
          </ChoiceLink>
          {ACCENTS.map((accent) => (
            <ChoiceLink key={accent.key} size="sm" href={here({ accent: accent.key })} active={view.accent === accent.key}>
              <span aria-hidden className="size-2.5 rounded-full" style={{ background: accent.roles.base }} />
              {accent.label}
            </ChoiceLink>
          ))}
        </Group>
        <Group label="Show">
          <ChoiceLink size="sm" href={here({ image: !view.image })} active={view.image}>
            Theme image
          </ChoiceLink>
          <ChoiceLink size="sm" href={here({ guides: !view.guides })} active={view.guides}>
            Signage guides
          </ChoiceLink>
        </Group>
      </div>
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <span className="text-micro font-bold tracking-[0.06em] text-ink-muted uppercase">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}
