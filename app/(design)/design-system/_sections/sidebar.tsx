"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { DESIGN_SECTIONS, type DesignSectionId } from "@/lib/design-system/catalog";
import { cn } from "@/lib/utils";

/**
 * The section links, with the section in view highlighted (an IntersectionObserver over the
 * sections' ids; without JS they are still plain anchor links).
 */
export function SectionNav() {
  const [current, setCurrent] = useState<DesignSectionId | null>(null);

  useEffect(() => {
    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.set(entry.target.id, entry.boundingClientRect.top);
          else visible.delete(entry.target.id);
        }
        // The first section (in page order) that is on screen.
        const first = DESIGN_SECTIONS.find((s) => visible.has(s.id));
        if (first) setCurrent(first.id);
      },
      { rootMargin: "-80px 0px -55% 0px" },
    );
    for (const s of DESIGN_SECTIONS) {
      const element = document.getElementById(s.id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <nav aria-label="Sections" className="flex flex-col gap-0.5">
      <span className="mb-1.5 text-micro font-bold tracking-[0.06em] text-ink-muted uppercase">Sections</span>
      {DESIGN_SECTIONS.map((s, i) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          data-section-link
          aria-current={current === s.id ? "location" : undefined}
          className={cn(
            "ff-focus flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-label font-semibold transition-colors",
            current === s.id ? "bg-surface-subtle text-ink" : "text-ink-muted hover:bg-surface-subtle hover:text-ink",
          )}
        >
          <span className="w-4 text-right text-caption tabular-nums opacity-60">{i + 1}</span>
          {s.title}
        </a>
      ))}
    </nav>
  );
}

/**
 * Below `lg`: a sticky top bar whose button opens the sidebar as a drawer from the left (a modal
 * `<dialog>`: Esc, Close or a click on the backdrop closes it, and so does choosing a section).
 */
export function MobileSidebar({ title, children }: { title: string; children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-surface/95 px-5 py-2.5 backdrop-blur lg:hidden">
      <span className="truncate text-label font-semibold">{title}</span>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="ff-focus inline-flex h-9 shrink-0 items-center rounded-full border border-line bg-surface px-3.5 text-label font-semibold text-ink"
      >
        Sections &amp; filters
      </button>
      <dialog
        ref={dialogRef}
        aria-label="Sections and filters"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
          else if ((event.target as HTMLElement).closest("a[data-section-link]")) event.currentTarget.close();
        }}
        className="m-0 h-dvh transition-transform duration-200 ease-out starting:open:-translate-x-full motion-reduce:transition-none max-h-none w-[min(340px,calc(100vw-48px))] max-w-none overflow-y-auto bg-surface p-0 text-ink backdrop:bg-surface-dark/60 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <span className="text-label font-semibold">Sections &amp; filters</span>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="ff-focus rounded-md px-3 py-1.5 text-label font-semibold hover:bg-surface-subtle"
          >
            Close
          </button>
        </div>
        <div className="px-5 py-5">{children}</div>
      </dialog>
    </div>
  );
}
