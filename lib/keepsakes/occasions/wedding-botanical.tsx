import type { KeepsakeTarget } from "../templates/target";
import { FULL_SET_CANVAS, FULL_SET_SLOTS, isPortraitLayout, singlePhotoWindow, SINGLE_CANVAS } from "../geometry";
import { photoRadius } from "../templates/parts";
import { lockupW, At, Decor, groundsOf, Img, LockupOn, OccasionCanvas, SlotPhotoBox, type FullSetProps, type Ground, type SingleProps } from "./kit";
import { compose, flora, floraColours, type El, type Keep } from "./wedding-flora";
import { BOTANICAL_SCRIPT, dateInWords, finishOf, Italic, Layer, ScriptNames, Small, SoftShadow, WeddingMessage, type WeddingInput } from "./wedding-kit";

/**
 * Wedding · Romantic botanical (D34): florals and greenery around the photos. A wreath, a vine
 * climbing an arched photo, a herbarium page, climbing stems in the side bands; for the five, a
 * wreath whose blooms are the photos and a grid under a garland. Every floral element is dropped
 * where it would touch a photo or a text block (`compose`), so nothing is drawn over a photo.
 */

const W = SINGLE_CANVAS.width;
const H = SINGLE_CANVAS.height;
const FW = FULL_SET_CANVAS.width;
const FH = FULL_SET_CANVAS.height;

function setup(input: WeddingInput) {
  const fin = finishOf(input);
  const c = floraColours(input.theme.accent.base, fin.paper);
  return { fin, c, f: flora(c), g: groundsOf(input) };
}

/** "Saturday · 12 December 2026" and the hashtag, each line collapsing when absent. */
function LongMeta({ input, target, ground, size = 28 }: { input: WeddingInput; target: KeepsakeTarget; ground: Ground; size?: number }) {
  const { date, hashtag } = input.event;
  if (!date && !hashtag) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      {date && <Italic target={target} color={ground.soft} size={size}>{`${date.weekday} · ${date.day} ${date.monthYear}`}</Italic>}
      {hashtag && <Small target={target} color={ground.accent} size={Math.round(size * 0.7)}>{`#${hashtag}`}</Small>}
    </div>
  );
}

function Names({ input, target, size, color, amp, width, layout }: { input: WeddingInput; target: KeepsakeTarget; size: number; color: string; amp: string; width: number; layout?: "line" | "stack" }) {
  return <ScriptNames input={input} target={target} face={BOTANICAL_SCRIPT} size={size} color={color} amp={amp} ampScale={0.62} width={width} layout={layout} />;
}

// ------------------------------------------------------------------------------- Wreath

function Wreath({ input, target }: SingleProps) {
  const { fin, c, f, g } = setup(input);
  const { photo } = input;
  const win = singlePhotoWindow("wedding.wreath", photo.width, photo.height);
  const cx = 540;
  const cy = 470;
  const px = cx - win.width / 2;
  const py = cy - win.height / 2;
  const radius = Math.max(36, photoRadius(win.width, win.height));
  const keep: Keep[] = [{ kind: "rect", x: px, y: py, w: win.width, h: win.height, pad: 10 }, { kind: "rect", x: 120, y: 880, w: 840, h: 420 }];
  const blooms = compose(f.wreath(cx, cy, win.width / 2 + 74, 21, [-125, -55, 35, 145], 1.05, 44, win.height / 2 + 74), keep);
  const washes = f.wash(540, 470, 450, 430, c.roseWash, 0.16, "wc", 3) + f.wash(870, 150, 170, 130, c.leafWash, 0.2, "wc", 5) + f.wash(190, 820, 170, 120, c.leafWash, 0.18, "wc", 6);
  return (
    <OccasionCanvas input={input} target={target} background={fin.paper} tone="paper">
      <Layer w={W} h={H} defs={f.washDefs("wc", 7)} svg={washes} />
      <Img src={photo.src} width={win.width} height={win.height} style={{ position: "absolute", left: px, top: py, borderRadius: radius }} />
      <Layer w={W} h={H} svg={blooms} />
      <At x={120} y={890} w={840} style={{ flexDirection: "column", alignItems: "center", gap: 10 }}>
        <Names input={input} target={target} size={120} color={g.paper.text} amp={c.rose} width={840} />
        <LongMeta input={input} target={target} ground={g.paper} />
        <WeddingMessage input={input} target={target} color={g.paper.text} size={32} lines={1} style={{ marginTop: 4 }} />
      </At>
      <LockupOn ground={g.paper} height={22} style={{ position: "absolute", left: (W - lockupW(22)) / 2, top: H - 64 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Arch garland

function Garland({ input, target }: SingleProps) {
  const { fin, c, f, g } = setup(input);
  const { photo } = input;
  const win = singlePhotoWindow("wedding.garland", photo.width, photo.height);
  const a = { x: (W - win.width) / 2, y: 190 + Math.round((660 - win.height) / 2), w: win.width, h: win.height };
  const R = Math.min(a.w / 2, a.h * 0.5);
  const off = 46;
  const keep: Keep[] = [
    { kind: "rect", x: a.x, y: a.y + R, w: a.w, h: a.h - R, pad: 10 },
    { kind: "rect", x: a.x + R, y: a.y, w: Math.max(1, a.w - 2 * R), h: R, pad: 10 },
    { kind: "circle", cx: a.x + R, cy: a.y + R, r: R, pad: 10 },
    { kind: "circle", cx: a.x + a.w - R, cy: a.y + R, r: R, pad: 10 },
    { kind: "rect", x: 100, y: 920, w: 880, h: 400 },
  ];
  // The vine, 46 px outside the arch: up the left side, over the top, down the right.
  const path: { x: number; y: number; t: number }[] = [];
  for (let y = a.y + a.h; y > a.y + R; y -= 34) path.push({ x: a.x - off, y, t: -90 });
  const corner = (cxx: number, from: number, to: number) => {
    for (let k = 0; k <= 9; k++) {
      const ang = from + (k / 9) * (to - from);
      path.push({ x: cxx + Math.cos((ang * Math.PI) / 180) * (R + off), y: a.y + R + Math.sin((ang * Math.PI) / 180) * (R + off), t: ang + 90 });
    }
  };
  corner(a.x + R, 180, 270);
  for (let x = a.x + R + 34; x < a.x + a.w - R; x += 34) path.push({ x, y: a.y - off, t: 0 });
  corner(a.x + a.w - R, 270, 360);
  for (let y = a.y + R + 34; y < a.y + a.h; y += 34) path.push({ x: a.x + a.w + off, y, t: 90 });
  const els: El[] = [];
  path.forEach((p, i) => {
    els.push(f.leaf(p.x, p.y, p.t - 150 + (i % 3) * 6, 44 + (i % 4) * 5));
    els.push(f.leaf(p.x, p.y, p.t + 150 - (i % 2) * 8, 34 + (i % 3) * 5));
  });
  const onCorner = (left: boolean, deg: number, extra: number) => {
    const cxx = left ? a.x + R : a.x + a.w - R;
    return { x: cxx + Math.cos((deg * Math.PI) / 180) * (R + off + extra), y: a.y + R + Math.sin((deg * Math.PI) / 180) * (R + off + extra) };
  };
  for (const [left, ang, size, seed] of [[true, 215, 50, 1], [true, 262, 34, 2], [false, 320, 44, 3]] as const) {
    const p = onCorner(left, ang, 18);
    els.push(...f.bloomFoliage(p.x, p.y, size, seed + 70), f.rose(p.x, p.y, size, seed * 40));
  }
  els.push(...f.bloomFoliage(a.x + a.w + off + 18, a.y + a.h - 150, 44, 81), f.rose(a.x + a.w + off + 18, a.y + a.h - 150, 44, 20));
  const b1 = onCorner(false, 285, 30);
  const b2 = onCorner(true, 190, 30);
  els.push(f.blossom(b1.x, b1.y, 18, 0), f.blossom(b2.x, b2.y + 60, 18, 20));
  els.push(...f.spray(a.x - 60, a.y + a.h + 10, -120, 0.8, 31, false), ...f.spray(a.x + a.w + 60, a.y + a.h + 10, -60, 0.8, 37, false));
  const blooms = compose(els, keep);
  return (
    <OccasionCanvas input={input} target={target} background={fin.blush} tone="paper">
      <Layer w={W} h={H} defs={f.washDefs("wc", 11)} svg={f.wash(540, 540, 400, 460, "#FFFFFF", 0.3, "wc", 9)} />
      <Img src={photo.src} width={a.w} height={a.h} style={{ position: "absolute", left: a.x, top: a.y, borderTopLeftRadius: R, borderTopRightRadius: R, borderBottomLeftRadius: 12, borderBottomRightRadius: 12 }} />
      <Layer w={W} h={H} svg={blooms} />
      <At x={100} y={925} w={880} style={{ flexDirection: "column", alignItems: "center", gap: 8 }}>
        <Names input={input} target={target} size={104} color={g.tint.text} amp={c.rose} width={880} />
        <LongMeta input={input} target={target} ground={g.tint} />
        <WeddingMessage input={input} target={target} color={g.tint.text} size={30} lines={1} />
      </At>
      <LockupOn ground={g.tint} height={22} style={{ position: "absolute", left: (W - lockupW(22)) / 2, top: H - 64 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Pressed flowers

function Pressed({ input, target }: SingleProps) {
  const { fin, c, f, g } = setup(input);
  const { photo } = input;
  const win = singlePhotoWindow("wedding.pressed", photo.width, photo.height);
  const print = { x: (W - win.width - 44) / 2, y: 110, w: win.width + 44, h: win.height + 44 };
  const label = { x: 250, y: print.y + print.h + 110, w: 580, h: 320 };
  const keep: Keep[] = [{ kind: "rect", ...print, pad: 10 }, { kind: "rect", ...label, pad: 12 }, { kind: "rect", x: 400, y: label.y + label.h + 20, w: 280, h: 60 }];
  const els: El[] = [
    f.pressedFlower(90, 160, 46, 10, c.roseWash),
    f.pressedFlower(985, 230, 38, 40, c.lilac),
    f.pressedFlower(105, 560, 34, 70, c.butter),
    f.pressedFlower(990, 700, 44, 15, c.roseWash),
    f.pressedFlower(150, 1080, 52, 25, c.lilac),
    f.pressedFlower(930, 1040, 40, 55, c.butter),
    f.pressedFlower(200, 1260, 28, 5, c.roseWash),
    f.pressedFlower(880, 1250, 30, 33, c.roseWash),
    ...f.pressedFern(70, 420, -80, 230),
    ...f.pressedFern(1010, 560, -100, 250),
    ...f.pressedFern(40, 960, -40, 220),
    ...f.pressedFern(1050, 900, -140, 200),
  ];
  for (const [i, [x, y, ang]] of [[300, 830, 20], [760, 840, 70], [970, 420, 110], [110, 760, 160], [460, 1280, 30], [650, 1290, 120]].entries()) {
    els.push({ svg: `<g transform="translate(${x} ${y}) rotate(${ang})"><path d="M0 0C10 -14 30 -14 36 0C30 12 10 12 0 0Z" fill="${i % 2 ? c.roseWash : c.lilac}" fill-opacity=".8"/></g>`, x: x + 10, y, r: 22 });
  }
  const page = fin.paper;
  const tape = (x: number, y: number, rot: number) =>
    `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-70" y="-17" width="140" height="34" fill="${c.butter}" fill-opacity=".7"/><path d="M-70 -17l4 6-4 6 4 6-4 6 4 6-4 5M70 -17l-4 6 4 6-4 6 4 6-4 6 4 5" stroke="${page}" stroke-width="2" fill="none"/></g>`;
  return (
    <OccasionCanvas input={input} target={target} background={page} tone="paper">
      <Layer w={W} h={H} svg={compose(els, keep)} />
      <SoftShadow x={print.x} y={print.y} w={print.w} h={print.h} color={fin.ink} rx={4} spread={12} dy={6} alpha={0.2} />
      <Decor x={print.x} y={print.y} w={print.w} h={print.h} svg={`<rect width="${print.w}" height="${print.h}" rx="4" fill="#FFFFFF"/>`} />
      <Img src={photo.src} width={win.width} height={win.height} style={{ position: "absolute", left: print.x + 22, top: print.y + 22 }} />
      {/* Tape on the print's white border only, never on the photo. */}
      <Layer w={W} h={H} svg={tape(print.x + 150, print.y + 3, -3) + tape(print.x + print.w - 150, print.y + 3, 4)} />
      <Decor x={label.x} y={label.y} w={label.w} h={label.h} svg={`<rect width="${label.w}" height="${label.h}" fill="#FFFFFF"/><rect x="10" y="10" width="${label.w - 20}" height="${label.h - 20}" fill="none" stroke="${c.leaf}" stroke-width="1.5"/>`} />
      <At x={label.x + 30} y={label.y + 26} w={label.w - 60} h={label.h - 52} style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
        <Names input={input} target={target} size={92} color={g.white.text} amp={c.rose} width={label.w - 60} />
        <LongMeta input={input} target={target} ground={g.white} size={25} />
        <WeddingMessage input={input} target={target} color={g.white.text} size={28} lines={1} />
      </At>
      <LockupOn ground={g.paper} height={20} style={{ position: "absolute", left: (W - lockupW(20)) / 2, top: Math.min(H - 56, label.y + label.h + 36) }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Watercolour

function Watercolour({ input, target }: SingleProps) {
  const { fin, c, f, g } = setup(input);
  const { photo } = input;
  const win = singlePhotoWindow("wedding.watercolour", photo.width, photo.height);
  const portrait = isPortraitLayout("wedding.watercolour", photo.width, photo.height);
  const mat = { w: win.width + 40, h: win.height + 40, x: (W - win.width - 40) / 2, y: 300 + Math.round((800 - win.height - 40) / 2) };
  const keep: Keep[] = [{ kind: "rect", ...mat, pad: 8 }, { kind: "rect", x: 240, y: 60, w: 600, h: 230 }, { kind: "rect", x: 240, y: 1120, w: 600, h: 210 }];
  const col = (x: number, flip: number, seed: number): El[] => [
    ...f.sprig(x, 1180, -90, 880, 16, 58, 0.06 * flip, seed),
    ...f.eucalyptus(x, 880, -90 - 28 * flip, 230, seed + 1),
    ...f.berries(x, 560, -90 + 30 * flip, 90, seed + 2),
    ...f.bloomFoliage(x, 300, 46, seed + 3),
    f.rose(x, 300, 50, seed * 7),
    f.rose(x + 8 * flip, 1010, 40, seed * 3),
    ...f.bloomFoliage(x + 8 * flip, 1010, 38, seed + 4, [60, 120, 180, 240]),
    f.blossom(x - 18 * flip, 660, 18, seed),
    f.blossom(x + 20 * flip, 400, 15, seed * 2),
  ];
  const bandX = portrait ? 112 : 96;
  const blooms = compose([...col(bandX, 1, 51), ...col(W - bandX, -1, 61)], keep);
  const washes = f.wash(110, 420, 150, 300, c.leafWash, 0.2, "wc", 13) + f.wash(970, 950, 150, 300, c.roseWash, 0.24, "wc", 17);
  const rr = photoRadius(win.width, win.height) + 8;
  return (
    <OccasionCanvas input={input} target={target} background={fin.paper} tone="paper">
      <Layer w={W} h={H} defs={f.washDefs("wc", 15, 60)} svg={washes} />
      <SoftShadow x={mat.x} y={mat.y} w={mat.w} h={mat.h} color={fin.ink} rx={rr} spread={14} dy={6} alpha={0.2} />
      <Decor x={mat.x} y={mat.y} w={mat.w} h={mat.h} svg={`<rect width="${mat.w}" height="${mat.h}" rx="${rr}" fill="#FFFFFF"/>`} />
      <Img src={photo.src} width={win.width} height={win.height} style={{ position: "absolute", left: mat.x + 20, top: mat.y + 20 }} />
      <Layer w={W} h={H} svg={blooms} />
      <At x={140} y={70} w={800} style={{ flexDirection: "column", alignItems: "center", gap: 6 }}>
        <Names input={input} target={target} size={116} color={g.paper.text} amp={c.rose} width={800} />
        {input.event.date && <Italic target={target} color={g.paper.soft} size={28}>{`${input.event.date.weekday} · ${input.event.date.day} ${input.event.date.monthYear}`}</Italic>}
      </At>
      <At x={140} y={1140} w={800} style={{ flexDirection: "column", alignItems: "center", gap: 8 }}>
        <WeddingMessage input={input} target={target} color={g.paper.text} size={32} lines={1} />
        {input.event.hashtag && <Small target={target} color={g.paper.accent} size={20}>{`#${input.event.hashtag}`}</Small>}
      </At>
      <LockupOn ground={g.paper} height={22} style={{ position: "absolute", left: (W - lockupW(22)) / 2, top: H - 64 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Wreath of five

function WreathOfFive({ input, target }: FullSetProps) {
  const { fin, c, f, g } = setup(input);
  const { photos } = input;
  const slots = FULL_SET_SLOTS["wedding.wreathfive"];
  const cx = 600;
  const cy = 780;
  const ring = 420;
  const d = 280;
  const keep: Keep[] = [
    ...slots.map((r) => ({ kind: "circle" as const, cx: r.x + d / 2, cy: r.y + d / 2, r: d / 2, pad: 8 })),
    { kind: "circle", cx, cy, r: 235 },
    { kind: "rect", x: 120, y: 1330, w: 960, h: 420 },
  ];
  const els: El[] = [];
  const half = (Math.asin((d / 2 + 10) / ring) * 180) / Math.PI;
  for (let i = 0; i < 5; i++) {
    const a = -90 + i * 72;
    els.push(...f.arcVine(cx, cy, ring, a + half - 4, a + 72 - half + 4, 300 + i, 0.8));
    const gap = ((a + 36) * Math.PI) / 180;
    const gx = cx + Math.cos(gap) * ring;
    const gy = cy + Math.sin(gap) * ring;
    els.push(...f.bloomFoliage(gx, gy, 44, 400 + i, [a + 36 - 60, a + 36 + 60, a + 36 + 120, a + 36 + 240, a + 36 + 180]));
    els.push(f.rose(gx, gy, 46, i * 40));
    els.push(f.blossom(cx + Math.cos(gap + 0.16) * (ring + 40), cy + Math.sin(gap + 0.16) * (ring + 40), 16, i * 20));
    els.push(...f.berries(cx + Math.cos(gap - 0.1) * (ring + 30), cy + Math.sin(gap - 0.1) * (ring + 30), a + 36 - 20, 70, 500 + i));
  }
  const words = dateInWords(input.event.date);
  return (
    <OccasionCanvas input={input} target={target} background={fin.paper} tone="paper">
      <Layer w={FW} h={FH} defs={f.washDefs("wc", 23, 60)} svg={f.wash(600, 760, 560, 540, c.roseWash, 0.14, "wc", 29)} />
      <Layer w={FW} h={FH} svg={compose(els, keep)} />
      {photos.map((p, i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={p} radius={d / 2} />
      ))}
      <At x={cx - 230} y={cy - 170} w={460} h={340} style={{ flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <Names input={input} target={target} size={112} color={g.paper.text} amp={c.rose} width={460} layout="stack" />
      </At>
      <At x={120} y={1400} w={960} style={{ flexDirection: "column", alignItems: "center", gap: 10 }}>
        {words && <Italic target={target} color={g.paper.soft} size={34}>{`${words.day}, ${words.year}`}</Italic>}
        {input.event.hashtag && <Small target={target} color={g.paper.accent} size={22}>{`#${input.event.hashtag}`}</Small>}
      </At>
      <Layer w={FW} h={FH} svg={compose([...f.spray(250, 1560, 200, 0.75, 71), ...f.spray(950, 1560, -20, 0.75, 73)], [{ kind: "rect", x: 150, y: 1390, w: 900, h: 110 }])} />
      <LockupOn ground={g.paper} height={24} style={{ position: "absolute", left: (FW - lockupW(24)) / 2, top: FH - 80 }} />
    </OccasionCanvas>
  );
}

// ------------------------------------------------------------------------------- Garland grid

function GarlandGrid({ input, target }: FullSetProps) {
  const { fin, c, f, g } = setup(input);
  const { photos } = input;
  const slots = FULL_SET_SLOTS["wedding.garlandgrid"];
  const keep: Keep[] = [...slots.map((r) => ({ kind: "rect" as const, x: r.x, y: r.y, w: r.width, h: r.height, pad: 8 })), { kind: "rect", x: 260, y: 1570, w: 680, h: 230 }];
  const els: El[] = [];
  els.push(...f.sprig(600, 110, 180, 520, 12, 52, -0.12, 3), ...f.sprig(600, 110, 0, 520, 12, 52, 0.12, 5));
  els.push(f.rose(600, 100, 58, 15), f.rose(530, 120, 38, 60), f.rose(672, 118, 36, 100), f.blossom(480, 96, 20, 0), f.blossom(720, 92, 20, 30));
  els.push(...f.eucalyptus(560, 120, 160, 200, 7), ...f.eucalyptus(640, 120, 20, 200, 9));
  for (let y = 260; y < 1560; y += 46) els.push(f.leaf(60, y, (y / 46) % 2 ? 60 : 120, 44), f.leaf(1140, y, (y / 46) % 2 ? 120 : 60, 44));
  els.push({ svg: `<path d="M60 230V1560M1140 230V1560" stroke="${c.leaf}" stroke-width="2"/>`, x: 60, y: 900, r: 0 });
  els.push(f.rose(62, 840, 34, 20), f.rose(1138, 1200, 34, 80), f.blossom(62, 1380, 18, 0), f.blossom(1138, 520, 18, 40));
  els.push(...f.spray(230, 1680, 190, 0.7, 41), ...f.spray(970, 1680, -10, 0.7, 43));
  return (
    <OccasionCanvas input={input} target={target} background={fin.blush} tone="paper">
      <Layer w={FW} h={FH} defs={f.washDefs("wc", 27, 60)} svg={f.wash(600, 120, 520, 140, "#FFFFFF", 0.5, "wc", 33) + f.wash(600, 1680, 420, 160, "#FFFFFF", 0.5, "wc", 35)} />
      {photos.map((p, i) => (
        <SlotPhotoBox key={i} rect={slots[i]} photo={p} />
      ))}
      <Layer w={FW} h={FH} svg={compose(els, keep)} />
      <At x={260} y={1572} w={680} style={{ flexDirection: "column", alignItems: "center", gap: 6 }}>
        <Names input={input} target={target} size={92} color={g.tint.text} amp={c.rose} width={680} />
        <LongMeta input={input} target={target} ground={g.tint} size={25} />
      </At>
      <LockupOn ground={g.tint} height={20} style={{ position: "absolute", left: FW - 60 - lockupW(20), top: FH - 46 }} />
    </OccasionCanvas>
  );
}

export const WEDDING_BOTANICAL_SINGLE = {
  "wedding.wreath": Wreath,
  "wedding.garland": Garland,
  "wedding.pressed": Pressed,
  "wedding.watercolour": Watercolour,
};

export const WEDDING_BOTANICAL_FULL_SET = {
  "wedding.wreathfive": WreathOfFive,
  "wedding.garlandgrid": GarlandGrid,
};
