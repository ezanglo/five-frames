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
  Message,
  Meta,
  Name,
  OccasionCanvas,
  rectSvg,
  SlotPhotoBox,
  WHITE,
  withAlpha,
  type FullSetProps,
  type SingleProps,
} from "./kit";

/**
 * Corporate (D33): the conference kit. Lanyard badge, press photo, slide and report cover for one
 * photo; team wall, slide deck, agenda and report spread for the five. Layout only: the look
 * supplies every colour and face.
 */

const W = SINGLE_CANVAS.width;
const H = SINGLE_CANVAS.height;
const FW = FULL_SET_CANVAS.width;

// ---------------------------------------------------------------------------- Lanyard badge

function Badge({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("corporate.badge", photo.width, photo.height);
  const card = { x: 190, y: 250, w: 700, h: 1040 };
  const photoTop = card.y + 150;
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      {/* Strap, clip, then the card with its colour header. */}
      <Block x={W / 2 - 50} y={0} w={100} h={card.y + 10} color={g.fill.bg} />
      <Block x={W / 2 - 60} y={card.y - 40} w={120} h={70} color={theme.look.palette.muted} radius={12} />
      <Block x={card.x + 10} y={card.y + 14} w={card.w} h={card.h} color={withAlpha(theme.look.palette.ink, 0.12)} radius={26} />
      <Block x={card.x} y={card.y} w={card.w} h={card.h} color={WHITE} radius={26} />
      <Block x={card.x} y={card.y} w={card.w} h={110} color={g.fill.bg} radius={26} style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }} />
      <Block x={W / 2 - 50} y={card.y + 30} w={100} h={18} color={WHITE} radius={9} />
      <At x={(W - win.width) / 2} y={photoTop} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} style={{ borderRadius: 10 }} />
      </At>
      <At x={card.x + 60} y={photoTop + win.height + 34} w={card.w - 120} style={{ flexDirection: "column", alignItems: "center", gap: 10 }}>
        <Name input={input} target={target} steps={[54, 46, 40, 34]} color={g.white.text} align="center" />
        <Message message={message} target={target} color={g.white.soft} size={24} lines={1} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.white} size={24} align="center" />
      </At>
      <LockupOn ground={g.white} height={24} style={{ position: "absolute", left: (W - lockupW(24)) / 2, top: card.y + card.h - 64 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Press photo

function Press({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("corporate.press", photo.width, photo.height);
  const ink = theme.look.palette.ink;
  const photoTop = 150;
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      {/* Dateline row and the heavy rule of a news page. */}
      <At x={64} y={70} w={W - 128} h={44} style={{ alignItems: "center" }}>
        <Meta date={event.date} hashtag={null} ground={g.paper} size={24} dateText="long" />
      </At>
      <Block x={64} y={122} w={W - 128} h={6} color={ink} />
      <At x={(W - win.width) / 2} y={photoTop} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} />
      </At>
      <Block x={64} y={photoTop + win.height + 20} w={W - 128} h={2} color={withAlpha(ink, 0.4)} />
      <At x={64} y={photoTop + win.height + 44} w={W - 128} style={{ flexDirection: "column", gap: 10 }}>
        <Name input={input} target={target} steps={[64, 54, 46, 38]} color={g.paper.text} />
        <Message message={message} target={target} color={g.paper.soft} size={26} lines={1} />
        {event.hashtag && <Meta date={null} hashtag={event.hashtag} ground={g.paper} size={24} />}
      </At>
      <LockupOn ground={g.paper} height={24} style={{ position: "absolute", left: W - 64 - lockupW(24), top: 82 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Slide

function Slide({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("corporate.slide", photo.width, photo.height);
  const slide = { x: 60, y: 200, w: 960, h: 720 };
  const right = { x: slide.x + 380, w: slide.w - 380 - 40 };
  return (
    <OccasionCanvas input={input} target={target} background={g.night.bg} tone="night">
      <Block x={slide.x} y={slide.y} w={slide.w} h={slide.h} color={WHITE} radius={8} />
      <Block x={slide.x + 50} y={slide.y + 60} w={80} h={10} color={theme.accent.base} />
      <At x={slide.x + 50} y={slide.y + 100} w={300} h={slide.h - 200} style={{ flexDirection: "column", gap: 18 }}>
        <Name input={input} target={target} steps={[54, 46, 38, 32]} lines={5} color={g.white.text} />
        <Message message={message} target={target} color={g.white.soft} size={24} lines={3} />
      </At>
      <At x={right.x + (right.w - win.width) / 2} y={slide.y + (slide.h - win.height) / 2} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} style={{ borderRadius: 4 }} />
      </At>
      <At x={slide.x + 50} y={slide.y + slide.h - 70} w={300} h={40} style={{ alignItems: "center" }}>
        <LockupOn ground={g.white} height={22} />
      </At>
      {/* The presenter's progress bar under the slide. */}
      <Block x={slide.x} y={slide.y + slide.h + 40} w={slide.w} h={8} color={withAlpha(WHITE, 0.2)} radius={4} />
      <Block x={slide.x} y={slide.y + slide.h + 40} w={slide.w * 0.62} h={8} color={theme.accent.base} radius={4} />
      <At x={slide.x} y={slide.y + slide.h + 90} w={slide.w} style={{ flexDirection: "column", gap: 12 }}>
        <Meta date={event.date} hashtag={event.hashtag} ground={g.night} size={30} />
      </At>
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Report cover

function Report({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("corporate.report", photo.width, photo.height);
  const head = THEME_IMAGE_BOXES["corporate.report"]!;
  const photoTop = head.height + 60;
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      <Block x={0} y={0} w={W} h={head.height} color={g.deep.bg} />
      {theme.image && (
        <>
          <Img square src={theme.image.src} width={head.width} height={head.height} focus={head.focus} style={{ position: "absolute", left: 0, top: 0 }} />
          <Block x={0} y={0} w={W} h={head.height} color={withAlpha(theme.look.palette.deep, IMAGE_SCRIM)} />
        </>
      )}
      <Block x={64} y={90} w={100} h={10} color={theme.accent.base} />
      <At x={64} y={130} w={W - 128} h={head.height - 200} style={{ flexDirection: "column", justifyContent: "flex-end", gap: 16 }}>
        <Name input={input} target={target} steps={[84, 70, 58, 48]} color={g.deep.text} />
        <Meta date={event.date} hashtag={null} ground={g.deep} size={28} dateText="long" />
      </At>
      <At x={64} y={photoTop} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} />
      </At>
      <At x={64} y={photoTop + win.height + 30} w={W - 128 - 200} style={{ flexDirection: "column", gap: 8 }}>
        <Message message={message} target={target} color={g.paper.text} size={26} lines={1} />
        {event.hashtag && <Meta date={null} hashtag={event.hashtag} ground={g.paper} size={26} />}
      </At>
      <LockupOn ground={g.paper} height={24} style={{ position: "absolute", left: W - 64 - lockupW(24), top: H - 84 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Team wall

function TeamWall({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["corporate.teamwall"];
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      <At x={60} y={80} w={FW - 120} h={120} style={{ alignItems: "flex-end", justifyContent: "space-between", gap: 24 }}>
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={30} />
        <LockupOn ground={g.paper} height={28} />
      </At>
      <Block x={60} y={222} w={FW - 120} h={4} color={theme.look.palette.ink} />
      {photos.map((photo, i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={photo} radius={4} />
      ))}
      <At x={820} y={900} w={320} h={600} style={{ background: g.deep.bg, borderRadius: 4, flexDirection: "column", justifyContent: "flex-end", padding: 34, gap: 18 }}>
        <div style={{ display: "flex", width: 60, height: 8, background: theme.accent.base }} />
        <Name input={input} target={target} steps={[54, 46, 40, 34]} lines={6} color={g.deep.text} />
      </At>
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Slide deck

function Deck({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["corporate.deck"];
  return (
    <OccasionCanvas input={input} target={target} background={g.deep.bg} tone="night">
      <At x={60} y={80} w={FW - 120 - 200} h={90} style={{ alignItems: "center" }}>
        <Name input={input} target={target} steps={[56, 48, 40, 34]} lines={1} color={g.deep.text} />
      </At>
      <LockupOn ground={g.deep} height={28} style={{ position: "absolute", left: FW - 60 - lockupW(28), top: 112 }} />
      <Block x={slots[0].x - 12} y={slots[0].y - 12} w={slots[0].width + 24} h={slots[0].height + 24} color={WHITE} radius={10} />
      <SlotPhotoBox rect={slots[0]} photo={photos[0]} radius={4} />
      {photos.slice(1).map((photo, i) => {
        const r = slots[i + 1];
        return (
          <Fragment key={i}>
            <Block x={r.x - 6} y={r.y - 6} w={r.width + 12} h={r.height + 12} color={i === 0 ? theme.accent.base : withAlpha(WHITE, 0.25)} radius={6} />
            <SlotPhotoBox rect={r} photo={photo} radius={3} />
          </Fragment>
        );
      })}
      <Block x={60} y={1240} w={FW - 120} h={8} color={withAlpha(WHITE, 0.2)} radius={4} />
      <Block x={60} y={1240} w={(FW - 120) * 0.2} h={8} color={theme.accent.base} radius={4} />
      <At x={60} y={1300} w={FW - 120} style={{ flexDirection: "column", gap: 14 }}>
        <Meta date={event.date} hashtag={event.hashtag} ground={g.deep} size={34} column dateText="long" gap={12} />
      </At>
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Agenda

function Agenda({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["corporate.agenda"];
  const line = theme.look.palette.ink;
  const ticks = slots.map((r) => `<circle cx="20" cy="${r.y + r.height / 2}" r="14" fill="${theme.accent.base}"/><rect x="34" y="${r.y + r.height / 2 - 1.5}" width="60" height="3" fill="${line}" fill-opacity=".4"/>`).join("");
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      <Decor x={140} y={0} w={120} h={1800} svg={`${rectSvg(18, 80, 4, 1640, line, ' fill-opacity=".3"')}${ticks}`} />
      {photos.map((photo, i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={photo} radius={4} />
      ))}
      <At x={750} y={120} w={390} h={1200} style={{ flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", width: 60, height: 8, background: theme.accent.base }} />
        <Name input={input} target={target} steps={[60, 50, 42, 36]} lines={6} color={g.paper.text} />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={26} column dateText="long" gap={8} />
      </At>
      <LockupOn ground={g.paper} height={26} style={{ position: "absolute", left: 750, top: 1664 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Report spread

function ReportSpread({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos } = input;
  const slots = FULL_SET_SLOTS["corporate.reportspread"];
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      {photos.map((photo, i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={photo} />
      ))}
      <At x={800} y={1260} w={340} h={420} style={{ background: g.fill.bg, flexDirection: "column", justifyContent: "space-between", padding: 30 }}>
        <Name input={input} target={target} steps={[50, 42, 36, 30]} lines={5} color={g.fill.text} />
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Meta date={event.date} hashtag={event.hashtag} ground={g.fill} size={22} column dateText="stamp" gap={6} />
          <LockupOn ground={g.fill} height={22} />
        </div>
      </At>
    </OccasionCanvas>
  );
}

export const CORPORATE_SINGLE_TEMPLATES = {
  "corporate.badge": Badge,
  "corporate.press": Press,
  "corporate.slide": Slide,
  "corporate.report": Report,
};

export const CORPORATE_FULL_SET_TEMPLATES = {
  "corporate.teamwall": TeamWall,
  "corporate.deck": Deck,
  "corporate.agenda": Agenda,
  "corporate.reportspread": ReportSpread,
};
