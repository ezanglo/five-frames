import { viewHref, type DesignView } from "@/lib/design-system/catalog";
import { LOOK_DEFINITIONS } from "@/lib/looks/registry";
import { OCCASION_LABELS } from "@/lib/looks/occasions";
import { SIGNAGE_FORMAT_SPECS, signageFormatSpec, type SignageFormat } from "@/lib/media/signage-formats";
import { ChoiceLink, Section, SubHeading } from "./shared";
import { Zoomable } from "./zoomable";

function signageSrc(view: DesignView, lookId: string, format: SignageFormat): string {
  const query = new URLSearchParams({ occasion: view.occasion });
  if (view.signDesign) query.set("design", view.signDesign);
  if (view.accent) query.set("accent", view.accent);
  if (!view.image) query.set("image", "0");
  if (view.guides) query.set("guides", "1");
  const q = query.toString();
  return `/design-system/signage/${lookId}/${format}${q ? `?${q}` : ""}`;
}

function Sign({ src, format, title, caption }: { src: string; format: SignageFormat; title: string; caption: string }) {
  const spec = signageFormatSpec(format);
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <Zoomable
        label={title}
        caption={caption}
        large={
          // eslint-disable-next-line @next/next/no-img-element -- SVG from the signage renderer, dev and preview only
          <img
            src={src}
            alt={`${title} signage, large`}
            width={spec.width}
            height={spec.height}
            className="h-auto max-h-full w-auto max-w-full rounded-sm bg-surface shadow-print"
            style={{ aspectRatio: `${spec.width} / ${spec.height}` }}
          />
        }
      >
        <div className="rounded-lg bg-surface-stage p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- SVG from the signage renderer, dev and preview only */}
          <img
            src={src}
            alt={`${title} signage`}
            width={spec.width}
            height={spec.height}
            loading="lazy"
            className="h-auto w-full rounded-sm bg-surface shadow-print"
            style={{ aspectRatio: `${spec.width} / ${spec.height}` }}
          />
        </div>
      </Zoomable>
      <figcaption className="flex flex-col">
        <span className="text-label font-semibold">{title}</span>
        <span className="text-caption text-ink-muted">{caption}</span>
      </figcaption>
    </figure>
  );
}

export function SignageSection({ view }: { view: DesignView }) {
  return (
    <Section
      id="signage"
      intro={
        <p>
          The production signage renderer with sample content and the preview QR, which is a placeholder holding
          no link. The occasion sets the sign’s form (D33: the field’s outline, the alignment and the QR card’s
          border); the look dresses it. The QR plate is never themed. Turn on <b>Signage guides</b> to outline what the tests check: the
          safe area (green), the plate (red) with the code inside it (blue, the gap is the quiet zone), and the
          ornament band (amber).
        </p>
      }
    >
      {view.mode === "one" ? (
        <>
          <SubHeading>
            {OCCASION_LABELS[view.occasion]} in {view.look.label}: every format
          </SubHeading>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5">
            {SIGNAGE_FORMAT_SPECS.map((spec) => (
              <Sign
                key={spec.id}
                src={signageSrc(view, view.look.id, spec.id)}
                format={spec.id}
                title={spec.label}
                caption={spec.size}
              />
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <SubHeading>
              {OCCASION_LABELS[view.occasion]} · {signageFormatSpec(view.format).label} in every look
            </SubHeading>
            <div className="flex flex-wrap gap-1.5">
              {SIGNAGE_FORMAT_SPECS.map((spec) => (
                <ChoiceLink key={spec.id} href={viewHref(view, { format: spec.id }, "signage")} active={spec.id === view.format}>
                  {spec.chip ?? spec.label}
                </ChoiceLink>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5">
            {LOOK_DEFINITIONS.map((look) => (
              <Sign
                key={look.id}
                src={signageSrc(view, look.id, view.format)}
                format={view.format}
                title={look.label}
                caption={signageFormatSpec(view.format).label}
              />
            ))}
          </div>
        </>
      )}
    </Section>
  );
}
