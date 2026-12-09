"use client";

import { useMemo } from "react";
import { KeepsakePreview } from "@/components/ff/keepsakes/keepsake-preview";
import {
  accentForLook,
  DESIGN_SAMPLE_EVENT,
  DESIGN_SAMPLE_PHOTOS,
  DESIGN_THEME_IMAGE,
  KEEPSAKE_STYLES,
} from "@/lib/design-system/catalog";
import { Zoomable } from "./zoomable";
import {
  buildFullSetKeepsakeInput,
  buildKeepsakeContext,
  buildSingleKeepsakeInput,
} from "@/lib/keepsakes/context";
import { lookById } from "@/lib/looks/registry";
import type { AccentKey } from "@/lib/theme/accents";
import type { OccasionKey } from "@/lib/looks/occasions";

/**
 * Keepsake previews for the design system page: the export components rendered by React DOM
 * (the same `KeepsakePreview` the guest picker uses), with the marketing sample photos. Inputs are
 * built through the real builders, so a Full Set still needs exactly five photos.
 */

export type KeepsakeCell = { lookId: string; style: string; occasion: OccasionKey };

function Cell({ cell, accent, image }: { cell: KeepsakeCell; accent: AccentKey | null; image: boolean }) {
  const look = lookById(cell.lookId);
  const style = KEEPSAKE_STYLES.find((s) => `${s.family}:${s.id}` === cell.style) ?? KEEPSAKE_STYLES[0];
  const props = useMemo(() => {
    const context = buildKeepsakeContext(
      {
        name: DESIGN_SAMPLE_EVENT.name,
        event_date: DESIGN_SAMPLE_EVENT.eventDate,
        hashtag: DESIGN_SAMPLE_EVENT.hashtag,
        accent_color: accentForLook(look, accent),
        occasion: cell.occasion,
        look: look.id,
      },
      image ? { src: DESIGN_THEME_IMAGE } : null,
    );
    return style.family === "single"
      ? ({ family: "single", input: buildSingleKeepsakeInput(context, style.id, DESIGN_SAMPLE_PHOTOS[1], DESIGN_SAMPLE_EVENT.message) } as const)
      : ({ family: "fullSet", input: buildFullSetKeepsakeInput(context, style.id, DESIGN_SAMPLE_PHOTOS) } as const);
  }, [look, style, accent, image, cell.occasion]);

  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <Zoomable
        label={style.label}
        caption={`${look.label} · ${style.family === "single" ? "Single photo" : "Full Set"}`}
        large={<KeepsakePreview {...props} fit="contain" className="h-full w-full" canvasClassName="rounded-sm shadow-print" />}
      >
        <div className="overflow-hidden rounded-lg bg-surface-stage p-3">
          <KeepsakePreview {...props} canvasClassName="rounded-sm shadow-print" />
        </div>
      </Zoomable>
      <figcaption className="flex flex-col">
        <span className="text-label font-semibold">{style.label}</span>
        <span className="text-caption text-ink-muted">
          {look.label} · {style.family === "single" ? "Single photo" : "Full Set"}
        </span>
      </figcaption>
    </figure>
  );
}

export function KeepsakeGrid({
  cells,
  accent,
  image,
}: {
  cells: KeepsakeCell[];
  accent: AccentKey | null;
  image: boolean;
}) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-5">
      {cells.map((cell) => (
        <Cell key={`${cell.occasion}-${cell.lookId}-${cell.style}`} cell={cell} accent={accent} image={image} />
      ))}
    </div>
  );
}
