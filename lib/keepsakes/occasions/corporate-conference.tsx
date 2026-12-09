import type { CSSProperties, ReactNode } from "react";
import type { KeepsakeTarget } from "../templates/target";
import { FULL_SET_SLOTS } from "../geometry";
import type { CollectionInput } from "./collection-kit";
import { At, Canvas, dateBits, FH, fitSize, FW, H, Lock, lockW, Pic, quote, R, Row, Tx, W, windowIn } from "./collection-kit";
import { barcode } from "./corporate-deco";
import type { FullSetProps, SingleProps } from "./kit";
import { corpParts } from "./names";

/**
 * Corporate · Conference grid (D34): Swiss modular layouts, a heavy grotesque, mono labels, signal
 * vermilion, a press pass. "GUEST" and "NOTE" are fixed flavour copy awaiting product sign-off.
 * The prototype ran the organisation's name along the lanyard as outlined text; the strap here is
 * a plain woven band, so no host text reaches SVG.
 */

const C = { paper: "#F2F0EB", ink: "#111111", soft: "#5C5A55", red: "#EE4B2B", redInk: "#B8321A", white: "#FFFFFF" };

/** Text colour pairs, for `collection-contrast.test.ts`. Large type only on the vermilion. */
export const CONFERENCE_GROUNDS = [
  { bg: C.paper, text: [C.ink, C.soft, C.redInk] },
  { bg: C.white, text: [C.ink, C.soft, C.redInk] },
  { bg: C.ink, text: [C.white, C.red] },
  { bg: C.red, text: [C.ink] },
] as const;

const grid = (w: number, h: number, cols = 12, m = 60, color = "#111", op = 0.07) => {
  const cw = (w - 2 * m) / cols;
  let s = "";
  for (let i = 0; i <= cols; i++) s += `<rect x="${m + i * cw}" y="0" width="1" height="${h}" fill="${color}" fill-opacity="${op}"/>`;
  return s;
};

function Mono({ t, children, size = 18, color = C.ink, align = "left", w, style }: { t: KeepsakeTarget; children: ReactNode; size?: number; color?: string; align?: "left" | "right" | "center"; w?: number; style?: CSSProperties }) {
  return (
    <Tx t={t} face="space-mono-700" size={size} color={color} ls={1} align={align} w={w} style={style}>
      {children}
    </Tx>
  );
}

function Big({ t, children, size, color = C.ink, w, lines = 1, style }: { t: KeepsakeTarget; children: string; size: number; color?: string; w: number; lines?: number; style?: CSSProperties }) {
  const s = fitSize(children, size, w * lines, 0.72, 0.4);
  return (
    <Tx t={t} face="archivo-black-400" size={s} color={color} ls={-Math.round(s * 0.035)} align="left" lines={lines} lh={0.98} w={w} style={style}>
      {children}
    </Tx>
  );
}

function parts(input: CollectionInput) {
  const { org, rest, year } = corpParts(input.event.name);
  const b = dateBits(input.event.date);
  return { org, rest, year, line2: [rest, year].filter(Boolean).join(" "), dots: b ? `${b.dd}.${b.mm}.${b.yyyy}` : null, dow: b?.dow ?? null, tag: input.event.hashtag ? `#${input.event.hashtag}`.toLocaleUpperCase("en") : null };
}

// ------------------------------------------------------------------------------- Press pass

function PressPass({ input, target: t }: SingleProps) {
  const p = parts(input);
  const badge = { x: 170, y: 300, w: 740, h: 1000 };
  const ph = windowIn(input, W / 2, badge.y + 120 + 260);
  const strap = 92;
  const svg =
    `<rect width="${W}" height="${H}" fill="${C.red}"/>` +
    grid(W, H, 12, 60, "#000", 0.08) +
    `<rect x="${W / 2 - strap / 2}" y="-10" width="${strap}" height="${badge.y - 20}" fill="${C.ink}"/><rect x="${W / 2 - strap / 2}" y="-10" width="${strap}" height="${badge.y - 20}" fill="url(#weave)"/>` +
    `<rect x="${W / 2 - 46}" y="${badge.y - 60}" width="92" height="40" rx="6" fill="url(#steel)"/><rect x="${W / 2 - 20}" y="${badge.y - 26}" width="40" height="60" rx="8" fill="url(#steel)"/>` +
    `<rect x="${badge.x + 10}" y="${badge.y + 20}" width="${badge.w}" height="${badge.h}" rx="22" fill="#000" fill-opacity=".28"/>` +
    `<rect x="${badge.x}" y="${badge.y}" width="${badge.w}" height="${badge.h}" rx="22" fill="#FFFFFF"/>` +
    `<rect x="${W / 2 - 60}" y="${badge.y + 30}" width="120" height="22" rx="11" fill="${C.paper}" stroke="#D8D5CE"/>` +
    `<rect x="${badge.x}" y="${badge.y + badge.h - 120}" width="${badge.w}" height="120" fill="${C.ink}"/><rect x="${badge.x}" y="${badge.y + badge.h - 30}" width="${badge.w}" height="30" rx="22" fill="${C.ink}"/>` +
    barcode(badge.x + badge.w - 300, badge.y + badge.h - 92, 240, 60, "#FFFFFF", 4);
  const defs = `<linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8A9099"/><stop offset=".45" stop-color="#F1F3F6"/><stop offset="1" stop-color="#6C727B"/></linearGradient><pattern id="weave" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 6H12M6 0V12" stroke="#fff" stroke-opacity=".08" stroke-width="2"/></pattern>`;
  return (
    <Canvas input={input} target={t} bg={C.red} svg={svg} defs={defs}>
      <Pic src={input.photo.src} {...ph} radius={6} />
      <Row x={badge.x + 40} y={badge.y + 64} w={badge.w - 80} h={30}>
        <div style={{ display: "flex", width: 400 }}>{p.dots && <Mono t={t} color={C.soft} w={400}>{`${p.dow} ${p.dots}`}</Mono>}</div>
        <Mono t={t} color={C.redInk} align="right">GUEST</Mono>
      </Row>
      <At x={badge.x + 40} y={badge.y + 670} w={badge.w - 80} style={{ flexDirection: "column" }}>
        <Big t={t} size={76} w={badge.w - 80}>{p.org}</Big>
        {p.line2 && <Big t={t} size={48} color={C.redInk} w={badge.w - 80} style={{ marginTop: 6 }}>{p.line2}</Big>}
        {input.message && <Tx t={t} face="body" weight={600} size={26} color={C.ink} align="left" w={badge.w - 80} style={{ marginTop: 14 }}>{quote(input.message)}</Tx>}
      </At>
      {p.tag && (
        <At x={badge.x + 40} y={badge.y + badge.h - 76} w={360} style={{ flexDirection: "column" }}>
          <Mono t={t} size={20} color={C.white} w={360}>{p.tag}</Mono>
        </At>
      )}
      <Lock x={W - 60 - lockW(22)} y={30} tone={C.white} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Swiss poster

function Swiss({ input, target: t }: SingleProps) {
  const p = parts(input);
  const ph = windowIn(input, 720, 935);
  const svg = `<rect width="${W}" height="${H}" fill="${C.paper}"/>` + grid(W, H) + `<rect x="60" y="640" width="300" height="300" fill="${C.red}"/><rect x="60" y="60" width="${W - 120}" height="6" fill="${C.ink}"/>`;
  return (
    <Canvas input={input} target={t} bg={C.paper} svg={svg}>
      <Row x={60} y={96} w={W - 120} h={30}>
        <Mono t={t} size={20}>{p.dots ?? ""}</Mono>
        <Mono t={t} size={20}>{p.dow ?? ""}</Mono>
        <Mono t={t} size={20} color={C.redInk} w={420} align="right">{p.tag ?? ""}</Mono>
      </Row>
      <At x={54} y={170} w={W - 100} h={450} style={{ flexDirection: "column" }}>
        <Big t={t} size={150} w={W - 110}>{p.org}</Big>
        {p.rest && <Big t={t} size={150} color={C.redInk} w={W - 110}>{p.rest}</Big>}
        {p.year && <Big t={t} size={150} w={W - 110}>{p.year}</Big>}
      </At>
      <Pic src={input.photo.src} {...ph} radius={8} />
      {input.message && (
        <At x={60} y={970} w={300} style={{ flexDirection: "column" }}>
          <Mono t={t} size={16} color={C.soft}>NOTE</Mono>
          <Tx t={t} face="body" weight={700} size={28} color={C.ink} align="left" lines={5} lh={1.2} w={ph.x - 90} style={{ marginTop: 8 }}>{quote(input.message)}</Tx>
        </At>
      )}
      <Lock x={60} y={H - 60} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Session card

function Session({ input, target: t }: SingleProps) {
  const p = parts(input);
  const ph = windowIn(input, W / 2, 830);
  const big = p.year ? p.year.slice(2) : (dateBits(input.event.date)?.dd ?? "");
  const svg = `<rect width="${W}" height="${H}" fill="${C.ink}"/>` + grid(W, H, 12, 60, "#fff", 0.07) + `<rect x="60" y="490" width="${W - 120}" height="3" fill="${C.red}"/>`;
  return (
    <Canvas input={input} target={t} bg={C.ink} svg={svg}>
      <At x={60} y={60} w={620} style={{ flexDirection: "column" }}>
        {p.dow && <Mono t={t} size={20} color={C.red}>{p.dow}</Mono>}
        <Big t={t} size={64} color={C.white} w={620} style={{ marginTop: 16 }}>{p.org}</Big>
        {p.rest && <Big t={t} size={64} color={C.white} w={620} lines={2}>{p.rest}</Big>}
      </At>
      {big && (
        <At x={W - 60 - 360} y={50} w={360} h={330} style={{ justifyContent: "flex-end" }}>
          <Tx t={t} face="archivo-black-400" size={Math.min(300, Math.floor(340 / (Array.from(big).length * 0.74)))} color={C.red} ls={-10} lh={1} align="right" w={360}>{big}</Tx>
        </At>
      )}
      <Pic src={input.photo.src} {...ph} radius={8} />
      <Row x={60} y={1170} w={W - 120} h={30} gap={20}>
        <Mono t={t} size={20} color={C.white}>{p.dots ?? ""}</Mono>
        <div style={{ display: "flex", flex: 1, justifyContent: "center", maxWidth: 520 }}>{input.message && <Mono t={t} size={20} color={C.white} w={520} align="center">{quote(input.message)}</Mono>}</div>
        <Mono t={t} size={20} color={C.red} w={300} align="right">{p.tag ?? ""}</Mono>
      </Row>
      <Lock x={60} y={H - 60} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Stage

function Stage({ input, target: t }: SingleProps) {
  const p = parts(input);
  const ph = windowIn(input, W / 2, 430);
  const svg = `<rect width="${W}" height="${H}" fill="${C.paper}"/><rect width="${W}" height="860" fill="${C.ink}"/><rect x="0" y="860" width="${W}" height="14" fill="${C.red}"/>`;
  return (
    <Canvas input={input} target={t} bg={C.paper} svg={svg}>
      <Pic src={input.photo.src} {...ph} radius={0} />
      {p.dots && (
        <At x={0} y={0} w={520} h={64} style={{ background: C.red, paddingLeft: 60, alignItems: "center" }}>
          <Mono t={t} size={22} color={C.ink}>{`${p.dow} ${p.dots}`}</Mono>
        </At>
      )}
      <At x={60} y={920} w={W - 120} style={{ flexDirection: "column" }}>
        <Big t={t} size={96} w={W - 120}>{p.org}</Big>
        {p.line2 && <Big t={t} size={96} color={C.redInk} w={W - 120}>{p.line2}</Big>}
      </At>
      <Row x={60} y={1180} w={W - 120} h={40} gap={20}>
        <div style={{ display: "flex", width: 580 }}>{input.message && <Tx t={t} face="body" weight={700} size={28} color={C.ink} align="left" w={580}>{quote(input.message)}</Tx>}</div>
        <Mono t={t} size={20} color={C.soft} w={360} align="right">{p.tag ?? ""}</Mono>
      </Row>
      <Lock x={60} y={H - 60} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Modular grid (five)

function Modular({ input, target: t }: FullSetProps) {
  const p = parts(input);
  const slots = FULL_SET_SLOTS["corporate.modular"].map(R);
  const m = 60;
  const svg = `<rect width="${FW}" height="${FH}" fill="${C.paper}"/>` + grid(FW, FH) + `<rect x="${m}" y="60" width="${FW - 2 * m}" height="6" fill="${C.ink}"/>`;
  return (
    <Canvas input={input} target={t} bg={C.paper} svg={svg}>
      <Row x={m} y={96} w={FW - 2 * m} h={34}>
        <Mono t={t} size={22}>{p.dots ?? ""}</Mono>
        <Mono t={t} size={22}>{p.dow ?? ""}</Mono>
        <Mono t={t} size={22} color={C.redInk} w={480} align="right">{p.tag ?? ""}</Mono>
      </Row>
      <At x={m - 6} y={160} w={FW - 2 * m} h={390} style={{ flexDirection: "column" }}>
        <Big t={t} size={124} w={FW - 2 * m}>{p.org}</Big>
        {p.rest && <Big t={t} size={124} color={C.redInk} w={FW - 2 * m}>{p.rest}</Big>}
        {p.year && <Big t={t} size={124} w={FW - 2 * m}>{p.year}</Big>}
      </At>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} radius={8} />
      ))}
      {slots.map((c, i) => (
        <At key={`n${i}`} x={c.x} y={c.y} w={60} h={40} style={{ background: C.red, borderTopLeftRadius: 8, alignItems: "center", justifyContent: "center" }}>
          <Mono t={t} size={20} color={C.ink} w={60} align="center">{`0${i + 1}`}</Mono>
        </At>
      ))}
      <Lock x={m} y={FH - 70} height={24} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Schedule board (five)

function Schedule({ input, target: t }: FullSetProps) {
  const p = parts(input);
  const slots = FULL_SET_SLOTS["corporate.schedule"].map(R);
  const m = 60;
  let svg = `<rect width="${FW}" height="${FH}" fill="${C.red}"/>` + grid(FW, FH, 12, 60, "#000", 0.08);
  slots.forEach((c, i) => {
    svg += `<rect x="${m}" y="${c.y - 16}" width="${FW - 2 * m}" height="2" fill="${C.ink}"/><rect x="${m + 230}" y="${c.y + c.h / 2 - 5}" width="${c.x - m - 260}" height="10" fill="${C.ink}"/>`;
    if (i === slots.length - 1) svg += `<rect x="${m}" y="${c.y + c.h + 16}" width="${FW - 2 * m}" height="2" fill="${C.ink}"/>`;
  });
  return (
    <Canvas input={input} target={t} bg={C.red} svg={svg}>
      <Row x={m} y={70} w={FW - 2 * m} h={34}>
        <Mono t={t} size={22} color={C.ink}>{p.dots ? `${p.dow} ${p.dots}` : ""}</Mono>
        <Mono t={t} size={22} color={C.ink} w={520} align="right">{p.tag ?? ""}</Mono>
      </Row>
      <At x={m - 6} y={130} w={FW - 2 * m} h={300} style={{ flexDirection: "column" }}>
        <Big t={t} size={110} color={C.white} w={FW - 2 * m}>{p.org}</Big>
        {p.line2 && <Big t={t} size={110} color={C.ink} w={FW - 2 * m}>{p.line2}</Big>}
      </At>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} radius={8} />
      ))}
      {slots.map((c, i) => (
        <At key={`n${i}`} x={m - 6} y={c.y + 20} w={220} h={c.h - 40} style={{ flexDirection: "column", justifyContent: "center" }}>
          <Tx t={t} face="archivo-black-400" size={140} color={C.ink} ls={-6} lh={1} align="left" w={220}>{`0${i + 1}`}</Tx>
        </At>
      ))}
      <Lock x={m} y={FH - 74} height={24} tone={C.ink} />
    </Canvas>
  );
}

export const CORPORATE_CONFERENCE_SINGLE = { "corporate.presspass": PressPass, "corporate.swiss": Swiss, "corporate.session": Session, "corporate.stage": Stage };
export const CORPORATE_CONFERENCE_FULL_SET = { "corporate.modular": Modular, "corporate.schedule": Schedule };
