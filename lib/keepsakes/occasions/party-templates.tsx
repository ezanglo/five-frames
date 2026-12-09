import { FULL_SET_CANVAS, FULL_SET_SLOTS, singlePhotoWindow, SINGLE_CANVAS, THEME_IMAGE_BOXES } from "../geometry";
import {
  At,
  Block,
  Decor,
  Fragment,
  groundsOf,
  IMAGE_SCRIM,
  Img,
  lockupW,
  LockupOn,
  MattedSlot,
  Message,
  Meta,
  Name,
  OccasionCanvas,
  rectSvg,
  SlotPhotoBox,
  WHITE,
  withAlpha,
  zigzagPath,
  type FullSetProps,
  type SingleProps,
} from "./kit";

/**
 * Party (D33): gig night. Gig flyer, ticket stub, wristband and record sleeve for one photo;
 * mosaic, paste-up wall, ticket roll and light box for the five. Layout only: the look supplies
 * every colour and face.
 */

const W = SINGLE_CANVAS.width;
const H = SINGLE_CANVAS.height;
const FW = FULL_SET_CANVAS.width;
const FH = FULL_SET_CANVAS.height;

// ---------------------------------------------------------------------------- Gig flyer

function Flyer({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("party.flyer", photo.width, photo.height);
  const ground = THEME_IMAGE_BOXES["party.flyer"]!;
  const photoTop = 420;
  return (
    <OccasionCanvas input={input} target={target} background={g.night.bg} tone="night">
      {theme.image && (
        <>
          <Img square src={theme.image.src} width={ground.width} height={ground.height} focus={ground.focus} style={{ position: "absolute", left: 0, top: 0 }} />
          <Block x={0} y={0} w={W} h={H} color={withAlpha(theme.look.palette.night, IMAGE_SCRIM)} />
        </>
      )}
      {/* The slanted headline band. */}
      <div style={{ position: "absolute", left: -60, top: 110, width: W + 120, height: 250, display: "flex", background: g.fill.bg, transform: "rotate(-5deg)" }}>
        <At x={130} y={20} w={W - 140} h={210} style={{ alignItems: "center" }}>
          <Name input={input} target={target} steps={[96, 78, 62, 50]} color={g.fill.text} lineHeight={1} />
        </At>
      </div>
      <At x={(W - win.width) / 2} y={photoTop} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} />
      </At>
      <At x={(W - win.width) / 2} y={photoTop + win.height + 36} w={win.width - 200} style={{ flexDirection: "column", gap: 12 }}>
        <Meta date={event.date} hashtag={event.hashtag} ground={g.night} size={30} dateText="stamp" />
        <Message message={message} target={target} color={g.night.text} size={28} lines={1} />
      </At>
      <LockupOn ground={g.night} height={26} style={{ position: "absolute", left: (W + win.width) / 2 - lockupW(26), top: photoTop + win.height + 40 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Ticket stub

function Stub({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message } = input;
  const win = singlePhotoWindow("party.stub", photo.width, photo.height);
  const t = { x: (W - win.width) / 2 - 40, w: win.width + 80 };
  const stubH = 360;
  const tH = 40 + win.height + 40 + stubH;
  const y = Math.max(60, Math.round((H - tH) / 2));
  const tear = y + 40 + win.height + 40;
  return (
    <OccasionCanvas input={input} target={target} background={g.night.bg} tone="night">
      <Block x={t.x} y={y} w={t.w} h={tear - y} color={WHITE} />
      {/* The torn edge, then the stub in the accent with its date stamp. */}
      <Decor x={t.x} y={tear - 16} w={t.w} h={stubH + 16} svg={`<path d="${zigzagPath(0, t.w, 16, 28, -16, stubH + 16)}" fill="${g.fill.bg}"/>`} />
      <At x={t.x + 40} y={y + 40} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} />
      </At>
      <At x={t.x + 50} y={tear + 30} w={t.w - 100} h={stubH - 90} style={{ flexDirection: "column", justifyContent: "center", gap: 10 }}>
        {event.date && <div style={{ display: "flex", fontWeight: 800, fontSize: 64, lineHeight: 1, letterSpacing: "0.06em", color: g.fill.text }}>{event.date.stamp}</div>}
        <Name input={input} target={target} steps={[54, 46, 40, 34]} color={g.fill.text} />
        <Message message={message} target={target} color={g.fill.text} size={24} lines={1} />
        {event.hashtag && <Meta date={null} hashtag={event.hashtag} ground={g.fill} size={26} />}
      </At>
      <LockupOn ground={g.night} height={26} style={{ position: "absolute", left: W - 72 - lockupW(26), top: H - 84 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Wristband

function Wristband({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("party.wristband", photo.width, photo.height);
  const photoTop = 80;
  const bandTop = Math.min(photoTop + win.height + 70, 1000);
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      <Block x={(W - win.width) / 2 - 18} y={photoTop - 18} w={win.width + 36} h={win.height + 36} color={WHITE} radius={6} style={{ border: `2px solid ${withAlpha(theme.look.palette.ink, 0.12)}` }} />
      <At x={(W - win.width) / 2} y={photoTop} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} />
      </At>
      {/* The band crosses the canvas below the photo, with its snap and holes. */}
      <div style={{ position: "absolute", left: -80, top: bandTop, width: W + 160, height: 220, display: "flex", background: g.fill.bg, transform: "rotate(-4deg)" }}>
        <Decor x={140} y={90} w={60} h={40} svg={`<circle cx="20" cy="20" r="14" fill="${theme.accent.tint}"/><circle cx="48" cy="20" r="8" fill="${theme.accent.tint}"/>`} />
        <At x={240} y={30} w={W - 330} h={160} style={{ flexDirection: "column", justifyContent: "center", gap: 8 }}>
          <Name input={input} target={target} steps={[60, 50, 42, 36]} lines={1} color={g.fill.text} />
          <Meta date={event.date} hashtag={event.hashtag} ground={g.fill} size={26} dateText="stamp" />
        </At>
      </div>
      <At x={110} y={bandTop + 280} w={W - 220 - 160}>
        <Message message={message} target={target} color={g.paper.text} size={30} lines={2} />
      </At>
      <LockupOn ground={g.paper} height={26} style={{ position: "absolute", left: W - 72 - lockupW(26), top: H - 88 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Record sleeve

function Sleeve({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("party.sleeve", photo.width, photo.height);
  const sleeve = { x: 90, y: 120, s: 780 };
  const disc = 740;
  const grooves = [0.48, 0.42, 0.36, 0.3, 0.24]
    .map((k) => `<circle cx="${disc / 2}" cy="${disc / 2}" r="${disc * k}" fill="none" stroke="${withAlpha(WHITE, 0.12)}" stroke-width="2"/>`)
    .join("");
  return (
    <OccasionCanvas input={input} target={target} background={g.deep.bg} tone="night">
      <Decor x={sleeve.x + sleeve.s - disc / 2 + 40} y={sleeve.y + 20} w={disc} h={disc} svg={`<circle cx="${disc / 2}" cy="${disc / 2}" r="${disc / 2}" fill="${theme.look.palette.night}" stroke="${withAlpha(WHITE, 0.2)}" stroke-width="3"/>${grooves}<circle cx="${disc / 2}" cy="${disc / 2}" r="${disc * 0.17}" fill="${theme.accent.base}"/><circle cx="${disc / 2}" cy="${disc / 2}" r="10" fill="${theme.look.palette.night}"/>`} />
      <Block x={sleeve.x} y={sleeve.y} w={sleeve.s} h={sleeve.s} color={g.paper.bg} />
      <At x={sleeve.x + (sleeve.s - win.width) / 2} y={sleeve.y + (sleeve.s - win.height) / 2} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} />
      </At>
      <At x={sleeve.x} y={sleeve.y + sleeve.s + 50} w={W - 2 * sleeve.x} style={{ flexDirection: "column", gap: 12 }}>
        <Name input={input} target={target} steps={[72, 60, 50, 42]} color={g.deep.text} />
        <Message message={message} target={target} color={g.deep.text} size={28} lines={1} />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.deep} size={28} />
      </At>
      <LockupOn ground={g.deep} height={26} style={{ position: "absolute", left: W - 72 - lockupW(26), top: H - 88 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Mosaic

function Mosaic({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos } = input;
  const slots = FULL_SET_SLOTS["party.mosaic"];
  return (
    <OccasionCanvas input={input} target={target} background={g.night.bg} tone="night">
      {photos.map((photo, i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={photo} />
      ))}
      <At x={772} y={1124} w={368} h={470} style={{ background: g.fill.bg, flexDirection: "column", justifyContent: "flex-end", padding: 34, gap: 12 }}>
        <Name input={input} target={target} steps={[56, 46, 40, 34]} lines={5} color={g.fill.text} />
      </At>
      <At x={60} y={1636} w={FW - 120 - 200} style={{ alignItems: "center" }}>
        <Meta date={event.date} hashtag={event.hashtag} ground={g.night} size={30} dateText="stamp" />
      </At>
      <LockupOn ground={g.night} height={28} style={{ position: "absolute", left: FW - 60 - lockupW(28), top: 1642 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Paste-up wall

const PASTE_ROTATION = [-2, 2.5, 1.5, -2, -1] as const;

function PasteUp({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["party.pasteup"];
  const tape = withAlpha(theme.look.palette.paper, 0.75);
  return (
    <OccasionCanvas input={input} target={target} background={g.deep.bg} tone="night">
      {photos.map((photo, i) => {
        const r = slots[i];
        return (
          <Fragment key={i}>
            <MattedSlot rect={r} photo={photo} pad={16} paper={WHITE} rotate={PASTE_ROTATION[i]} />
            <Block x={r.x + r.width / 2 - 70} y={r.y - 34} w={140} h={40} color={tape} style={{ transform: `rotate(${-PASTE_ROTATION[i] * 2}deg)` }} />
          </Fragment>
        );
      })}
      <div style={{ position: "absolute", left: 640, top: 1450, width: 470, height: 280, display: "flex", background: g.fill.bg, transform: "rotate(1.5deg)" }}>
        <At x={34} y={26} w={402} h={228} style={{ flexDirection: "column", justifyContent: "center", gap: 10 }}>
          <Name input={input} target={target} steps={[54, 46, 38, 32]} lines={3} color={g.fill.text} />
          <Meta date={event.date} hashtag={event.hashtag} ground={g.fill} size={24} dateText="stamp" />
        </At>
      </div>
      <LockupOn ground={g.deep} height={26} style={{ position: "absolute", left: 640, top: 1400 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Ticket roll

function TicketRoll({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["party.ticketroll"];
  const strip = { x: 140, w: 620 };
  const perf = slots
    .slice(1)
    .map((r) => rectSvg(0, r.y - 30, strip.w, 3, theme.look.palette.ink, ' fill-opacity=".35"'))
    .join("");
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      <Block x={strip.x + 10} y={0} w={strip.w} h={FH} color={withAlpha(theme.look.palette.ink, 0.1)} />
      <Block x={strip.x} y={0} w={strip.w} h={FH} color={g.fill.bg} />
      <Decor x={strip.x} y={0} w={strip.w} h={FH} svg={perf} />
      {photos.map((photo, i) => {
        const r = slots[i];
        return (
          <Fragment key={i}>
            <Block x={r.x - 10} y={r.y - 10} w={r.width + 20} h={r.height + 20} color={WHITE} />
            <SlotPhotoBox rect={r} photo={photo} />
            <Decor x={r.x + r.width + 34} y={r.y} w={110} h={r.height} svg={Array.from({ length: 12 }, (_, k) => rectSvg(k * 9, 0, k % 3 ? 3 : 6, r.height, theme.accent.fillText, ' fill-opacity=".5"')).join("")} />
          </Fragment>
        );
      })}
      <At x={810} y={90} w={330} h={1300} style={{ flexDirection: "column", gap: 18 }}>
        <Name input={input} target={target} steps={[64, 54, 46, 38]} lines={6} color={g.tint.text} />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.tint} size={26} column dateText="stamp" gap={8} />
      </At>
      <LockupOn ground={g.tint} height={26} style={{ position: "absolute", left: 810, top: 1680 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Light box

function LightBox({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["party.lightbox"];
  const box = { x: 90, y: 130, w: 1020, h: 1080 };
  const bulbs: string[] = [];
  const step = 60;
  for (let x = 30; x < box.w; x += step) bulbs.push(`<circle cx="${x}" cy="30" r="11"/>`, `<circle cx="${x}" cy="${box.h - 30}" r="11"/>`);
  for (let y = 30 + step; y < box.h - 30; y += step) bulbs.push(`<circle cx="30" cy="${y}" r="11"/>`, `<circle cx="${box.w - 30}" cy="${y}" r="11"/>`);
  return (
    <OccasionCanvas input={input} target={target} background={g.night.bg} tone="night">
      <Block x={box.x} y={box.y} w={box.w} h={box.h} color={g.fill.bg} radius={20} />
      <Decor x={box.x} y={box.y} w={box.w} h={box.h} svg={`<g fill="${theme.accent.tint}">${bulbs.join("")}</g>`} />
      {photos.map((photo, i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={photo} radius={6} />
      ))}
      <At x={90} y={1270} w={FW - 180} style={{ flexDirection: "column", alignItems: "center", gap: 16 }}>
        <Name input={input} target={target} steps={[96, 78, 62, 50]} color={g.night.text} align="center" lineHeight={1} />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.night} size={30} align="center" dateText="stamp" />
      </At>
      <LockupOn ground={g.night} height={28} style={{ position: "absolute", left: (FW - lockupW(28)) / 2, top: 1680 }} />
    </OccasionCanvas>
  );
}

export const PARTY_SINGLE_TEMPLATES = {
  "party.flyer": Flyer,
  "party.stub": Stub,
  "party.wristband": Wristband,
  "party.sleeve": Sleeve,
};

export const PARTY_FULL_SET_TEMPLATES = {
  "party.mosaic": Mosaic,
  "party.pasteup": PasteUp,
  "party.ticketroll": TicketRoll,
  "party.lightbox": LightBox,
};
