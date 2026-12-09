import { keepsakeFontVariables } from "@/components/ff/keepsakes/fonts";
import { designCatalog, licenceFile } from "@/lib/design-system/catalog";
import { LOOK_DEFINITIONS } from "@/lib/looks/registry";
import { Code, Section } from "./shared";

const BRAND_FACES = [
  { family: "Plus Jakarta Sans", weight: "500–800", role: "Body text in the app, and keepsake and signage body text in every look", style: { fontFamily: "var(--font-brand-stack)" } },
  { family: "Fraunces", weight: "600", role: "App headings, and FiveFrames Original’s display face", style: { fontFamily: "var(--font-heading-stack)" } },
];

export function FontsSection() {
  const { fonts } = designCatalog();
  return (
    <Section
      id="fonts"
      intro={
        <p>
          Every face is a bundled TTF in <code className="font-mono text-label">lib/media/fonts/</code>, shipped with
          its SIL Open Font License file and credited in <code className="font-mono text-label">docs/asset-credits.md</code>.
          The keepsake export, the DOM preview and signage all use the same file.
        </p>
      }
    >
      <div className={`flex flex-col divide-y divide-line rounded-xl border border-line bg-surface ${keepsakeFontVariables}`}>
        {BRAND_FACES.map((face) => (
          <div key={face.family} className="grid gap-3 p-4 md:grid-cols-[260px_minmax(0,1fr)]">
            <div className="flex flex-col">
              <span className="text-label font-bold">
                {face.family} {face.weight}
              </span>
              <span className="text-caption text-ink-muted">{face.role}</span>
              <Code>SIL OFL 1.1 · {licenceFile(face.family)}</Code>
            </div>
            <p className="text-[32px] leading-tight font-semibold" style={face.style}>
              Five frames, one night. 0123456789
            </p>
          </div>
        ))}
        {fonts.map((font) => {
          const usedBy = LOOK_DEFINITIONS.filter(
            (l) => l.typography.display === font.key || l.typography.accentFace === font.key,
          ).map((l) => l.label);
          return (
            <div key={font.key} className="grid gap-3 p-4 md:grid-cols-[260px_minmax(0,1fr)]">
              <div className="flex flex-col">
                <span className="text-label font-bold">
                  {font.family} {font.weight}
                </span>
                <span className="text-caption text-ink-muted">Looks: {usedBy.join(", ") || "none"}</span>
                <Code>
                  SIL OFL 1.1 · {font.licence} · {font.file}
                </Code>
              </div>
              <p
                className="text-[32px] leading-tight"
                style={{ fontFamily: `var(${font.cssVariable}), ${font.fallback}`, fontWeight: font.weight }}
              >
                Ana &amp; Marco · Five frames, one night. 0123456789
              </p>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
