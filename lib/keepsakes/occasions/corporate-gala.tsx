import type { KeepsakeTarget } from "../templates/target";
import { FULL_SET_SLOTS } from "../geometry";
import type { CollectionInput } from "./collection-kit";
import { At, Canvas, dateLong, FH, fitSize, FW, H, joinMeta, Lock, lockW, Pic, photoRadius, quote, R, Stack, TAG, Tx, W, windowIn } from "./collection-kit";
import { GOLD_CSS, GOLD_DEEP_CSS, metalDefs } from "./birthday-deco";
import { decoFrame, fan, goldSeal, guillocheFrame, laurel, medallion, rosette } from "./corporate-deco";
import type { FullSetProps, SingleProps } from "./kit";
import { corpParts } from "./names";

/**
 * Corporate · Gala night (D34): black tie, gold foil, guilloche, art-deco frames, an embossed
 * medallion. "IN CELEBRATION OF" and "GUEST" are fixed flavour copy awaiting product sign-off.
 */

const C = { black: "#0D0D0F", ivory: "#F6F1E5", ink: "#1C1A17", inkSoft: "#5E574C", navy: "#121D36", green: "#2F5D50", gold: "#D9C08A", paper: "#EDE4D0", stone: "#B8AE9A", mist: "#B9C3DA", sand: "#D8CDB6" };

/** Text colour pairs, for `collection-contrast.test.ts`. */
export const GALA_GROUNDS = [
  { bg: C.ivory, text: [C.ink, C.inkSoft] },
  { bg: C.black, text: [C.gold, C.paper, C.stone] },
  { bg: C.navy, text: [C.paper, C.mist, C.gold] },
] as const;

const BLACK = `<radialGradient id="blk" cx=".5" cy=".35" r=".9"><stop offset="0" stop-color="#24242A"/><stop offset="1" stop-color="#08080A"/></radialGradient>`;
const corners = (w: number, h: number, inset: number, len: number) =>
  [[inset, inset, 1, 1], [w - inset, inset, -1, 1], [inset, h - inset, 1, -1], [w - inset, h - inset, -1, -1]].map(([x, y, sx, sy]) => `<path d="M${x} ${y + sy * len}V${y}H${x + sx * len}M${x + sx * 14} ${y + sy * len * 0.75}V${y + sy * 14}H${x + sx * len * 0.75}" fill="none" stroke="url(#g1)" stroke-width="2"/>`).join("");

/** "NORTHWIND" in Cinzel Decorative, "Annual Gala 2026" in the italic; the whole name when it is one word. */
function Title({ input, t, size, color, sub, grad, w }: { input: CollectionInput; t: KeepsakeTarget; size: number; color: string; sub: string; grad?: string; w: number }) {
  const { org, rest, year } = corpParts(input.event.name);
  const line2 = [rest, year].filter(Boolean).join(" ");
  const top = org.toLocaleUpperCase("en");
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", maxWidth: w }}>
      <Tx t={t} face="cinzel-deco-700" size={fitSize(top, size, w, 0.86, 0.4)} color={color} grad={grad} ls={Math.round(size * 0.05)} w={w} style={{ paddingLeft: 6, paddingRight: 6 }}>
        {top}
      </Tx>
      {line2 && (
        <Tx t={t} face="playfair-italic-400" size={fitSize(line2, Math.round(size * 0.52), w, 0.42)} color={sub} w={w} style={{ marginTop: 2 }}>
          {line2}
        </Tx>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------- Certificate

function Certificate({ input, target: t }: SingleProps) {
  const ph = windowIn(input, W / 2, 680);
  const r = photoRadius(ph.w, ph.h);
  const svg =
    `<rect width="${W}" height="${H}" fill="${C.ivory}"/><rect width="${W}" height="${H}" fill="url(#paper)"/>` +
    guillocheFrame(40, 40, W - 80, H - 80, 44, C.green) +
    rosette(W / 2, 680, 380, C.green, 30, 9, 0.14, 0.6, 2).replace(/stroke-opacity=".75"/g, 'stroke-opacity=".12"') +
    `<rect x="${ph.x - 14}" y="${ph.y - 14}" width="${ph.w + 28}" height="${ph.h + 28}" rx="${r + 12}" fill="none" stroke="url(#g1)" stroke-width="2"/>` +
    goldSeal(W - 220, 1110, 82, C.green);
  const date = dateLong(input.event.date);
  return (
    <Canvas input={input} target={t} bg={C.ivory} svg={svg} defs={metalDefs("g1", "gold") + `<radialGradient id="paper" cx=".5" cy=".45" r=".8"><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#C9B88F" stop-opacity=".25"/></radialGradient>`}>
      <Stack x={120} y={130} w={W - 240} gap={6}>
        <Tx t={t} face="cinzel-400" size={22} color={C.inkSoft} ls={8}>IN CELEBRATION OF</Tx>
        <Title input={input} t={t} size={72} color={C.ink} sub={C.inkSoft} grad={GOLD_DEEP_CSS} w={W - 260} />
      </Stack>
      <Pic src={input.photo.src} {...ph} />
      <At x={130} y={980} w={620} style={{ flexDirection: "column" }}>
        {input.message && <Tx t={t} face="playfair-italic-400" size={38} color={C.ink} align="left" lines={2} lh={1.15} w={600}>{quote(input.message)}</Tx>}
        <div style={{ display: "flex", width: 420, height: 2, background: C.inkSoft, marginTop: 26 }} />
        {date && <Tx t={t} face="cinzel-400" size={19} color={C.inkSoft} ls={4} align="left" w={600} style={{ marginTop: 10 }}>{date}</Tx>}
        {TAG(input) && <Tx t={t} face="cinzel-400" size={19} color={C.inkSoft} ls={4} align="left" w={600} style={{ marginTop: 6 }}>{TAG(input)}</Tx>}
      </At>
      <Lock x={(W - lockW(22)) / 2} y={H - 112} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Black tie

function BlackTie({ input, target: t }: SingleProps) {
  const ph = windowIn(input, W / 2, 575);
  const svg = `<rect width="${W}" height="${H}" fill="url(#blk)"/>` + decoFrame(ph.x - 24, ph.y - 24, ph.w + 48, ph.h + 48) + corners(W, H, 60, 120);
  const date = dateLong(input.event.date);
  const foot = joinMeta(input.message && quote(input.message), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.black} svg={svg} defs={BLACK + metalDefs("g1", "gold")}>
      <Pic src={input.photo.src} {...ph} radius={0} />
      {date && (
        <Stack x={60} y={84} w={W - 120}>
          <Tx t={t} face="cinzel-400" size={22} color={C.gold} ls={10}>{date}</Tx>
        </Stack>
      )}
      <Stack x={60} y={1050} w={W - 120} gap={4}>
        <Title input={input} t={t} size={64} color={C.gold} sub={C.paper} grad={GOLD_CSS} w={W - 160} />
        {foot && <Tx t={t} face="cinzel-400" size={19} color={C.stone} ls={4} w={W - 200} style={{ marginTop: 8 }}>{foot}</Tx>}
      </Stack>
      <Lock x={(W - lockW(22)) / 2} y={H - 62} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Gala ticket

function Ticket({ input, target: t }: SingleProps) {
  const tk = { x: 110, y: 150, w: W - 220, h: 1050 };
  const stubH = 260;
  const ph = windowIn(input, W / 2, tk.y + 40 + 260);
  const perfY = tk.y + tk.h - stubH;
  const svg =
    `<rect width="${W}" height="${H}" fill="${C.navy}"/><rect width="${W}" height="${H}" fill="url(#pin)"/>` +
    `<rect x="${tk.x + 10}" y="${tk.y + 18}" width="${tk.w}" height="${tk.h}" rx="16" fill="#000" fill-opacity=".4"/>` +
    `<rect x="${tk.x}" y="${tk.y}" width="${tk.w}" height="${tk.h}" rx="16" fill="${C.ivory}"/>` +
    `<rect x="${tk.x}" y="${perfY + 26}" width="${tk.w}" height="${tk.y + tk.h - perfY - 26 - 16}" fill="${C.black}"/><rect x="${tk.x}" y="${tk.y + tk.h - 30}" width="${tk.w}" height="30" rx="16" fill="${C.black}"/>` +
    `<circle cx="${tk.x}" cy="${perfY}" r="26" fill="${C.navy}"/><circle cx="${tk.x + tk.w}" cy="${perfY}" r="26" fill="${C.navy}"/>` +
    `<path d="M${tk.x + 40} ${perfY}H${tk.x + tk.w - 40}" stroke="#9A8F7A" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round"/>` +
    `<rect x="${tk.x + 18}" y="${tk.y + 18}" width="${tk.w - 36}" height="${perfY - tk.y - 36}" rx="8" fill="none" stroke="url(#g1)" stroke-width="1.5"/>` +
    rosette(tk.x + tk.w - 150, perfY + 140, 80, "url(#g1)", 20, 7, 0.16, 0.8, 2);
  const date = dateLong(input.event.date);
  return (
    <Canvas input={input} target={t} bg={C.navy} svg={svg} defs={metalDefs("g1", "gold") + `<pattern id="pin" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 18L18 0" stroke="#fff" stroke-opacity=".04"/></pattern>`}>
      <Pic src={input.photo.src} {...ph} />
      <Stack x={tk.x + 40} y={tk.y + 600} w={tk.w - 80} gap={6}>
        <Title input={input} t={t} size={58} color={C.ink} sub={C.inkSoft} grad={GOLD_DEEP_CSS} w={tk.w - 100} />
        {input.message && <Tx t={t} face="playfair-italic-400" size={30} color={C.ink} w={tk.w - 120} style={{ marginTop: 8 }}>{quote(input.message)}</Tx>}
      </Stack>
      <At x={tk.x + 60} y={perfY + 64} w={560} style={{ flexDirection: "column" }}>
        <Tx t={t} face="cinzel-400" size={46} color={C.gold} grad={GOLD_CSS} ls={14} align="left" w={560}>GUEST</Tx>
        {date && <Tx t={t} face="cinzel-400" size={19} color={C.sand} ls={4} align="left" w={560} style={{ marginTop: 14 }}>{date}</Tx>}
        {TAG(input) && <Tx t={t} face="cinzel-400" size={19} color={C.sand} ls={4} align="left" w={560} style={{ marginTop: 6 }}>{TAG(input)}</Tx>}
      </At>
      <Lock x={(W - lockW(22)) / 2} y={H - 80} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Medallion

function Medallion({ input, target: t }: SingleProps) {
  const cx = W / 2;
  const cy = 540;
  const r = 310;
  const ph = windowIn(input, cx, cy);
  const svg =
    `<rect width="${W}" height="${H}" fill="url(#nv)"/>` +
    rosette(cx, cy, 520, "#3A5488", 40, 11, 0.12, 0.6, 1).replace(/stroke-opacity=".75"/g, 'stroke-opacity=".35"') +
    medallion(cx, cy, r, 44) +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.navy}"/>` +
    laurel(cx, cy, r + 92, "url(#g1)", 128, 13, 1.25);
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.navy} svg={svg} defs={metalDefs("g1", "gold") + `<radialGradient id="nv" cx=".5" cy=".4" r=".9"><stop offset="0" stop-color="#22345E"/><stop offset="1" stop-color="#0B1222"/></radialGradient>`}>
      <Pic src={input.photo.src} {...ph} />
      <Stack x={60} y={1000} w={W - 120} gap={8}>
        <Title input={input} t={t} size={64} color={C.gold} sub={C.paper} grad={GOLD_CSS} w={W - 160} />
        {input.message && <Tx t={t} face="playfair-italic-400" size={30} color={C.paper} w={W - 200}>{quote(input.message)}</Tx>}
        {meta && <Tx t={t} face="cinzel-400" size={19} color={C.mist} ls={4} style={{ marginTop: 6 }}>{meta}</Tx>}
      </Stack>
      <Lock x={(W - lockW(22)) / 2} y={H - 52} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Deco gallery (five)

function DecoGallery({ input, target: t }: FullSetProps) {
  const slots = FULL_SET_SLOTS["corporate.decogallery"].map(R);
  let svg = `<rect width="${FW}" height="${FH}" fill="url(#blk)"/>`;
  for (const c of slots) svg += decoFrame(c.x - 14, c.y - 14, c.w + 28, c.h + 28, "url(#g1)", 16, false);
  svg += fan(FW / 2, 420, 80, -1);
  const date = dateLong(input.event.date);
  return (
    <Canvas input={input} target={t} bg={C.black} svg={svg} defs={BLACK + metalDefs("g1", "gold")}>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} radius={0} />
      ))}
      <Stack x={60} y={70} w={FW - 120} gap={10}>
        {date && <Tx t={t} face="cinzel-400" size={22} color={C.gold} ls={10}>{date}</Tx>}
        <Title input={input} t={t} size={84} color={C.gold} sub={C.paper} grad={GOLD_CSS} w={FW - 160} />
      </Stack>
      {TAG(input) && (
        <At x={120} y={FH - 74} w={640} style={{ flexDirection: "column" }}>
          <Tx t={t} face="cinzel-400" size={20} color={C.stone} ls={4} align="left" w={640}>{TAG(input)}</Tx>
        </At>
      )}
      <Lock x={FW - 120 - lockW(24)} y={FH - 76} height={24} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Engraved folio (five)

function Folio({ input, target: t }: FullSetProps) {
  const slots = FULL_SET_SLOTS["corporate.folio"].map(R);
  const svg = `<rect width="${FW}" height="${FH}" fill="${C.ivory}"/>` + guillocheFrame(40, 40, FW - 80, FH - 80, 46, C.green) + laurel(FW / 2, 220, 140, "url(#g1)", 110, 10, 1) + goldSeal(FW / 2, 206, 62, C.green);
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.ivory} svg={svg} defs={metalDefs("g1", "gold")}>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} radius={0} />
      ))}
      <Stack x={120} y={382} w={FW - 240} gap={4}>
        <Title input={input} t={t} size={60} color={C.ink} sub={C.inkSoft} grad={GOLD_DEEP_CSS} w={FW - 260} />
      </Stack>
      {meta && (
        <At x={120} y={FH - 140} w={760} style={{ flexDirection: "column" }}>
          <Tx t={t} face="cinzel-400" size={19} color={C.inkSoft} ls={4} align="left" w={760}>{meta}</Tx>
        </At>
      )}
      <Lock x={FW - 120 - lockW(22)} y={FH - 142} />
    </Canvas>
  );
}

export const CORPORATE_GALA_SINGLE = { "corporate.certificate": Certificate, "corporate.blacktie": BlackTie, "corporate.ticket": Ticket, "corporate.medallion": Medallion };
export const CORPORATE_GALA_FULL_SET = { "corporate.decogallery": DecoGallery, "corporate.folio": Folio };

