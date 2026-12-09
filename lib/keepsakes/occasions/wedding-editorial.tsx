import type { CSSProperties } from "react";
import { FULL_SET_CANVAS, FULL_SET_SLOTS, isPortraitLayout, singlePhotoWindow, SINGLE_CANVAS } from "../geometry";
import { displayName, lookFamily, nameType } from "../templates/look";
import { photoRadius } from "../templates/parts";
import { clamp, ellipsis, type KeepsakeTarget } from "../templates/target";
import { lockupW, At, Decor, groundsOf, Img, LockupOn, OccasionCanvas, SlotPhotoBox, type FullSetProps, type SingleProps } from "./kit";
import { coupleOf, dotDate, finishOf, goldDefs, goldText, ITALIC, kickerDate, Layer, mix, romanDate, Small, SoftShadow, type Finish, type WeddingInput } from "./wedding-kit";

/**
 * Wedding · Wedding editorial (D34): the bridal magazine and the album. A cover with a masthead, a
 * feature page with a text column, a black-tie page with a gold-ruled photo, a gilt-edged album
 * page; for the five, an album spread and a magazine feature. The names are set in the look's own
 * display face, with a gold italic ampersand.
 */

const W = SINGLE_CANVAS.width;
const H = SINGLE_CANVAS.height;
const FW = FULL_SET_CANVAS.width;
const FH = FULL_SET_CANVAS.height;

/**
 * A size that fits the names' line in the look's face: wide capitals and tracking take more room
 * per character than a lower-case serif, and the look's own scale applies on top.
 */
function edSize(look: WeddingInput["theme"]["look"], chars: number, size: number, width: number): number {
  const t = look.typography;
  const perChar = (t.case === "upper" ? 0.84 : 0.56) + (t.tracking ?? 0);
  const fit = Math.floor(width / (Math.max(1, chars) * perChar * t.scale));
  return Math.max(Math.round(size * 0.4), Math.min(size, fit));
}

/** Names in the look's display face, with a gold italic ampersand between a couple's names. */
function EdNames({
  input,
  target,
  fin,
  size,
  color,
  width,
  layout = "line",
  align = "center",
  lines = 2,
}: {
  input: WeddingInput;
  target: KeepsakeTarget;
  fin: Finish;
  size: number;
  color: string;
  width: number;
  layout?: "line" | "stack";
  align?: "center" | "left";
  /** Lines a name that isn't a couple may take. */
  lines?: number;
}) {
  const look = input.theme.look;
  const name = input.event.name;
  const c = coupleOf(name);
  const stack = !!c && (layout === "stack" || Array.from(name).length > 20);
  const chars = c ? (stack ? Math.max(...c.map((p) => Array.from(p).length)) : Array.from(name).length + 1) : Math.ceil(Array.from(name).length / lines);
  const fs = edSize(look, chars, size, width);
  const type = nameType(look, target, { fontSize: fs, lineHeight: 1, letterSpacing: "-0.02em" });
  if (!c) {
    return <div style={{ ...clamp(target, lines), ...type, lineHeight: 1.04, width, color, textAlign: align }}>{displayName(look, name)}</div>;
  }
  const word = (t: string, w: number) => <div style={{ ...ellipsis(), ...type, maxWidth: w, color }}>{displayName(look, t)}</div>;
  const amp: CSSProperties = { display: "flex", fontFamily: lookFamily(ITALIC, target), fontWeight: 400, fontSize: Math.round(fs * 0.9), lineHeight: 1, ...goldText(fin, target) };
  return stack ? (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align === "center" ? "center" : "flex-start", width }}>
      {word(c[0], width)}
      <div style={{ ...amp, marginTop: -Math.round(fs * 0.04), marginBottom: -Math.round(fs * 0.04) }}>&amp;</div>
      {word(c[1], width)}
    </div>
  ) : (
    <div style={{ display: "flex", alignItems: "baseline", justifyContent: align === "center" ? "center" : "flex-start", gap: Math.round(fs * 0.16), width }}>
      {word(c[0], width * 0.5)}
      <div style={amp}>&amp;</div>
      {word(c[1], width * 0.5)}
    </div>
  );
}

function Deck({ children, target, color, size = 40, lines = 2, align = "left" }: { children: string; target: KeepsakeTarget; color: string; size?: number; lines?: number; align?: "left" | "center" }) {
  return <div style={{ ...clamp(target, lines), fontFamily: lookFamily(ITALIC, target), fontWeight: 400, fontSize: size, lineHeight: 1.2, color, textAlign: align }}>{children}</div>;
}

function GoldBar({ fin, x, y, w, h = 4 }: { fin: Finish; x: number; y: number; w: number; h?: number }) {
  return <Decor x={x} y={y} w={w} h={h} svg={`<defs>${goldDefs(fin)}</defs><rect width="${w}" height="${h}" fill="url(#gold)"/>`} />;
}

// ------------------------------------------------------------------------------- Cover

function Cover({ input, target }: SingleProps) {
  const fin = finishOf(input);
  const g = groundsOf(input).night;
  const { photo, event } = input;
  const win = singlePhotoWindow("wedding.cover", photo.width, photo.height);
  const py = 300;
  const kicker = kickerDate(event.date);
  const below = py + win.height;
  return (
    <OccasionCanvas input={input} target={target} background={g.bg} tone="night">
      <At x={40} y={52} w={W - 80} style={{ flexDirection: "column", alignItems: "center", gap: 16 }}>
        {kicker && <Small target={target} color={g.soft} size={18} spacing={8} weight={700}>{kicker}</Small>}
        <EdNames input={input} target={target} fin={fin} size={150} color={g.text} width={W - 80} />
      </At>
      <Img src={photo.src} width={win.width} height={win.height} style={{ position: "absolute", left: (W - win.width) / 2, top: py }} />
      <GoldBar fin={fin} x={70} y={below + 34} w={120} />
      <At x={70} y={below + 56} w={W - 140 - lockupW(24) - 40} style={{ flexDirection: "column", gap: 10 }}>
        {input.message && <Deck target={target} color={g.text} size={win.height > 820 ? 40 : 52} lines={1}>{`“${input.message}”`}</Deck>}
        {event.hashtag && <Small target={target} color={g.accent} size={21}>{`#${event.hashtag}`}</Small>}
      </At>
      <LockupOn ground={g} height={24} style={{ position: "absolute", left: W - 70 - lockupW(24), top: H - 70 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Feature

function Feature({ input, target }: SingleProps) {
  const fin = finishOf(input);
  const g = groundsOf(input).paper;
  const { photo, event } = input;
  const win = singlePhotoWindow("wedding.feature", photo.width, photo.height);
  const px = W - 50 - win.width;
  const py = Math.round((H - win.height) / 2);
  const col = { x: 60, w: px - 60 - 40 };
  const dots = dotDate(event.date);
  return (
    <OccasionCanvas input={input} target={target} background={fin.paper} tone="paper">
      <Img src={photo.src} width={win.width} height={win.height} style={{ position: "absolute", left: px, top: py }} />
      {dots && (
        <At x={col.x} y={74} w={col.w}>
          <Small target={target} color={g.text} size={16} spacing={5} weight={700}>{dots}</Small>
        </At>
      )}
      <At x={col.x - 4} y={150} w={col.w + 4}>
        <EdNames input={input} target={target} fin={fin} size={104} color={g.text} width={col.w + 4} layout="stack" align="left" lines={4} />
      </At>
      <GoldBar fin={fin} x={col.x} y={660} w={90} />
      {input.message && (
        <At x={col.x} y={700} w={col.w} style={{ flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", fontFamily: lookFamily(ITALIC, target), fontWeight: 400, fontSize: 120, lineHeight: 0.8, height: 70, ...goldText(fin, target) }}>“</div>
          <Deck target={target} color={g.text} size={44} lines={4}>{input.message}</Deck>
        </At>
      )}
      <At x={col.x} y={H - 240} w={col.w} style={{ flexDirection: "column", gap: 8 }}>
        {event.date && <Small target={target} color={g.soft} size={16} spacing={4} weight={700}>{event.date.weekday.toLocaleUpperCase("en")}</Small>}
        {event.date && <Small target={target} color={g.soft} size={16} spacing={4} weight={700}>{`${event.date.day} ${event.date.monthYear}`.toLocaleUpperCase("en")}</Small>}
        {event.hashtag && <Small target={target} color={g.accent} size={19} spacing={1} style={{ marginTop: 6 }}>{`#${event.hashtag}`}</Small>}
      </At>
      <LockupOn ground={g} height={22} style={{ position: "absolute", left: col.x, top: H - 74 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Black tie

function BlackTie({ input, target }: SingleProps) {
  const fin = finishOf(input);
  const g = groundsOf(input).night;
  const { photo, event } = input;
  const win = singlePhotoWindow("wedding.blacktie", photo.width, photo.height);
  const portrait = isPortraitLayout("wedding.blacktie", photo.width, photo.height);
  const py = portrait ? 300 : 330;
  const px = (W - win.width) / 2;
  const dots = dotDate(event.date);
  const r = photoRadius(win.width, win.height);
  return (
    <OccasionCanvas input={input} target={target} background={g.bg} tone="night">
      <At x={60} y={70} w={W - 120} style={{ flexDirection: "column", alignItems: "center", gap: 20 }}>
        {dots && <div style={{ display: "flex", fontFamily: lookFamily(ITALIC, target), fontWeight: 400, fontSize: 26, letterSpacing: 6, ...goldText(fin, target) }}>{dots}</div>}
        <EdNames input={input} target={target} fin={fin} size={140} color={g.text} width={W - 120} />
      </At>
      <Decor x={px - 18} y={py - 18} w={win.width + 36} h={win.height + 36} svg={`<defs>${goldDefs(fin)}</defs><rect x="1" y="1" width="${win.width + 34}" height="${win.height + 34}" rx="${r + 16}" fill="none" stroke="url(#gold)" stroke-width="2"/>`} />
      <Img src={photo.src} width={win.width} height={win.height} style={{ position: "absolute", left: px, top: py }} />
      <At x={60} y={py + win.height + 52} w={W - 120} style={{ flexDirection: "column", alignItems: "center", gap: 12 }}>
        {input.message && <Deck target={target} color={g.text} size={42} lines={1} align="center">{`“${input.message}”`}</Deck>}
        {event.hashtag && <Small target={target} color={g.accent} size={20}>{`#${event.hashtag}`}</Small>}
      </At>
      <LockupOn ground={g} height={22} style={{ position: "absolute", left: (W - lockupW(22)) / 2, top: H - 62 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Album page

function AlbumPage({ input, target }: SingleProps) {
  const fin = finishOf(input);
  const g = groundsOf(input).paper;
  const { photo, event } = input;
  const win = singlePhotoWindow("wedding.albumpage", photo.width, photo.height);
  const px = (W - win.width) / 2;
  const py = 190;
  const roman = romanDate(event.date);
  const caption = [event.date ? `${event.date.weekday} · ${event.date.day} ${event.date.monthYear}` : null, event.hashtag ? `#${event.hashtag}` : null].filter(Boolean).join("  ·  ");
  const namesY = Math.max(1010, py + win.height + (input.message || caption ? 150 : 60));
  return (
    <OccasionCanvas input={input} target={target} background={fin.paper} tone="paper">
      <Layer w={W} h={H} svg={`<defs>${goldDefs(fin)}</defs><rect x="${W - 14}" width="14" height="${H}" fill="url(#gold)"/><rect width="14" height="${H}" fill="#000000" fill-opacity=".05"/>`} />
      <At x={px} y={110} w={win.width} style={{ justifyContent: "space-between", gap: 24 }}>
        <Small target={target} color={g.soft} size={14} spacing={5} weight={700} style={{ flexShrink: 1, minWidth: 0 }}>{input.event.name.toLocaleUpperCase("en")}</Small>
        {roman && <Small target={target} color={g.soft} size={14} spacing={5} weight={700} style={{ flexShrink: 0 }}>{roman}</Small>}
      </At>
      <SoftShadow x={px} y={py} w={win.width} h={win.height} color={fin.ink} rx={photoRadius(win.width, win.height)} spread={10} dy={4} alpha={0.16} />
      <Img src={photo.src} width={win.width} height={win.height} style={{ position: "absolute", left: px, top: py }} />
      <At x={px} y={py + win.height + 32} w={Math.max(win.width, 560)} style={{ flexDirection: "column", gap: 6 }}>
        {input.message && <Deck target={target} color={g.text} size={32} lines={1}>{`${input.message}`}</Deck>}
        {caption && <Small target={target} color={g.soft} size={19} weight={500} spacing={0}>{caption}</Small>}
      </At>
      <At x={60} y={namesY} w={W - 120} style={{ justifyContent: "center" }}>
        <EdNames input={input} target={target} fin={fin} size={104} color={g.text} width={W - 120} />
      </At>
      <GoldBar fin={fin} x={W / 2 - 40} y={Math.min(H - 110, namesY + 150)} w={80} h={3} />
      <LockupOn ground={g} height={20} style={{ position: "absolute", left: (W - lockupW(20)) / 2, top: H - 66 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Album spread

function Spread({ input, target }: FullSetProps) {
  const fin = finishOf(input);
  const grounds = groundsOf(input);
  const g = grounds.paper;
  const { photos, event } = input;
  const slots = FULL_SET_SLOTS["wedding.spread"];
  const pg = { x: 44, w: FW - 88 };
  const top = { y: 44, h: 856 };
  const bot = { y: 900, h: 856 };
  const cover = mix(fin.deep, "#000000", 0.25);
  const kicker = event.date ? `${event.date.day} ${event.date.monthYear}`.toLocaleUpperCase("en") : null;
  return (
    <OccasionCanvas input={input} target={target} background={cover} tone="night">
      <Layer
        w={FW}
        h={FH}
        defs={`${goldDefs(fin)}<linearGradient id="gt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient><linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>`}
        svg={`<rect x="${pg.x - 6}" y="${top.y - 6}" width="${pg.w + 12}" height="${bot.y + bot.h - top.y + 12}" fill="url(#gold)"/><rect x="${pg.x}" y="${top.y}" width="${pg.w}" height="${top.h}" fill="${fin.paper}"/><rect x="${pg.x}" y="${bot.y}" width="${pg.w}" height="${bot.h}" fill="${fin.paper}"/><rect x="${pg.x}" y="${top.y + top.h - 36}" width="${pg.w}" height="36" fill="url(#gt)"/><rect x="${pg.x}" y="${bot.y}" width="${pg.w}" height="40" fill="url(#gb)"/><rect x="${pg.x}" y="${bot.y - 1}" width="${pg.w}" height="2" fill="#000" fill-opacity=".12"/>`}
      />
      <SlotPhotoBox rect={slots[0]} photo={photos[0]} square />
      <At x={slots[0].x} y={slots[0].y + slots[0].height + 40} w={slots[0].width} style={{ justifyContent: "space-between", alignItems: "flex-end", gap: 24 }}>
        <EdNames input={input} target={target} fin={fin} size={100} color={g.text} width={700} align="left" />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, paddingBottom: 14, flexShrink: 0 }}>
          {kicker && <Small target={target} color={g.soft} size={15} spacing={4} weight={700}>{kicker}</Small>}
          {event.hashtag && <Small target={target} color={g.accent} size={17}>{`#${event.hashtag}`}</Small>}
        </div>
      </At>
      {[1, 2, 3, 4].map((i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={photos[i]} />
      ))}
      <GoldBar fin={fin} x={FW / 2 - 40} y={slots[4].y + slots[4].height + 42} w={80} h={3} />
      <LockupOn ground={g} height={20} style={{ position: "absolute", left: (FW - lockupW(20)) / 2, top: bot.y + bot.h - 62 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Magazine

function Magazine({ input, target }: FullSetProps) {
  const fin = finishOf(input);
  const g = groundsOf(input).paper;
  const { photos, event } = input;
  const slots = FULL_SET_SLOTS["wedding.magazine"];
  const m = 64;
  const kicker = kickerDate(event.date);
  return (
    <OccasionCanvas input={input} target={target} background={fin.paper} tone="paper">
      <At x={m} y={58} w={FW - m * 2} h={30} style={{ justifyContent: "space-between", alignItems: "center", gap: 24 }}>
        {kicker ? <Small target={target} color={g.text} size={16} spacing={6} weight={700}>{kicker}</Small> : <div style={{ display: "flex" }} />}
        {event.hashtag && <Small target={target} color={g.accent} size={18} style={{ flexShrink: 0 }}>{`#${event.hashtag}`}</Small>}
      </At>
      <Decor x={m} y={100} w={FW - m * 2} h={2} svg={`<rect width="${FW - m * 2}" height="2" fill="${fin.ink}"/>`} />
      <At x={m} y={118} w={FW - m * 2} h={200} style={{ justifyContent: "center", alignItems: "center" }}>
        <EdNames input={input} target={target} fin={fin} size={170} color={g.text} width={FW - m * 2} />
      </At>
      {photos.map((p, i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={p} />
      ))}
      <GoldBar fin={fin} x={m} y={FH - 140} w={FW - m * 2} h={3} />
      <LockupOn ground={g} height={22} style={{ position: "absolute", left: FW - m - lockupW(22), top: FH - 96 }} />
    </OccasionCanvas>
  );
}

export const WEDDING_EDITORIAL_SINGLE = {
  "wedding.cover": Cover,
  "wedding.feature": Feature,
  "wedding.blacktie": BlackTie,
  "wedding.albumpage": AlbumPage,
};

export const WEDDING_EDITORIAL_FULL_SET = {
  "wedding.spread": Spread,
  "wedding.magazine": Magazine,
};
