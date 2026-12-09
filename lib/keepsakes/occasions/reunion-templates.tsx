import { FULL_SET_CANVAS, FULL_SET_SLOTS, singlePhotoWindow, SINGLE_CANVAS } from "../geometry";
import type { KeepsakeDate } from "../context";
import {
  At,
  Block,
  Decor,
  Fragment,
  groundsOf,
  Img,
  lockupW,
  LockupOn,
  MattedSlot,
  Message,
  Meta,
  Name,
  OccasionCanvas,
  perforation,
  rectSvg,
  scallopRectPath,
  SlotPhotoBox,
  WHITE,
  withAlpha,
  type FullSetProps,
  type Ground,
  type SingleProps,
} from "./kit";

/**
 * Reunion & trips (D33): the travel scrapbook. Postage stamp, luggage tag, scrapbook page and
 * snapshot for one photo; contact sheet, scrapbook spread, stamp sheet and itinerary for the five.
 * A stamp or postmark carries the date and hashtag only, never a place. Layout only: the look
 * supplies every colour and face.
 */

const W = SINGLE_CANVAS.width;
const H = SINGLE_CANVAS.height;
const FW = FULL_SET_CANVAS.width;
const FH = FULL_SET_CANVAS.height;

/** A postmark: two rings and wavy cancel lines, with the date stamp and hashtag inside. */
function Postmark({ x, y, size, date, hashtag, ground, ink }: { x: number; y: number; size: number; date: KeepsakeDate | null; hashtag: string | null; ground: Ground; ink: string }) {
  const r = size / 2;
  const waves = [0, 1, 2]
    .map((k) => `<path d="M${size - 26} ${r - 30 + k * 30}q9 -8 18 0t18 0t18 0" fill="none" stroke="${ink}" stroke-opacity=".45" stroke-width="4"/>`)
    .join("");
  return (
    <>
      <Decor x={x} y={y} w={size + 40} h={size} svg={`<circle cx="${r}" cy="${r}" r="${r - 3}" fill="none" stroke="${ink}" stroke-opacity=".55" stroke-width="5"/><circle cx="${r}" cy="${r}" r="${r - 22}" fill="none" stroke="${ink}" stroke-opacity=".35" stroke-width="2"/>${waves}`} />
      <At x={x + 30} y={y + 30} w={size - 60} h={size - 60} style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
        {date && <div style={{ display: "flex", fontWeight: 800, fontSize: Math.round(size * 0.13), letterSpacing: "0.04em", color: ground.text }}>{date.stamp}</div>}
        {hashtag && <Meta date={null} hashtag={hashtag} ground={ground} size={Math.round(size * 0.085)} align="center" />}
      </At>
    </>
  );
}

// ---------------------------------------------------------------------------- Postage stamp

function Stamp({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("reunion.stamp", photo.width, photo.height);
  const pad = 36;
  const sw = win.width + 2 * pad;
  const sh = win.height + 2 * pad;
  const sx = (W - sw) / 2;
  const mark = 270;
  // Stamp and postmark sit centred on the canvas together.
  const sy = Math.max(80, Math.round((H - (sh + 50 + mark)) / 2) - 20);
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      <Block x={sx} y={sy} w={sw} h={sh} color={WHITE} />
      {/* Perforations: circles of the ground colour bitten out of the stamp's edge. */}
      <Decor x={sx - 12} y={sy - 12} w={sw + 24} h={sh + 24} svg={perforation(12, 12, sw, sh, 11, 34, g.tint.bg)} />
      <At x={sx + pad} y={sy + pad} w={win.width} h={win.height}>
        <Img square src={photo.src} width={win.width} height={win.height} />
      </At>
      <Postmark x={80} y={sy + sh + 50} size={mark} date={event.date} hashtag={event.hashtag} ground={g.tint} ink={theme.look.palette.ink} />
      <At x={80 + mark + 40} y={sy + sh + 60} w={W - 80 - mark - 40 - 72} h={mark - 20} style={{ flexDirection: "column", justifyContent: "center", gap: 12 }}>
        <Name input={input} target={target} steps={[60, 50, 42, 36]} lines={3} color={g.tint.text} />
        <Message message={message} target={target} color={g.tint.text} size={26} lines={1} />
      </At>
      <LockupOn ground={g.tint} height={24} style={{ position: "absolute", left: W - 72 - lockupW(24), top: H - 80 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Luggage tag

function Luggage({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("reunion.luggage", photo.width, photo.height);
  const tag = { x: 180, y: 150, w: 720, h: 1130 };
  const cut = 110;
  const shape = `M${cut} 0H${tag.w - cut}L${tag.w} ${cut}V${tag.h - 30}Q${tag.w} ${tag.h} ${tag.w - 30} ${tag.h}H30Q0 ${tag.h} 0 ${tag.h - 30}V${cut}Z`;
  const photoTop = tag.y + 190;
  const rule = withAlpha(theme.look.palette.ink, 0.35);
  return (
    <OccasionCanvas input={input} target={target} background={g.fill.bg} tone="fill">
      <Decor x={0} y={0} w={W} h={tag.y + 90} svg={`<path d="M${W / 2} ${tag.y + 70}C${W / 2 + 60} ${tag.y - 40} ${W / 2 + 260} 40 ${W / 2 + 420} 0" fill="none" stroke="${theme.accent.fillText}" stroke-opacity=".7" stroke-width="7" stroke-linecap="round"/>`} />
      <Decor x={tag.x + 10} y={tag.y + 14} w={tag.w} h={tag.h} svg={`<path d="${shape}" fill="${withAlpha(theme.look.palette.ink, 0.18)}"/>`} />
      <Decor x={tag.x} y={tag.y} w={tag.w} h={tag.h} svg={`<path d="${shape}" fill="${g.paper.bg}"/><circle cx="${tag.w / 2}" cy="70" r="30" fill="${g.fill.bg}" stroke="${theme.look.palette.detail}" stroke-width="10"/>`} />
      <At x={(W - win.width) / 2} y={photoTop} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} style={{ borderRadius: 4 }} />
      </At>
      {/* Filled-in form lines: the name, then date and hashtag. */}
      <At x={tag.x + 50} y={photoTop + win.height + 36} w={tag.w - 100} style={{ flexDirection: "column", gap: 14, borderBottom: `3px solid ${rule}`, paddingBottom: 14 }}>
        <Name input={input} target={target} steps={[54, 46, 40, 34]} color={g.paper.text} />
      </At>
      <At x={tag.x + 50} y={photoTop + win.height + 36 + 150} w={tag.w - 100} style={{ flexDirection: "column", gap: 10 }}>
        <Message message={message} target={target} color={g.paper.soft} size={24} lines={1} />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={24} />
      </At>
      <LockupOn ground={g.paper} height={22} style={{ position: "absolute", left: tag.x + tag.w - 50 - lockupW(22), top: tag.y + tag.h - 56 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Scrapbook page

function Scrapbook({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("reunion.scrapbook", photo.width, photo.height);
  const grid: string[] = [];
  for (let x = 40; x < W; x += 40) grid.push(rectSvg(x, 0, 1.5, H, theme.look.palette.detail, ' fill-opacity=".14"'));
  for (let y = 40; y < H; y += 40) grid.push(rectSvg(0, y, W, 1.5, theme.look.palette.detail, ' fill-opacity=".14"'));
  const px = (W - win.width) / 2;
  const py = 90;
  const tape = withAlpha(theme.accent.base, 0.55);
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      <Decor x={0} y={0} w={W} h={H} svg={grid.join("")} />
      <div style={{ position: "absolute", left: px - 20, top: py - 20, width: win.width + 40, height: win.height + 40, display: "flex", transform: "rotate(-2deg)" }}>
        <Block x={0} y={0} w={win.width + 40} h={win.height + 40} color={WHITE} />
        <At x={20} y={20} w={win.width} h={win.height}>
          <Img src={photo.src} width={win.width} height={win.height} />
        </At>
      </div>
      <Block x={px - 60} y={py - 30} w={180} h={50} color={tape} style={{ transform: "rotate(-38deg)" }} />
      <Block x={px + win.width - 110} y={py + win.height - 10} w={180} h={50} color={tape} style={{ transform: "rotate(-38deg)" }} />
      {/* The torn note with the name. */}
      <div style={{ position: "absolute", left: 160, top: Math.min(py + win.height + 90, 1000), width: 760, height: 240, display: "flex", transform: "rotate(1.5deg)" }}>
        <Decor x={0} y={0} w={760} h={240} svg={`<path d="${scallopRectPath(0, 0, 760, 240, 5)}" fill="${g.tint.bg}"/>`} />
        <At x={40} y={24} w={680} h={192} style={{ flexDirection: "column", justifyContent: "center", gap: 10 }}>
          <Name input={input} target={target} steps={[54, 46, 40, 34]} color={g.tint.text} />
          <Message message={message} target={target} color={g.tint.text} size={24} lines={1} />
          <Meta date={event.date} hashtag={event.hashtag} ground={g.tint} size={24} />
        </At>
      </div>
      <LockupOn ground={g.paper} height={24} style={{ position: "absolute", left: W - 72 - lockupW(24), top: H - 84 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Snapshot

function Snapshot({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("reunion.snapshot", photo.width, photo.height);
  const pad = 34;
  const sw = win.width + 2 * pad;
  const sh = win.height + 2 * pad;
  const sx = (W - sw) / 2;
  const sy = 100;
  const corner = (cx: number, cy: number, rot: number) => (
    <Decor x={cx} y={cy} w={90} h={90} svg={`<path d="M0 0H90L0 90Z" fill="${theme.look.palette.paper}" fill-opacity=".85"/>`} style={{ transform: `rotate(${rot}deg)` }} />
  );
  return (
    <OccasionCanvas input={input} target={target} background={g.night.bg} tone="night">
      <Decor x={sx - 8} y={sy - 8} w={sw + 16} h={sh + 16} svg={`<path d="${scallopRectPath(8, 8, sw, sh, 6)}" fill="${WHITE}"/>`} />
      <At x={sx + pad} y={sy + pad} w={win.width} h={win.height}>
        <Img square src={photo.src} width={win.width} height={win.height} />
      </At>
      {/* Photo corners holding the print to the album page. */}
      {corner(sx - 22, sy - 22, 0)}
      {corner(sx + sw - 68, sy - 22, 90)}
      {corner(sx + sw - 68, sy + sh - 68, 180)}
      {corner(sx - 22, sy + sh - 68, 270)}
      <At x={sx} y={sy + sh + 50} w={sw} style={{ flexDirection: "column", gap: 12 }}>
        <Name input={input} target={target} steps={[60, 52, 44, 36]} color={g.night.text} />
        <Message message={message} target={target} color={g.night.text} size={26} lines={1} />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.night} size={26} />
      </At>
      <LockupOn ground={g.night} height={24} style={{ position: "absolute", left: W - 72 - lockupW(24), top: H - 84 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Contact sheet

function ContactSheet({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["reunion.contactsheet"];
  const bands = [120, 620, 1120];
  const holes = (y: number) => {
    const out: string[] = [];
    for (let x = 90; x < FW - 80; x += 46) out.push(rectSvg(x, y + 26, 24, 16, WHITE, ' rx="3" fill-opacity=".55"'), rectSvg(x, y + 398, 24, 16, WHITE, ' rx="3" fill-opacity=".55"'));
    return out.join("");
  };
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      {bands.map((y) => (
        <Block key={y} x={70} y={y} w={FW - 140} h={440} color={theme.look.palette.night} />
      ))}
      <Decor x={0} y={0} w={FW} h={FH} svg={bands.map(holes).join("")} />
      {photos.map((photo, i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={photo} square />
      ))}
      {/* The last frame of the strip is the label: name, date, hashtag in grease pencil colour. */}
      <At x={630} y={1190} w={450} h={300} style={{ border: `4px solid ${theme.accent.onDark}`, flexDirection: "column", justifyContent: "center", padding: 28, gap: 12 }}>
        <Name input={input} target={target} steps={[50, 42, 36, 30]} lines={3} color={g.night.text} />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.night} size={22} dateText="stamp" />
      </At>
      <LockupOn ground={g.paper} height={28} style={{ position: "absolute", left: 70, top: 1640 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Scrapbook spread

const SPREAD_ROTATION = [-3, 2, 2, -2, -1.5] as const;

function ScrapSpread({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["reunion.scrapspread"];
  const tape = withAlpha(theme.accent.base, 0.5);
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      {photos.map((photo, i) => {
        const r = slots[i];
        return (
          <Fragment key={i}>
            <MattedSlot rect={r} photo={photo} pad={16} paper={WHITE} rotate={SPREAD_ROTATION[i]} shadow={withAlpha(theme.look.palette.ink, 0.1)} />
            <Block x={r.x - 40} y={r.y - 20} w={130} h={42} color={tape} style={{ transform: "rotate(-35deg)" }} />
          </Fragment>
        );
      })}
      <div style={{ position: "absolute", left: 680, top: 1180, width: 430, height: 420, display: "flex", transform: "rotate(2deg)" }}>
        <Decor x={0} y={0} w={430} h={420} svg={`<path d="${scallopRectPath(0, 0, 430, 420, 5)}" fill="${g.paper.bg}"/>`} />
        <At x={36} y={36} w={358} h={348} style={{ flexDirection: "column", justifyContent: "center", gap: 14 }}>
          <Name input={input} target={target} steps={[56, 46, 40, 34]} lines={4} color={g.paper.text} />
          <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={24} column gap={6} />
        </At>
      </div>
      <LockupOn ground={g.tint} height={26} style={{ position: "absolute", left: 700, top: 1660 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Stamp sheet

function StampSheet({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos } = input;
  const slots = FULL_SET_SLOTS["reunion.stampsheet"];
  const name = { x: 630, y: 1360, width: 460, height: 330 };
  const m = 22;
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      {[...slots, name].map((r, i) => (
        <Fragment key={i}>
          <Block x={r.x - m} y={r.y - m} w={r.width + 2 * m} h={r.height + 2 * m} color={i === 5 ? g.fill.bg : WHITE} />
          <Decor x={r.x - m - 10} y={r.y - m - 10} w={r.width + 2 * m + 20} h={r.height + 2 * m + 20} svg={perforation(10, 10, r.width + 2 * m, r.height + 2 * m, 8, 26, g.tint.bg)} />
        </Fragment>
      ))}
      {photos.map((photo, i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={photo} square />
      ))}
      <At x={name.x} y={name.y} w={name.width} h={name.height} style={{ flexDirection: "column", justifyContent: "space-between", padding: 10 }}>
        <Name input={input} target={target} steps={[52, 44, 38, 32]} lines={3} color={g.fill.text} />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.fill} size={22} column dateText="stamp" gap={4} />
      </At>
      <LockupOn ground={g.tint} height={24} style={{ position: "absolute", left: FW - 110 - lockupW(24), top: 56 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Itinerary

function Itinerary({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["reunion.itinerary"];
  const pts = slots.map((r) => [r.x + r.width / 2, r.y + r.height / 2] as const);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    d += `C${x0} ${(y0 + y1) / 2} ${x1} ${(y0 + y1) / 2} ${x1} ${y1}`;
  }
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      <Decor x={0} y={0} w={FW} h={FH} svg={`<path d="${d}" fill="none" stroke="${theme.accent.base}" stroke-width="8" stroke-dasharray="4 18" stroke-linecap="round"/>`} />
      {photos.map((photo, i) => (
        <MattedSlot key={i} rect={slots[i]} photo={photo} pad={14} paper={WHITE} shadow={withAlpha(theme.look.palette.ink, 0.1)} />
      ))}
      <At x={630} y={90} w={480} h={290} style={{ flexDirection: "column", justifyContent: "center", gap: 14 }}>
        <Name input={input} target={target} steps={[64, 54, 46, 38]} lines={3} color={g.paper.text} />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={26} />
      </At>
      <LockupOn ground={g.paper} height={26} style={{ position: "absolute", left: 630, top: 1660 }} />
    </OccasionCanvas>
  );
}

export const REUNION_SINGLE_TEMPLATES = {
  "reunion.stamp": Stamp,
  "reunion.luggage": Luggage,
  "reunion.scrapbook": Scrapbook,
  "reunion.snapshot": Snapshot,
};

export const REUNION_FULL_SET_TEMPLATES = {
  "reunion.contactsheet": ContactSheet,
  "reunion.scrapspread": ScrapSpread,
  "reunion.stampsheet": StampSheet,
  "reunion.itinerary": Itinerary,
};
