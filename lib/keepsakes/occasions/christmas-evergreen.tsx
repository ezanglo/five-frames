import type { KeepsakeTarget } from "../templates/target";
import { FULL_SET_SLOTS } from "../geometry";
import type { CollectionInput } from "./collection-kit";
import { At, Canvas, dateBits, dateLong, FH, fitSize, FW, H, joinMeta, Lock, lockW, Pic, photoRadius, R, S, Shade, Stack, TAG, Tx, W, windowIn } from "./collection-kit";
import { bow, GOLD_CSS, metalDefs, satinDefs } from "./birthday-deco";
import { berries, firLine, holly, pineCone, snowfall, snowflake, tagPath, wreath } from "./christmas-deco";
import { familyParts } from "./christmas-names";
import type { FullSetProps, SingleProps } from "./kit";
import { postmark, stampHoles } from "./wedding-kit";

/**
 * Christmas · Classic evergreen (D34): deep green and gold, red satin, wreath and holly, a snowy
 * postcard, a gift tag. "Greetings from" and "Maligayang Pasko" are fixed flavour copy awaiting
 * product sign-off.
 */

const C = { green: "#173A2A", red: "#9E1B2A", ivory: "#F6F1E7", ink: "#1E2A22", inkSoft: "#5B6358", cream: "#E9DDBE", twine: "#D9C79A", gift: "#F7E6D0", giftSoft: "#F1D9B0", goldSoft: "#E2C67E" };

/** Text colour pairs, for `collection-contrast.test.ts`. */
export const EVERGREEN_GROUNDS = [
  { bg: C.ivory, text: [C.ink, C.inkSoft, C.red] },
  { bg: C.green, text: [C.cream, C.twine, C.goldSoft] },
  { bg: "#8E1A2A", text: [C.gift, C.giftSoft, C.goldSoft] },
] as const;

const RED = satinDefs("red", "#B3202F", "#6A0F18", "#E25563");
const GOLD_SATIN = satinDefs("gb", "#C9A04A", "#7A5A1E", "#F6E3A8");
const GREEN_BG = `<radialGradient id="grn" cx=".5" cy=".35" r=".9"><stop offset="0" stop-color="#245239"/><stop offset=".6" stop-color="#173A2A"/><stop offset="1" stop-color="#0A1D14"/></radialGradient>`;
const pin = (id: string, c = "#C9A04A", op = 0.12) => `<pattern id="${id}" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M0 26L26 0" stroke="${c}" stroke-opacity="${op}" stroke-width="1.2"/></pattern>`;

/** A holly sprig: three leaves and berries, centred on (x, y), turned by a. */
const sprig = (x: number, y: number, s: number, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})">${holly(0, 0, -150, s)}${holly(0, 0, -30, s)}${holly(0, 0, 90, s * 0.85)}${berries(-s * 0.06, -s * 0.06, s * 0.09, 3)}</g>`;

/** The event name in Cinzel Decorative capitals. */
function Title({ input, t, size, color, grad, w, align = "center", lines = 2 }: { input: CollectionInput; t: KeepsakeTarget; size: number; color: string; grad?: string; w: number; align?: "center" | "left"; lines?: number }) {
  return (
    <Tx t={t} face="cinzel-deco-700" size={fitSize(input.event.name, size, w * Math.min(lines, 1.6), 0.8, 0.5)} color={color} grad={grad} align={align} lines={lines} lh={1.15} w={w} style={{ paddingLeft: 6, paddingRight: 6 }}>
      {input.event.name}
    </Tx>
  );
}

// ------------------------------------------------------------------------------- Wreath

function Wreath({ input, target: t }: SingleProps) {
  const cx = W / 2;
  const cy = 500;
  const rc = 330;
  const ph = windowIn(input, cx, cy);
  const svg =
    `<rect width="${W}" height="${H}" fill="${C.ivory}"/><rect width="${W}" height="${H}" fill="url(#pn)"/>` +
    `<circle cx="${cx}" cy="${cy + 10}" r="${rc + 14}" fill="#000" fill-opacity=".14"/>` +
    wreath(cx, cy, rc + 62, 120, 9, [210, 300, 30, 120]) +
    `<circle cx="${cx}" cy="${cy}" r="${rc}" fill="#FBF8F1"/><circle cx="${cx}" cy="${cy}" r="${rc + 6}" fill="none" stroke="url(#g1)" stroke-width="4"/>`;
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.ivory} svg={svg} defs={pin("pn", "#9E8A5A", 0.08) + metalDefs("g1", "gold")}>
      <Pic src={input.photo.src} {...ph} />
      <S x={cx - 160} y={cy + rc + 18} w={320} h={250} defs={RED} svg={bow(160, 60, 100, "red", "#5A0A14")} />
      <Stack x={60} y={1036} w={W - 120} gap={10}>
        <Title input={input} t={t} size={58} color={C.ink} w={W - 160} />
        {input.message && <Tx t={t} face="great-vibes-400" size={56} color={C.red} w={W - 200} style={{ paddingLeft: 10, paddingRight: 10 }}>{input.message}</Tx>}
        {meta && <Tx t={t} face="cinzel-400" size={21} color={C.inkSoft} ls={5}>{meta}</Tx>}
      </Stack>
      <Lock x={(W - lockW(22)) / 2} y={H - 48} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Gift tag

function GiftTag({ input, target: t }: SingleProps) {
  const tg = { x: 170, y: 240, w: 740, h: 1040 };
  const ph = windowIn(input, W / 2, tg.y + 150 + 300);
  const tp = tagPath(tg.w, tg.h, 110);
  const tw = (dx: number, ex: number, off: number) => `<path d="M${tg.x + tg.w / 2 + dx} ${tg.y + 70}C${tg.x + tg.w / 2 + dx * 15} ${tg.y - 60} ${W / 2 + ex * 2} 70 ${W / 2 + ex} -10" fill="none" stroke="#E9DCC5" stroke-width="5"/><path d="M${tg.x + tg.w / 2 + dx} ${tg.y + 70}C${tg.x + tg.w / 2 + dx * 15} ${tg.y - 60} ${W / 2 + ex * 2} 70 ${W / 2 + ex} -10" fill="none" stroke="${C.red}" stroke-width="5" stroke-dasharray="10 10" stroke-dashoffset="${off}"/>`;
  const svg =
    `<rect width="${W}" height="${H}" fill="url(#grn)"/><rect width="${W}" height="${H}" fill="url(#pn)"/>` +
    tw(-6, -60, 0) +
    tw(6, 70, 10) +
    `<g transform="translate(${tg.x + 8} ${tg.y + 18})"><path d="${tp}" fill="#000" fill-opacity=".35"/></g>` +
    `<g transform="translate(${tg.x} ${tg.y})"><path d="${tp}" fill="${C.ivory}"/><path d="${tagPath(tg.w - 36, tg.h - 36, 96)}" transform="translate(18 18)" fill="none" stroke="url(#g1)" stroke-width="2.5"/>` +
    `<circle cx="${tg.w / 2}" cy="70" r="26" fill="url(#g1)"/><circle cx="${tg.w / 2}" cy="70" r="15" fill="#123022"/></g>` +
    sprig(tg.x + tg.w - 60, tg.y + 60, 90, 20) +
    sprig(tg.x + 70, tg.y + 70, 76, -160);
  const fam = familyParts(input.event.name);
  const date = dateLong(input.event.date);
  return (
    <Canvas input={input} target={t} bg={C.green} svg={svg} defs={GREEN_BG + pin("pn") + metalDefs("g1", "gold")}>
      <Shade x={ph.x} y={ph.y} w={ph.w} h={ph.h} rx={photoRadius(ph.w, ph.h)} color="#1a2a1a" alpha={0.2} spread={8} dy={4} />
      <Pic src={input.photo.src} {...ph} />
      <Stack x={tg.x + 40} y={tg.y + 790} w={tg.w - 80} gap={6}>
        <Tx t={t} face="great-vibes-400" size={56} color={C.red} w={tg.w - 100} style={{ paddingLeft: 10, paddingRight: 10 }}>{input.message ?? (fam ? `To the ${fam.fam} family,` : "Maligayang Pasko")}</Tx>
        <Title input={input} t={t} size={42} color={C.ink} w={tg.w - 100} lines={1} />
        {date && <Tx t={t} face="cinzel-400" size={19} color={C.inkSoft} ls={4}>{date}</Tx>}
      </Stack>
      {TAG(input) && (
        <At x={60} y={H - 58} w={520} h={30} style={{ alignItems: "center" }}>
          <Tx t={t} face="cinzel-400" size={18} color={C.twine} ls={3} align="left" w={520}>{TAG(input)}</Tx>
        </At>
      )}
      <Lock x={W - 60 - lockW(22)} y={H - 56} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Snowy postcard

function Postcard({ input, target: t }: SingleProps) {
  const card = { x: 90, y: 140, w: W - 180, h: 1050 };
  const ph = windowIn(input, W / 2, card.y + 34 + 310);
  const sx = card.x + card.w - 200;
  const sy = card.y + 34 + 620 + 50;
  const holes = stampHoles(140, 170, 6);
  const bits = dateBits(input.event.date);
  const svg =
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>` +
    snowfall(W, H, [card], 6, 220) +
    `<path d="M0 ${H - 120}Q${W * 0.3} ${H - 190} ${W * 0.6} ${H - 140}T${W} ${H - 150}V${H}H0Z" fill="#EEF3F5"/><path d="M0 ${H - 70}Q${W * 0.4} ${H - 120} ${W} ${H - 80}V${H}H0Z" fill="#FFFFFF"/>` +
    `<rect x="${card.x + 6}" y="${card.y + 14}" width="${card.w}" height="${card.h}" fill="#000" fill-opacity=".3"/>` +
    `<rect x="${card.x}" y="${card.y}" width="${card.w}" height="${card.h}" fill="${C.ivory}"/>` +
    `<path d="M${card.x + card.w / 2 + 40} ${sy}V${card.y + card.h - 40}" stroke="#C9BFAE" stroke-width="2"/>` +
    [0, 1, 2].map((i) => `<path d="M${card.x + card.w / 2 + 80} ${sy + 230 + i * 60}H${card.x + card.w - 50}" stroke="#C9BFAE" stroke-width="2"/>`).join("") +
    `<g transform="translate(${sx - 8} ${sy - 8})"><mask id="m"><rect x="0" y="0" width="156" height="186" fill="#fff"/><g fill="#000" transform="translate(8 8)">${holes}</g></mask><g mask="url(#m)"><g transform="translate(8 8)"><rect width="140" height="170" fill="#FBF7EE"/><rect x="12" y="12" width="116" height="146" fill="${C.green}"/>${snowflake(70, 72, 34, "#F3E6C4", 1, 3)}<rect x="18" y="18" width="104" height="134" fill="none" stroke="url(#g1)" stroke-width="1.5"/></g></g></g>` +
    `<g transform="translate(${sx - 170} ${sy + 20})">${postmark(66, "#5B6358")}</g>`;
  const meta = TAG(input);
  return (
    <Canvas input={input} target={t} bg="#1C3A44" svg={svg} defs={`<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E2630"/><stop offset="1" stop-color="#2E5560"/></linearGradient>` + metalDefs("g1", "gold")}>
      <Pic src={input.photo.src} {...ph} radius={4} />
      {bits && (
        <At x={sx - 170} y={sy + 76} w={140} h={24} style={{ justifyContent: "center" }}>
          <Tx t={t} face="cinzel-400" size={17} color={C.inkSoft} ls={2}>{`${bits.dd}.${bits.mm}`}</Tx>
        </At>
      )}
      <At x={card.x + 40} y={sy} w={card.w / 2 - 20} style={{ flexDirection: "column" }}>
        <Tx t={t} face="great-vibes-400" size={60} color={C.red} align="left" style={{ paddingRight: 10 }}>Greetings from</Tx>
        <Title input={input} t={t} size={42} color={C.ink} w={card.w / 2 - 30} align="left" lines={3} />
        {dateLong(input.event.date) && <Tx t={t} face="cinzel-400" size={17} color={C.inkSoft} ls={2} align="left" w={card.w / 2 - 30} style={{ marginTop: 14 }}>{dateLong(input.event.date)}</Tx>}
        {meta && <Tx t={t} face="cinzel-400" size={17} color={C.inkSoft} ls={2} align="left" w={card.w / 2 - 30} style={{ marginTop: 6 }}>{meta}</Tx>}
      </At>
      {input.message && (
        <At x={card.x + card.w / 2 + 80} y={sy + 190} w={card.w / 2 - 130} h={150} style={{ alignItems: "flex-start" }}>
          <Tx t={t} face="great-vibes-400" size={44} color={C.ink} align="left" lines={2} lh={1.35} w={card.w / 2 - 130}>{input.message}</Tx>
        </At>
      )}
      <Lock x={(W - lockW(22)) / 2} y={H - 52} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Wrapped gift

function Wrapped({ input, target: t }: SingleProps) {
  const ph = windowIn(input, W / 2, 670);
  const r = photoRadius(ph.w, ph.h);
  const dm = `<pattern id="dm" width="80" height="80" patternUnits="userSpaceOnUse"><g fill="none" stroke="#E2B65C" stroke-opacity=".14" stroke-width="1.4"><path d="M40 8L72 40L40 72L8 40Z"/><circle cx="40" cy="40" r="6"/></g></pattern>`;
  const svg =
    `<rect width="${W}" height="${H}" fill="url(#rg)"/><rect width="${W}" height="${H}" fill="url(#dm)"/>` +
    `<rect x="0" y="150" width="${W}" height="64" fill="url(#gb)"/>` +
    `<rect x="${ph.x - 16}" y="${ph.y - 16}" width="${ph.w + 32}" height="${ph.h + 32}" rx="${r + 14}" fill="none" stroke="url(#g1)" stroke-width="3"/>` +
    sprig(90, H - 80, 70, -10) +
    sprig(W - 90, H - 80, 70, 190);
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.red} svg={svg} defs={`<radialGradient id="rg" cx=".5" cy=".4" r=".9"><stop offset="0" stop-color="#B42536"/><stop offset="1" stop-color="#5E0C16"/></radialGradient>` + dm + GOLD_SATIN + metalDefs("g1", "gold")}>
      <S x={W / 2 - 200} y={40} w={400} h={300} defs={GOLD_SATIN} svg={bow(200, 142, 130, "gb", "#6E4C14")} />
      <Shade x={ph.x} y={ph.y} w={ph.w} h={ph.h} rx={r} alpha={0.4} />
      <Pic src={input.photo.src} {...ph} />
      <Stack x={60} y={1016} w={W - 120} gap={10}>
        <Title input={input} t={t} size={50} color={C.goldSoft} grad={GOLD_CSS} w={W - 180} />
        {input.message && <Tx t={t} face="great-vibes-400" size={54} color={C.gift} w={W - 200} style={{ paddingLeft: 10, paddingRight: 10 }}>{input.message}</Tx>}
        {meta && <Tx t={t} face="cinzel-400" size={19} color={C.giftSoft} ls={5}>{meta}</Tx>}
      </Stack>
      <Lock x={(W - lockW(22)) / 2} y={H - 48} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Ornaments (five)

function Baubles({ input, target: t }: FullSetProps) {
  const slots = FULL_SET_SLOTS["christmas.baubles"].map(R);
  const spots = slots.map((c) => ({ x: c.x + c.w / 2, y: c.y + c.h / 2, r: c.w / 2 }));
  let svg =
    `<rect width="${FW}" height="${FH}" fill="url(#grn)"/><rect width="${FW}" height="${FH}" fill="url(#pn)"/>` +
    snowfall(FW, FH, spots.map((s) => ({ x: s.x - s.r - 20, y: s.y - s.r - 60, w: 2 * s.r + 40, h: 2 * s.r + 80 })).concat([{ x: 0, y: 1360, w: FW, h: 440 }, { x: 0, y: 0, w: FW, h: 260 }]), 3, 90, "#F3E6C4");
  spots.forEach((s) => {
    svg += `<path d="M${s.x} 160V${s.y - s.r - 30}" stroke="#B3202F" stroke-width="10"/><path d="M${s.x - 2} 160V${s.y - s.r - 30}" stroke="#E25563" stroke-opacity=".6" stroke-width="2"/>`;
  });
  svg += firLine(-40, 120, FW + 40, 120, 110, 80, 7) + [150, 420, 780, 1050].map((x, i) => sprig(x, 150 + (i % 2) * 20, 70, i * 50)).join("") + [300, 600, 900].map((x) => pineCone(x, 170, 50, 80)).join("");
  spots.forEach((s) => {
    svg += `<circle cx="${s.x}" cy="${s.y}" r="${s.r + 14}" fill="url(#g1)"/><rect x="${s.x - 34}" y="${s.y - s.r - 46}" width="68" height="40" rx="6" fill="url(#g1)"/><path d="M${s.x - 34} ${s.y - s.r - 34}h68M${s.x - 34} ${s.y - s.r - 22}h68" stroke="#6E4C14" stroke-opacity=".5"/><circle cx="${s.x}" cy="${s.y - s.r - 52}" r="10" fill="none" stroke="url(#g1)" stroke-width="4"/>`;
  });
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.green} svg={svg} defs={GREEN_BG + pin("pn") + metalDefs("g1", "gold")}>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} radius={c.w / 2} />
      ))}
      <Stack x={60} y={1380} w={FW - 120} gap={12}>
        <Title input={input} t={t} size={62} color={C.goldSoft} grad={GOLD_CSS} w={FW - 160} />
        {meta && <Tx t={t} face="cinzel-400" size={23} color={C.cream} ls={6}>{meta}</Tx>}
      </Stack>
      <Lock x={(FW - lockW(24)) / 2} y={FH - 66} height={24} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Christmas card (five)

function Card({ input, target: t }: FullSetProps) {
  const slots = FULL_SET_SLOTS["christmas.card"].map(R);
  const svg =
    `<rect width="${FW}" height="${FH}" fill="${C.green}"/><rect x="40" y="40" width="${FW - 80}" height="${FH - 80}" fill="${C.ivory}"/>` +
    `<rect x="70" y="70" width="${FW - 140}" height="${FH - 140}" fill="none" stroke="url(#g1)" stroke-width="3"/><rect x="82" y="82" width="${FW - 164}" height="${FH - 164}" fill="none" stroke="url(#g1)" stroke-width="1.2"/>` +
    sprig(90, 90, 110, 45) +
    sprig(FW - 90, 90, 110, 135) +
    sprig(90, FH - 90, 110, -45) +
    sprig(FW - 90, FH - 90, 110, -135);
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.green} svg={svg} defs={metalDefs("g1", "gold")}>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} radius={4} />
      ))}
      <Stack x={160} y={130} w={FW - 320} gap={8}>
        <Tx t={t} face="great-vibes-400" size={80} color={C.red} style={{ paddingLeft: 10, paddingRight: 10 }}>Maligayang Pasko</Tx>
        <Title input={input} t={t} size={56} color={C.ink} w={FW - 340} lines={1} />
        {meta && <Tx t={t} face="cinzel-400" size={21} color={C.inkSoft} ls={5}>{meta}</Tx>}
      </Stack>
      <Lock x={(FW - lockW(24)) / 2} y={FH - 140} height={24} />
    </Canvas>
  );
}

export const CHRISTMAS_EVERGREEN_SINGLE = { "christmas.wreath": Wreath, "christmas.gifttag": GiftTag, "christmas.postcard": Postcard, "christmas.wrapped": Wrapped };
export const CHRISTMAS_EVERGREEN_FULL_SET = { "christmas.baubles": Baubles, "christmas.card": Card };
