import type { ReactNode } from "react";
import { Camera, Download, Images, Sparkles, Users } from "lucide-react";
import { Avatar } from "@/components/ff/avatar";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ff/button";
import { Card, HighlightCard, InfoCard, SectionCard, StatTile } from "@/components/ff/cards";
import { CopyTextButton } from "@/components/ff/copy-button";
import { EventStatusBadge, type EventStatusKey } from "@/components/ff/event-status";
import { Counter, Field, SelectInput, TextArea, TextInput, Toggle } from "@/components/ff/field";
import { JoinCodeBlock } from "@/components/ff/join-code";
import { PasswordStrengthMeter } from "@/components/ff/password-input";
import { Chip, HiddenBadge, HostTag, LivePill, OperatorTag, StatusPill, YouBadge, type PillIcon } from "@/components/ff/pill";
import { EmptySlotFace, FiveShotTeaser, ShotNumber, ShotProgress } from "@/components/ff/shots";
import { Section, SubHeading } from "./shared";

const VARIANTS: ButtonVariant[] = ["primary", "secondary", "dark", "outline", "onTint", "danger", "text"];
const SIZES: ButtonSize[] = ["lg", "md", "sm", "compact"];
const STATUSES: EventStatusKey[] = ["draft", "upcoming", "open", "closed", "revealed", "expired", "archived"];
const PILL_ICONS: PillIcon[] = ["none", "live", "clock", "check", "lock", "draft"];

function Specimen({ label, children, dark }: { label: string; children: ReactNode; dark?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="text-micro font-bold tracking-[0.06em] text-ink-muted uppercase">{label}</span>
      <div className={dark ? "flex flex-wrap items-center gap-3 rounded-lg bg-surface-dark p-4" : "flex flex-wrap items-center gap-3"}>
        {children}
      </div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <SubHeading>{title}</SubHeading>
      <div className="flex flex-col gap-5 rounded-xl border border-line bg-surface p-5">{children}</div>
    </div>
  );
}

export function ComponentsSection() {
  return (
    <Section
      id="components"
      intro={
        <p>
          The real primitives from <code className="font-mono text-label">components/ff/</code>, in each state they
          ship with. They’re live: hover, focus and press them.
        </p>
      }
    >
      <Panel title="Buttons (DS03)">
        {VARIANTS.map((variant) => (
          <Specimen key={variant} label={variant}>
            {SIZES.map((size) => (
              <Button key={size} variant={variant} size={size}>
                <Camera aria-hidden />
                {size === "compact" ? "Compact" : `Button ${size}`}
              </Button>
            ))}
            <Button variant={variant} size="md" disabled>
              Disabled
            </Button>
          </Specimen>
        ))}
        <Specimen label="frosted, on a photo or dark header" dark>
          <Button variant="frosted" size="md">
            <Download aria-hidden />
            Frosted
          </Button>
          <Button variant="frosted" size="icon" aria-label="Icon button">
            <Sparkles aria-hidden />
          </Button>
        </Specimen>
        <Specimen label="icon sizes">
          {(["icon", "iconSm", "iconCompact"] as const).map((size) => (
            <Button key={size} variant="secondary" size={size} aria-label={size}>
              <Images aria-hidden />
            </Button>
          ))}
        </Specimen>
      </Panel>

      <Panel title="Status, pills, badges and chips (DS03)">
        <Specimen label="event status">
          {STATUSES.map((s) => (
            <EventStatusBadge key={s} status={s} />
          ))}
        </Specimen>
        <Specimen label="event status on a photo" dark>
          {STATUSES.map((s) => (
            <EventStatusBadge key={s} status={s} onPhoto />
          ))}
        </Specimen>
        {(["light", "tint", "success"] as const).map((tone) => (
          <Specimen key={tone} label={`pill · ${tone}`}>
            {PILL_ICONS.map((icon) => (
              <StatusPill key={icon} tone={tone} icon={icon}>
                {icon}
              </StatusPill>
            ))}
            <StatusPill tone={tone} size="sm">
              small
            </StatusPill>
          </Specimen>
        ))}
        <Specimen label="tags and badges">
          <HostTag />
          <OperatorTag />
          <YouBadge />
          <HiddenBadge />
          <LivePill />
        </Specimen>
        <Specimen label="chips">
          <Chip active>Active</Chip>
          <Chip>Inactive</Chip>
          <Chip count={12}>With count</Chip>
          <Chip disabled>Disabled</Chip>
        </Specimen>
      </Panel>

      <Panel title="Inputs (DS04)">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Event name" htmlFor="ds-name" hint="Guests see this on every screen.">
            <TextInput id="ds-name" defaultValue="Ana & Marco" />
          </Field>
          <Field label="With an icon" htmlFor="ds-icon" optional>
            <TextInput id="ds-icon" placeholder="Search guests" icon={<Users />} />
          </Field>
          <Field label="With an error" htmlFor="ds-error" error="Enter a date after today." errorId="ds-error-msg">
            <TextInput id="ds-error" defaultValue="2020-01-01" aria-invalid aria-describedby="ds-error-msg" />
          </Field>
          <Field label="Disabled" htmlFor="ds-disabled">
            <TextInput id="ds-disabled" defaultValue="Can’t change after activation" disabled />
          </Field>
          <Field label="Welcome message" htmlFor="ds-message" aside={<Counter value={42} max={200} />}>
            <TextArea id="ds-message" defaultValue="Thank you for celebrating with us tonight." />
          </Field>
          <Field label="Select" htmlFor="ds-select">
            <SelectInput id="ds-select" defaultValue="after">
              <option value="after">After the event</option>
              <option value="now">Right away</option>
            </SelectInput>
          </Field>
        </div>
        <Specimen label="toggle">
          <Toggle aria-label="Off" />
          <Toggle aria-label="On" defaultChecked />
          <Toggle aria-label="Disabled" disabled />
          <Toggle aria-label="Disabled on" disabled defaultChecked />
        </Specimen>
        <Specimen label="password strength">
          {["", "abc", "goodpass1", "Str0ng-and-long!"].map((value) => (
            <div key={value || "empty"} className="w-56">
              <PasswordStrengthMeter value={value} />
            </div>
          ))}
        </Specimen>
        <Specimen label="copy">
          <CopyTextButton text="fiveframes.app/join" />
          <JoinCodeBlock code="K7QM4X" joinAddress="fiveframes.app/join" className="w-full max-w-md" />
        </Specimen>
      </Panel>

      <Panel title="Cards and stats (DS05)">
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-5">Card: the plain surface.</Card>
          <SectionCard title="Section card" caption="A titled settings group.">
            <p className="text-body text-ink-muted">Body content.</p>
          </SectionCard>
          <InfoCard icon={<Sparkles />} title="Info card" body="One line that explains a feature." />
          <HighlightCard icon={<Camera />} title="Highlight card" body="The one thing to do next." />
        </div>
        <Specimen label="stat tiles">
          <StatTile tone="tint" value="38" label="Guests joined" />
          <StatTile value="142" label="Photos kept" />
          <StatTile tone="white" value="3" label="Hidden" labelFirst />
        </Specimen>
      </Panel>

      <Panel title="Photos and shots (DS05)">
        <Specimen label="shot progress">
          {[0, 2, 5].map((taken) => (
            <div key={taken} className="w-40">
              <ShotProgress taken={taken} />
            </div>
          ))}
        </Specimen>
        <Specimen label="shot numbers and empty slots">
          {[1, 2, 3].map((n) => (
            <ShotNumber key={n} n={n} />
          ))}
          <span className="block h-28 w-22">
            <EmptySlotFace n={4} next />
          </span>
          <span className="block h-28 w-22">
            <EmptySlotFace n={5} />
          </span>
        </Specimen>
        <Specimen label="five-shot teaser">
          <FiveShotTeaser className="w-80" />
        </Specimen>
        <Specimen label="avatars">
          {([30, 36, 40, 44] as const).map((size) => (
            <Avatar key={size} name="Ana Reyes" size={size} />
          ))}
        </Specimen>
      </Panel>
    </Section>
  );
}
