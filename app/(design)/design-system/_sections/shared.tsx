import Link from "next/link";
import type { ReactNode } from "react";
import { DESIGN_DIRECTION_DOC, DESIGN_SECTIONS, type DesignSectionId } from "@/lib/design-system/catalog";
import { cn } from "@/lib/utils";

export function Section({
  id,
  intro,
  children,
}: {
  id: DesignSectionId;
  intro?: ReactNode;
  children: ReactNode;
}) {
  const index = DESIGN_SECTIONS.findIndex((s) => s.id === id);
  const section = DESIGN_SECTIONS[index];
  return (
    <section id={id} className="flex scroll-mt-20 lg:scroll-mt-8 flex-col gap-6">
      <div className="flex flex-col gap-1.5 border-b border-line pb-4">
        <h2 className="font-heading text-title font-semibold lg:text-title-desktop">
          {index + 1}. {section.title}
        </h2>
        {intro && <div className="max-w-[80ch] text-body text-ink-muted">{intro}</div>}
        <p className="text-caption font-medium text-ink-muted">
          Why: <code className="font-mono">{DESIGN_DIRECTION_DOC}</code> → “{section.doc}”
        </p>
      </div>
      {children}
    </section>
  );
}

export function SubHeading({ children }: { children: ReactNode }) {
  return <h3 className="text-heading font-bold text-ink">{children}</h3>;
}

export function Swatch({ color, className }: { color: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("block size-10 shrink-0 rounded-md border border-line", className)}
      style={{ background: color }}
    />
  );
}

export function Code({ children }: { children: ReactNode }) {
  return <code className="font-mono text-[12px] break-all text-ink-muted">{children}</code>;
}

/** A selector chip that changes the URL (the page's only state). */
export function ChoiceLink({
  href,
  active,
  children,
  scroll = false,
  size = "md",
}: {
  href: string;
  active: boolean;
  children: ReactNode;
  scroll?: boolean;
  size?: "sm" | "md";
}) {
  return (
    <Link
      href={href}
      scroll={scroll}
      aria-current={active ? "true" : undefined}
      className={cn(
        "ff-focus inline-flex shrink-0 items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap transition-colors",
        size === "sm" ? "h-8 px-2.5 text-caption" : "h-9 px-3 text-label",
        active ? "border-ink bg-ink text-ink-inverse" : "border-line bg-surface text-ink-muted hover:text-ink",
      )}
    >
      {children}
    </Link>
  );
}

export function Tile({ title, caption, children }: { title: ReactNode; caption?: ReactNode; children: ReactNode }) {
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      {children}
      <figcaption className="flex flex-col">
        <span className="text-label font-semibold text-ink">{title}</span>
        {caption && <span className="text-caption text-ink-muted">{caption}</span>}
      </figcaption>
    </figure>
  );
}
