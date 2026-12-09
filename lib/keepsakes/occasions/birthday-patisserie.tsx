import { FULL_SET_SLOTS } from "../geometry";
import type { KeepsakeTarget } from "../templates/target";
import type { CollectionInput } from "./collection-kit";
import { Canvas, dateDots, dateLong, FH, FW, H, joinMeta, Lock, lockW, Pic, photoRadius, quote, R, Row, S, Shade, Stack, tag, TAG, Tx, W, windowIn, fitSize } from "./collection-kit";
import { bow, doily, dragees, GOLD_CSS, GOLD_DEEP_CSS, icingDefs, metalDefs, pearlDefs, pipedFrame, pipedRing, piping, pleatedFrame, satinDefs, scallopOval, stripeDefs, confetti, confettiDefs } from "./birthday-deco";
import type { FullSetProps, SingleProps } from "./kit";
import { ageOf, honoreeOf } from "./names";

/**
 * Birthday · Pâtisserie (D34): the keepsake as a cake-shop confection. A ribboned cake box with a
 * scalloped gold label, a chocolate plaque on pistachio, a photo on a paper doily, raspberry and
 * gold foil; for the five, a pastry box and a tiered cake. Single photos are shown whole.
 */

const C = { pink: "#F2D4D2", pink2: "#F8E5E2", rasp: "#A8325A", raspDark: "#6E1A38", raspLight: "#E37E9C", choc: "#3A221C", chocSoft: "#6B4B40", cream: "#FBF5EE", pista: "#D5DFC6", pistaInk: "#2F3A2A", pistaSoft: "#41503A", plaqueText: "#F7E9D7", plaqueGold: "#E9C98B", rose: "#F6DCE3", roseSoft: "#E9B9C7" };

/** Text colour pairs, for `collection-contrast.test.ts`. */
export const PATISSERIE_GROUNDS = [
  { bg: C.cream, text: [C.choc, C.chocSoft, C.rasp] },
  { bg: C.pink, text: [C.choc, C.chocSoft] },
  { bg: C.pista, text: [C.pistaInk, C.pistaSoft] },
  { bg: "#3E241C", text: [C.plaqueText, C.plaqueGold] },
  { bg: C.raspDark, text: [C.rose, C.roseSoft, C.plaqueGold] },
] as const;

const SATIN = satinDefs("sat", C.rasp, C.raspDark, C.raspLight);

/** "Bea" in script and "TURNS 30" in capitals; the whole name in the script otherwise. */
function Name({ input, t, size, color, sub, grad, subSize, w }: { input: CollectionInput; t: KeepsakeTarget; size: number; color: string; sub: string; grad?: string; subSize?: number; w: number }) {
  const who = honoreeOf(input.event.name);
  const age = ageOf(input.event.name);
  const ss = subSize ?? Math.round(size * 0.3);
  if (!who) {
    return (
      <Tx t={t} face="pinyon-400" size={fitSize(input.event.name, Math.round(size * 0.62), w * 2, 0.42)} color={color} grad={grad} lines={2} lh={1.2} w={w} style={{ paddingLeft: 12, paddingRight: 12 }}>
        {input.event.name}
      </Tx>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", maxWidth: w }}>
      <Tx t={t} face="pinyon-400" size={fitSize(who, size, w, 0.42)} color={color} grad={grad} lh={1.25} w={w} style={{ paddingLeft: 12, paddingRight: 12 }}>
        {who}
      </Tx>
      {age && (
        <Tx t={t} face="cinzel-400" size={ss} color={sub} ls={Math.round(ss * 0.28)} style={{ marginTop: -Math.round(size * 0.08) }}>
          {`TURNS ${age}`}
        </Tx>
      )}
    </div>
  );
}

/** The scalloped gold label (an oval), flat shadow beneath. */
function Label({ cx, cy, rx, ry }: { cx: number; cy: number; rx: number; ry: number }) {
  const pad = 30;
  const w = rx * 2 + pad * 2;
  const h = ry * 2 + pad * 2;
  return (
    <S
      x={cx - w / 2}
      y={cy - h / 2}
      w={w}
      h={h + 10}
      defs={metalDefs("lg", "gold")}
      svg={`<path d="${scallopOval(w / 2, h / 2 + 9, rx, ry, 44, 0.035)}" fill="#3a1a10" fill-opacity=".18"/><path d="${scallopOval(w / 2, h / 2, rx, ry, 44, 0.035)}" fill="url(#lg)"/><ellipse cx="${w / 2}" cy="${h / 2}" rx="${rx * 0.9}" ry="${ry * 0.86}" fill="${C.cream}"/><ellipse cx="${w / 2}" cy="${h / 2}" rx="${rx * 0.86}" ry="${ry * 0.8}" fill="none" stroke="url(#lg)" stroke-width="2"/><ellipse cx="${w / 2}" cy="${h / 2}" rx="${rx * 0.84}" ry="${ry * 0.775}" fill="none" stroke="url(#lg)" stroke-width="0.8"/>`}
    />
  );
}

// ------------------------------------------------------------------------------- Cake box

function CakeBox({ input, target: t }: SingleProps) {
  const ph = windowIn(input, W / 2, 430);
  const r = photoRadius(ph.w, ph.h);
  const bandY = 868;
  const bandH = 70;
  const box =
    `<rect width="${W}" height="${H}" fill="url(#st)"/><rect width="${W}" height="${H}" fill="url(#vig)"/>` +
    `<rect x="${ph.x - 26}" y="${ph.y - 26}" width="${ph.w + 52}" height="${ph.h + 52}" rx="${r + 22}" fill="${C.cream}"/>` +
    `<rect x="${ph.x - 14}" y="${ph.y - 14}" width="${ph.w + 28}" height="${ph.h + 28}" rx="${r + 12}" fill="none" stroke="url(#g1)" stroke-width="2"/>` +
    dragees(60, 44, W - 60, 44, 6, 7) +
    `<rect x="0" y="${bandY}" width="${W}" height="${bandH}" fill="url(#sat)"/><rect x="0" y="${bandY + 6}" width="${W}" height="1.5" fill="#fff" fill-opacity=".35"/><rect x="0" y="${bandY + bandH - 7}" width="${W}" height="1.5" fill="#fff" fill-opacity=".3"/>`;
  const meta = dateLong(input.event.date);
  return (
    <Canvas
      input={input}
      target={t}
      bg={C.pink}
      svg={box}
      defs={stripeDefs("st", C.pink, C.pink2, 30) + `<radialGradient id="vig" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#5a1a2a" stop-opacity=".18"/></radialGradient>` + metalDefs("g1", "gold") + pearlDefs + SATIN}
    >
      <Shade x={ph.x} y={ph.y} w={ph.w} h={ph.h} rx={r} color="#5a1a2a" alpha={0.16} spread={10} dy={8} />
      <Pic src={input.photo.src} {...ph} />
      <Label cx={W / 2} cy={1092} rx={360} ry={180} />
      <S x={W / 2 - 160} y={bandY - 70} w={320} h={260} defs={SATIN} svg={bow(160, 104, 100, "sat", C.raspDark, false)} />
      <Stack x={W / 2 - 290} y={meta ? 990 : 1010} w={580} gap={6}>
        <Name input={input} t={t} size={118} color={C.choc} sub={C.chocSoft} subSize={34} w={540} />
        {meta && <Tx t={t} face="cinzel-400" size={18} color={C.chocSoft} ls={4} style={{ marginTop: 6 }}>{meta}</Tx>}
      </Stack>
      <Row x={70} y={H - 70} w={W - 140} h={34}>
        <div style={{ display: "flex", width: 380 }}>
          {input.message && <Tx t={t} face="playfair-italic-400" size={26} color={C.choc} align="left" w={380}>{quote(input.message)}</Tx>}
        </div>
        <div style={{ display: "flex", width: 380, justifyContent: "flex-end" }}>
          {tag(input) && <Tx t={t} face="body" weight={600} size={20} color={C.chocSoft} ls={1.5} align="right" w={380}>{tag(input)}</Tx>}
        </div>
      </Row>
      <Lock x={(W - lockW(22)) / 2} y={H - 64} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Cake plaque

function Plaque({ input, target: t }: SingleProps) {
  const ph = windowIn(input, W / 2, 480);
  const pl = { x: 150, y: 960, w: 780, h: 220 };
  const plaque =
    `<rect x="${pl.x + 4}" y="${pl.y + 12}" width="${pl.w}" height="${pl.h}" rx="34" fill="#2a1410" fill-opacity=".22"/>` +
    `<rect x="${pl.x}" y="${pl.y}" width="${pl.w}" height="${pl.h}" rx="34" fill="url(#choc)"/>` +
    `<rect x="${pl.x + 3}" y="${pl.y + 3}" width="${pl.w - 6}" height="${pl.h * 0.45}" rx="30" fill="#fff" fill-opacity=".06"/>` +
    `<rect x="${pl.x + 18}" y="${pl.y + 18}" width="${pl.w - 36}" height="${pl.h - 36}" rx="22" fill="none" stroke="url(#g1)" stroke-width="2.5"/>`;
  const bg = `<rect width="${W}" height="${H}" fill="${C.pista}"/><rect width="${W}" height="${H}" fill="url(#dam)"/>` + pipedFrame(ph.x, ph.y, ph.w, ph.h, 40, 6) + plaque + dragees(pl.x + 60, pl.y + pl.h + 50, pl.x + pl.w - 60, pl.y + pl.h + 50, 6, 8);
  const dam = `<pattern id="dam" width="90" height="90" patternUnits="userSpaceOnUse"><g fill="#fff" fill-opacity=".22"><path d="M45 18c6 10 14 14 14 27s-8 17-14 27c-6-10-14-14-14-27s8-17 14-27z"/><circle cx="0" cy="0" r="4"/><circle cx="90" cy="0" r="4"/><circle cx="0" cy="90" r="4"/><circle cx="90" cy="90" r="4"/></g></pattern>`;
  const meta = dateLong(input.event.date);
  const foot = joinMeta(input.message && quote(input.message), tag(input));
  return (
    <Canvas input={input} target={t} bg={C.pista} svg={bg} defs={dam + icingDefs() + metalDefs("g1", "gold") + pearlDefs + `<linearGradient id="choc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A372B"/><stop offset=".5" stop-color="#3E241C"/><stop offset="1" stop-color="#2B1812"/></linearGradient>`}>
      <Pic src={input.photo.src} {...ph} />
      <Stack x={pl.x + 20} y={pl.y + 24} w={pl.w - 40} h={pl.h - 48} justify="center">
        <Name input={input} t={t} size={112} color={C.plaqueText} sub={C.plaqueGold} subSize={32} w={pl.w - 80} />
      </Stack>
      {meta && (
        <Stack x={60} y={896} w={W - 120}>
          <Tx t={t} face="cinzel-400" size={24} color={C.pistaSoft} ls={6}>{meta}</Tx>
        </Stack>
      )}
      {foot && (
        <Stack x={60} y={1236} w={W - 120}>
          <Tx t={t} face="playfair-italic-400" size={30} color={C.pistaInk}>{foot}</Tx>
        </Stack>
      )}
      <Lock x={(W - lockW(22)) / 2} y={H - 58} tone={C.pistaInk} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Doily

function Doily({ input, target: t }: SingleProps) {
  const cx = W / 2;
  const cy = 500;
  const ph = windowIn(input, cx, cy);
  const R = Math.round(Math.hypot(ph.w, ph.h) / 2) + 22;
  const ging = `<pattern id="gingham" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="22" height="44" fill="${C.pink}" fill-opacity=".35"/><rect width="44" height="22" fill="${C.pink}" fill-opacity=".35"/></pattern>`;
  const bg =
    `<rect width="${W}" height="${H}" fill="${C.cream}"/><rect width="${W}" height="${H}" fill="url(#gingham)"/>` +
    `<circle cx="${cx}" cy="${cy + 14}" r="${R + 130}" fill="#7a4a3a" fill-opacity=".08"/>` +
    doily(cx, cy, R + 120, "#FFFFFF", "#F4E6E2") +
    `<circle cx="${cx}" cy="${cy}" r="${R + 24}" fill="url(#icing)"/>` +
    pipedRing(cx, cy, R + 10, 34) +
    confetti(W, H, [{ x: cx - R - 150, y: cy - R - 150, w: 2 * R + 300, h: 2 * R + 300 }, { x: 100, y: 960, w: W - 200, h: 360 }], 11, 70, ["gold", "gold", "rose"]);
  const meta = joinMeta(dateDots(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.cream} svg={bg} defs={ging + icingDefs() + confettiDefs(["gold", "gold", "rose"])}>
      <Pic src={input.photo.src} {...ph} />
      <Stack x={80} y={950} w={W - 160} gap={2}>
        <Name input={input} t={t} size={150} color={C.choc} sub={C.rasp} grad={GOLD_DEEP_CSS} subSize={40} w={W - 200} />
        {input.message && <Tx t={t} face="playfair-italic-400" size={30} color={C.chocSoft} style={{ marginTop: 14 }}>{quote(input.message)}</Tx>}
        {meta && <Tx t={t} face="cinzel-400" size={22} color={C.chocSoft} ls={5} style={{ marginTop: 10 }}>{meta}</Tx>}
      </Stack>
      <Lock x={(W - lockW(22)) / 2} y={H - 52} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Raspberry foil

function Raspberry({ input, target: t }: SingleProps) {
  const ph = windowIn(input, W / 2, 530);
  const r = photoRadius(ph.w, ph.h);
  const card = { x: ph.x - 30, y: ph.y - 30, w: ph.w + 60, h: ph.h + 60 };
  const bg =
    `<rect width="${W}" height="${H}" fill="url(#rg)"/>` +
    confetti(W, H, [{ x: card.x, y: card.y, w: card.w, h: card.h }, { x: 120, y: 1000, w: W - 240, h: 260 }], 5, 120, ["gold", "gold", "rose", "blush"]) +
    `<rect x="${card.x}" y="${card.y}" width="${card.w}" height="${card.h}" rx="${r + 24}" fill="${C.cream}"/>` +
    `<rect x="${card.x + 12}" y="${card.y + 12}" width="${card.w - 24}" height="${card.h - 24}" rx="${r + 14}" fill="none" stroke="url(#g1)" stroke-width="2"/>`;
  const headline = input.message ?? input.event.name;
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.raspDark} svg={bg} defs={`<radialGradient id="rg" cx=".5" cy=".35" r=".9"><stop offset="0" stop-color="#8E2448"/><stop offset="1" stop-color="#4E0F27"/></radialGradient>` + confettiDefs(["gold", "gold", "rose", "blush"]) + metalDefs("g1", "gold")}>
      <Pic src={input.photo.src} {...ph} />
      <Stack x={60} y={980} w={W - 120} gap={0}>
        <Tx t={t} face="pinyon-400" size={fitSize(headline, 112, W - 160, 0.4)} color={C.plaqueGold} grad={GOLD_CSS} lh={1.25} style={{ paddingLeft: 20, paddingRight: 20 }}>
          {headline}
        </Tx>
        {input.message && (
          <Tx t={t} face="cinzel-400" size={fitSize(input.event.name, 34, W - 160, 0.82)} color={C.rose} ls={9} style={{ marginTop: 10 }}>
            {input.event.name.toLocaleUpperCase("en")}
          </Tx>
        )}
        {meta && <Tx t={t} face="cinzel-400" size={22} color={C.roseSoft} ls={5} style={{ marginTop: 14 }}>{meta}</Tx>}
      </Stack>
      <Lock x={(W - lockW(22)) / 2} y={H - 56} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Pastry box (five)

function PastryBox({ input, target: t }: FullSetProps) {
  const slots = FULL_SET_SLOTS["birthday.pastrybox"].map(R);
  const box = { x: 70, y: 330, w: FW - 140, h: FH - 330 - 150 };
  const bg =
    `<rect width="${FW}" height="${FH}" fill="#EFE6DC"/>` +
    `<rect x="${box.x + 8}" y="${box.y + 20}" width="${box.w}" height="${box.h}" rx="20" fill="#5a2a2a" fill-opacity=".14"/>` +
    `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="20" fill="url(#st)"/>` +
    `<rect x="${box.x + 24}" y="${box.y + 24}" width="${box.w - 48}" height="${box.h - 48}" rx="10" fill="#FFF9F4"/>` +
    `<rect x="${box.x + 24}" y="${box.y + 24}" width="${box.w - 48}" height="${box.h - 48}" rx="10" fill="none" stroke="#D9B9B2" stroke-width="2"/>` +
    slots.map((c) => pleatedFrame(c.x, c.y, c.w, c.h, 18, "#F6DEDA", "#D2A9A1", 10)).join("") +
    `<rect x="0" y="${box.y - 36}" width="${FW}" height="64" fill="url(#sat)"/>`;
  const meta = dateLong(input.event.date);
  return (
    <Canvas input={input} target={t} bg="#EFE6DC" svg={bg} defs={stripeDefs("st", C.pink, C.pink2, 30) + SATIN}>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} />
      ))}
      <Label cx={FW / 2} cy={180} rx={330} ry={140} />
      <Stack x={FW / 2 - 270} y={100} w={540} h={170} justify="center">
        <Name input={input} t={t} size={104} color={C.choc} sub={C.chocSoft} subSize={30} w={500} />
      </Stack>
      <S x={FW / 2 - 140} y={box.y - 96} w={280} h={230} defs={SATIN} svg={bow(140, 92, 80, "sat", C.raspDark, false)} />
      <Row x={90} y={FH - 108} w={FW - 180} h={34}>
        <div style={{ display: "flex", width: 560 }}>{meta && <Tx t={t} face="cinzel-400" size={24} color={C.chocSoft} ls={5} align="left" w={560}>{meta}</Tx>}</div>
        <div style={{ display: "flex", width: 440, justifyContent: "flex-end" }}>{tag(input) && <Tx t={t} face="body" weight={600} size={22} color={C.chocSoft} ls={1.5} align="right" w={440}>{tag(input)}</Tx>}</div>
      </Row>
      <Lock x={(FW - lockW(24)) / 2} y={FH - 60} height={24} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Tiered cake (five)

function Tiered({ input, target: t }: FullSetProps) {
  const slots = FULL_SET_SLOTS["birthday.tiered"].map(R);
  const tiers = [
    { x: slots[0].x, y: slots[0].y, w: slots[0].w, h: slots[0].h },
    { x: slots[1].x, y: slots[1].y, w: slots[2].x + slots[2].w - slots[1].x, h: slots[1].h },
    { x: slots[3].x, y: slots[3].y, w: slots[4].x + slots[4].w - slots[3].x, h: slots[3].h },
  ];
  let bg = `<rect width="${FW}" height="${FH}" fill="${C.cream}"/><rect width="${FW}" height="${FH}" fill="url(#st2)"/>`;
  for (const tr of tiers) {
    bg += `<rect x="${tr.x - 18}" y="${tr.y - 18}" width="${tr.w + 36}" height="${tr.h + 36}" rx="18" fill="#FFFDF9"/>` + piping(tr.x - 30, tr.y + tr.h + 26, tr.x + tr.w + 30, tr.y + tr.h + 26, 34) + piping(tr.x - 20, tr.y - 26, tr.x + tr.w + 20, tr.y - 26, 26);
  }
  const sy = 1628;
  bg += `<path d="M${FW / 2 - 600} ${sy}h1200l-30 22h-1140z" fill="url(#g1)"/><path d="M${FW / 2 - 60} ${sy + 22}h120l-24 60h-72z" fill="url(#g1)"/><ellipse cx="${FW / 2}" cy="${sy + 86}" rx="170" ry="14" fill="url(#g1)"/>`;
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.cream} svg={bg} defs={stripeDefs("st2", C.cream, "#F7EBE6", 22) + icingDefs() + metalDefs("g1", "gold")}>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} />
      ))}
      <Stack x={100} y={60} w={FW - 200} gap={0}>
        <Name input={input} t={t} size={150} color={C.choc} sub={C.rasp} grad={GOLD_DEEP_CSS} subSize={40} w={FW - 260} />
        {meta && <Tx t={t} face="cinzel-400" size={24} color={C.chocSoft} ls={6} style={{ marginTop: 14 }}>{meta}</Tx>}
      </Stack>
      <Lock x={(FW - lockW(24)) / 2} y={FH - 48} height={24} />
    </Canvas>
  );
}

export const BIRTHDAY_PATISSERIE_SINGLE = { "birthday.cakebox": CakeBox, "birthday.plaque": Plaque, "birthday.doily": Doily, "birthday.raspberry": Raspberry };
export const BIRTHDAY_PATISSERIE_FULL_SET = { "birthday.pastrybox": PastryBox, "birthday.tiered": Tiered };
