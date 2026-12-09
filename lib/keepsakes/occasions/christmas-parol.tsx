import { FULL_SET_SLOTS } from "../geometry";
import { Canvas, dateLong, FH, FW, H, joinMeta, Lock, lockW, Pic, photoRadius, R, S, Shade, Stack, TAG, Tx, W, windowIn } from "./collection-kit";
import { metalDefs } from "./birthday-deco";
import { bulbGlowDefs, capizGrid, capizGridDefs, capizPattern, lightString, parol, PAROL_PAL } from "./christmas-deco";
import { FamilyName, familyParts } from "./christmas-names";
import type { FullSetProps, SingleProps } from "./kit";

/**
 * Christmas · Parol & capiz (D34): the Filipino star lantern drawn as geometry, capiz-shell
 * panes, warm lights. "Maligayang Pasko" is fixed flavour copy awaiting product sign-off.
 */

const C = { night: "#121C3A", wine: "#4A0F1C", gold: "#F4B43C", goldSoft: "#F3D79A", cream: "#FFF6E6", wood: "#4A2D18", ink: "#2A1A10", mist: "#AEB8D8", blush: "#F0C9C9", red: "#A8262F", brown: "#6B5644" };

/** Text colour pairs, for `collection-contrast.test.ts`. */
export const PAROL_GROUNDS = [
  { bg: C.night, text: [C.cream, C.goldSoft, C.mist, C.gold] },
  { bg: C.wine, text: [C.cream, C.goldSoft, C.blush] },
  { bg: C.wood, text: [C.cream, C.goldSoft] },
  { bg: C.cream, text: [C.ink, C.red, C.brown] },
] as const;

const NIGHT = `<radialGradient id="night" cx=".5" cy=".2" r="1"><stop offset="0" stop-color="#26335E"/><stop offset=".55" stop-color="#121C3A"/><stop offset="1" stop-color="#080D20"/></radialGradient>`;
const WARM = `<radialGradient id="warm" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#FFC870" stop-opacity=".18"/><stop offset="1" stop-color="#5A2A10" stop-opacity=".3"/></radialGradient><linearGradient id="woodg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6E4426"/><stop offset=".5" stop-color="#4A2D18"/><stop offset="1" stop-color="#3A2010"/></linearGradient>`;

// ------------------------------------------------------------------------------- Parol night

function ParolNight({ input, target: t }: SingleProps) {
  const pr = parol(W / 2, 250, 175, "p1", PAROL_PAL.classic, { tails: 1.0 });
  const ph = windowIn(input, W / 2, 850);
  const r = photoRadius(ph.w, ph.h);
  const svg =
    `<rect width="${W}" height="${H}" fill="url(#night)"/>` +
    lightString(-20, 60, 330, 150, 20, 6, "#2A2016", "#FFE3A0", 2) +
    lightString(750, 150, W + 20, 60, 20, 6, "#2A2016", "#FFE3A0", 3) +
    pr.svg +
    `<rect x="${ph.x - 12}" y="${ph.y - 12}" width="${ph.w + 24}" height="${ph.h + 24}" rx="${r + 10}" fill="none" stroke="url(#g1)" stroke-width="2.5"/>`;
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.night} svg={svg} defs={NIGHT + pr.defs + bulbGlowDefs + metalDefs("g1", "gold")}>
      <Shade x={ph.x} y={ph.y} w={ph.w} h={ph.h} rx={r} alpha={0.45} />
      <Pic src={input.photo.src} {...ph} />
      <Stack x={40} y={1096} w={W - 80} gap={4}>
        <FamilyName input={input} t={t} face="dm-serif-400" size={76} color={C.cream} sub={C.goldSoft} w={W - 160} />
        {input.message && <Tx t={t} face="great-vibes-400" size={38} color={C.gold} w={W - 200} style={{ paddingLeft: 10, paddingRight: 10 }}>{input.message}</Tx>}
        {meta && <Tx t={t} face="body" weight={700} size={19} color={C.mist} ls={5}>{meta}</Tx>}
      </Stack>
      <Lock x={(W - lockW(22)) / 2} y={H - 42} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Capiz window

function CapizWindow({ input, target: t }: SingleProps) {
  const ph = windowIn(input, W / 2, 530);
  const fr = 34;
  const svg =
    capizGrid(-6, -6, W + 12, H + 12, 72, 3) +
    `<rect width="${W}" height="${H}" fill="url(#warm)"/>` +
    `<rect x="0" y="${H - 74}" width="${W}" height="74" fill="url(#woodg)"/>` +
    `<rect x="${W / 2 - 400}" y="990" width="800" height="262" rx="10" fill="url(#woodg)"/><rect x="${W / 2 - 388}" y="1002" width="776" height="238" rx="6" fill="none" stroke="${C.gold}" stroke-opacity=".75" stroke-width="2"/>`;
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg="#E9D9C2" svg={svg} defs={capizGridDefs() + WARM}>
      <Shade x={ph.x - fr} y={ph.y - fr} w={ph.w + 2 * fr} h={ph.h + 2 * fr} alpha={0.4} spread={18} dy={10} />
      <S x={ph.x - fr} y={ph.y - fr} w={ph.w + 2 * fr} h={ph.h + 2 * fr} svg={`<rect width="${ph.w + 2 * fr}" height="${ph.h + 2 * fr}" fill="url(#woodg)"/><rect x="8" y="8" width="${ph.w + 2 * fr - 16}" height="${ph.h + 2 * fr - 16}" fill="none" stroke="${C.gold}" stroke-opacity=".7" stroke-width="2"/>`} defs={WARM} />
      <Pic src={input.photo.src} {...ph} radius={0} />
      <Stack x={W / 2 - 390} y={1000} w={780} h={242} justify="center" gap={6}>
        <FamilyName input={input} t={t} face="dm-serif-400" size={80} color={C.cream} sub={C.goldSoft} w={740} />
        {input.message && <Tx t={t} face="great-vibes-400" size={38} color={C.goldSoft} w={720}>{input.message}</Tx>}
        {meta && <Tx t={t} face="body" weight={700} size={17} color={C.goldSoft} ls={4}>{meta}</Tx>}
      </Stack>
      <Lock x={(W - lockW(22)) / 2} y={H - 48} tone={C.cream} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Parol heart

function ParolHeart({ input, target: t }: SingleProps) {
  const cx = W / 2;
  const cy = 520;
  const pr = parol(cx, cy, 480, "p3", PAROL_PAL.classic, { tails: 0.32, hubPhoto: true, hub: 0.52, bulbs: true });
  const ph = windowIn(input, cx, cy);
  const svg = `<rect width="${W}" height="${H}" fill="url(#wine)"/>` + pr.svg;
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.wine} svg={svg} defs={`<radialGradient id="wine" cx=".5" cy=".38" r=".85"><stop offset="0" stop-color="#7A1E2C"/><stop offset=".6" stop-color="#4A0F1C"/><stop offset="1" stop-color="#26060E"/></radialGradient>` + pr.defs}>
      <Pic src={input.photo.src} {...ph} />
      <Stack x={40} y={1070} w={W - 80} gap={4}>
        <FamilyName input={input} t={t} face="dm-serif-400" size={78} color={C.cream} sub={C.goldSoft} w={W - 160} />
        {input.message && <Tx t={t} face="great-vibes-400" size={40} color={C.goldSoft} w={W - 200}>{input.message}</Tx>}
        {meta && <Tx t={t} face="body" weight={700} size={19} color={C.blush} ls={5}>{meta}</Tx>}
      </Stack>
      <Lock x={(W - lockW(22)) / 2} y={H - 48} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Parol garland

function Garland({ input, target: t }: SingleProps) {
  const ph = windowIn(input, W / 2, 720);
  const pals = [PAROL_PAL.classic, PAROL_PAL.capiz, PAROL_PAL.blue, PAROL_PAL.capiz, PAROL_PAL.classic];
  let svg = `<rect width="${W}" height="${H}" fill="${C.cream}"/><rect width="${W}" height="${H}" fill="url(#czl)" opacity=".18"/><path d="M-20 70Q${W / 2} 170 ${W + 20} 70" fill="none" stroke="${C.wood}" stroke-width="3"/>`;
  let defs = capizPattern("czl", 60, "#B08A62") + bulbGlowDefs;
  [110, 325, 540, 755, 970].forEach((x, i) => {
    const tt = (x + 20) / (W + 40);
    const y = 70 + 200 * tt * (1 - tt);
    const r = i === 2 ? 108 : 86;
    const cy = y + 20 + r;
    const p = parol(x, cy, r, `g${i}`, pals[i], { tails: 0.7, glow: true, bulbs: false });
    svg += `<path d="M${x} ${y}V${cy - r * 1.02}" stroke="${C.wood}" stroke-width="2"/>` + p.svg;
    defs += p.defs;
  });
  const fam = familyParts(input.event.name);
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.cream} svg={svg} defs={defs}>
      <Shade x={ph.x} y={ph.y} w={ph.w} h={ph.h} rx={photoRadius(ph.w, ph.h)} color="#3a2010" alpha={0.18} />
      <Pic src={input.photo.src} {...ph} />
      <Stack x={40} y={1046} w={W - 80} gap={4}>
        <Tx t={t} face="great-vibes-400" size={76} color={C.red} w={W - 160} style={{ paddingLeft: 10, paddingRight: 14 }}>{input.message ?? "Maligayang Pasko"}</Tx>
        <Tx t={t} face="dm-serif-400" size={fam ? 50 : 44} color={C.ink} lines={2} lh={1.1} w={W - 160}>{input.event.name}</Tx>
        {meta && <Tx t={t} face="body" weight={700} size={18} color={C.brown} ls={5} style={{ marginTop: 8 }}>{meta}</Tx>}
      </Stack>
      <Lock x={(W - lockW(22)) / 2} y={H - 46} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Five points (five)

function Points({ input, target: t }: FullSetProps) {
  const slots = FULL_SET_SLOTS["christmas.points"].map(R);
  const cx = FW / 2;
  const cy = 860;
  const big = parol(cx, cy, 470, "p5", PAROL_PAL.classic, { tails: 0.6, hub: 0.36, bulbs: true });
  const hub = big.hubR;
  let svg = `<rect width="${FW}" height="${FH}" fill="url(#night)"/>` + big.svg + `<circle cx="${cx}" cy="${cy}" r="${hub}" fill="${C.cream}"/><circle cx="${cx}" cy="${cy}" r="${hub - 12}" fill="none" stroke="#C9A04A" stroke-width="2"/>`;
  for (const c of slots) {
    const pr = c.w / 2;
    svg += `<circle cx="${c.x + pr}" cy="${c.y + pr}" r="${pr + 14}" fill="#4A2510"/><circle cx="${c.x + pr}" cy="${c.y + pr}" r="${pr + 7}" fill="url(#g1)"/>`;
  }
  const fam = familyParts(input.event.name);
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.night} svg={svg} defs={NIGHT + big.defs + metalDefs("g1", "gold")}>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} radius={c.w / 2} />
      ))}
      <Stack x={cx - hub + 14} y={cy - hub} w={2 * hub - 28} h={2 * hub} justify="center">
        <Tx t={t} face="great-vibes-400" size={32} color={C.red} style={{ paddingLeft: 8, paddingRight: 8 }}>Maligayang Pasko</Tx>
        <Tx t={t} face="dm-serif-400" size={fam ? 54 : 30} color={C.ink} lines={fam ? 1 : 3} lh={1.05} w={2 * hub - 40}>{fam?.fam ?? input.event.name}</Tx>
      </Stack>
      <Stack x={60} y={1524} w={FW - 120} gap={10}>
        <Tx t={t} face="dm-serif-400" size={60} color={C.cream} w={FW - 160}>{input.event.name}</Tx>
        {meta && <Tx t={t} face="body" weight={700} size={22} color={C.mist} ls={5}>{meta}</Tx>}
      </Stack>
      <Lock x={(FW - lockW(24)) / 2} y={FH - 60} height={24} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Capiz panes (five)

function CapizFive({ input, target: t }: FullSetProps) {
  const slots = FULL_SET_SLOTS["christmas.capizfive"].map(R);
  const win = { x: 90, y: 300, w: FW - 180, h: 1380 };
  const svg =
    capizGrid(-10, -10, FW + 20, FH + 20, 80, 5) +
    `<rect width="${FW}" height="${FH}" fill="url(#warm)"/>` +
    `<rect x="${win.x}" y="${win.y}" width="${win.w}" height="${win.h}" fill="url(#woodg)"/>` +
    `<rect x="${win.x + 12}" y="${win.y + 12}" width="${win.w - 24}" height="${win.h - 24}" fill="none" stroke="${C.gold}" stroke-opacity=".7" stroke-width="2"/>` +
    `<rect x="0" y="${FH - 100}" width="${FW}" height="100" fill="url(#woodg)"/>` +
    `<rect x="${FW / 2 - 440}" y="44" width="880" height="232" rx="10" fill="url(#woodg)"/><rect x="${FW / 2 - 428}" y="56" width="856" height="208" rx="6" fill="none" stroke="${C.gold}" stroke-opacity=".75" stroke-width="2"/>`;
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg="#E9D9C2" svg={svg} defs={capizGridDefs() + WARM}>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} radius={0} />
      ))}
      <Stack x={FW / 2 - 430} y={54} w={860} h={212} justify="center" gap={8}>
        <FamilyName input={input} t={t} face="dm-serif-400" size={78} color={C.cream} sub={C.goldSoft} w={820} />
        {meta && <Tx t={t} face="body" weight={700} size={17} color={C.goldSoft} ls={4}>{meta}</Tx>}
      </Stack>
      <Lock x={(FW - lockW(24)) / 2} y={FH - 62} height={24} tone={C.cream} />
    </Canvas>
  );
}

export const CHRISTMAS_PAROL_SINGLE = { "christmas.parolnight": ParolNight, "christmas.capiz": CapizWindow, "christmas.hub": ParolHeart, "christmas.parols": Garland };
export const CHRISTMAS_PAROL_FULL_SET = { "christmas.points": Points, "christmas.capizfive": CapizFive };

