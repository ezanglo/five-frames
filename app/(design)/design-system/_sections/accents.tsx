import { NIGHT, WHITE } from "@/lib/media/signage-layout";
import { contrastRatio, WCAG_AA_TEXT } from "@/lib/theme/contrast";
import { ACCENTS, type AccentRoles } from "@/lib/theme/accents";
import { Code, Section, Swatch } from "./shared";

const ROLES: { key: keyof AccentRoles; use: string }[] = [
  { key: "base", use: "Swatch, glows, large marks" },
  { key: "fill", use: "Filled buttons and bands" },
  { key: "fillText", use: "Text on the fill" },
  { key: "ink", use: "Accent text on white" },
  { key: "onDark", use: "Accent on night surfaces" },
  { key: "tint", use: "Soft backgrounds" },
];

/** The pairs `lib/theme/accents.test.ts` holds to WCAG AA. */
function pairs(roles: AccentRoles) {
  return [
    { label: "fillText on fill", fg: roles.fillText, bg: roles.fill },
    { label: "ink on white", fg: roles.ink, bg: WHITE },
    { label: "ink on tint", fg: roles.ink, bg: roles.tint },
    { label: "onDark on night", fg: roles.onDark, bg: NIGHT },
  ];
}

export function ContrastChip({ fg, bg, label }: { fg: string; bg: string; label: string }) {
  const ratio = contrastRatio(fg, bg);
  const pass = ratio >= WCAG_AA_TEXT;
  return (
    <div className="flex items-center gap-2 rounded-md border border-line p-1.5 pr-2.5">
      <span className="flex h-8 w-12 items-center justify-center rounded text-label font-bold" style={{ color: fg, background: bg }}>
        Aa
      </span>
      <span className="flex flex-col">
        <span className="text-[11px] font-semibold text-ink">{label}</span>
        <span className={pass ? "text-[11px] font-bold text-success" : "text-[11px] font-bold text-danger"}>
          {ratio.toFixed(2)}:1 {pass ? "AA" : "below AA"}
        </span>
      </span>
    </div>
  );
}

export function AccentsSection() {
  return (
    <Section
      id="accents"
      intro={
        <p>
          The curated event colors from <code className="font-mono text-label">lib/theme/accents.ts</code>. Each
          has six fixed roles, never computed at runtime. Host-entered strings never reach CSS. The contrast pairs
          below are the ones the unit test enforces.
        </p>
      }
    >
      <div className="flex flex-col gap-3">
        {ACCENTS.map((accent) => (
          <div key={accent.key} className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 lg:flex-row lg:items-start">
            <div className="flex w-40 shrink-0 flex-col">
              <span className="text-heading font-bold">{accent.label}</span>
              <Code>{accent.key}</Code>
            </div>
            <div className="grid flex-1 grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
              {ROLES.map((role) => (
                <div key={role.key} className="flex items-center gap-2">
                  <Swatch color={accent.roles[role.key]} className="size-9" />
                  <div className="flex min-w-0 flex-col">
                    <span className="text-[12px] font-semibold">{role.key}</span>
                    <Code>{accent.roles[role.key]}</Code>
                    <span className="text-[11px] text-ink-muted">{role.use}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 lg:w-[360px]">
              {pairs(accent.roles).map((p) => (
                <ContrastChip key={p.label} {...p} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}
