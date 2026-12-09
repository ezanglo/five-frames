import { FULL_SET_CANVAS, FULL_SET_SLOTS, singlePhotoWindow, SINGLE_CANVAS } from "../geometry";
import {
  archPath,
  archTop,
  At,
  Block,
  Decor,
  Fragment,
  groundsOf,
  Img,
  lockupW,
  LockupOn,
  Message,
  Meta,
  Name,
  OccasionCanvas,
  scallopCirclePath,
  scallopRectPath,
  SlotPhotoBox,
  WHITE,
  withAlpha,
  type FullSetProps,
  type SingleProps,
} from "./kit";

/**
 * Christening & dedication (D33): the keepsake box. Soft arch, scalloped card, cloud and lace
 * doily for one photo; keepsake box, garland, scallop sheet and chapel window for the five.
 * Layout only: the look supplies every colour and face.
 */

const W = SINGLE_CANVAS.width;
const H = SINGLE_CANVAS.height;
const FW = FULL_SET_CANVAS.width;

function cloudPath(w: number, h: number): string {
  const b = h * 0.62;
  return `M0 ${h}V${b}C0 ${b - 90} 90 ${b - 150} 190 ${b - 120}C230 ${b - 260} 420 ${b - 300} 520 ${b - 190}C600 ${b - 330} ${w - 260} ${b - 300} ${w - 220} ${b - 150}C${w - 120} ${b - 220} ${w} ${b - 140} ${w} ${b - 20}V${h}Z`;
}

// ---------------------------------------------------------------------------- Soft arch

function SoftArch({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("christening.softarch", photo.width, photo.height);
  const panel = { x: 100, y: 70, w: 880, h: 1210 };
  const photoTop = 470;
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      <Decor x={panel.x} y={panel.y} w={panel.w} h={panel.h} svg={`<path d="${archPath(0, 0, panel.w, panel.h)}" fill="${g.paper.bg}"/><path d="${archPath(26, 26, panel.w - 52, panel.h - 52)}" fill="none" stroke="${theme.look.palette.detail}" stroke-opacity=".5" stroke-width="2" stroke-dasharray="3 9" stroke-linecap="round"/>`} />
      {/* The name sits in the arch's crown. */}
      <At x={240} y={240} w={W - 480} h={200} style={{ flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <Name input={input} target={target} steps={[60, 50, 42, 36]} color={g.paper.text} align="center" lineHeight={1.08} />
      </At>
      <At x={(W - win.width) / 2} y={photoTop} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} style={{ borderRadius: 18 }} />
      </At>
      <At x={180} y={photoTop + win.height + 40} w={W - 360} style={{ flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Message message={message} target={target} color={g.paper.text} size={28} lines={1} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={26} align="center" dateText="long" column gap={8} />
      </At>
      <LockupOn ground={g.paper} height={24} style={{ position: "absolute", left: (W - lockupW(24)) / 2, top: panel.y + panel.h - 70 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Scalloped card

function ScallopCard({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("christening.card", photo.width, photo.height);
  // The card grows with the photo and sits centred.
  const cardH = Math.min(1170, 80 + win.height + 50 + 340);
  const card = { x: 100, y: Math.max(90, Math.round((H - cardH) / 2)), w: 880, h: cardH };
  const photoTop = card.y + 80;
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      <Decor x={card.x - 20} y={card.y - 20} w={card.w + 40} h={card.h + 40} svg={`<path d="${scallopRectPath(20, 20, card.w, card.h, 22)}" fill="${WHITE}"/><rect x="50" y="50" width="${card.w - 60}" height="${card.h - 60}" fill="none" stroke="${theme.accent.base}" stroke-width="3"/>`} />
      <Block x={(W - win.width) / 2 - 10} y={photoTop - 10} w={win.width + 20} h={win.height + 20} color={g.tint.bg} radius={6} />
      <At x={(W - win.width) / 2} y={photoTop} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} style={{ borderRadius: 4 }} />
      </At>
      <At x={card.x + 80} y={photoTop + win.height + 50} w={card.w - 160} style={{ flexDirection: "column", alignItems: "center", gap: 14 }}>
        <Name input={input} target={target} steps={[60, 52, 44, 36]} color={g.white.text} align="center" />
        <Message message={message} target={target} color={g.white.soft} size={26} lines={1} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.white} size={26} align="center" />
      </At>
      <LockupOn ground={g.white} height={24} style={{ position: "absolute", left: (W - lockupW(24)) / 2, top: card.y + card.h - 80 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Cloud

function Cloud({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("christening.cloud", photo.width, photo.height);
  const photoTop = 90;
  const cloudTop = photoTop + win.height - 80;
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      <Block x={(W - win.width) / 2 - 16} y={photoTop - 16} w={win.width + 32} h={win.height + 32} color={WHITE} radius={30} />
      <At x={(W - win.width) / 2} y={photoTop} w={win.width} h={win.height} style={{ overflow: "hidden", borderRadius: 18 }}>
        <Img src={photo.src} width={win.width} height={win.height} />
      </At>
      <Decor x={0} y={cloudTop} w={W} h={H - cloudTop} svg={`<path d="${cloudPath(W, H - cloudTop)}" fill="${WHITE}" stroke="${withAlpha(theme.look.palette.detail, 0.4)}" stroke-width="3"/>`} />
      <At x={120} y={cloudTop + Math.round((H - cloudTop) * 0.62) - 40} w={W - 240} style={{ flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Name input={input} target={target} steps={[60, 52, 44, 36]} color={g.white.text} align="center" />
        <Message message={message} target={target} color={g.white.soft} size={26} lines={1} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.white} size={26} align="center" />
      </At>
      <LockupOn ground={g.white} height={24} style={{ position: "absolute", left: (W - lockupW(24)) / 2, top: H - 84 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Lace doily

function Doily({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("christening.doily", photo.width, photo.height);
  const cx = W / 2;
  const cy = 520;
  const r = 440;
  const lace = withAlpha(theme.look.palette.detail, 0.45);
  const holes = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    return `<circle cx="${cx + (r - 50) * Math.cos(a)}" cy="${cy + (r - 50) * Math.sin(a)}" r="10" fill="none" stroke="${lace}" stroke-width="3"/>`;
  }).join("");
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      <Decor x={0} y={0} w={W} h={1000} svg={`<path d="${scallopCirclePath(cx, cy, r, 40, 18)}" fill="${g.tint.bg}"/><circle cx="${cx}" cy="${cy}" r="${r - 90}" fill="none" stroke="${lace}" stroke-width="2"/>${holes}`} />
      <Block x={cx - win.width / 2 - 14} y={cy - win.height / 2 - 14} w={win.width + 28} h={win.height + 28} color={WHITE} />
      <At x={cx - win.width / 2} y={cy - win.height / 2} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} />
      </At>
      <At x={120} y={1010} w={W - 240} style={{ flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Name input={input} target={target} steps={[60, 52, 44, 36]} color={g.paper.text} align="center" />
        <Message message={message} target={target} color={g.paper.soft} size={26} lines={1} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={26} align="center" />
      </At>
      <LockupOn ground={g.paper} height={24} style={{ position: "absolute", left: (W - lockupW(24)) / 2, top: H - 84 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Keepsake box

function KeepsakeBox({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["christening.keepsakebox"];
  const name = { x: 620, y: 630, width: 490, height: 500 };
  const lid = withAlpha(theme.look.palette.ink, 0.08);
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      {/* Each compartment is sunk: a darker lip above it. */}
      {[...slots, name].map((r, i) => (
        <Block key={i} x={r.x - 14} y={r.y - 14} w={r.width + 28} h={r.height + 28} color={lid} radius={36} />
      ))}
      {photos.map((photo, i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={photo} radius={26} />
      ))}
      <At x={name.x} y={name.y} w={name.width} h={name.height} style={{ background: g.paper.bg, borderRadius: 26, flexDirection: "column", justifyContent: "center", alignItems: "center", padding: 40, gap: 16 }}>
        <Name input={input} target={target} steps={[60, 50, 42, 36]} lines={4} color={g.paper.text} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={24} align="center" column gap={6} />
        <LockupOn ground={g.paper} height={24} style={{ marginTop: 12 }} />
      </At>
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Garland

function Garland({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["christening.garland"];
  const string = theme.look.palette.muted;
  const peg = theme.accent.base;
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      <Decor x={0} y={0} w={FW} h={1000} svg={`<path d="M0 150Q${FW / 2} 330 ${FW} 150" fill="none" stroke="${string}" stroke-width="3"/><path d="M0 800Q${FW / 2} 940 ${FW} 800" fill="none" stroke="${string}" stroke-width="3"/>`} />
      {photos.map((photo, i) => {
        const r = slots[i];
        return (
          <Fragment key={i}>
            <Block x={r.x - 16} y={r.y - 16} w={r.width + 32} h={r.height + 56} color={WHITE} radius={4} style={{ boxShadow: "none" }} />
            <Block x={r.x + r.width / 2 - 12} y={r.y - 50} w={24} h={58} color={peg} radius={6} />
            <SlotPhotoBox rect={r} photo={photo} />
          </Fragment>
        );
      })}
      <At x={110} y={1490} w={FW - 220} style={{ flexDirection: "column", alignItems: "center", gap: 14 }}>
        <Name input={input} target={target} steps={[72, 60, 50, 42]} color={g.paper.text} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={28} align="center" />
      </At>
      <LockupOn ground={g.paper} height={28} style={{ position: "absolute", left: (FW - lockupW(28)) / 2, top: 1690 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Scallop sheet

function ScallopSheet({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos } = input;
  const slots = FULL_SET_SLOTS["christening.scallopsheet"];
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      <At x={120} y={80} w={FW - 240} h={150} style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 10 }}>
        <Name input={input} target={target} steps={[64, 54, 46, 38]} lines={1} color={g.tint.text} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.tint} size={26} align="center" />
      </At>
      {photos.map((photo, i) => {
        const r = slots[i];
        const m = 18;
        return (
          <Fragment key={i}>
            <Decor x={r.x - m - 8} y={r.y - m - 8} w={r.width + 2 * m + 16} h={r.height + 2 * m + 16} svg={`<path d="${scallopRectPath(8, 8, r.width + 2 * m, r.height + 2 * m, 12)}" fill="${WHITE}"/>`} />
            <SlotPhotoBox rect={r} photo={photo} radius={4} />
          </Fragment>
        );
      })}
      <LockupOn ground={g.tint} height={24} style={{ position: "absolute", left: FW - 120 - lockupW(24), top: 1730 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Chapel window

function ChapelWindow({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["christening.archwindow"];
  const panel = { x: 230, y: 70, w: 740, h: 1530 };
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      <Decor x={panel.x} y={panel.y} w={panel.w} h={panel.h} svg={`<path d="${archPath(0, 0, panel.w, panel.h)}" fill="${g.paper.bg}"/><path d="${archPath(20, 20, panel.w - 40, panel.h - 40)}" fill="none" stroke="${theme.accent.base}" stroke-width="4"/>`} />
      {photos.map((photo, i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={photo} {...(i === 0 ? { style: archTop(slots[0].width / 2) } : { radius: 6 })} />
      ))}
      <At x={110} y={1620} w={FW - 220} style={{ flexDirection: "column", alignItems: "center", gap: 8 }}>
        <Name input={input} target={target} steps={[56, 48, 40, 34]} lines={1} color={g.tint.text} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.tint} size={24} align="center" />
      </At>
      <LockupOn ground={g.paper} height={24} style={{ position: "absolute", left: (FW - lockupW(24)) / 2, top: 1556 }} />
    </OccasionCanvas>
  );
}

export const CHRISTENING_SINGLE_TEMPLATES = {
  "christening.softarch": SoftArch,
  "christening.card": ScallopCard,
  "christening.cloud": Cloud,
  "christening.doily": Doily,
};

export const CHRISTENING_FULL_SET_TEMPLATES = {
  "christening.keepsakebox": KeepsakeBox,
  "christening.garland": Garland,
  "christening.scallopsheet": ScallopSheet,
  "christening.archwindow": ChapelWindow,
};
