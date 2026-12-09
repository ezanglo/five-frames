"use client";

import { useRef, useState, type ReactNode } from "react";

/**
 * A thumbnail that opens a larger view in a modal `<dialog>` (Esc, the close button or a click on
 * the backdrop closes it). The large view mounts only while open, so a grid of keepsakes doesn't
 * render every template twice.
 */
export function Zoomable({
  label,
  caption,
  large,
  children,
}: {
  label: string;
  caption?: string;
  large: ReactNode;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  function show() {
    setOpen(true);
    dialogRef.current?.showModal();
  }

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-label={`View ${label} larger`}
        className="block w-full cursor-zoom-in rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {children}
      </button>
      <dialog
        ref={dialogRef}
        aria-label={label}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="m-auto h-[calc(100dvh-32px)] max-h-none w-[calc(100vw-32px)] max-w-[1100px] overflow-hidden rounded-xl bg-surface-stage p-0 text-ink backdrop:bg-surface-dark/70 backdrop:backdrop-blur-sm"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-3">
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-label font-semibold">{label}</span>
              {caption && <span className="truncate text-caption text-ink-muted">{caption}</span>}
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded-md px-3 py-1.5 text-label font-semibold hover:bg-surface focus-visible:outline-2 focus-visible:outline-ink"
              autoFocus
            >
              Close
            </button>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center p-5">{open && large}</div>
        </div>
      </dialog>
    </>
  );
}
