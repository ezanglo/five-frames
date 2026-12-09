import { readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DESIGN_DIRECTION_DOC, DESIGN_SECTIONS, readDesignView } from "@/lib/design-system/catalog";
import { designSystemEnabled } from "@/lib/design-system/enabled";
import { parseTokens } from "@/lib/design-system/tokens";
import { AccentsSection } from "./_sections/accents";
import { BrandSection } from "./_sections/brand";
import { ComponentsSection } from "./_sections/components";
import { Controls } from "./_sections/controls";
import { FontsSection } from "./_sections/fonts";
import { KeepsakesSection } from "./_sections/keepsakes";
import { LooksSection } from "./_sections/looks";
import { ScaleSection } from "./_sections/scale";
import { SignageSection } from "./_sections/signage";
import { TokensSection } from "./_sections/tokens";

/**
 * The design system page (design-direction.md → "Design system page"): every token, component,
 * accent, look, keepsake style and signage format, drawn from the real code. A reviewing tool,
 * served only in local dev and on preview deployments (`designSystemEnabled`). It never touches
 * the DAL, Postgres or storage: photos are the marketing samples and signage uses the URL-less
 * preview QR.
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Design system · FiveFrames",
  robots: { index: false, follow: false },
};

export default async function DesignSystemPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!designSystemEnabled()) notFound();
  const view = readDesignView(await searchParams);
  const tokens = parseTokens(readFileSync(path.join(process.cwd(), "app/globals.css"), "utf8"));

  return (
    <div className="min-h-dvh bg-surface-subtle text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-2 px-5 py-6 lg:px-10">
          <p className="text-micro font-bold tracking-[0.08em] text-ink-muted uppercase">Dev and preview only</p>
          <h1 className="font-heading text-display font-semibold lg:text-page-desktop">FiveFrames design system</h1>
          <p className="max-w-[70ch] text-body text-ink-muted">
            Every value here is read from the code that ships, so this page can’t drift from the product. The
            reasoning behind each decision is in <code className="font-mono text-label">{DESIGN_DIRECTION_DOC}</code>.
            The designer’s PDF and boards in <code className="font-mono text-label">docs/design-handoff/</code> stay
            the historical anchor.
          </p>
          <nav aria-label="Sections" className="mt-2 flex flex-wrap gap-2">
            {DESIGN_SECTIONS.map((s, i) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="ff-focus inline-flex h-9 items-center rounded-full border border-line bg-surface px-3.5 text-label font-semibold text-ink-muted hover:text-ink"
              >
                {i + 1}. {s.title}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <Controls view={view} />

      <main className="mx-auto flex max-w-[1400px] flex-col gap-16 px-5 py-10 lg:px-10">
        <TokensSection groups={tokens} />
        <ScaleSection groups={tokens} />
        <ComponentsSection />
        <BrandSection />
        <AccentsSection />
        <LooksSection view={view} />
        <KeepsakesSection view={view} />
        <SignageSection view={view} />
        <FontsSection />
      </main>
    </div>
  );
}
