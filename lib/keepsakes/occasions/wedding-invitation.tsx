import { FULL_SET_CANVAS, FULL_SET_SLOTS, isPortraitLayout, singlePhotoWindow, SINGLE_CANVAS } from "../geometry";
import { photoRadius } from "../templates/parts";
import { lockupW, At, Decor, groundsOf, Img, LockupOn, OccasionCanvas, SlotPhotoBox, type FullSetProps, type SingleProps } from "./kit";
import {
  decklePath,
  deckleSheet,
  dotDate,
  envelopeBack,
  envelopePocket,
  finishOf,
  goldDefs,
  GoldRule,
  goldText,
  Italic,
  Layer,
  linen,
  linerPattern,
  mix,
  Monogram,
  plateMark,
  postmark,
  ribbonDefs,
  ribbonTails,
  romanDate,
  ScriptNames,
  Seal,
  Small,
  SoftShadow,
  stampHoles,
  WeddingMessage,
  WordsMeta,
  ITALIC,
} from "./wedding-kit";
import { lookFamily } from "../templates/look";

/**
 * Wedding · Invitation suite (D34): the keepsake as the couple's own stationery. A deckled
 * invitation card, a print tucked into a lined envelope, a card sealed with ribbon and wax, a
 * letterpress sheet; for the five, the suite laid flat and a gatefold card. The photo is always
 * shown whole (its window takes the photo's ratio); the envelope's pocket only ever covers the
 * card's margin below the photo.
 */

const W = SINGLE_CANVAS.width;
const H = SINGLE_CANVAS.height;

// ------------------------------------------------------------------------------- Invitation

function Card({ input, target }: SingleProps) {
  const fin = finishOf(input);
  const g = groundsOf(input);
  const { photo } = input;
  const win = singlePhotoWindow("wedding.card", photo.width, photo.height);
  const portrait = isPortraitLayout("wedding.card", photo.width, photo.height);
  const card = { x: 100, y: 70, w: 880, h: 1210 };
  const py = card.y + 236;
  const l = linen(W, H, fin.linen, fin.ink);
  const r = photoRadius(win.width, win.height);
  return (
    <OccasionCanvas input={input} target={target} background={fin.linen} tone="paper">
      <Layer w={W} h={H} defs={l.defs} svg={l.svg} />
      <SoftShadow x={card.x} y={card.y} w={card.w} h={card.h} color={fin.ink} spread={26} dy={14} alpha={0.3} />
      <Decor
        x={card.x}
        y={card.y}
        w={card.w}
        h={card.h}
        svg={`<defs>${goldDefs(fin)}</defs>${deckleSheet(fin, card.w, card.h, fin.paper, 11, 6)}<rect x="36" y="36" width="${card.w - 72}" height="${card.h - 72}" fill="none" stroke="url(#gold)" stroke-width="2.5"/><rect x="46" y="46" width="${card.w - 92}" height="${card.h - 92}" fill="none" stroke="url(#gold)" stroke-width="1"/>`}
      />
      <Decor x={W / 2 - 74} y={card.y + 66} w={148} h={148} svg={`<defs>${goldDefs(fin)}</defs><circle cx="74" cy="74" r="70" fill="none" stroke="url(#gold)" stroke-width="2"/><circle cx="74" cy="74" r="63" fill="none" stroke="url(#gold)" stroke-width="1"/>`} />
      <At x={W / 2 - 74} y={card.y + 66} w={148} h={148} style={{ justifyContent: "center", alignItems: "center", paddingTop: 8 }}>
        <Monogram input={input} target={target} size={50} color={g.paper.text} amp={{ gold: fin }} />
      </At>
      <Decor x={(W - win.width) / 2 - 12} y={py - 12} w={win.width + 24} h={win.height + 24} svg={`<defs>${goldDefs(fin)}</defs><rect x="1" y="1" width="${win.width + 22}" height="${win.height + 22}" rx="${r + 10}" fill="none" stroke="url(#gold)" stroke-width="2"/>`} />
      <Img src={photo.src} width={win.width} height={win.height} style={{ position: "absolute", left: (W - win.width) / 2, top: py }} />
      <At x={card.x + 70} y={py + win.height + 34} w={card.w - 140} style={{ flexDirection: "column", alignItems: "center", gap: 10 }}>
        <ScriptNames input={input} target={target} size={portrait ? 104 : 120} color={g.paper.text} amp={{ gold: fin }} width={card.w - 140} />
        <WordsMeta input={input} target={target} ground={g.paper} size={28} />
        {input.message && <GoldRule fin={fin} w={240} len={220} />}
        <WeddingMessage input={input} target={target} color={g.paper.text} size={32} lines={portrait ? 1 : 2} />
      </At>
      <LockupOn ground={g.paper} height={22} style={{ position: "absolute", left: (W - lockupW(22)) / 2, top: card.y + card.h - 92 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Envelope

function Envelope({ input, target }: SingleProps) {
  const fin = finishOf(input);
  const g = groundsOf(input);
  const { photo, event } = input;
  const win = singlePhotoWindow("wedding.envelope", photo.width, photo.height);
  const card = { w: win.width + 44, x: (W - win.width - 44) / 2, y: 60 };
  const photoY = card.y + 22;
  // The pocket starts just below the photo: it covers the card's margin, never the photo.
  const hinge = photoY + win.height + 18;
  const ew = 940;
  const flapH = 380;
  const bodyH = Math.min(560, H - 70 - hinge);
  const ex = (W - ew) / 2;
  const ey = hinge - flapH;
  const sx = ex + ew - 190;
  const sy = hinge + 40;
  const l = linen(W, H, fin.blush, fin.ink, 0.04);
  const stamp = stampHoles(128, 156, 6);
  const mark = mix(fin.muted, fin.ink, 0.2);
  return (
    <OccasionCanvas input={input} target={target} background={fin.blush} tone="paper">
      <Layer w={W} h={H} defs={l.defs} svg={l.svg} />
      <SoftShadow x={ex} y={hinge} w={ew} h={bodyH} color={fin.ink} spread={24} dy={12} alpha={0.26} />
      <Decor x={ex} y={ey} w={ew} h={flapH + bodyH} svg={`<defs>${linerPattern("liner", fin.liner, fin.linerMotif, fin.linerAccent)}</defs>${envelopeBack(fin, ew, bodyH, flapH)}`} />
      <SoftShadow x={card.x} y={card.y} w={card.w} h={hinge - card.y} color={fin.ink} spread={14} dy={6} alpha={0.28} />
      <Decor x={card.x} y={card.y} w={card.w} h={hinge - card.y + 20} svg={`<rect width="${card.w}" height="${hinge - card.y + 20}" fill="#FFFFFF"/>`} />
      <Img src={photo.src} width={win.width} height={win.height} style={{ position: "absolute", left: card.x + 22, top: photoY }} />
      <Decor x={ex} y={hinge} w={ew} h={bodyH} svg={envelopePocket(fin, ew, bodyH)} />
      {/* The stamp: perforated, the couple's monogram inside. */}
      <Decor
        x={sx - 8}
        y={sy - 8}
        w={144}
        h={172}
        svg={`<defs>${goldDefs(fin)}<mask id="m"><rect x="-8" y="-8" width="144" height="172" fill="#fff"/><g fill="#000" transform="translate(8 8)">${stamp}</g></mask></defs><g mask="url(#m)"><g transform="translate(8 8)"><rect width="128" height="156" fill="${mix(fin.paper, fin.ink, 0.05)}"/><rect x="12" y="12" width="104" height="132" fill="${fin.liner}"/><rect x="18" y="18" width="92" height="120" fill="none" stroke="url(#gold)" stroke-width="1.5"/></g></g>`}
      />
      <At x={sx + 12} y={sy + 34} w={104} h={90} style={{ justifyContent: "center", alignItems: "center" }}>
        <Monogram input={input} target={target} size={40} color={fin.paper} amp={fin.linerAccent} />
      </At>
      {event.date && (
        <>
          <Decor x={sx - 150} y={sy + 6} w={290} h={150} svg={postmark(70, mark)} />
          <At x={sx - 146} y={sy + 46} w={148} style={{ flexDirection: "column", alignItems: "center", gap: 2 }}>
            <Small target={target} color={g.paper.soft} size={17} spacing={2} weight={700}>{`${event.date.day} ${event.date.monthYear.slice(0, 3).toLocaleUpperCase("en")}`}</Small>
            <Small target={target} color={g.paper.soft} size={17} spacing={2} weight={700}>{event.date.monthYear.slice(-4)}</Small>
          </At>
        </>
      )}
      <At x={ex + 60} y={hinge + 56} w={sx - 170 - ex - 60}>
        <WeddingMessage input={input} target={target} color={g.paper.text} size={30} lines={2} align="left" />
      </At>
      <At x={ex + 70} y={hinge + Math.max(220, bodyH - 290)} w={ew - 140} style={{ flexDirection: "column", alignItems: "center", gap: 8 }}>
        <ScriptNames input={input} target={target} size={108} color={g.paper.text} amp={{ gold: fin }} width={ew - 140} />
        <WordsMeta input={input} target={target} ground={g.paper} size={27} />
      </At>
      <LockupOn ground={g.paper} height={22} style={{ position: "absolute", left: (W - lockupW(22)) / 2, top: H - 50 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Sealed

function Sealed({ input, target }: SingleProps) {
  const fin = finishOf(input);
  const g = groundsOf(input);
  const { photo } = input;
  const win = singlePhotoWindow("wedding.sealed", photo.width, photo.height);
  const portrait = isPortraitLayout("wedding.sealed", photo.width, photo.height);
  const card = { x: 120, y: 76, w: 840, h: 1198 };
  const py = card.y + 28;
  const bandH = 56;
  const bandY = py + win.height + (portrait ? 64 : 90);
  const l = linen(W, H, fin.deep, "#FFFFFF", 0.03);
  return (
    <OccasionCanvas input={input} target={target} background={fin.deep} tone="night">
      <Layer w={W} h={H} defs={l.defs} svg={l.svg} />
      <SoftShadow x={card.x} y={card.y} w={card.w} h={card.h} color="#000000" spread={30} dy={16} alpha={0.5} />
      <Decor x={card.x} y={card.y} w={card.w} h={card.h} svg={deckleSheet(fin, card.w, card.h, fin.paper, 23, 5)} />
      <Img src={photo.src} width={win.width} height={win.height} style={{ position: "absolute", left: (W - win.width) / 2, top: py }} />
      <Decor
        x={card.x - 12}
        y={bandY}
        w={card.w + 24}
        h={bandH}
        svg={`<defs>${ribbonDefs(fin)}</defs><rect width="${card.w + 24}" height="${bandH}" fill="url(#rib)"/><rect width="12" height="${bandH}" fill="#000" fill-opacity=".35"/><rect x="${card.w + 12}" width="12" height="${bandH}" fill="#000" fill-opacity=".35"/>`}
      />
      <Decor x={W / 2 - 80} y={bandY + bandH / 2} w={160} h={170} svg={`<defs>${ribbonDefs(fin)}</defs>${ribbonTails(80, 0, 150, 40)}`} />
      <Seal input={input} target={target} fin={fin} cx={W / 2} cy={bandY + bandH / 2} R={74} seed={5} />
      <At x={card.x + 50} y={bandY + 150} w={card.w - 100} style={{ flexDirection: "column", alignItems: "center", gap: 8 }}>
        <ScriptNames input={input} target={target} size={portrait ? 96 : 108} color={g.paper.text} amp={{ gold: fin }} width={card.w - 100} />
        <WordsMeta input={input} target={target} ground={g.paper} size={27} />
        <WeddingMessage input={input} target={target} color={g.paper.text} size={30} lines={1} style={{ marginTop: 4 }} />
      </At>
      <LockupOn ground={g.paper} height={22} style={{ position: "absolute", left: card.x + card.w - 56 - lockupW(22), top: card.y + card.h - 66 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Letterpress

function Letterpress({ input, target }: SingleProps) {
  const fin = finishOf(input);
  const g = groundsOf(input);
  const { photo, event } = input;
  const win = singlePhotoWindow("wedding.letterpress", photo.width, photo.height);
  const sheet = { x: 64, y: 56, w: 952, h: 1238 };
  const plate = { w: win.width + 92, h: win.height + 92, x: (W - win.width - 92) / 2, y: 120 };
  const ground = mix(fin.seal, fin.paper, 0.68);
  const l = linen(W, H, ground, fin.ink, 0.05);
  const cotton = mix(fin.paper, "#FFFFFF", 0.3);
  const below = plate.y + plate.h;
  const roman = romanDate(event.date);
  return (
    <OccasionCanvas input={input} target={target} background={ground} tone="paper">
      <Layer w={W} h={H} defs={l.defs} svg={l.svg} />
      <SoftShadow x={sheet.x} y={sheet.y} w={sheet.w} h={sheet.h} color={fin.ink} spread={22} dy={12} alpha={0.3} />
      <Decor x={sheet.x} y={sheet.y} w={sheet.w} h={sheet.h} svg={`<path d="${decklePath(sheet.w, sheet.h, 31, 9, 5)}" fill="${cotton}"/>${plateMark(fin, plate.x - sheet.x, plate.y - sheet.y, plate.w, plate.h)}`} />
      <Img src={photo.src} width={win.width} height={win.height} style={{ position: "absolute", left: plate.x + 46, top: plate.y + 46 }} />
      {/* Pencilled under the plate, as a printmaker signs: the hashtag, and the guest's message. */}
      <At x={plate.x + 6} y={below + 16} w={plate.w - 12} style={{ justifyContent: "space-between", alignItems: "center", gap: 24 }}>
        {event.hashtag ? <Italic target={target} color={g.paper.soft} size={24} align="left" style={{ flexShrink: 0 }}>{`#${event.hashtag}`}</Italic> : <div style={{ display: "flex" }} />}
        {input.message && (
          <div style={{ display: "flex", flexShrink: 1, minWidth: 0, justifyContent: "flex-end" }}>
            <Italic target={target} color={g.paper.soft} size={26} align="right">{input.message}</Italic>
          </div>
        )}
      </At>
      <At x={sheet.x + 40} y={below + 80} w={sheet.w - 80} style={{ flexDirection: "column", alignItems: "center", gap: 18 }}>
        <ScriptNames input={input} target={target} size={118} color={g.paper.text} amp={{ gold: fin }} ampScale={1.6} width={sheet.w - 80} />
        {roman && (
          <div style={{ display: "flex", fontFamily: lookFamily(ITALIC, target), fontWeight: 400, fontSize: 32, letterSpacing: 8, color: g.paper.text }}>{roman}</div>
        )}
      </At>
      <LockupOn ground={g.paper} height={22} style={{ position: "absolute", left: (W - lockupW(22)) / 2, top: sheet.y + sheet.h - 74 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Flat-lay

const FW = FULL_SET_CANVAS.width;
const FH = FULL_SET_CANVAS.height;

function FlatLay({ input, target }: FullSetProps) {
  const fin = finishOf(input);
  const g = groundsOf(input);
  const { photos, event } = input;
  const slots = FULL_SET_SLOTS["wedding.flatlay"];
  const l = linen(FW, FH, fin.linen, fin.ink);
  const inv = { x: 70, y: 70, w: 600, h: 820 };
  const rsvp = { x: 740, y: 110, w: 380, h: 520 };
  const det = { x: 760, y: 700, w: 360, h: 560 };
  const sq = { x: 770, y: 1330, w: 370, h: 330 };
  const ew = 640;
  const flapH = 200;
  const bodyH = 420;
  const ex = 60;
  const ey = 1050;
  const hinge = ey + flapH;
  const ecard = { x: ex + 80, y: 940, w: ew - 160 };
  const dot = dotDate(event.date);
  const archD = (w: number, h: number, inset = 0) => `M${inset} ${w / 2}A${w / 2 - inset} ${w / 2 - inset} 0 0 1 ${w - inset} ${w / 2}V${h - inset}H${inset}Z`;
  const turned = (box: { x: number; y: number; w: number; h: number }, deg: number) => ({
    position: "absolute" as const,
    left: box.x,
    top: box.y,
    width: box.w,
    height: box.h,
    display: "flex",
    transform: `rotate(${deg}deg)`,
  });
  return (
    <OccasionCanvas input={input} target={target} background={fin.linen} tone="paper">
      <Layer w={FW} h={FH} defs={l.defs} svg={l.svg} />
      {/* The envelope first: the invitation overlaps its flap. */}
      <SoftShadow x={ex} y={hinge} w={ew} h={bodyH} color={fin.ink} spread={20} dy={10} alpha={0.26} />
      <Decor x={ex} y={ey} w={ew} h={flapH + bodyH} svg={`<defs>${linerPattern("liner", fin.liner, fin.linerMotif, fin.linerAccent)}</defs>${envelopeBack(fin, ew, bodyH, flapH)}`} />
      <Decor x={ecard.x} y={ecard.y} w={ecard.w} h={hinge - ecard.y} svg={`<rect width="${ecard.w}" height="${hinge - ecard.y}" fill="#FFFFFF"/>`} />
      <SlotPhotoBox rect={slots[2]} photo={photos[2]} />
      <Decor x={ex} y={hinge} w={ew} h={bodyH} svg={envelopePocket(fin, ew, bodyH)} />
      <Seal input={input} target={target} fin={fin} cx={ex + ew / 2} cy={hinge + 140} R={64} seed={8} />
      <At x={ex + 40} y={hinge + 250} w={ew - 80} style={{ flexDirection: "column", alignItems: "center" }}>
        <WordsMeta input={input} target={target} ground={g.paper} size={26} />
      </At>
      {/* The invitation. */}
      <div style={turned(inv, -1.5)}>
        <SoftShadow x={0} y={0} w={inv.w} h={inv.h} color={fin.ink} spread={22} dy={12} alpha={0.28} />
        <Decor x={0} y={0} w={inv.w} h={inv.h} svg={`<defs>${goldDefs(fin)}</defs>${deckleSheet(fin, inv.w, inv.h, fin.paper, 41, 5)}<rect x="26" y="26" width="${inv.w - 52}" height="${inv.h - 52}" fill="none" stroke="url(#gold)" stroke-width="2"/>`} />
        <SlotPhotoBox rect={slots[0]} photo={photos[0]} wrapped={{ x: slots[0].x - inv.x, y: slots[0].y - inv.y }} />
        <At x={30} y={474} w={inv.w - 60} style={{ flexDirection: "column", alignItems: "center", gap: 6 }}>
          <Monogram input={input} target={target} size={54} color={g.paper.text} amp={{ gold: fin }} />
          <ScriptNames input={input} target={target} size={94} color={g.paper.text} amp={{ gold: fin }} width={inv.w - 60} />
          <GoldRule fin={fin} w={240} len={200} />
          {dot && <Small target={target} color={g.paper.soft} size={19} spacing={6}>{dot}</Small>}
        </At>
      </div>
      {/* The RSVP card, on the liner colour. */}
      <SoftShadow x={rsvp.x} y={rsvp.y} w={rsvp.w} h={rsvp.h} color={fin.ink} spread={18} dy={8} alpha={0.26} />
      <div style={turned(rsvp, 3)}>
        <Decor x={0} y={0} w={rsvp.w} h={rsvp.h} svg={`<defs>${goldDefs(fin)}</defs><rect width="${rsvp.w}" height="${rsvp.h}" fill="${fin.liner}"/><rect x="18" y="18" width="${rsvp.w - 36}" height="${rsvp.h - 36}" fill="none" stroke="url(#gold)" stroke-width="1.5"/>`} />
        <SlotPhotoBox rect={slots[1]} photo={photos[1]} wrapped={{ x: 30, y: 30 }} />
        <At x={0} y={410} w={rsvp.w} h={90} style={{ justifyContent: "center", alignItems: "center" }}>
          <Monogram input={input} target={target} size={64} color={fin.paper} amp={fin.linerAccent} />
        </At>
      </div>
      {/* The details card, arched. */}
      <SoftShadow x={det.x} y={det.y} w={det.w} h={det.h} color={fin.ink} spread={18} dy={8} alpha={0.26} shape={(e) => `<path d="${archD(det.w, det.h, e)}"/>`} />
      <div style={turned(det, -2.5)}>
        <Decor x={0} y={0} w={det.w} h={det.h} svg={`<defs>${goldDefs(fin)}</defs><path d="${archD(det.w, det.h)}" fill="${fin.paper}"/><path d="${archD(det.w, det.h, 14)}" fill="none" stroke="url(#gold)" stroke-width="1.5"/>`} />
        <SlotPhotoBox rect={slots[3]} photo={photos[3]} wrapped={{ x: 30, y: 30 }} style={{ borderTopLeftRadius: 150, borderTopRightRadius: 150, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 }} />
        <At x={0} y={446} w={det.w} h={80} style={{ justifyContent: "center", alignItems: "center" }}>
          <div style={{ display: "flex", fontFamily: lookFamily(ITALIC, target), fontWeight: 400, fontSize: 60, lineHeight: 1, ...goldText(fin, target) }}>&amp;</div>
        </At>
      </div>
      {/* A small square print. */}
      <SoftShadow x={sq.x} y={sq.y} w={sq.w} h={sq.h} color={fin.ink} spread={16} dy={8} alpha={0.26} />
      <div style={turned(sq, 4)}>
        <Decor x={0} y={0} w={sq.w} h={sq.h} svg={deckleSheet(fin, sq.w, sq.h, "#FFFFFF", 51, 4)} />
        <SlotPhotoBox rect={slots[4]} photo={photos[4]} wrapped={{ x: 20, y: 20 }} />
      </div>
      <LockupOn ground={g.paper} height={24} style={{ position: "absolute", left: FW - 70 - lockupW(24), top: FH - 72 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Gatefold

function Gatefold({ input, target }: FullSetProps) {
  const fin = finishOf(input);
  const g = groundsOf(input);
  const { photos } = input;
  const slots = FULL_SET_SLOTS["wedding.gatefold"];
  const top = 180;
  const ph = 1480;
  const left = { x: 60, w: 310 };
  const centre = { x: 370, w: 460 };
  const right = { x: 830, w: 310 };
  const ground = mix(fin.linen, fin.ink, 0.06);
  const deepMotif = mix(fin.deep, "#FFFFFF", 0.35);
  const gate = (x: number, w: number, side: "l" | "r") =>
    `<rect x="${x}" y="${top}" width="${w}" height="${ph}" fill="${fin.paper}"/><rect x="${x + 18}" y="${top + 18}" width="${w - 36}" height="${ph - 36}" fill="url(#liner)"/><rect x="${x}" y="${top}" width="${w}" height="${ph}" fill="url(#fold${side})"/>`;
  const defs =
    goldDefs(fin) +
    linerPattern("liner", fin.deep, deepMotif, fin.linerAccent) +
    `<linearGradient id="foldl" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>` +
    `<linearGradient id="foldr" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset=".2" stop-color="#000" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>`;
  const mat = (i: number) => {
    const r = slots[i];
    const rr = photoRadius(r.width, r.height);
    return (
      <Decor
        key={`m${i}`}
        x={r.x - 12}
        y={r.y - 12}
        w={r.width + 24}
        h={r.height + 24}
        svg={`<defs>${goldDefs(fin)}</defs><rect width="${r.width + 24}" height="${r.height + 24}" rx="${rr + 10}" fill="${fin.paper}"/><rect x="5" y="5" width="${r.width + 14}" height="${r.height + 14}" rx="${rr + 5}" fill="none" stroke="url(#gold)" stroke-width="1.2"/>`}
      />
    );
  };
  return (
    <OccasionCanvas input={input} target={target} background={ground} tone="paper">
      <SoftShadow x={left.x} y={top} w={1080} h={ph} color={fin.ink} spread={30} dy={16} alpha={0.32} />
      <Layer
        w={FW}
        h={FH}
        defs={defs}
        svg={`${gate(left.x, left.w, "l")}${gate(right.x, right.w, "r")}<rect x="${centre.x}" y="${top}" width="${centre.w}" height="${ph}" fill="${fin.paper}"/><rect x="${centre.x + 22}" y="${top + 22}" width="${centre.w - 44}" height="${ph - 44}" fill="none" stroke="url(#gold)" stroke-width="2"/><rect x="${centre.x + 30}" y="${top + 30}" width="${centre.w - 60}" height="${ph - 60}" fill="none" stroke="url(#gold)" stroke-width="1"/><path d="M${centre.x} ${top}V${top + ph}M${centre.x + centre.w} ${top}V${top + ph}" stroke="${fin.edge}" stroke-width="2"/>`}
      />
      {[1, 2, 3, 4].map(mat)}
      {[1, 2, 3, 4].map((i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={photos[i]} />
      ))}
      <SlotPhotoBox rect={slots[0]} photo={photos[0]} style={{ borderTopLeftRadius: 190, borderTopRightRadius: 190, borderBottomLeftRadius: 10, borderBottomRightRadius: 10 }} />
      <At x={centre.x + 34} y={top + 720} w={centre.w - 68} style={{ flexDirection: "column", alignItems: "center", gap: 14 }}>
        <ScriptNames input={input} target={target} size={104} color={g.paper.text} amp={{ gold: fin }} layout="stack" width={centre.w - 68} />
        <GoldRule fin={fin} w={240} len={200} />
        <WordsMeta input={input} target={target} ground={g.paper} size={26} split />
      </At>
      <Seal input={input} target={target} fin={fin} cx={FW / 2} cy={top} R={66} seed={13} />
      <LockupOn ground={g.paper} height={22} style={{ position: "absolute", left: (FW - lockupW(22)) / 2, top: top + ph - 84 }} />
    </OccasionCanvas>
  );
}

export const WEDDING_INVITATION_SINGLE = {
  "wedding.card": Card,
  "wedding.envelope": Envelope,
  "wedding.sealed": Sealed,
  "wedding.letterpress": Letterpress,
};

export const WEDDING_INVITATION_FULL_SET = {
  "wedding.flatlay": FlatLay,
  "wedding.gatefold": Gatefold,
};
