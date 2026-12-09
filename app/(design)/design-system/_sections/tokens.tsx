import type { Token, TokenGroup } from "@/lib/design-system/tokens";
import { Code, Section, SubHeading, Swatch } from "./shared";

/**
 * The CSS value to paint a token with. `:root` tokens exist at runtime, so they're referenced by
 * name. `@theme inline` tokens may be inlined by Tailwind and not exist at runtime, so their
 * declared value (always a `var(--…)` of a `:root` token, or a literal) is used instead. Every
 * value comes from our own stylesheet, never from input.
 */
export function paint(token: Token, block: TokenGroup["block"]): string {
  return block === ":root" ? `var(${token.name})` : token.value;
}

export function TokensSection({ groups }: { groups: TokenGroup[] }) {
  const colorGroups = groups
    .map((g) => ({ ...g, tokens: g.tokens.filter((t) => t.kind === "color") }))
    .filter((g) => g.tokens.length);
  const otherGroups = groups
    .map((g) => ({ ...g, tokens: g.tokens.filter((t) => t.kind === "other" || t.kind === "font") }))
    .filter((g) => g.tokens.length);

  return (
    <Section
      id="tokens"
      intro={
        <p>
          Every custom property in <Code>app/globals.css</Code>, grouped by the stylesheet’s own comments.
          Components use the semantic utilities (the <b>utility</b> name), never the raw palette.
        </p>
      }
    >
      {colorGroups.map((group) => (
        <div key={`${group.block}-${group.label}`} className="flex flex-col gap-3">
          <SubHeading>
            {group.label} <span className="text-caption font-medium text-ink-muted">{group.block}</span>
          </SubHeading>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-2">
            {group.tokens.map((token) => (
              <div key={token.name} className="flex items-center gap-3 rounded-lg border border-line bg-surface p-2.5">
                <Swatch color={paint(token, group.block)} />
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-mono text-[12px] font-semibold text-ink">{token.name}</span>
                  <Code>{token.value}</Code>
                  {token.utility && <span className="text-[11px] font-semibold text-brand-ink">utility: {token.utility}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-col gap-3">
        <SubHeading>Other tokens</SubHeading>
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          {otherGroups.flatMap((group) =>
            group.tokens.map((token) => (
              <div key={`${group.block}${token.name}`} className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-3 border-b border-line px-3 py-2 last:border-0">
                <span className="font-mono text-[12px] font-semibold">{token.name}</span>
                <Code>{token.value}</Code>
              </div>
            )),
          )}
        </div>
      </div>
    </Section>
  );
}
