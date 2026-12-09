import { FULL_SET_CANVAS, FULL_SET_SLOTS, isPortraitLayout, singlePhotoWindow, SINGLE_CANVAS, THEME_IMAGE_BOXES } from "../geometry";
import {
  archPath,
  archTop,
  At,
  Fragment,
  lockupW,
  Block,
  Decor,
  groundsOf,
  Img,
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
 * Wedding (D33): the stationery suite. Arch window, place card, invitation and vellum wrap for one
 * photo; album spread, gallery wall, ribbon column and arch windows for the five. Layout only:
 * every colour is a look palette role or an accent role, every face is the look's.
 */

const W = SINGLE_CANVAS.width;
const H = SINGLE_CANVAS.height;

// ------------------------------------------------------------------------------- Arch window

function Arch({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message } = input;
  const win = singlePhotoWindow("wedding.arch", photo.width, photo.height);
  const panel = { x: 150, y: 80, w: 780, h: 960 };
  const photoTop = panel.y + panel.h - 70 - win.height;
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      <Decor x={panel.x} y={panel.y} w={panel.w} h={panel.h} svg={`<path d="${archPath(0, 0, panel.w, panel.h)}" fill="${g.tint.bg}"/><path d="${archPath(22, 22, panel.w - 44, panel.h - 44)}" fill="none" stroke="${input.theme.look.palette.detail}" stroke-opacity=".55" stroke-width="3"/>`} />
      <At x={(W - win.width) / 2} y={photoTop} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} style={{ borderRadius: 4 }} />
      </At>
      <At x={120} y={1062} w={840} style={{ flexDirection: "column", alignItems: "center", gap: 14 }}>
        <Message message={message} target={target} color={g.paper.text} size={30} lines={1} align="center" />
        <Name input={input} target={target} steps={message ? [50, 44, 38, 32] : [60, 52, 44, 38]} color={g.paper.text} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={26} align="center" />
      </At>
      <LockupOn ground={g.paper} height={26} style={{ position: "absolute", left: (W - lockupW(26)) / 2, top: 1262 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Place card

function PlaceCard({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("wedding.placecard", photo.width, photo.height);
  // The card grows with the photo and sits centred: photo face, fold, then the name face.
  const cardH = 60 + win.height + 50 + 360;
  const card = { x: 90, y: Math.max(70, Math.round((H - cardH) / 2) - 10), w: 900, h: cardH };
  const fold = card.y + 60 + win.height + 50;
  const texture = THEME_IMAGE_BOXES["wedding.placecard"]!;
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      {theme.image && <Img square src={theme.image.src} width={texture.width} height={texture.height} focus={texture.focus} style={{ position: "absolute", left: 0, top: 0, opacity: 0.12 }} />}
      {/* The tent's foot: a flat shadow block, then the card. */}
      <Block x={card.x + 10} y={card.y + 16} w={card.w} h={card.h} color={withAlpha(theme.look.palette.ink, 0.1)} radius={6} />
      <Block x={card.x} y={card.y} w={card.w} h={card.h} color={WHITE} radius={6} />
      <At x={(W - win.width) / 2} y={card.y + 60} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} style={{ borderRadius: 2 }} />
      </At>
      <Decor x={card.x} y={fold - 2} w={card.w} h={4} svg={rectSvg(0, 1, card.w, 2, theme.look.palette.muted, ' stroke-dasharray="10 8" fill-opacity=".5"')} />
      <At x={card.x + 70} y={fold + 34} w={card.w - 140} style={{ flexDirection: "column", alignItems: "center", gap: 14 }}>
        <Name input={input} target={target} steps={[64, 54, 46, 40]} color={g.white.text} align="center" />
        <Message message={message} target={target} color={g.white.soft} size={28} lines={1} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.white} size={26} align="center" />
      </At>
      <LockupOn ground={g.white} height={24} style={{ position: "absolute", left: card.x + card.w - 56 - lockupW(24), top: card.y + card.h - 52 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Invitation

function Invitation({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("wedding.invitation", photo.width, photo.height);
  const ink = theme.look.palette.ink;
  const photoTop = 470;
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      <Decor x={56} y={56} w={W - 112} h={H - 112} svg={`${rectSvg(1.5, 1.5, W - 115, H - 115, "none", ` stroke="${ink}" stroke-width="3"`)}${rectSvg(14, 14, W - 140, H - 140, "none", ` stroke="${theme.accent.base}" stroke-width="2"`)}`} />
      <At x={130} y={130} w={W - 260} h={300} style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18 }}>
        <Decor x={(W - 260) / 2 - 60} y={0} w={120} h={6} svg={rectSvg(0, 2, 120, 2, theme.look.palette.detail)} />
        <Name input={input} target={target} steps={[76, 64, 54, 44]} color={g.paper.text} align="center" lineHeight={1.1} />
      </At>
      <At x={(W - win.width) / 2 - 14} y={photoTop - 14} w={win.width + 28} h={win.height + 28} style={{ border: `2px solid ${withAlpha(ink, 0.35)}` }} />
      <At x={(W - win.width) / 2} y={photoTop} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} />
      </At>
      <At x={130} y={photoTop + win.height + 52} w={W - 260} style={{ flexDirection: "column", alignItems: "center", gap: 16 }}>
        <Message message={message} target={target} color={g.paper.text} size={30} lines={2} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={28} align="center" dateText="long" column />
      </At>
      <LockupOn ground={g.paper} height={24} style={{ position: "absolute", left: (W - lockupW(24)) / 2, top: H - 128 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Vellum wrap

function Vellum({ input, target }: SingleProps) {
  const g = groundsOf(input);
  const { event, photo, message, theme } = input;
  const win = singlePhotoWindow("wedding.vellum", photo.width, photo.height);
  const portrait = isPortraitLayout("wedding.vellum", photo.width, photo.height);
  const card = { x: (W - win.width) / 2 - 36, y: 70, w: win.width + 72 };
  const bandTop = card.y + 36 + win.height + 40;
  const bandH = portrait ? 300 : 330;
  const cardH = bandTop + bandH + 40 - card.y;
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      <Block x={card.x} y={card.y} w={card.w} h={cardH} color={WHITE} radius={4} />
      <At x={card.x + 36} y={card.y + 36} w={win.width} h={win.height}>
        <Img src={photo.src} width={win.width} height={win.height} />
      </At>
      {/* The vellum band wraps the card from edge to edge; the ribbon crosses it. */}
      <Block x={0} y={bandTop} w={W} h={bandH} color={withAlpha(theme.look.palette.paper, 0.92)} />
      <Block x={0} y={bandTop} w={W} h={2} color={withAlpha(theme.look.palette.ink, 0.12)} />
      <Block x={0} y={bandTop + bandH - 2} w={W} h={2} color={withAlpha(theme.look.palette.ink, 0.12)} />
      <Block x={W - 150} y={bandTop - 30} w={34} h={bandH + 60} color={theme.accent.base} />
      <At x={110} y={bandTop + 40} w={W - 110 - 380} h={bandH - 80} style={{ flexDirection: "column", justifyContent: "center", gap: 14 }}>
        <Name input={input} target={target} steps={[62, 54, 46, 38]} color={g.paper.text} />
        <Message message={message} target={target} color={g.paper.soft} size={28} lines={1} />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={26} />
      </At>
      <LockupOn ground={g.paper} height={26} style={{ position: "absolute", left: W - 190 - lockupW(26), top: bandTop + bandH - 66 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Album spread

function AlbumSpread({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["wedding.album"];
  const ink = theme.look.palette.ink;
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      <Block x={80} y={60} w={1040} h={840} color={WHITE} radius={4} />
      <Block x={80} y={900} w={1040} h={840} color={WHITE} radius={4} />
      {/* The gutter between the two pages. */}
      <Decor x={80} y={870} w={1040} h={60} svg={`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ink}" stop-opacity="0"/><stop offset=".5" stop-color="${ink}" stop-opacity=".14"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></linearGradient></defs>${rectSvg(0, 0, 1040, 60, "url(#g)")}`} />
      <At x={150} y={100} w={900} h={110} style={{ flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
        <Name input={input} target={target} steps={[64, 54, 46, 40]} lines={1} color={g.white.text} align="center" />
      </At>
      {photos.map((photo, i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={photo} radius={2} />
      ))}
      <At x={150} y={1662} w={720} style={{ alignItems: "center" }}>
        <Meta date={event.date} hashtag={event.hashtag} ground={g.white} size={28} />
      </At>
      <LockupOn ground={g.white} height={28} style={{ position: "absolute", left: 1050 - lockupW(28), top: 1666 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Gallery wall

function GalleryWall({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["wedding.gallery"];
  const texture = THEME_IMAGE_BOXES["wedding.gallery"]!;
  const shadow = withAlpha(theme.look.palette.ink, 0.1);
  return (
    <OccasionCanvas input={input} target={target} background={g.tint.bg} tone="paper">
      {theme.image && <Img square src={theme.image.src} width={texture.width} height={texture.height} focus={texture.focus} style={{ position: "absolute", left: 0, top: 0, opacity: 0.1 }} />}
      {photos.map((photo, i) => (
        <MattedSlot key={i} rect={slots[i]} photo={photo} pad={24} paper={WHITE} shadow={shadow} />
      ))}
      {/* The museum label: name, date and hashtag on a small white placard. */}
      <Block x={98} y={1478} w={600} h={210} color={shadow} />
      <At x={90} y={1470} w={600} h={210} style={{ background: WHITE, flexDirection: "column", justifyContent: "center", padding: "26px 34px", gap: 12 }}>
        <Name input={input} target={target} steps={[52, 44, 38, 32]} color={g.white.text} />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.white} size={24} />
      </At>
      <LockupOn ground={g.tint} height={28} style={{ position: "absolute", left: 1110 - lockupW(28), top: 1640 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Ribbon column

function RibbonColumn({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["wedding.ribbon"];
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      {/* The ribbon down the middle, cut in a swallowtail. */}
      <Decor x={550} y={0} w={100} h={1560} svg={`<path d="M0 0H100V1560L50 1515L0 1560Z" fill="${theme.accent.base}"/>`} />
      {photos.map((photo, i) => (
        <MattedSlot key={i} rect={slots[i]} photo={photo} pad={14} paper={WHITE} shadow={withAlpha(theme.look.palette.ink, 0.1)} />
      ))}
      <At x={110} y={1580} w={980} style={{ flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Name input={input} target={target} steps={[60, 52, 44, 38]} color={g.paper.text} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={26} align="center" />
      </At>
      <LockupOn ground={g.paper} height={26} style={{ position: "absolute", left: 980, top: 90 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Arch windows

function ArchWindows({ input, target }: FullSetProps) {
  const g = groundsOf(input);
  const { event, photos, theme } = input;
  const slots = FULL_SET_SLOTS["wedding.archrow"];
  const detail = theme.look.palette.detail;
  return (
    <OccasionCanvas input={input} target={target} background={g.paper.bg} tone="paper">
      {photos.map((photo, i) => {
        const r = slots[i];
        return (
          <Fragment key={i}>
            <Decor x={r.x - 12} y={r.y - 12} w={r.width + 24} h={r.height + 24} svg={`<path d="${archPath(1.5, 1.5, r.width + 21, r.height + 21)}" fill="none" stroke="${detail}" stroke-opacity=".6" stroke-width="3"/>`} />
            <SlotPhotoBox rect={r} photo={photo} style={archTop(r.width / 2)} />
          </Fragment>
        );
      })}
      <At x={110} y={1420} w={980} style={{ flexDirection: "column", alignItems: "center", gap: 16 }}>
        <Name input={input} target={target} steps={[72, 62, 52, 44]} color={g.paper.text} align="center" />
        <Meta date={event.date} hashtag={event.hashtag} ground={g.paper} size={28} align="center" />
      </At>
      <LockupOn ground={g.paper} height={28} style={{ position: "absolute", left: (FULL_SET_CANVAS.width - lockupW(28)) / 2, top: 1680 }} />
    </OccasionCanvas>
  );
}

export const WEDDING_SINGLE_TEMPLATES = {
  "wedding.arch": Arch,
  "wedding.placecard": PlaceCard,
  "wedding.invitation": Invitation,
  "wedding.vellum": Vellum,
};

export const WEDDING_FULL_SET_TEMPLATES = {
  "wedding.album": AlbumSpread,
  "wedding.gallery": GalleryWall,
  "wedding.ribbon": RibbonColumn,
  "wedding.archrow": ArchWindows,
};
