import { FULL_SET_CANVAS, FULL_SET_SLOTS, singlePhotoWindow, SINGLE_CANVAS, THEME_IMAGE_BOXES } from "../geometry";
import {
  archTop,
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
  type FullSetProps,
  type SingleProps,
} from "./kit";

/**
 * Debut (D33): the grand entrance. Magazine cover, entrance ticket, programme and sash for one
 * photo; cover story, cotillion line, rose window and grand stage for the five. Layout only: the
 * look supplies every colour and face.
 */

const W = SINGLE_CANVAS.width;
const H = SINGLE_CANVAS.height;
const FW = FULL_SET_CANVAS.width;
const FH = FULL_SET_CANVAS.height;

// ---------------------------------------------------------------------------- Magazine cover

function Cover({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("debut.cover", photo.width, photo.height);
  const photoTop = 300;
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      {/* The masthead: the name across the top, ruled above and below like a cover. */}
      <Block x={64} y={64} w={W - 128} h={8} color={theme.accent.base} />
      <At x={64} y={90} w={W - 128} h={190} style={{ alignItems: "center" }}>
        <Name input={input} target={target} steps={[118, 96, 76, 60]} color={g.paper.text} lineHeight={0.98} style={{ letterSpacing: "-0.02em" }} />
      </At>
      <At x={(W - win.width) / 2} y={photoTop} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} />
      </At>
      {/* Cover lines under the photo: the date as the issue, then the hashtag and message. */}
      <At x={64} y={photoTop + win.height + 28} w={W - 128 - 160} style={{ flexDirection: "column", gap: 10 }}>
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={30} dateText="long" />
        <Message message={message} target={target} color={g.paper.text} size={30} lines={1} />
      </At>
      <LockupOn ground={g.paper} height={26} style={{ position: "absolute", left: W - 64 - lockupW(26), top: photoTop + win.height + 34 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Entrance ticket

function Ticket({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("debut.ticket", photo.width, photo.height);
  // The ticket grows with the photo and sits centred on the canvas.
  const tH = 70 + win.height + 60 + 330;
  const t = { x: 110, y: Math.max(70, Math.round((H - tH) / 2)), w: 860 };
  const perf = t.y + 70 + win.height + 60;
  const notch = 34;
  const bars = Array.from({ length: 34 }, (_, i) => rectSvg(i * 9, 0, i % 3 === 0 ? 5 : 2.5, 70, theme.look.palette.ink)).join("");
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      <Block x={t.x} y={t.y} w={t.w} h={tH} color={WHITE} radius={18} />
      {/* The notches and tear line: circles of the ground colour and a dashed perforation. */}
      <Block x={t.x - notch} y={perf - notch} w={notch * 2} h={notch * 2} color={g.tint.bg} radius={notch} />
      <Block x={t.x + t.w - notch} y={perf - notch} w={notch * 2} h={notch * 2} color={g.tint.bg} radius={notch} />
      <Decor x={t.x + notch + 10} y={perf - 2} w={t.w - 2 * notch - 20} h={4} svg={rectSvg(0, 0, t.w - 2 * notch - 20, 4, theme.look.palette.muted, ' fill-opacity=".55"')} style={{ opacity: 0.9 }} />
      <At x={(W - win.width) / 2} y={t.y + 70} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} style={{ borderRadius: 6 }} />
      </At>
      <At x={t.x + 60} y={perf + 44} w={t.w - 120 - 330} h={250} style={{ flexDirection: "column", justifyContent: "center", gap: 12 }}>
        <Name input={input} target={target} steps={[56, 48, 40, 34]} color={g.white.text} />
        <Message message={message} target={target} color={g.white.soft} size={26} lines={1} />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.white} size={26} column dateText="stamp" gap={8} />
      </At>
      <Decor x={t.x + t.w - 60 - 300} y={perf + 70} w={300} h={70} svg={bars} />
      <LockupOn ground={g.white} height={26} style={{ position: "absolute", left: t.x + t.w - 60 - lockupW(26), top: perf + 200 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Programme

function Programme({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("debut.programme", photo.width, photo.height);
  const panel = { x: 130, y: 90, w: W - 260, h: H - 180 };
  const detail = theme.look.palette.detail;
  return (
    <OccasionCanvas input={input} target={target} background={g.night.bg} tone="night">
      <Block x={panel.x} y={panel.y} w={panel.w} h={panel.h} color={g.paper.bg} radius={4} />
      <Decor x={panel.x + 20} y={panel.y + 20} w={panel.w - 40} h={panel.h - 40} svg={rectSvg(1, 1, panel.w - 42, panel.h - 42, "none", ` stroke="${detail}" stroke-width="2"`)} />
      <At x={panel.x + 70} y={panel.y + 80} w={panel.w - 140} style={{ flexDirection: "column", alignItems: "center", gap: 18 }}>
        <Name input={input} target={target} steps={[64, 54, 46, 38]} color={g.paper.text} align="center" />
        <div style={{ display: "flex", width: 160, height: 3, background: theme.accent.base }} />
      </At>
      <At x={(W - win.width) / 2} y={panel.y + 270 + Math.round((panel.h - 270 - 330 - win.height) / 2)} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} />
      </At>
      <At x={panel.x + 70} y={panel.y + panel.h - 290} w={panel.w - 140} style={{ flexDirection: "column", alignItems: "center", gap: 14 }}>
        <Message message={message} target={target} color={g.paper.text} size={28} lines={1} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={26} align="center" column dateText="long" gap={10} />
      </At>
      <LockupOn ground={g.paper} height={24} style={{ position: "absolute", left: (W - lockupW(24)) / 2, top: panel.y + panel.h - 84 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Sash

function Sash({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message } = input;
  const win = singlePhotoWindow("debut.sash", photo.width, photo.height);
  const sash = { x: 64, y: 64, w: 290, h: H - 128 };
  const area = { x: 390, w: W - 390 - 64 };
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      <Decor x={sash.x} y={sash.y} w={sash.w} h={sash.h} svg={`<path d="M0 0H${sash.w}V${sash.h}L${sash.w / 2} ${sash.h - 60}L0 ${sash.h}Z" fill="${g.fill.bg}"/>`} />
      <At x={sash.x + 34} y={sash.y + 60} w={sash.w - 68} h={sash.h - 260} style={{ flexDirection: "column", gap: 20 }}>
        <Name input={input} target={target} steps={[60, 50, 42, 36]} lines={6} color={g.fill.text} lineHeight={1.04} />
      </At>
      <At x={sash.x + 34} y={sash.y + sash.h - 330} w={sash.w - 68} h={200} style={{ flexDirection: "column", justifyContent: "flex-end", gap: 10 }}>
        <Meta date={event.date} hashtag={event.hashtag} ground={g.fill} size={24} column dateText="stamp" gap={8} />
      </At>
      <At x={area.x + (area.w - win.width) / 2} y={(H - win.height) / 2 - (message ? 40 : 0)} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} style={{ borderRadius: 4 }} />
      </At>
      {message && (
        <At x={area.x} y={(H + win.height) / 2 - 10} w={area.w}>
          <Message message={message} target={target} color={g.paper.text} size={28} lines={2} />
        </At>
      )}
      <LockupOn ground={g.paper} height={26} style={{ position: "absolute", left: W - 64 - lockupW(26), top: H - 92 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Cover story

function CoverStory({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["debut.coverstory"];
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      <Block x={60} y={60} w={FW - 120} h={10} color={theme.accent.base} />
      <At x={60} y={84} w={FW - 120} h={160} style={{ alignItems: "center" }}>
        <Name input={input} target={target} steps={[120, 98, 80, 64]} color={g.paper.text} lineHeight={0.98} />
      </At>
      {photos.map((photo, i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={photo} />
      ))}
      <Block x={60} y={1440} w={FW - 120} h={3} color={theme.look.palette.ink} />
      <At x={60} y={1474} w={FW - 120 - 200} style={{ flexDirection: "column", gap: 12 }}>
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={34} column dateText="long" gap={10} />
      </At>
      <LockupOn ground={g.paper} height={28} style={{ position: "absolute", left: FW - 60 - lockupW(28), top: 1482 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Cotillion line

function Cotillion({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["debut.cotillion"];
  const centres = slots.map((r) => `${r.x + r.width / 2},${r.y + r.height / 2}`).join(" ");
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      {/* The line of the dance, linking the five in order. */}
      <Decor x={0} y={0} w={FW} h={FH} svg={`<polyline points="${centres}" fill="none" stroke="${theme.accent.base}" stroke-width="10" stroke-linejoin="round" stroke-dasharray="2 22" stroke-linecap="round"/>`} />
      {photos.map((photo, i) => (
        <MattedSlot key={i} rect={slots[i]} photo={photo} pad={18} paper={WHITE} rotate={i % 2 ? 2 : -2} shadow={withAlpha(theme.look.palette.ink, 0.1)} />
      ))}
      <At x={640} y={1230} w={480} h={330} style={{ flexDirection: "column", justifyContent: "flex-end", gap: 14 }}>
        <Name input={input} target={target} steps={[66, 56, 46, 40]} lines={3} color={g.tint.text} />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.tint} size={26} />
      </At>
      <LockupOn ground={g.tint} height={28} style={{ position: "absolute", left: 640, top: 1640 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Rose window

function RoseWindow({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["debut.rosewindow"];
  const cx = 600;
  const cy = 700;
  const detail = theme.look.palette.detail;
  const rings = [560, 470, 250]
    .map((r, i) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${i === 1 ? theme.accent.base : detail}" stroke-opacity="${i === 1 ? 0.9 : 0.55}" stroke-width="${i === 1 ? 6 : 3}"/>`)
    .join("");
  const petals = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return `<line x1="${cx + 250 * Math.cos(a)}" y1="${cy + 250 * Math.sin(a)}" x2="${cx + 560 * Math.cos(a)}" y2="${cy + 560 * Math.sin(a)}" stroke="${detail}" stroke-opacity=".35" stroke-width="2"/>`;
  }).join("");
  return (
    <OccasionCanvas input={input} target={target} background={g.night.bg} tone="night">
      <Decor x={0} y={0} w={FW} h={1300} svg={rings + petals} />
      {photos.map((photo, i) => {
        const r = slots[i];
        return (
          <Fragment key={i}>
            <Block x={r.x - 10} y={r.y - 10} w={r.width + 20} h={r.height + 20} color={i === 4 ? theme.accent.base : g.paper.bg} radius={(r.width + 20) / 2} />
            <SlotPhotoBox rect={r} photo={photo} radius={r.width / 2} />
          </Fragment>
        );
      })}
      <At x={100} y={1330} w={FW - 200} style={{ flexDirection: "column", alignItems: "center", gap: 16 }}>
        <Name input={input} target={target} steps={[80, 66, 56, 46]} color={g.night.text} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.night} size={30} align="center" />
      </At>
      <LockupOn ground={g.night} height={28} style={{ position: "absolute", left: (FW - lockupW(28)) / 2, top: 1680 }} />
    </OccasionCanvas>
  );
}

// ---------------------------------------------------------------------------- Grand stage

function Stage({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["debut.stage"];
  const ground = THEME_IMAGE_BOXES["debut.stage"]!;
  const curtain = theme.accent.base;
  return (
    <OccasionCanvas input={input} target={target} background={g.deep.bg} tone="night">
      {theme.image && (
        <>
          <Img square src={theme.image.src} width={ground.width} height={ground.height} focus={ground.focus} style={{ position: "absolute", left: 0, top: 0 }} />
          <Block x={0} y={0} w={FW} h={FH} color={withAlpha(theme.look.palette.deep, IMAGE_SCRIM)} />
        </>
      )}
      {/* The proscenium: a valance and two swags in the accent. */}
      <Decor
        x={0}
        y={0}
        w={FW}
        h={980}
        svg={`<rect x="0" y="0" width="${FW}" height="90" fill="${curtain}"/><path d="M0 90H300C220 240 120 560 0 940Z" fill="${curtain}" fill-opacity=".9"/><path d="M${FW} 90H${FW - 300}C${FW - 220} 240 ${FW - 120} 560 ${FW} 940Z" fill="${curtain}" fill-opacity=".9"/><path d="M0 90Q${FW / 4} 170 ${FW / 2} 90T${FW} 90" fill="${curtain}"/>`}
      />
      <Block x={slots[0].x - 14} y={slots[0].y - 14} w={slots[0].width + 28} h={slots[0].height + 28} color={g.paper.bg} radius={6} />
      <SlotPhotoBox rect={slots[0]} photo={photos[0]} radius={2} />
      {photos.slice(1).map((photo, i) => {
        const r = slots[i + 1];
        return (
          <Fragment key={i}>
            <Block x={r.x - 8} y={r.y - 8} w={r.width + 16} h={r.height + 16} color={g.paper.bg} style={archTop((r.width + 16) / 2, 4)} />
            <SlotPhotoBox rect={r} photo={photo} style={archTop(r.width / 2)} />
          </Fragment>
        );
      })}
      <At x={100} y={1380} w={FW - 200} style={{ flexDirection: "column", alignItems: "center", gap: 16 }}>
        <Name input={input} target={target} steps={[84, 70, 58, 48]} color={g.deep.text} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.deep} size={30} align="center" />
      </At>
      <LockupOn ground={g.deep} height={28} style={{ position: "absolute", left: (FW - lockupW(28)) / 2, top: 1680 }} />
    </OccasionCanvas>
  );
}

export const DEBUT_SINGLE_TEMPLATES = {
  "debut.cover": Cover,
  "debut.ticket": Ticket,
  "debut.programme": Programme,
  "debut.sash": Sash,
};

export const DEBUT_FULL_SET_TEMPLATES = {
  "debut.coverstory": CoverStory,
  "debut.cotillion": Cotillion,
  "debut.rosewindow": RoseWindow,
  "debut.stage": Stage,
};
