import { Fragment } from "react";
import { FULL_SET_SLOTS } from "../geometry";
import type { KeepsakeTarget } from "../templates/target";
import type { CollectionInput, Metal } from "./collection-kit";
import { At, Canvas, dateLong, fitSize, Foil, FH, FW, H, joinMeta, Lock, lockW, Pic, photoRadius, quote, R, rng, Row, S, Shade, Stack, tag, TAG, Tx, W, windowIn } from "./collection-kit";
import { bow, confetti, confettiDefs, curl, GOLD_CSS, GOLD_DEEP_CSS, metalDefs, roundBalloon, satinDefs } from "./birthday-deco";
import type { FullSetProps, SingleProps } from "./kit";
import { ageOf, honoreeOf, initialOf } from "./names";

/**
 * Birthday · Foil balloon party (D34): metallic balloon numbers and letters, glossy cobalt and
 * champagne. The prototype drew each balloon glyph as an outlined path; here a glyph is the
 * bundled Fredoka in two layers (`Foil`), so the DOM preview and the export match.
 */

const C = { cobalt: "#16286B", cobaltDeep: "#0B1540", champ: "#F3ECE1", champ2: "#E9DDCB", ink: "#14204F", inkSoft: "#4A5378", gold: "#C9A04A", mist: "#C9D2F2", cream: "#E9D6A6", print: "#FBFAF7" };

/** Text colour pairs, for `collection-contrast.test.ts`. */
export const BALLOON_GROUNDS = [
  { bg: C.cobalt, text: ["#FFFFFF", C.mist, C.cream] },
  { bg: C.cobaltDeep, text: ["#FFFFFF", C.mist, C.cream] },
  { bg: C.champ, text: [C.ink, C.inkSoft] },
  { bg: C.print, text: [C.ink] },
] as const;

const COBALT = `<radialGradient id="cob" cx=".5" cy=".25" r="1"><stop offset="0" stop-color="#2A44A0"/><stop offset=".55" stop-color="#16286B"/><stop offset="1" stop-color="#0A1238"/></radialGradient><linearGradient id="gloss" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
const sheen = (w: number, h: number) => `<rect width="${w}" height="${h}" fill="url(#cob)"/><rect width="${w}" height="${h}" fill="url(#gloss)"/>`;
const DOTS = `<pattern id="dots" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="2" fill="${C.gold}" fill-opacity=".35"/></pattern>`;
const CONF: Metal[] = ["gold", "silver", "gold"];

/** The honoree, the age, and the mark (the age, or the honoree's initial). */
function bits(input: CollectionInput) {
  const who = honoreeOf(input.event.name);
  const age = ageOf(input.event.name);
  return { who, age, mark: age ?? initialOf(who ?? input.event.name) };
}

type Glyph = { ch: string; x: number; y: number; w: number; h: number; rot: number };

/**
 * Each character as its own foil balloon, tilted and bobbing: the glyph boxes and the anchor
 * points their strings hang from. Fredoka's figures and capitals run about 0.66 em wide.
 */
function balloonWord(text: string, size: number, cx: number, top: number, spread = 0.86, tilt = 7) {
  const chars = Array.from(text);
  const r = rng(chars.length * 13 + size);
  const gw = size * 0.7;
  const step = gw * spread;
  const total = step * (chars.length - 1) + gw;
  let x = cx - total / 2;
  const glyphs: Glyph[] = [];
  const anchors: [number, number][] = [];
  chars.forEach((ch, i) => {
    const rot = (i % 2 ? 1 : -1) * (tilt * 0.5 + r() * tilt * 0.6);
    const dy = (i % 2) * size * 0.06;
    glyphs.push({ ch, x: Math.round(x), y: Math.round(top + dy), w: Math.round(gw), h: Math.round(size * 1.05), rot: Math.round(rot * 10) / 10 });
    anchors.push([Math.round(x + gw / 2), Math.round(top + dy + size * 0.98)]);
    x += step;
  });
  return { glyphs, anchors };
}

function Balloons({ t, glyphs, size, kind }: { t: KeepsakeTarget; glyphs: Glyph[]; size: number; kind: Metal }) {
  return (
    <>
      {glyphs.map((g, i) => (
        <At key={i} x={g.x} y={g.y} w={g.w} h={g.h} style={{ transform: `rotate(${g.rot}deg)` }}>
          <Foil t={t} face="fredoka-600" size={size} kind={kind} x={0} y={0} w={g.w} h={g.h}>
            {g.ch}
          </Foil>
        </At>
      ))}
    </>
  );
}

function strings(anchors: [number, number][], toY: number, color = "#D8C08A", sway = 30) {
  return anchors.map(([x, y], i) => `<path d="M${x} ${y}C${x + sway * (i % 2 ? 1 : -1)} ${y + (toY - y) * 0.35} ${x - sway * (i % 2 ? 1 : -1)} ${y + (toY - y) * 0.7} ${x + (i % 2 ? 6 : -6)} ${toY}" fill="none" stroke="${color}" stroke-width="2.2"/>`).join("");
}

/** "Bea turns 30": the honoree in DM Serif, "turns 30" in a gold script. The whole name otherwise. */
function NameLine({ input, t, size, color, script, w, align = "center" }: { input: CollectionInput; t: KeepsakeTarget; size: number; color: string; script: string; w: number; align?: "center" | "left" }) {
  const { who, age } = bits(input);
  if (!who) {
    return (
      <Tx t={t} face="dm-serif-400" size={fitSize(input.event.name, Math.round(size * 0.72), w, 0.5)} color={color} align={align} lines={2} lh={1.1} w={w}>
        {input.event.name}
      </Tx>
    );
  }
  const s = fitSize(`${who} turns ${age ?? ""}`, size, w, 0.46);
  return (
    <div style={{ display: "flex", alignItems: "baseline", justifyContent: align === "center" ? "center" : "flex-start", gap: Math.round(s * 0.2), maxWidth: w }}>
      <Tx t={t} face="dm-serif-400" size={s} color={color} w={w * 0.62}>{who}</Tx>
      {age && (
        <Tx t={t} face="great-vibes-400" size={Math.round(s * 0.86)} color={C.cream} grad={script} style={{ paddingRight: 10 }}>
          {`turns ${age}`}
        </Tx>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------- Balloon numbers

function Numerals({ input, target: t }: SingleProps) {
  const { mark } = bits(input);
  const ph = windowIn(input, W / 2, 880);
  const size = mark.length > 2 ? 360 : 500;
  const bw = balloonWord(mark, size, W / 2, 40);
  const r = photoRadius(ph.w, ph.h);
  const svg =
    sheen(W, H) +
    confetti(W, H, [{ x: 100, y: 0, w: W - 200, h: 600 }, ph, { x: 60, y: 1130, w: W - 120, h: 220 }], 21, 60, CONF) +
    strings(bw.anchors, ph.y + 40) +
    `<rect x="${ph.x - 14}" y="${ph.y - 14}" width="${ph.w + 28}" height="${ph.h + 28}" rx="${r + 12}" fill="none" stroke="url(#g1)" stroke-width="3"/>`;
  const meta = dateLong(input.event.date);
  return (
    <Canvas input={input} target={t} bg={C.cobalt} svg={svg} defs={COBALT + metalDefs("g1", "gold") + confettiDefs(CONF)}>
      <Balloons t={t} glyphs={bw.glyphs} size={size} kind="gold" />
      <Shade x={ph.x} y={ph.y} w={ph.w} h={ph.h} rx={r} alpha={0.4} />
      <Pic src={input.photo.src} {...ph} />
      <Stack x={40} y={1144} w={W - 80} gap={10}>
        <NameLine input={input} t={t} size={88} color="#FFFFFF" script={GOLD_CSS} w={W - 120} />
        {meta && <Tx t={t} face="body" weight={700} size={20} color={C.mist} ls={5}>{meta}</Tx>}
      </Stack>
      <Row x={70} y={H - 66} w={W - 140} h={40}>
        <div style={{ display: "flex", width: 380 }}>{input.message && <Tx t={t} face="great-vibes-400" size={40} color={C.cream} align="left" w={380}>{input.message}</Tx>}</div>
        <div style={{ display: "flex", width: 300, justifyContent: "flex-end" }}>{tag(input) && <Tx t={t} face="body" weight={600} size={20} color={C.mist} ls={1.5} align="right" w={300}>{tag(input)}</Tx>}</div>
      </Row>
      <Lock x={(W - lockW(22)) / 2} y={H - 56} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Bouquet & arch

function bouquet(cx: number, cy: number, scale: number, kinds: Metal[], idp: string, n = 6) {
  let svg = "";
  let defs = "";
  const spots = [[0, 0, 1], [-1.3, 0.55, 0.82], [1.25, 0.5, 0.86], [-0.4, 1.35, 0.75], [0.75, 1.45, 0.7], [-1.6, -0.75, 0.62]];
  spots.slice(0, n).forEach(([dx, dy, s], i) => {
    const b = roundBalloon(cx + dx * 120 * scale, cy + dy * 120 * scale, 92 * scale * s, kinds[i % kinds.length], `${idp}${i}`);
    svg = b.svg + svg;
    defs += b.defs;
  });
  return { svg, defs };
}

function Bouquet({ input, target: t }: SingleProps) {
  const ph = windowIn(input, W / 2, 560);
  const arch = Math.min(ph.w / 2, ph.h / 2);
  const q1 = bouquet(110, 96, 0.95, ["gold", "silver", "gold", "blush", "silver", "gold"], "q");
  const q2 = bouquet(W - 60, 1150, 0.85, ["silver", "gold", "blush", "gold", "gold", "silver"], "p", 5);
  const p = 18;
  const svg =
    `<rect width="${W}" height="${H}" fill="${C.champ}"/><rect width="${W}" height="${H}" fill="url(#dots)"/>` +
    `<path d="M${ph.x - p} ${ph.y + ph.h + p}V${ph.y + arch}A${arch + p} ${arch + p} 0 0 1 ${ph.x + arch} ${ph.y - p}H${ph.x + ph.w - arch}A${arch + p} ${arch + p} 0 0 1 ${ph.x + ph.w + p} ${ph.y + arch}V${ph.y + ph.h + p}Z" fill="none" stroke="url(#g1)" stroke-width="3"/>` +
    q1.svg +
    q2.svg;
  const meta = dateLong(input.event.date);
  return (
    <Canvas input={input} target={t} bg={C.champ} svg={svg} defs={DOTS + q1.defs + q2.defs + metalDefs("g1", "gold")}>
      <Pic src={input.photo.src} {...ph} style={{ borderRadius: 14, borderTopLeftRadius: arch, borderTopRightRadius: arch }} />
      <Stack x={40} y={938} w={W - 80} gap={10}>
        <NameLine input={input} t={t} size={96} color={C.ink} script={GOLD_DEEP_CSS} w={W - 260} />
        {meta && <Tx t={t} face="body" weight={700} size={20} color={C.inkSoft} ls={5}>{meta}</Tx>}
        {input.message && <Tx t={t} face="great-vibes-400" size={46} color={C.ink} w={W - 300}>{input.message}</Tx>}
        {tag(input) && <Tx t={t} face="body" weight={600} size={20} color={C.inkSoft} ls={1.5}>{tag(input)}</Tx>}
      </Stack>
      <Lock x={(W - lockW(22)) / 2} y={H - 56} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Balloon letters

function Letters({ input, target: t }: SingleProps) {
  const { who, age } = bits(input);
  const ph = windowIn(input, W / 2, 450);
  const word = Array.from((who ?? input.event.name.split(/\s+/)[0] ?? "").toLocaleUpperCase("en")).slice(0, 6).join("") || initialOf(input.event.name);
  const n = Array.from(word).length;
  const size = n > 4 ? 200 : 260;
  const bw = balloonWord(word, size, W / 2, 810, 0.84, 6);
  const svg =
    `<rect width="${W}" height="${H}" fill="${C.champ}"/><rect width="${W}" height="${H}" fill="url(#rad)"/>` +
    confetti(W, H, [ph, { x: 60, y: 800, w: W - 120, h: 480 }], 7, 70, CONF);
  const script = age ? `turns ${age}` : input.message;
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.champ} svg={svg} defs={`<radialGradient id="rad" cx=".5" cy=".75" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="${C.champ2}" stop-opacity=".9"/></radialGradient>` + confettiDefs(CONF)}>
      <Shade x={ph.x} y={ph.y} w={ph.w} h={ph.h} rx={photoRadius(ph.w, ph.h)} color="#3a2a10" alpha={0.18} />
      <Pic src={input.photo.src} {...ph} />
      <Balloons t={t} glyphs={bw.glyphs} size={size} kind="silver" />
      <Stack x={40} y={1124} w={W - 80} gap={8}>
        {script && <Tx t={t} face="great-vibes-400" size={age ? 84 : 60} color={C.ink} grad={age ? GOLD_DEEP_CSS : undefined} w={W - 160} style={{ paddingLeft: 10, paddingRight: 14 }}>{script}</Tx>}
        {age && input.message && <Tx t={t} face="dm-serif-400" size={30} color={C.ink} w={W - 200}>{quote(input.message)}</Tx>}
        {meta && <Tx t={t} face="body" weight={700} size={20} color={C.inkSoft} ls={5}>{meta}</Tx>}
      </Stack>
      <Lock x={(W - lockW(22)) / 2} y={H - 52} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Snapshot

function Snapshot({ input, target: t }: SingleProps) {
  const { who, age } = bits(input);
  const ph = windowIn(input, W / 2 + 20, 640);
  const pad = 32;
  const pr = { x: ph.x - pad, y: ph.y - pad, w: ph.w + 2 * pad, h: ph.h + pad + 130 };
  const b = roundBalloon(860, 190, 110, "gold", "bb");
  const b2 = roundBalloon(690, 150, 78, "silver", "bc");
  const tie = { x: pr.x + pr.w - 40, y: pr.y + 20 };
  const svg =
    sheen(W, H) +
    confetti(W, H, [{ x: pr.x - 40, y: pr.y - 40, w: pr.w + 80, h: pr.h + 80 }, { x: 560, y: 0, w: 480, h: 360 }, { x: 0, y: 1140, w: W, h: 210 }, { x: 40, y: 100, w: 480, h: 230 }], 31, 80, CONF) +
    `<path d="M860 328C900 360 840 340 ${tie.x} ${tie.y}" fill="none" stroke="#E5D2A2" stroke-width="2.4"/><path d="M690 245C650 285 710 300 ${tie.x - 20} ${tie.y}" fill="none" stroke="#D5DAE2" stroke-width="2.2"/>` +
    b2.svg +
    b.svg;
  const name = who ?? input.event.name;
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.cobalt} svg={svg} defs={COBALT + b.defs + b2.defs + confettiDefs(CONF)}>
      <At x={pr.x} y={pr.y} w={pr.w} h={pr.h} style={{ transform: "rotate(-3deg)" }}>
        <Shade x={0} y={0} w={pr.w} h={pr.h} rx={8} alpha={0.5} spread={22} dy={16} />
        <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: pr.w, height: pr.h, background: C.print, borderRadius: 8 }} />
        <Pic src={input.photo.src} x={pad} y={pad} w={ph.w} h={ph.h} />
        <At x={20} y={ph.h + pad + 18} w={pr.w - 40} h={96} style={{ alignItems: "center", justifyContent: "center" }}>
          {input.message && <Tx t={t} face="great-vibes-400" size={64} color={C.ink} w={pr.w - 60} style={{ paddingLeft: 10, paddingRight: 10 }}>{input.message}</Tx>}
        </At>
      </At>
      <S x={0} y={0} w={W} h={H} svg={curl(tie.x, tie.y, 120, "#E5D2A2", 4)} />
      <At x={70} y={110} w={480} style={{ flexDirection: "column" }}>
        <Tx t={t} face="dm-serif-400" size={fitSize(name, 84, 480, 0.5)} color="#FFFFFF" align="left" lines={2} lh={1.05} w={480}>{name}</Tx>
        {who && age && <Tx t={t} face="great-vibes-400" size={72} color={C.cream} grad={GOLD_CSS} align="left" style={{ marginTop: -6, paddingRight: 10 }}>{`turns ${age}`}</Tx>}
      </At>
      {meta && (
        <Stack x={40} y={1206} w={W - 80}>
          <Tx t={t} face="body" weight={700} size={20} color={C.mist} ls={5}>{meta}</Tx>
        </Stack>
      )}
      <Lock x={(W - lockW(22)) / 2} y={H - 60} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Balloon bunch (five)

function Bunch({ input, target: t }: FullSetProps) {
  const slots = FULL_SET_SLOTS["birthday.bunch"].map(R);
  const spots = slots.map((s) => ({ cx: s.x + s.w / 2, cy: s.y + s.h / 2, R: s.w / 2 }));
  const knotX = 600;
  const knotY = 1450;
  let svg = sheen(FW, FH) + confetti(FW, FH, spots.map((s) => ({ x: s.cx - s.R - 30, y: s.cy - s.R - 30, w: 2 * s.R + 60, h: 2 * s.R + 90 })).concat([{ x: 100, y: 1380, w: 1000, h: 420 }, { x: 60, y: 0, w: 1080, h: 230 }]), 41, 90, CONF);
  spots.forEach((s, i) => {
    const ky = s.cy + s.R + 22;
    svg += `<path d="M${s.cx} ${ky + 18}C${s.cx + (i % 2 ? 40 : -40)} ${ky + 120} ${knotX + (s.cx - knotX) * 0.2} ${knotY - 160} ${knotX} ${knotY}" fill="none" stroke="#E5D2A2" stroke-width="2.4"/>`;
  });
  spots.forEach((s) => {
    svg +=
      `<circle cx="${s.cx}" cy="${s.cy}" r="${s.R + 16}" fill="url(#g1)"/><circle cx="${s.cx}" cy="${s.cy}" r="${s.R + 5}" fill="${C.cobaltDeep}"/>` +
      `<path d="M${s.cx - 20} ${s.cy + s.R + 40}L${s.cx + 20} ${s.cy + s.R + 40}L${s.cx} ${s.cy + s.R + 12}Z" fill="url(#g1)"/>`;
  });
  svg += bow(knotX, knotY, 70, "sat", "#6E4C14");
  const shine = spots.map((s) => `<path d="M${s.cx - (s.R + 10) * 0.7} ${s.cy - (s.R + 10) * 0.7}A${s.R + 10} ${s.R + 10} 0 0 1 ${s.cx + (s.R + 10) * 0.1} ${s.cy - (s.R + 10)}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/>`).join("");
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  return (
    <Canvas input={input} target={t} bg={C.cobalt} svg={svg} defs={COBALT + metalDefs("g1", "gold") + confettiDefs(CONF) + satinDefs("sat", "#C9A04A", "#7A5A1E", "#F6E3A8")}>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} radius={c.w / 2} />
      ))}
      <S x={0} y={0} w={FW} h={FH} svg={shine} />
      <Stack x={60} y={70} w={FW - 120}>
        <NameLine input={input} t={t} size={96} color="#FFFFFF" script={GOLD_CSS} w={FW - 140} />
      </Stack>
      {meta && (
        <Stack x={60} y={1600} w={FW - 120}>
          <Tx t={t} face="body" weight={700} size={23} color={C.mist} ls={5}>{meta}</Tx>
        </Stack>
      )}
      <Lock x={(FW - lockW(24)) / 2} y={FH - 66} height={24} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Champagne grid (five)

function Champagne({ input, target: t }: FullSetProps) {
  const { who, age } = bits(input);
  const slots = FULL_SET_SLOTS["birthday.champagne"].map(R);
  const size = age && age.length > 2 ? 240 : 330;
  const bw = age ? balloonWord(age, size, 890, 30, 0.84, 8) : null;
  const rb = roundBalloon(640, 170, 70, "silver", "s1");
  const rb2 = roundBalloon(1120, 330, 50, "blush", "s2");
  const svg =
    `<rect width="${FW}" height="${FH}" fill="${C.champ}"/><rect width="${FW}" height="${FH}" fill="url(#dots)"/>` +
    rb.svg +
    rb2.svg +
    confetti(FW, FH, [{ x: 40, y: 420, w: FW - 80, h: 1300 }, { x: 40, y: 40, w: 560, h: 380 }, { x: 600, y: 0, w: 600, h: 430 }], 9, 30, CONF);
  const name = who ?? input.event.name;
  return (
    <Canvas input={input} target={t} bg={C.champ} svg={svg} defs={DOTS + rb.defs + rb2.defs + confettiDefs(CONF)}>
      {bw && <Balloons t={t} glyphs={bw.glyphs} size={size} kind="gold" />}
      {slots.map((c, i) => (
        <Fragment key={i}>
          <Shade x={c.x} y={c.y} w={c.w} h={c.h} rx={photoRadius(c.w, c.h)} color="#3a2a10" alpha={0.14} spread={10} dy={6} />
          <Pic src={input.photos[i].src} {...c} />
        </Fragment>
      ))}
      <At x={80} y={96} w={560} style={{ flexDirection: "column" }}>
        <Tx t={t} face="dm-serif-400" size={fitSize(name, 120, 560, 0.5)} color={C.ink} align="left" lines={2} lh={1.02} w={560}>{name}</Tx>
        {who && age && <Tx t={t} face="great-vibes-400" size={92} color={C.ink} grad={GOLD_DEEP_CSS} align="left" style={{ marginTop: -14, paddingRight: 10 }}>{`turns ${age}`}</Tx>}
        {dateLong(input.event.date) && <Tx t={t} face="body" weight={700} size={20} color={C.inkSoft} ls={4} align="left" style={{ marginTop: 12 }}>{dateLong(input.event.date)}</Tx>}
      </At>
      {tag(input) && (
        <At x={100} y={FH - 74} w={600} h={40} style={{ alignItems: "center" }}>
          <Tx t={t} face="body" weight={600} size={22} color={C.inkSoft} ls={1.5} align="left" w={600}>{tag(input)}</Tx>
        </At>
      )}
      <Lock x={FW - 100 - lockW(24)} y={FH - 66} height={24} />
    </Canvas>
  );
}


export const BIRTHDAY_BALLOON_SINGLE = { "birthday.numerals": Numerals, "birthday.bouquet": Bouquet, "birthday.letters": Letters, "birthday.snapshot": Snapshot };
export const BIRTHDAY_BALLOON_FULL_SET = { "birthday.bunch": Bunch, "birthday.champagne": Champagne };
