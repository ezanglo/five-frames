import { FULL_SET_CANVAS, FULL_SET_SLOTS, singlePhotoWindow, SINGLE_CANVAS } from "../geometry";
import {
  At,
  Block,
  bunting,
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
  SlotPhotoBox,
  WHITE,
  withAlpha,
  type FullSetProps,
  type SingleProps,
} from "./kit";

/**
 * Birthday (D33): the party table. Instant print, bunting, die-cut sticker and gift tag for one
 * photo; booth pair, sticker sheet, balloon bunch and party board for the five. Layout only: the
 * look supplies every colour and face.
 */

const W = SINGLE_CANVAS.width;
const H = SINGLE_CANVAS.height;
const FW = FULL_SET_CANVAS.width;

function dots(w: number, h: number, color: string, step = 44, r = 5): string {
  const out: string[] = [];
  for (let y = step / 2, row = 0; y < h; y += step, row++) {
    for (let x = row % 2 ? step : step / 2; x < w; x += step) out.push(`<circle cx="${x}" cy="${y}" r="${r}"/>`);
  }
  return `<g fill="${color}">${out.join("")}</g>`;
}

// ---------------------------------------------------------------------------- Instant print

function Instant({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("birthday.instant", photo.width, photo.height);
  const pad = 40;
  const lip = 230;
  const cw = win.width + 2 * pad;
  const ch = win.height + pad + lip;
  const x = (W - cw) / 2;
  const y = Math.max(70, (H - ch) / 2 - 30);
  return (
    <OccasionCanvas input={input} target={target} background={g.fill.bg} tone="fill">
      <div style={{ position: "absolute", left: x, top: y, width: cw, height: ch, display: "flex", transform: "rotate(-2.5deg)" }}>
        <Block x={10} y={14} w={cw} h={ch} color={withAlpha(theme.look.palette.ink, 0.18)} radius={6} />
        <Block x={0} y={0} w={cw} h={ch} color={WHITE} radius={6} />
        <At x={pad} y={pad} w={win.width} h={win.height}>
          <Img src={photo.src} width={win.width} height={win.height} />
        </At>
        <At x={pad} y={pad + win.height + 30} w={win.width} h={lip - 60} style={{ flexDirection: "column", justifyContent: "center", gap: 10 }}>
          <Name input={input} target={target} steps={[58, 50, 42, 36]} color={g.white.text} />
          <Message message={message} target={target} color={g.white.soft} size={26} lines={1} />
          <Meta date={event.date} hashtag={event.hashtag} ground={g.white} size={24} />
        </At>
      </div>
      <LockupOn ground={g.fill} height={26} style={{ position: "absolute", left: W - 72 - lockupW(26), top: H - 88 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Bunting

function Bunting({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("birthday.banner", photo.width, photo.height);
  const colors = [theme.accent.base, theme.look.palette.detail, theme.accent.tint, theme.accent.fill];
  const photoTop = 470;
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      <Decor x={0} y={50} w={W} h={200} svg={bunting(W, 200, colors, 9, theme.look.palette.ink)} />
      <At x={90} y={250} w={W - 180} h={190} style={{ flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <Name input={input} target={target} steps={[88, 72, 58, 48]} color={g.paper.text} align="center" lineHeight={1.02} />
      </At>
      <Block x={(W - win.width) / 2 - 16} y={photoTop - 16} w={win.width + 32} h={win.height + 32} color={WHITE} radius={10} />
      <At x={(W - win.width) / 2} y={photoTop} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} style={{ borderRadius: 4 }} />
      </At>
      <At x={90} y={photoTop + win.height + 46} w={W - 180} style={{ flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Message message={message} target={target} color={g.paper.text} size={28} lines={1} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={26} align="center" />
      </At>
      <LockupOn ground={g.paper} height={26} style={{ position: "absolute", left: (W - lockupW(26)) / 2, top: H - 90 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Die-cut sticker

function Sticker({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("birthday.sticker", photo.width, photo.height);
  const pad = 30;
  const sw = win.width + 2 * pad;
  const sh = win.height + 2 * pad;
  const badge = 320;
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      <Decor x={0} y={0} w={W} h={H} svg={dots(W, H, withAlpha(theme.look.palette.detail, 0.35))} />
      <div style={{ position: "absolute", left: (W - sw) / 2, top: 80, width: sw, height: sh, display: "flex", transform: "rotate(3deg)" }}>
        <Block x={8} y={12} w={sw} h={sh} color={withAlpha(theme.look.palette.ink, 0.14)} radius={48} />
        <Block x={0} y={0} w={sw} h={sh} color={WHITE} radius={48} />
        <At x={pad} y={pad} w={win.width} h={win.height} style={{ overflow: "hidden", borderRadius: 22 }}>
          <Img src={photo.src} width={win.width} height={win.height} />
        </At>
      </div>
      {/* The name badge: a round sticker of its own below the photo. */}
      <div style={{ position: "absolute", left: 80, top: H - 80 - badge, width: badge, height: badge, display: "flex", transform: "rotate(-8deg)" }}>
        <Block x={0} y={0} w={badge} h={badge} color={WHITE} radius={badge / 2} />
        <Block x={14} y={14} w={badge - 28} h={badge - 28} color={g.fill.bg} radius={(badge - 28) / 2} />
        <At x={44} y={44} w={badge - 88} h={badge - 88} style={{ alignItems: "center", justifyContent: "center" }}>
          <Name input={input} target={target} steps={[50, 42, 34, 28]} lines={3} color={g.fill.text} align="center" lineHeight={1.02} />
        </At>
      </div>
      <At x={440} y={H - 80 - badge + 60} w={W - 440 - 72} h={badge - 120} style={{ flexDirection: "column", justifyContent: "center", gap: 12 }}>
        <Message message={message} target={target} color={g.tint.text} size={28} lines={2} />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.tint} size={26} column gap={8} />
      </At>
      <LockupOn ground={g.tint} height={26} style={{ position: "absolute", left: W - 72 - lockupW(26), top: H - 88 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Gift tag

function GiftTag({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("birthday.gifttag", photo.width, photo.height);
  const tag = { x: 170, y: 110, w: 740, h: 1150 };
  const cut = 150;
  const shape = `M${cut} 0H${tag.w - cut}L${tag.w} ${cut}V${tag.h}H0V${cut}Z`;
  const photoTop = tag.y + 250;
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      {/* The string, then the tag with its eyelet. */}
      <Decor x={0} y={0} w={W} h={240} svg={`<path d="M${W / 2} 200C${W / 2 - 40} 120 ${W / 2 - 220} 70 ${W / 2 - 360} 0" fill="none" stroke="${theme.accent.base}" stroke-width="8" stroke-linecap="round"/>`} />
      <Decor x={tag.x + 10} y={tag.y + 14} w={tag.w} h={tag.h} svg={`<path d="${shape}" fill="${withAlpha(theme.look.palette.ink, 0.1)}"/>`} />
      <Decor x={tag.x} y={tag.y} w={tag.w} h={tag.h} svg={`<path d="${shape}" fill="${g.tint.bg}"/><circle cx="${tag.w / 2}" cy="90" r="34" fill="${g.paper.bg}" stroke="${theme.look.palette.detail}" stroke-width="8"/>`} />
      <Block x={(W - win.width) / 2 - 12} y={photoTop - 12} w={win.width + 24} h={win.height + 24} color={WHITE} />
      <At x={(W - win.width) / 2} y={photoTop} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} />
      </At>
      <At x={tag.x + 60} y={photoTop + win.height + 34} w={tag.w - 120} style={{ flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Name input={input} target={target} steps={[60, 52, 44, 36]} color={g.tint.text} align="center" />
        <Message message={message} target={target} color={g.tint.text} size={26} lines={1} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.tint} size={24} align="center" />
      </At>
      <LockupOn ground={g.tint} height={24} style={{ position: "absolute", left: (W - lockupW(24)) / 2, top: tag.y + tag.h - 64 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Booth pair

function BoothPair({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["birthday.photostrip"];
  const shadow = withAlpha(theme.look.palette.ink, 0.2);
  return (
    <OccasionCanvas input={input} target={target} background={g.fill.bg} tone="fill">
      <div style={{ position: "absolute", left: 100, top: 120, width: 460, height: 1290, display: "flex", transform: "rotate(-2deg)" }}>
        <Block x={10} y={14} w={460} h={1290} color={shadow} />
        <Block x={0} y={0} w={460} h={1290} color={WHITE} />
        {[0, 1, 2].map((i) => (
          <SlotPhotoBox key={i} rect={slots[i]} photo={photos[i]} wrapped={{ x: 30, y: slots[i].y - 120 }} />
        ))}
      </div>
      <div style={{ position: "absolute", left: 640, top: 220, width: 460, height: 1360, display: "flex", transform: "rotate(2deg)" }}>
        <Block x={10} y={14} w={460} h={1360} color={shadow} />
        <Block x={0} y={0} w={460} h={1360} color={WHITE} />
        {[3, 4].map((i) => (
          <SlotPhotoBox key={i} rect={slots[i]} photo={photos[i]} wrapped={{ x: 30, y: slots[i].y - 220 }} />
        ))}
        <At x={30} y={850} w={400} h={480} style={{ flexDirection: "column", justifyContent: "flex-end", gap: 14 }}>
          <Name input={input} target={target} steps={[64, 54, 46, 38]} lines={4} color={g.white.text} />
          <Meta date={event.date} hashtag={event.hashtag} ground={g.white} size={24} column gap={6} dateText="stamp" />
          <LockupOn ground={g.white} height={24} style={{ marginTop: 10 }} />
        </At>
      </div>
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Sticker sheet

function StickerSheet({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["birthday.stickersheet"];
  const radii = [230, 40, 90, 210, 40];
  const cut = withAlpha(theme.look.palette.muted, 0.6);
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      <Block x={60} y={60} w={FW - 120} h={1680} color={WHITE} radius={28} />
      {photos.map((photo, i) => {
        const r = slots[i];
        const rr = radii[i];
        return (
          <Fragment key={i}>
            {/* The kiss-cut line around each sticker. */}
            <Decor x={r.x - 18} y={r.y - 18} w={r.width + 36} h={r.height + 36} svg={`<rect x="2" y="2" width="${r.width + 32}" height="${r.height + 32}" rx="${rr + 16}" fill="none" stroke="${cut}" stroke-width="3" stroke-dasharray="12 10"/>`} />
            <SlotPhotoBox rect={r} photo={photo} radius={rr} />
          </Fragment>
        );
      })}
      {/* The name sticker. */}
      <div style={{ position: "absolute", left: 690, top: 1110, width: 420, height: 440, display: "flex", transform: "rotate(-4deg)" }}>
        <Block x={0} y={0} w={420} h={440} color={g.fill.bg} radius={60} />
        <At x={40} y={40} w={340} h={360} style={{ flexDirection: "column", justifyContent: "center", gap: 14 }}>
          <Name input={input} target={target} steps={[60, 50, 42, 36]} lines={4} color={g.fill.text} />
          <Meta date={event.date} hashtag={event.hashtag} ground={g.fill} size={24} column gap={6} />
        </At>
      </div>
      <LockupOn ground={g.white} height={28} style={{ position: "absolute", left: 120, top: 1610 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Balloon bunch

function Balloons({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["birthday.balloons"];
  const knot = { x: FW / 2, y: 1230 };
  const strings = slots
    .map((r) => {
      const bx = r.x + r.width / 2;
      const by = r.y + r.height + 14;
      return `<path d="M${bx} ${by}Q${(bx + knot.x) / 2 + 30} ${(by + knot.y) / 2} ${knot.x} ${knot.y}" fill="none" stroke="${theme.look.palette.muted}" stroke-width="3"/>`;
    })
    .join("");
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      <Decor x={0} y={0} w={FW} h={1300} svg={strings} />
      {photos.map((photo, i) => {
        const r = slots[i];
        const tie = `<path d="M${r.width / 2 + 14} 0L${r.width / 2 + 28} 22L${r.width / 2} 22Z" fill="${i % 2 ? theme.accent.base : theme.look.palette.detail}"/>`;
        return (
          <Fragment key={i}>
            <Block x={r.x - 12} y={r.y - 12} w={r.width + 24} h={r.height + 24} color={i % 2 ? theme.accent.base : theme.look.palette.detail} radius={(r.width + 24) / 2} />
            <Decor x={r.x - 14} y={r.y + r.height + 6} w={r.width + 28} h={24} svg={tie} />
            <SlotPhotoBox rect={r} photo={photo} radius={r.width / 2} />
          </Fragment>
        );
      })}
      {/* The tag on the knot carries the name. */}
      <At x={240} y={1250} w={720} h={360} style={{ background: g.fill.bg, borderRadius: 24, flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 36, gap: 14 }}>
        <Name input={input} target={target} steps={[72, 60, 50, 42]} color={g.fill.text} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.fill} size={26} align="center" />
      </At>
      <LockupOn ground={g.paper} height={28} style={{ position: "absolute", left: (FW - lockupW(28)) / 2, top: 1670 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Party board

function PartyBoard({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos } = input;
  const slots = FULL_SET_SLOTS["birthday.partyboard"];
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      <Block x={0} y={0} w={FW} h={520} color={g.fill.bg} />
      <At x={64} y={70} w={FW - 128} h={380} style={{ flexDirection: "column", justifyContent: "flex-end", gap: 18 }}>
        <Name input={input} target={target} steps={[120, 96, 78, 62]} lines={2} color={g.fill.text} lineHeight={1} />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.fill} size={32} dateText="stamp" />
      </At>
      <LockupOn ground={g.fill} height={28} style={{ position: "absolute", left: FW - 64 - lockupW(28), top: 70 }} />
      {photos.map((photo, i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={photo} />
      ))}
      <Block x={60} y={1610} w={FW - 120} h={10} color={g.fill.bg} radius={5} />
    </OccasionCanvas>
  );
}

export const BIRTHDAY_SINGLE_TEMPLATES = {
  "birthday.instant": Instant,
  "birthday.banner": Bunting,
  "birthday.sticker": Sticker,
  "birthday.gifttag": GiftTag,
};

export const BIRTHDAY_FULL_SET_TEMPLATES = {
  "birthday.photostrip": BoothPair,
  "birthday.stickersheet": StickerSheet,
  "birthday.balloons": Balloons,
  "birthday.partyboard": PartyBoard,
};
