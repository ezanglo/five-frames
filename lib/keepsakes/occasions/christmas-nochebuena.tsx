import { FULL_SET_SLOTS } from "../geometry";
import { At, Canvas, dateDots, dateLong, dateWords, FH, fitSize, FW, H, joinMeta, Lock, lockW, Pic, photoRadius, quote, R, Shade, Stack, tag, TAG, Tx, W, windowIn } from "./collection-kit";
import { GOLD_CSS, metalDefs } from "./birthday-deco";
import { berries, candleDefs, cutlery, holly, taper, weaveDefs, woodDefs, woodTable } from "./christmas-deco";
import { familyParts } from "./christmas-names";
import type { FullSetProps, SingleProps } from "./kit";
import { decklePath } from "./wedding-kit";

/**
 * Christmas · Noche Buena (D34): the family's midnight dinner. Candlelight, a menu card, a place
 * card on a woven mat, a laid table. "Noche Buena" is fixed flavour copy awaiting product
 * sign-off. The five courses' numerals are a sequence, not per-photo text.
 */

const C = { burg: "#5A1420", paper: "#FBF5EA", ink: "#3A1C14", inkSoft: "#7A5A48", terra: "#A3482E", cream: "#F6E7D3", rose: "#E3B9A6", sand: "#E3C9A6", mat: "#FBF0DC", navy: "#1F3A6B", note: "#FFFDF7", wood: "#2E1A10" };

/** Text colour pairs, for `collection-contrast.test.ts`. */
export const NOCHEBUENA_GROUNDS = [
  { bg: C.paper, text: [C.ink, C.inkSoft, C.terra] },
  { bg: C.note, text: [C.navy, C.inkSoft] },
  { bg: C.burg, text: [C.cream, C.rose] },
  { bg: C.wood, text: [C.cream, C.sand, C.mat] },
  { bg: "#6E4A2A", text: [C.mat] },
] as const;

const ROMAN = ["I", "II", "III", "IV", "V"];
const sprig = (x: number, y: number, s: number, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})">${holly(0, 0, -150, s)}${holly(0, 0, -30, s)}${berries(-s * 0.06, -s * 0.06, s * 0.09, 3)}</g>`;
const glow = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#flameGlow)"/>`;
const deckleCard = (x: number, y: number, w: number, h: number, seed: number) => `<g transform="translate(${x} ${y})"><path d="${decklePath(w, h, seed, 6)}" fill="#000" fill-opacity=".4" transform="translate(8 16)"/><path d="${decklePath(w, h, seed, 6)}" fill="${C.paper}"/><rect x="26" y="26" width="${w - 52}" height="${h - 52}" fill="none" stroke="url(#g1)" stroke-width="1.5"/></g>`;

// ------------------------------------------------------------------------------- Menu card

function Menu({ input, target: t }: SingleProps) {
  const card = { x: 150, y: 70, w: W - 300, h: 1210 };
  const ph = windowIn(input, W / 2, card.y + 50 + 320);
  const ruleY = card.y + 50 + 640 + 160;
  const svg = woodTable(W, H, 3) + glow(60, 1280, 360) + glow(W - 40, 60, 300) + deckleCard(card.x, card.y, card.w, card.h, 31) + `<path d="M${W / 2 - 120} ${ruleY}h240" stroke="#B98A3A" stroke-width="1.5"/><path d="M${W / 2 - 7} ${ruleY}l7 -7 7 7 -7 7Z" fill="url(#g1)"/>`;
  const words = dateWords(input.event.date);
  return (
    <Canvas input={input} target={t} bg="#3A2216" svg={svg} defs={woodDefs + candleDefs + metalDefs("g1", "gold")}>
      <Pic src={input.photo.src} {...ph} radius={4} />
      <Stack x={card.x + 40} y={card.y + 50 + 650} w={card.w - 80} gap={0}>
        <Tx t={t} face="sacramento-400" size={104} color={C.terra} lh={1.15} style={{ paddingLeft: 10, paddingRight: 10 }}>Noche Buena</Tx>
        <Tx t={t} face="fraunces-600" size={fitSize(input.event.name, 46, card.w - 100, 0.55)} color={C.ink} w={card.w - 100} style={{ marginTop: 34 }}>{input.event.name}</Tx>
        {words && <Tx t={t} face="playfair-italic-400" size={26} color={C.inkSoft} w={card.w - 100} style={{ marginTop: 10 }}>{words}</Tx>}
        {input.message && <Tx t={t} face="playfair-italic-400" size={30} color={C.ink} w={card.w - 100} style={{ marginTop: 18 }}>{quote(input.message)}</Tx>}
        {TAG(input) && <Tx t={t} face="cinzel-400" size={18} color={C.inkSoft} ls={4} style={{ marginTop: 10 }}>{TAG(input)}</Tx>}
      </Stack>
      <Lock x={(W - lockW(20)) / 2} y={card.y + card.h - 60} height={20} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Candlelight

function Candles({ input, target: t }: SingleProps) {
  const ph = windowIn(input, W / 2, 550);
  const r = photoRadius(ph.w, ph.h);
  const svg =
    `<rect width="${W}" height="${H}" fill="url(#bg)"/>` +
    taper(115, 1010, 560, 30) +
    taper(W - 115, 1010, 470, 30) +
    `<rect x="${ph.x - 14}" y="${ph.y - 14}" width="${ph.w + 28}" height="${ph.h + 28}" rx="${r + 12}" fill="none" stroke="url(#g1)" stroke-width="2.5"/>` +
    sprig(160, 1110, 70, 200) +
    sprig(W - 160, 1110, 70, -20);
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.burg} svg={svg} defs={`<radialGradient id="bg" cx=".5" cy=".4" r=".9"><stop offset="0" stop-color="#7A2230"/><stop offset=".6" stop-color="#4A0F1A"/><stop offset="1" stop-color="#22050B"/></radialGradient>` + candleDefs + metalDefs("g1", "gold")}>
      <Shade x={ph.x} y={ph.y} w={ph.w} h={ph.h} rx={r} alpha={0.45} />
      <Pic src={input.photo.src} {...ph} />
      <Stack x={230} y={980} w={W - 460} gap={4}>
        <Tx t={t} face="sacramento-400" size={92} color={C.rose} grad={GOLD_CSS} lh={1.2} style={{ paddingLeft: 10, paddingRight: 14 }}>Noche Buena</Tx>
        <Tx t={t} face="fraunces-600" size={fitSize(input.event.name, 40, W - 480, 0.55)} color={C.cream} w={W - 480}>{input.event.name}</Tx>
        {input.message && <Tx t={t} face="playfair-italic-400" size={28} color={C.cream} w={W - 480} style={{ marginTop: 6 }}>{quote(input.message)}</Tx>}
        {meta && <Tx t={t} face="cinzel-400" size={17} color={C.rose} ls={3} w={W - 480} style={{ marginTop: 8 }}>{meta}</Tx>}
      </Stack>
      <Lock x={(W - lockW(22)) / 2} y={H - 46} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Place card

function PlaceCard({ input, target: t }: SingleProps) {
  const ph = windowIn(input, W / 2, 470);
  const pc = { x: 170, y: 930, w: 740, h: 290 };
  const r = photoRadius(ph.w, ph.h);
  const svg =
    `<rect width="${W}" height="${H}" fill="url(#wv)"/><rect width="${W}" height="${H}" fill="url(#vig)"/>` +
    `<rect x="${ph.x - 22}" y="${ph.y - 22}" width="${ph.w + 44}" height="${ph.h + 44}" rx="${r + 18}" fill="${C.paper}"/>` +
    `<rect x="${pc.x + 10}" y="${pc.y + 24}" width="${pc.w}" height="${pc.h}" rx="6" fill="#000" fill-opacity=".35"/>` +
    `<path d="M${pc.x + 12} ${pc.y - 26}H${pc.x + pc.w - 12}L${pc.x + pc.w} ${pc.y}H${pc.x}Z" fill="#E7DCC9"/>` +
    `<rect x="${pc.x}" y="${pc.y}" width="${pc.w}" height="${pc.h}" rx="4" fill="${C.paper}"/><rect x="${pc.x}" y="${pc.y}" width="${pc.w}" height="10" fill="#000" fill-opacity=".05"/>` +
    `<rect x="${pc.x + 18}" y="${pc.y + 18}" width="${pc.w - 36}" height="${pc.h - 36}" fill="none" stroke="url(#g1)" stroke-width="1.5"/>` +
    sprig(pc.x + 50, pc.y + 50, 54, 40) +
    sprig(pc.x + pc.w - 50, pc.y + 50, 54, 140);
  const fam = familyParts(input.event.name);
  const dots = dateDots(input.event.date);
  return (
    <Canvas input={input} target={t} bg="#B88A55" svg={svg} defs={weaveDefs("wv", "#C99B62", "#A8774A", 30) + `<radialGradient id="vig" cx=".5" cy=".45" r=".8"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2a1404" stop-opacity=".45"/></radialGradient>` + metalDefs("g1", "gold")}>
      <Pic src={input.photo.src} {...ph} />
      <Stack x={pc.x + 80} y={pc.y + 20} w={pc.w - 160} h={pc.h - 40} justify="center">
        <Tx t={t} face="sacramento-400" size={fam ? fitSize(fam.fam, 116, pc.w - 180, 0.4) : fitSize(input.event.name, 70, pc.w - 180, 0.36)} color={C.ink} lh={1.1} w={pc.w - 180} style={{ paddingLeft: 10, paddingRight: 10 }}>{fam?.fam ?? input.event.name}</Tx>
        {input.message && <Tx t={t} face="playfair-italic-400" size={24} color={C.inkSoft} w={pc.w - 200}>{quote(input.message)}</Tx>}
        <Tx t={t} face="cinzel-400" size={18} color={C.inkSoft} ls={4} style={{ marginTop: 6 }}>{joinMeta("NOCHE BUENA", dots)}</Tx>
      </Stack>
      {tag(input) && (
        <At x={60} y={H - 70} w={560} h={30} style={{ alignItems: "center" }}>
          <Tx t={t} face="cinzel-400" size={18} color={C.mat} ls={3} align="left" w={560}>{tag(input)}</Tx>
        </At>
      )}
      <Lock x={W - 60 - lockW(22)} y={H - 66} tone={C.mat} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Handwritten note

function Note({ input, target: t }: SingleProps) {
  const card = { x: 110, y: 150, w: W - 220, h: 1080 };
  const ph = windowIn(input, W / 2, card.y + 50 + 280);
  const lineY = card.y + 50 + 560 + 46;
  const chk = `<pattern id="chk" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="30" height="60" fill="#A3202E" fill-opacity=".55"/><rect width="60" height="30" fill="#A3202E" fill-opacity=".55"/></pattern>`;
  const svg =
    `<rect width="${W}" height="${H}" fill="#F3E9DA"/><rect width="${W}" height="${H}" fill="url(#chk)"/>` +
    `<rect x="${card.x + 8}" y="${card.y + 16}" width="${card.w}" height="${card.h}" fill="#000" fill-opacity=".22"/>` +
    `<rect x="${card.x}" y="${card.y}" width="${card.w}" height="${card.h}" fill="${C.note}"/>` +
    `<path d="M${card.x} ${lineY}H${card.x + card.w}" stroke="#D9534F" stroke-opacity=".6" stroke-width="2"/>` +
    `<rect x="${card.x - 30}" y="${card.y - 22}" width="170" height="50" fill="#C9A04A" fill-opacity=".75" transform="rotate(-35 ${card.x + 55} ${card.y})"/>` +
    `<rect x="${card.x + card.w - 140}" y="${card.y - 22}" width="170" height="50" fill="#C9A04A" fill-opacity=".75" transform="rotate(35 ${card.x + card.w - 55} ${card.y})"/>` +
    sprig(card.x + card.w - 30, card.y + card.h - 20, 80, -150);
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg="#F3E9DA" svg={svg} defs={chk}>
      <Pic src={input.photo.src} {...ph} radius={4} />
      <At x={card.x + 60} y={lineY + 12} w={card.w - 120} style={{ flexDirection: "column" }}>
        <Tx t={t} face="sacramento-400" size={input.message ? 86 : 70} color={C.navy} align="left" lh={1.05} lines={2} w={card.w - 140} style={{ paddingRight: 10 }}>{input.message ?? input.event.name}</Tx>
        {input.message && <Tx t={t} face="sacramento-400" size={58} color={C.navy} align="left" w={card.w - 140} style={{ marginTop: 10, paddingRight: 10 }}>{`— ${input.event.name}`}</Tx>}
        {meta && <Tx t={t} face="cinzel-400" size={18} color={C.inkSoft} ls={4} align="left" w={card.w - 140} style={{ marginTop: 22 }}>{meta}</Tx>}
      </At>
      <Lock x={(W - lockW(22)) / 2} y={H - 66} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Five courses (five)

function Courses({ input, target: t }: FullSetProps) {
  const slots = FULL_SET_SLOTS["christmas.courses"].map(R);
  const card = { x: 110, y: 60, w: FW - 220, h: FH - 120 };
  let svg = woodTable(FW, FH, 5) + glow(40, 40, 400) + glow(FW - 30, FH - 60, 400) + deckleCard(card.x, card.y, card.w, card.h, 41);
  const marks = slots.map((c, i) => {
    const left = i % 2 === 1;
    const x0 = left ? card.x + 60 : c.x + c.w + 30;
    const x1 = left ? c.x - 30 : card.x + card.w - 60;
    return { x0, x1, y: c.y + c.h / 2 };
  });
  for (const m of marks) svg += `<path d="M${m.x0} ${m.y}H${m.x0 + (m.x1 - m.x0) / 2 - 60}M${m.x0 + (m.x1 - m.x0) / 2 + 60} ${m.y}H${m.x1}" stroke="#B98A3A" stroke-width="1.5"/>`;
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg="#3A2216" svg={svg} defs={woodDefs + candleDefs + metalDefs("g1", "gold")}>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} radius={4} />
      ))}
      {slots.map((c, i) => (
        <At key={`n${i}`} x={(marks[i].x0 + marks[i].x1) / 2 - 60} y={c.y + c.h / 2 - 34} w={120} h={68} style={{ flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
          <Tx t={t} face="fraunces-600" size={44} color={C.terra} w={120}>{ROMAN[i]}</Tx>
        </At>
      ))}
      <Stack x={card.x + 40} y={84} w={card.w - 80} gap={0}>
        <Tx t={t} face="sacramento-400" size={112} color={C.terra} lh={1.15} style={{ paddingLeft: 10, paddingRight: 10 }}>Noche Buena</Tx>
        <Tx t={t} face="fraunces-600" size={fitSize(input.event.name, 48, card.w - 120, 0.55)} color={C.ink} w={card.w - 120}>{input.event.name}</Tx>
        {meta && <Tx t={t} face="cinzel-400" size={19} color={C.inkSoft} ls={5} style={{ marginTop: 8 }}>{meta}</Tx>}
      </Stack>
      <Lock x={(FW - lockW(22)) / 2} y={FH - 124} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Laid table (five)

function Table({ input, target: t }: FullSetProps) {
  const slots = FULL_SET_SLOTS["christmas.table"].map(R);
  let svg =
    woodTable(FW, FH, 9, true) +
    `<rect x="${FW / 2 - 170}" y="0" width="340" height="${FH}" fill="url(#wv)"/><rect x="${FW / 2 - 170}" y="0" width="340" height="${FH}" fill="none" stroke="#7A5530" stroke-width="4"/><path d="M${FW / 2 - 156} 0V${FH}M${FW / 2 + 156} 0V${FH}" stroke="#E8C98F" stroke-opacity=".5" stroke-width="2" stroke-dasharray="6 6"/>`;
  [545, 1005].forEach((y) => {
    svg += taper(FW / 2, y + 60, 170, 20);
  });
  for (const c of slots) {
    const R0 = c.w / 2;
    const x = c.x + R0;
    const y = c.y + R0;
    svg += `<circle cx="${x + 6}" cy="${y + 14}" r="${R0 + 42}" fill="#000" fill-opacity=".35"/><circle cx="${x}" cy="${y}" r="${R0 + 42}" fill="url(#g1)"/><circle cx="${x}" cy="${y}" r="${R0 + 30}" fill="${C.paper}"/><circle cx="${x}" cy="${y}" r="${R0 + 20}" fill="none" stroke="url(#g1)" stroke-width="2"/>` + cutlery(x, y, R0 + 46);
  }
  svg += sprig(FW / 2, 140, 70, 90) + sprig(FW / 2, 1400, 70, -90) + `<rect x="0" y="${FH - 300}" width="${FW}" height="300" fill="url(#fade)"/>`;
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg="#3A2216" svg={svg} defs={woodDefs + weaveDefs("wv", "#C99B62", "#A8774A", 22) + candleDefs + metalDefs("g1", "gold") + `<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E0F08" stop-opacity="0"/><stop offset=".45" stop-color="#1E0F08" stop-opacity=".9"/><stop offset="1" stop-color="#1E0F08"/></linearGradient>`}>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} radius={c.w / 2} />
      ))}
      <Stack x={60} y={FH - 270} w={FW - 120} gap={0}>
        <Tx t={t} face="sacramento-400" size={100} color={C.sand} grad={GOLD_CSS} lh={1.15} style={{ paddingLeft: 10, paddingRight: 14 }}>Noche Buena</Tx>
        <Tx t={t} face="fraunces-600" size={fitSize(input.event.name, 42, FW - 160, 0.55)} color={C.cream} w={FW - 160}>{input.event.name}</Tx>
        {meta && <Tx t={t} face="cinzel-400" size={18} color={C.sand} ls={4} style={{ marginTop: 8 }}>{meta}</Tx>}
      </Stack>
      <Lock x={(FW - lockW(22)) / 2} y={FH - 44} tone="dark" />
    </Canvas>
  );
}

export const CHRISTMAS_NOCHEBUENA_SINGLE = { "christmas.menu": Menu, "christmas.candles": Candles, "christmas.placecard": PlaceCard, "christmas.note": Note };
export const CHRISTMAS_NOCHEBUENA_FULL_SET = { "christmas.courses": Courses, "christmas.table": Table };
