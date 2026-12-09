import type { Token, TokenGroup } from "@/lib/design-system/tokens";
import { Code, Section, SubHeading } from "./shared";
import { paint } from "./tokens";

type TypeStep = { name: string; size: string; lineHeight?: string; letterSpacing?: string; utility: string };

/** `--text-X`, `--text-X--line-height`, `--text-X--letter-spacing` → one step of the scale. */
function typeSteps(tokens: Token[]): TypeStep[] {
  const steps = new Map<string, TypeStep>();
  for (const t of tokens) {
    const [base, part] = t.name.split(/(?=--(?:line-height|letter-spacing)$)/);
    const step = steps.get(base) ?? { name: base, size: "", utility: base.replace(/^--/, "") };
    if (!part) step.size = t.value;
    else if (part === "--line-height") step.lineHeight = t.value;
    else step.letterSpacing = t.value;
    steps.set(base, step);
  }
  return [...steps.values()].filter((s) => s.size);
}

export function ScaleSection({ groups }: { groups: TokenGroup[] }) {
  const all = groups.flatMap((g) => g.tokens.map((t) => ({ token: t, block: g.block })));
  const of = (kind: Token["kind"]) => all.filter((x) => x.token.kind === kind);

  return (
    <Section
      id="scale"
      intro={<p>Type scale, radius, elevation and layout sizes, drawn with the stylesheet’s values (DS02).</p>}
    >
      <div className="flex flex-col gap-3">
        <SubHeading>Type scale</SubHeading>
        <p className="text-caption text-ink-muted">
          Body text is Plus Jakarta Sans (<Code>font-sans</Code>); headings are Fraunces 600 (<Code>font-heading</Code>).
          Mobile sizes, with the <Code>-desktop</Code> steps used at ≥1024px.
        </p>
        <div className="flex flex-col divide-y divide-line rounded-lg border border-line bg-surface">
          {typeSteps(of("text").map((x) => x.token)).map((step) => (
            <div key={step.name} className="grid grid-cols-[180px_minmax(0,1fr)] items-baseline gap-4 px-4 py-3">
              <div className="flex flex-col">
                <span className="font-mono text-[12px] font-semibold">text-{step.utility.replace(/^text-/, "")}</span>
                <Code>
                  {step.size}
                  {step.lineHeight && ` / ${step.lineHeight}`}
                  {step.letterSpacing && ` · ${step.letterSpacing}`}
                </Code>
              </div>
              <p
                className={/display|hero|title|page|wizard/.test(step.utility) ? "font-heading font-semibold" : "font-semibold"}
                style={{ fontSize: step.size, lineHeight: step.lineHeight, letterSpacing: step.letterSpacing }}
              >
                Five frames, one night
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <SubHeading>Radius</SubHeading>
        <div className="flex flex-wrap gap-4">
          {of("radius").map(({ token, block }) => (
            <div key={`${block}${token.name}`} className="flex flex-col items-center gap-2">
              <span className="block size-20 border border-line-dashed bg-brand-tint" style={{ borderRadius: paint(token, block) }} />
              <span className="font-mono text-[12px] font-semibold">{token.name.replace("--", "")}</span>
              <Code>{token.value}</Code>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <SubHeading>Elevation and focus</SubHeading>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-6 rounded-lg bg-surface-stage p-6">
          {of("shadow").map(({ token, block }) => (
            <div key={`${block}${token.name}`} className="flex flex-col gap-3">
              <span className="block h-20 rounded-xl bg-surface" style={{ boxShadow: paint(token, block) }} />
              <span className="font-mono text-[12px] font-semibold">{token.name}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <SubHeading>Spacing and layout</SubHeading>
        <div className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-4">
          {of("size").map(({ token, block }) => (
            <div key={token.name} className="grid grid-cols-[200px_minmax(0,1fr)] items-center gap-3">
              <span className="font-mono text-[12px] font-semibold">
                {token.name} <span className="font-normal text-ink-muted">{token.value}</span>
              </span>
              <span className="block h-3 max-w-full rounded-full bg-brand" style={{ width: paint(token, block) }} />
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
