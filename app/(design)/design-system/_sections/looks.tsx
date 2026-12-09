import { keepsakeFontVariables } from "@/components/ff/keepsakes/fonts";
import { accentForLook, viewHref, type DesignView } from "@/lib/design-system/catalog";
import { LOOK_FONTS } from "@/lib/looks/fonts";
import { OCCASION_LABELS } from "@/lib/looks/occasions";
import { LOOK_DEFINITIONS, ORIGINAL_LOOK_ID, PLANNED_LOOKS } from "@/lib/looks/registry";
import type { LookDefinition } from "@/lib/looks/schema";
import { WHITE } from "@/lib/media/signage-layout";
import { accentFor } from "@/lib/theme/accents";
import { cn } from "@/lib/utils";
import { ContrastChip } from "./accents";
import { Code, Section, Swatch } from "./shared";

function LookCard({ look, view }: { look: LookDefinition; view: DesignView }) {
  const display = LOOK_FONTS[look.typography.display];
  const accent = accentFor(look.suggestedAccent ?? null);
  const selected = view.mode === "one" && view.look.id === look.id;
  return (
    <a
      href={viewHref(view, { look, mode: "one" }, "keepsakes")}
      className={cn(
        "ff-focus flex flex-col gap-3 rounded-xl border bg-surface p-4 transition-colors",
        selected ? "border-ink shadow-[inset_0_0_0_1px_var(--color-text-primary)]" : "border-line hover:border-ink-muted",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-heading font-bold">{look.label}</span>
          <Code>
            {look.id} · v{look.version}
          </Code>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase",
            look.id === ORIGINAL_LOOK_ID ? "bg-success-tint text-success" : "bg-brand-tint text-brand-ink",
          )}
        >
          {look.id === ORIGINAL_LOOK_ID ? "Approved" : "Draft"}
        </span>
      </div>
      <div
        className="flex h-24 items-center justify-center rounded-lg px-3 text-center"
        style={{ background: look.palette.paper, color: look.palette.ink }}
      >
        <span
          style={{
            fontFamily: `var(${display.cssVariable}), ${display.fallback}`,
            fontSize: 30 * look.typography.scale,
            letterSpacing: `${look.typography.tracking}em`,
            textTransform: look.typography.case === "upper" ? "uppercase" : undefined,
            lineHeight: 1.1,
          }}
        >
          Ana &amp; Marco
        </span>
      </div>
      <p className="text-caption text-ink-muted">{look.description}</p>
      <div className="flex gap-1.5">
        {Object.entries(look.palette).map(([role, color]) => (
          <span key={role} className="flex flex-col items-center gap-1">
            <Swatch color={color} className="size-7 rounded-full" />
            <span className="text-[10px] text-ink-muted">{role}</span>
          </span>
        ))}
      </div>
      <dl className="grid grid-cols-[88px_minmax(0,1fr)] gap-x-2 gap-y-1 text-[12px]">
        <dt className="font-semibold">Display</dt>
        <dd className="text-ink-muted">
          {display.family} {display.weight} · {look.typography.case} · ×{look.typography.scale}
        </dd>
        <dt className="font-semibold">Surface</dt>
        <dd className="text-ink-muted">
          texture {look.surface.texture} · image {look.themeImage}
        </dd>
        <dt className="font-semibold">Ornament</dt>
        <dd className="text-ink-muted">
          keepsake {look.ornaments.keepsake} · signage {look.ornaments.signage}
        </dd>
        <dt className="font-semibold">Accent</dt>
        <dd className="flex items-center gap-1.5 text-ink-muted">
          <span className="size-3 rounded-full" style={{ background: accent.roles.base }} aria-hidden />
          {look.suggestedAccent ? `suggests ${accent.label}` : "no suggestion"} · use {look.accentUse}
        </dd>
        <dt className="font-semibold">Occasions</dt>
        <dd className="text-ink-muted">{look.occasions.map((o) => OCCASION_LABELS[o]).join(", ") || "—"}</dd>
        <dt className="font-semibold">Free default</dt>
        <dd className="text-ink-muted">{look.defaultFor.map((o) => OCCASION_LABELS[o]).join(", ") || "—"}</dd>
      </dl>
      <div className="flex flex-wrap gap-1.5">
        <ContrastChip label="ink on paper" fg={look.palette.ink} bg={look.palette.paper} />
        <ContrastChip label="muted on paper" fg={look.palette.muted} bg={look.palette.paper} />
        <ContrastChip label="white on night" fg={WHITE} bg={look.palette.night} />
        <ContrastChip
          label="accent ink on paper"
          fg={accentFor(accentForLook(look, view.accent)).roles.ink}
          bg={look.palette.paper}
        />
      </div>
    </a>
  );
}

export function LooksSection({ view }: { view: DesignView }) {
  const planned = [...new Set(Object.values(PLANNED_LOOKS).flat())].map((id) => id[0].toUpperCase() + id.slice(1));
  return (
    <Section
      id="looks"
      intro={
        <p>
          The launch looks (D31), one JSON file each in <code className="font-mono text-label">lib/looks/definitions/</code>.
          Every look except FiveFrames Original is a <b>draft awaiting visual approval</b>. Pick a card to see it on
          keepsakes and signage below. Planned, not built: {planned.join(", ")}.
        </p>
      }
    >
      <div className={cn("grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4", keepsakeFontVariables)}>
        {LOOK_DEFINITIONS.map((look) => (
          <LookCard key={look.id} look={look} view={view} />
        ))}
      </div>
    </Section>
  );
}
