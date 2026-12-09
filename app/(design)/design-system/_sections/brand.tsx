import { BrandLockup, BrandMark } from "@/components/ff/brand-mark";
import { LOGO_TONES, type LogoTone } from "@/lib/brand/logo";
import { Section, Tile } from "./shared";

const BACKGROUNDS: Record<LogoTone, string> = {
  onLight: "bg-surface border border-line",
  onDark: "bg-surface-dark",
  onViolet: "bg-brand",
};

export function BrandSection() {
  const tones = Object.keys(LOGO_TONES) as LogoTone[];
  return (
    <Section
      id="brand"
      intro={
        <p>
          The logo from <code className="font-mono text-label">lib/brand/logo.ts</code>, the one geometry shared by
          the UI, images and signage. The event theme never reaches it.
        </p>
      }
    >
      <div className="grid gap-4 md:grid-cols-3">
        {tones.map((tone) => (
          <Tile key={tone} title={tone} caption={`body ${LOGO_TONES[tone].body} · centre ${LOGO_TONES[tone].centre}`}>
            <div className={`flex flex-col items-center gap-6 rounded-xl p-8 ${BACKGROUNDS[tone]}`}>
              <BrandLockup tone={tone} className="h-10" />
              <div className="flex items-end gap-5">
                <BrandMark tone={tone} className="size-16" label="FiveFrames symbol" />
                <BrandMark tone={tone} className="size-8" label="FiveFrames symbol, small" />
                <BrandMark tone={tone} pixel className="size-8" label="FiveFrames favicon drawing" />
              </div>
            </div>
          </Tile>
        ))}
      </div>
    </Section>
  );
}
