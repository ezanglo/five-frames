"use client";

import { useId, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { KeepsakePreview } from "@/components/ff/keepsakes/keepsake-preview";
import { buildKeepsakeContext, buildSingleKeepsakeInput } from "@/lib/keepsakes/context";
import { SINGLE_SAMPLES } from "@/lib/keepsakes/samples";
import { OCCASIONS, OCCASION_KEYS, OCCASION_LABELS, type OccasionKey } from "@/lib/looks/occasions";
import {
  defaultLookFor,
  isLookAllowed,
  LOOK_DEFINITIONS,
  OCCASION_LOOKS,
  recommendedLooks,
} from "@/lib/looks/registry";
import type { LookDefinition } from "@/lib/looks/schema";
import type { PlanFeatures } from "@/lib/plans/registry";
import { accentFor, type AccentKey } from "@/lib/theme/accents";
import { cn } from "@/lib/utils";
import { previewSrc, type SignageLook } from "./signage-preview";

/**
 * Occasion and look (product.md §10.1 "Occasion and look"; design-direction.md → "Occasions and
 * looks"). The occasion chips only reorder the looks. The occasion's looks come first as cards,
 * its default marked "Recommended"; "See all looks" opens the rest, grouped by occasion. Free
 * lists only each occasion's default, with no locked or teaser cards (criterion 104; the server
 * refuses the rest anyway). Until the host picks a card, the event follows its occasion's
 * default (`look` = null); a picked look stays when the occasion changes (criterion 100).
 *
 * Posts `occasion` and `look` ("" = follow the occasion) with the Look form. Labels only: keys
 * never reach the screen.
 */

export function OccasionChips({
  value,
  onChange,
  name = "occasion",
  legend = "Occasion",
  hint,
}: {
  value: OccasionKey;
  onChange: (occasion: OccasionKey) => void;
  name?: string;
  legend?: string;
  hint?: string;
}) {
  const hintId = useId();
  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={hint ? hintId : undefined}>
      <legend className="mb-1 text-label font-semibold text-ink">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {OCCASIONS.map((occasion) => (
          <label key={occasion.key} className="relative">
            <input
              type="radio"
              name={name}
              value={occasion.key}
              checked={value === occasion.key}
              onChange={() => onChange(occasion.key)}
              className="peer sr-only"
            />
            <span
              className={cn(
                "flex min-h-10 cursor-pointer items-center rounded-full border border-line bg-surface px-3.5 text-label font-semibold text-ink-muted transition-colors",
                "peer-checked:border-ink peer-checked:bg-ink peer-checked:text-ink-inverse",
                "peer-focus-visible:shadow-[0_0_0_2px_var(--color-surface-base),0_0_0_4px_var(--color-text-primary)]",
              )}
            >
              {occasion.label}
            </span>
          </label>
        ))}
      </div>
      {hint && (
        <p id={hintId} className="text-caption font-medium text-ink-muted">
          {hint}
        </p>
      )}
    </fieldset>
  );
}

type CardContext = {
  name: string;
  eventDate: string | null;
  accent: AccentKey;
  hashtag: string | null;
  imageUrl: string | null;
  signage: SignageLook;
  signageFormat: "table-card" | "digital";
};

function LookCard({
  look,
  selected,
  recommended,
  onSelect,
  context,
  group,
}: {
  look: LookDefinition;
  selected: boolean;
  recommended: boolean;
  onSelect: () => void;
  context: CardContext;
  group: string;
}) {
  const input = useMemo(() => {
    const keepsake = buildKeepsakeContext(
      { name: context.name, event_date: context.eventDate, hashtag: context.hashtag, accent_color: context.accent, look: look.id },
      context.imageUrl ? { src: context.imageUrl } : null,
    );
    return buildSingleKeepsakeInput(keepsake, "print", SINGLE_SAMPLES.portrait, null);
  }, [context.name, context.eventDate, context.hashtag, context.accent, context.imageUrl, look.id]);

  return (
    <label
      className={cn(
        "relative flex cursor-pointer items-center gap-3 rounded-2xl border bg-surface p-2.5 transition-colors",
        selected ? "border-ink shadow-[inset_0_0_0_1px_var(--color-text-primary)]" : "border-line hover:border-ink-muted",
        "has-[:focus-visible]:shadow-[0_0_0_2px_var(--color-surface-base),0_0_0_4px_var(--color-text-primary)]",
      )}
    >
      <input type="radio" name={group} checked={selected} onChange={onSelect} className="sr-only" />
      <span aria-hidden className="flex shrink-0 items-end gap-1.5">
        <span className="block w-[72px] overflow-hidden rounded-md shadow-[0_1px_3px_rgb(21_20_26/0.18)]">
          <KeepsakePreview family="single" input={input} />
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element -- the production signage renderer's own SVG, host-only and inline */}
        <img
          src={previewSrc({ ...context.signage, look: look.id }, context.signageFormat, 0)}
          alt=""
          loading="lazy"
          width={context.signageFormat === "table-card" ? 98 : 112}
          height={context.signageFormat === "table-card" ? 70 : 63}
          className="hidden rounded-sm bg-surface-subtle shadow-[0_1px_3px_rgb(21_20_26/0.18)] sm:block"
        />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-label font-semibold text-ink">{look.label}</span>
          {recommended && (
            <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-[0.6875rem] font-semibold text-ink-muted">
              Recommended
            </span>
          )}
        </span>
        <span className="line-clamp-2 text-caption font-medium text-ink-muted">{look.description}</span>
      </span>
    </label>
  );
}

export function LookPicker({
  occasion,
  look,
  onOccasionChange,
  onLookChange,
  accent,
  onUseAccent,
  features,
  context,
}: {
  occasion: OccasionKey;
  /** The picked look, or null = follow the occasion's default. */
  look: string | null;
  onOccasionChange: (occasion: OccasionKey) => void;
  onLookChange: (look: string | null) => void;
  accent: AccentKey;
  onUseAccent: (accent: AccentKey) => void;
  features: PlanFeatures;
  context: CardContext;
}) {
  const group = useId();
  const [showAll, setShowAll] = useState(false);
  const allowed = (l: LookDefinition) => isLookAllowed(l.id, features);
  const fallback = defaultLookFor(occasion);
  // A stored look the plan no longer offers renders as the occasion's default (effectiveLook).
  const effective = look && LOOK_DEFINITIONS.some((l) => l.id === look && allowed(l)) ? look : null;
  const selectedId = effective ?? fallback.id;
  const selectedLook = LOOK_DEFINITIONS.find((l) => l.id === selectedId) ?? fallback;

  const recommended = recommendedLooks(occasion).filter(allowed);
  // A picked look from another occasion stays pinned on top, so the selection is never hidden
  // behind "See all looks" after the occasion changes.
  const first = recommended.some((l) => l.id === selectedId) ? recommended : [selectedLook, ...recommended];
  const shown = new Set(first.map((l) => l.id));
  const rest: { occasion: OccasionKey; looks: LookDefinition[] }[] = [];
  for (const other of OCCASION_KEYS) {
    if (other === occasion) continue;
    const looks = OCCASION_LOOKS[other]
      .map((id) => LOOK_DEFINITIONS.find((l) => l.id === id)!)
      .filter((l) => allowed(l) && !shown.has(l.id));
    looks.forEach((l) => shown.add(l.id));
    if (looks.length) rest.push({ occasion: other, looks });
  }

  const suggested = selectedLook.suggestedAccent ? accentFor(selectedLook.suggestedAccent) : null;
  const card = (l: LookDefinition) => (
    <LookCard
      key={l.id}
      look={l}
      selected={l.id === selectedId}
      recommended={l.id === fallback.id}
      onSelect={() => onLookChange(l.id)}
      context={context}
      group={group}
    />
  );

  return (
    <div className="flex flex-col gap-6">
      <OccasionChips
        value={occasion}
        onChange={onOccasionChange}
        hint="Shows the looks that suit your event first. It changes nothing else."
      />
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-label font-semibold text-ink">Look</legend>
        <p className="-mt-1 text-caption font-medium text-ink-muted">
          Dresses your keepsakes and signage. Guests still choose the keepsake style.
        </p>
        <input type="hidden" name="look" value={look ?? ""} />
        <div className="flex flex-col gap-2">{first.map(card)}</div>
        {rest.length > 0 && (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              aria-expanded={showAll}
              onClick={() => setShowAll((v) => !v)}
              className="flex min-h-11 items-center gap-1.5 self-start text-label font-semibold text-ink underline-offset-4 hover:underline"
            >
              {showAll ? "Show fewer looks" : "See all looks"}
              <ChevronDown aria-hidden className={cn("size-4 transition-transform", showAll && "rotate-180")} />
            </button>
            {showAll &&
              rest.map(({ occasion: other, looks }) => (
                <div key={other} className="flex flex-col gap-2">
                  <p className="text-caption font-semibold tracking-wide text-ink-muted uppercase">{OCCASION_LABELS[other]}</p>
                  {looks.map(card)}
                </div>
              ))}
          </div>
        )}
        {suggested && suggested.key !== accent && (
          <div className="flex items-center gap-3 rounded-xl bg-surface-subtle p-3">
            <span aria-hidden className="size-6 shrink-0 rounded-full" style={{ backgroundColor: suggested.roles.base }} />
            <span className="min-w-0 flex-1 text-caption font-medium text-ink-muted">
              {selectedLook.label} suggests {suggested.label}.
            </span>
            <button
              type="button"
              onClick={() => onUseAccent(suggested.key)}
              className="min-h-11 shrink-0 rounded-full px-3 text-label font-semibold text-ink underline-offset-4 hover:underline"
            >
              Use this color
            </button>
          </div>
        )}
      </fieldset>
    </div>
  );
}
