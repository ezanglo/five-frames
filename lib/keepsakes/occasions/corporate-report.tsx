import type { CSSProperties, ReactNode } from "react";
import type { KeepsakeTarget } from "../templates/target";
import { FULL_SET_SLOTS } from "../geometry";
import type { CollectionInput } from "./collection-kit";
import { At, Canvas, dateBits, dateLong, FH, fitSize, FW, H, joinMeta, Lock, lockW, Pic, quote, R, Row, Tx, W, windowIn } from "./collection-kit";
import { chartMotif } from "./corporate-deco";
import type { FullSetProps, SingleProps } from "./kit";
import { corpParts } from "./names";

/**
 * Corporate · Annual report (D34): a brand-launch or keynote editorial. Transitional serif, ink
 * teal and copper, figures and rules. The line chart is a motif, never data. "KEYNOTE",
 * "FIG. 1" and "YEAR IN REVIEW" are fixed flavour copy awaiting product sign-off.
 */

const C = { cream: "#F1ECE2", teal: "#10282B", teal2: "#183A3E", copper: "#B5683A", copperInk: "#9A5228", sage: "#8FA59A", ink: "#10282B", soft: "#5D6B67", creamText: "#EDE6D8", copperLight: "#DB9668" };

/** Text colour pairs, for `collection-contrast.test.ts`. */
export const REPORT_GROUNDS = [
  { bg: C.cream, text: [C.ink, C.soft, C.copperInk] },
  { bg: C.teal, text: [C.creamText, C.sage, C.copperLight] },
  { bg: C.teal2, text: [C.creamText, C.sage, C.copperLight] },
] as const;

function Serif({ t, children, size, color = C.ink, italic = false, w, lines = 1, style }: { t: KeepsakeTarget; children: string; size: number; color?: string; italic?: boolean; w: number; lines?: number; style?: CSSProperties }) {
  return (
    <Tx t={t} face={italic ? "instrument-italic-400" : "instrument-400"} size={fitSize(children, size, w * lines, 0.46, 0.45)} color={color} align="left" lines={lines} lh={0.98} w={w} style={style}>
      {children}
    </Tx>
  );
}

function Label({ t, children, color = C.soft, size = 17, w, align = "left", style }: { t: KeepsakeTarget; children: ReactNode; color?: string; size?: number; w?: number; align?: "left" | "right"; style?: CSSProperties }) {
  return (
    <Tx t={t} face="body" weight={700} size={size} color={color} ls={3.5} align={align} w={w} style={style}>
      {children}
    </Tx>
  );
}

function parts(input: CollectionInput) {
  const { org, rest, year } = corpParts(input.event.name);
  const b = dateBits(input.event.date);
  return { org, rest, year, line2: [rest, year].filter(Boolean).join(" "), dots: b ? `${b.dd} · ${b.mm} · ${b.yyyy}` : null, dd: b?.dd ?? null, tag: input.event.hashtag ? `#${input.event.hashtag}`.toLocaleUpperCase("en") : null };
}

// ------------------------------------------------------------------------------- Report cover

function Cover({ input, target: t }: SingleProps) {
  const p = parts(input);
  const ph = windowIn(input, 790, 550);
  const big = p.year ?? p.dd;
  const svg = `<rect width="${W}" height="${H}" fill="${C.cream}"/><rect x="60" y="150" width="${W - 120}" height="1.5" fill="${C.ink}"/><rect x="60" y="${H - 120}" width="${W - 120}" height="1.5" fill="${C.ink}"/>` + chartMotif(60, 690, 440, 200);
  return (
    <Canvas input={input} target={t} bg={C.cream} svg={svg}>
      <Row x={60} y={96} w={W - 120} h={30}>
        <Label t={t} color={C.ink} w={560}>{p.org.toLocaleUpperCase("en")}</Label>
        <Label t={t} align="right" w={300}>{p.dots ?? ""}</Label>
      </Row>
      <At x={60} y={200} w={470} style={{ flexDirection: "column" }}>
        <Serif t={t} size={112} w={470}>{p.org}</Serif>
        {p.rest && <Serif t={t} size={112} italic color={C.copperInk} w={470} lines={2}>{p.rest}</Serif>}
        {input.message && <Tx t={t} face="body" weight={500} size={26} color={C.soft} align="left" lines={3} lh={1.35} w={420} style={{ marginTop: 30 }}>{quote(input.message)}</Tx>}
      </At>
      <Pic src={input.photo.src} {...ph} radius={0} />
      {big && (
        <At x={44} y={910} w={W - 100} h={330} style={{ flexDirection: "column" }}>
          <Tx t={t} face="instrument-400" size={330} color={C.ink} ls={-12} lh={1} align="left" w={W - 100}>{big}</Tx>
        </At>
      )}
      {p.tag && (
        <At x={60} y={H - 96} w={600} style={{ flexDirection: "column" }}>
          <Label t={t} w={600}>{p.tag}</Label>
        </At>
      )}
      <Lock x={W - 60 - lockW(22)} y={H - 98} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Keynote slide

function Keynote({ input, target: t }: SingleProps) {
  const p = parts(input);
  const sl = { x: 60, y: 430, w: W - 120, h: 540 };
  const ph = windowIn(input, W / 2, sl.y + sl.h / 2);
  const svg = `<rect width="${W}" height="${H}" fill="${C.teal}"/><rect x="${sl.x - 2}" y="${sl.y - 2}" width="${sl.w + 4}" height="${sl.h + 4}" rx="12" fill="${C.copper}"/><rect x="${sl.x}" y="${sl.y}" width="${sl.w}" height="${sl.h}" rx="10" fill="#0A1C1E"/><rect x="60" y="${sl.y + sl.h + 50}" width="120" height="4" fill="${C.copper}"/>`;
  const meta = joinMeta(dateLong(input.event.date), p.tag);
  return (
    <Canvas input={input} target={t} bg={C.teal} svg={svg}>
      <Row x={60} y={80} w={W - 120} h={30}>
        <Label t={t} color={C.sage}>KEYNOTE</Label>
        <Label t={t} color={C.sage} align="right" w={400}>{p.dots ?? ""}</Label>
      </Row>
      <At x={60} y={150} w={W - 120} style={{ flexDirection: "column" }}>
        <Serif t={t} size={104} color={C.creamText} w={W - 120}>{p.org}</Serif>
        {p.line2 && <Serif t={t} size={104} italic color={C.copperLight} w={W - 120}>{p.line2}</Serif>}
      </At>
      <Pic src={input.photo.src} {...ph} radius={ph.w >= sl.w ? 10 : 0} />
      <At x={60} y={sl.y + sl.h + 80} w={W - 120} style={{ flexDirection: "column" }}>
        {input.message && <Serif t={t} size={60} italic color={C.creamText} w={W - 120} lines={2}>{quote(input.message)}</Serif>}
        {meta && <Label t={t} color={C.sage} w={W - 120} style={{ marginTop: 22 }}>{meta}</Label>}
      </At>
      <Lock x={60} y={H - 70} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Figure page

function Figure({ input, target: t }: SingleProps) {
  const p = parts(input);
  const ph = windowIn(input, W / 2, 550);
  const base = 880;
  const svg =
    `<rect width="${W}" height="${H}" fill="${C.cream}"/><rect x="60" y="200" width="${W - 120}" height="1.5" fill="${C.ink}"/><rect x="60" y="${base}" width="${W - 120}" height="1" fill="${C.ink}" fill-opacity=".4"/>` +
    `<rect x="${W / 2 + 10}" y="${base + 50}" width="1" height="300" fill="${C.ink}" fill-opacity=".3"/>` +
    chartMotif(W / 2 + 50, base + 70, 410, 200, undefined, 8);
  const date = dateLong(input.event.date)?.replace(" · ", ", ") ?? null;
  return (
    <Canvas input={input} target={t} bg={C.cream} svg={svg}>
      <Row x={60} y={86} w={W - 120} h={100} align="flex-end">
        <Serif t={t} size={84} w={620}>{p.org}</Serif>
        <Label t={t} align="right" w={300}>{p.dots ?? ""}</Label>
      </Row>
      <Pic src={input.photo.src} {...ph} radius={0} />
      <Row x={60} y={base + 14} w={W - 120} h={30}>
        <Label t={t} color={C.copperInk}>FIG. 1</Label>
        <Label t={t} align="right" w={700}>{(p.line2 || input.event.name).toLocaleUpperCase("en")}</Label>
      </Row>
      <At x={60} y={base + 70} w={W / 2 - 100} style={{ flexDirection: "column" }}>
        {input.message && <Serif t={t} size={58} italic w={W / 2 - 100} lines={3}>{quote(input.message)}</Serif>}
        <Tx t={t} face="body" weight={500} size={22} color={C.soft} align="left" lines={3} lh={1.4} w={W / 2 - 100} style={{ marginTop: 20 }}>{date ? `${input.event.name}, ${date}.` : input.event.name}</Tx>
      </At>
      {p.tag && (
        <At x={60} y={H - 78} w={600} style={{ flexDirection: "column" }}>
          <Label t={t} w={600}>{p.tag}</Label>
        </At>
      )}
      <Lock x={W - 60 - lockW(22)} y={H - 80} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Pull quote

function PullQuote({ input, target: t }: SingleProps) {
  const p = parts(input);
  const ph = windowIn(input, 210, H - 300);
  const said = input.message ?? (p.line2 || input.event.name);
  const svg = `<rect width="${W}" height="${H}" fill="${C.teal2}"/><rect width="${W}" height="${H}" fill="url(#tg)"/><rect x="${ph.x - 12}" y="${ph.y - 12}" width="${ph.w + 24}" height="${ph.h + 24}" fill="none" stroke="${C.copper}" stroke-width="2"/>`;
  return (
    <Canvas input={input} target={t} bg={C.teal2} svg={svg} defs={`<linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10282B" stop-opacity="0"/><stop offset="1" stop-color="#081A1C" stop-opacity=".8"/></linearGradient>`}>
      <At x={40} y={70} w={400} h={420} style={{ flexDirection: "column" }}>
        <Tx t={t} face="instrument-400" size={520} color={C.copper} lh={1} align="left" w={400}>“</Tx>
      </At>
      <At x={60} y={430} w={W - 120} h={460} style={{ flexDirection: "column", justifyContent: "flex-end" }}>
        <Serif t={t} size={140} italic color={C.creamText} w={W - 120} lines={3}>{said}</Serif>
      </At>
      <Pic src={input.photo.src} {...ph} radius={0} />
      <At x={420} y={H - 380} w={W - 480} style={{ flexDirection: "column" }}>
        <Serif t={t} size={54} color={C.creamText} w={W - 480}>{p.org}</Serif>
        {p.line2 && <Serif t={t} size={44} italic color={C.copperLight} w={W - 480} style={{ marginTop: 4 }}>{p.line2}</Serif>}
        {joinMeta(p.dots, p.tag) && <Label t={t} color={C.sage} w={W - 480} style={{ marginTop: 20 }}>{joinMeta(p.dots, p.tag)}</Label>}
      </At>
      <Lock x={W - 60 - lockW(22)} y={70} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Year in review (five)

function Review({ input, target: t }: FullSetProps) {
  const p = parts(input);
  const slots = FULL_SET_SLOTS["corporate.review"].map(R);
  const m = 60;
  const svg = `<rect width="${FW}" height="${FH}" fill="${C.cream}"/><rect x="${m}" y="150" width="${FW - 2 * m}" height="1.5" fill="${C.ink}"/>` + chartMotif(FW - m - 340, 220, 340, 170, undefined, 11);
  return (
    <Canvas input={input} target={t} bg={C.cream} svg={svg}>
      <Row x={m} y={96} w={FW - 2 * m} h={30}>
        <Label t={t} color={C.ink} w={700}>{`${p.org.toLocaleUpperCase("en")} · YEAR IN REVIEW`}</Label>
        <Label t={t} align="right" w={340}>{p.dots ?? ""}</Label>
      </Row>
      <At x={m} y={196} w={700} style={{ flexDirection: "column" }}>
        <Serif t={t} size={104} w={700}>{p.org}</Serif>
        {p.line2 && <Serif t={t} size={92} italic color={C.copperInk} w={700}>{p.line2}</Serif>}
      </At>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} radius={0} />
      ))}
      {slots.map((c, i) => (
        <At key={`l${i}`} x={c.x} y={c.y + c.h + 10} w={200} style={{ flexDirection: "column" }}>
          <Label t={t} color={C.copperInk} w={200}>{`FIG. ${i + 1}`}</Label>
        </At>
      ))}
      {p.tag && (
        <At x={m} y={FH - 66} w={640} style={{ flexDirection: "column" }}>
          <Label t={t} w={640}>{p.tag}</Label>
        </At>
      )}
      <Lock x={FW - m - lockW(24)} y={FH - 70} height={24} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Board deck (five)

function BoardDeck({ input, target: t }: FullSetProps) {
  const p = parts(input);
  const slots = FULL_SET_SLOTS["corporate.boarddeck"].map(R);
  const m = 60;
  let svg = `<rect width="${FW}" height="${FH}" fill="${C.teal}"/>`;
  for (const c of slots) svg += `<rect x="${c.x - 2}" y="${c.y - 2}" width="${c.w + 4}" height="${c.h + 4}" rx="11" fill="${C.copper}" fill-opacity=".7"/>`;
  return (
    <Canvas input={input} target={t} bg={C.teal} svg={svg}>
      <Row x={m} y={70} w={FW - 2 * m} h={30}>
        <Label t={t} color={C.sage}>KEYNOTE</Label>
        <Label t={t} color={C.sage} align="right" w={400}>{p.dots ?? ""}</Label>
      </Row>
      <At x={m} y={124} w={FW - 2 * m} style={{ flexDirection: "column" }}>
        <Serif t={t} size={100} color={C.creamText} w={FW - 2 * m}>{p.org}</Serif>
        {p.line2 && <Serif t={t} size={100} italic color={C.copperLight} w={FW - 2 * m}>{p.line2}</Serif>}
      </At>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} radius={10} />
      ))}
      {slots.map((c, i) => (
        <At key={`l${i}`} x={c.x} y={c.y + c.h + 12} w={120} style={{ flexDirection: "column" }}>
          <Label t={t} color={C.sage} w={120}>{`0${i + 1}`}</Label>
        </At>
      ))}
      {p.tag && (
        <At x={m} y={FH - 66} w={640} style={{ flexDirection: "column" }}>
          <Label t={t} color={C.sage} w={640}>{p.tag}</Label>
        </At>
      )}
      <Lock x={FW - m - lockW(24)} y={FH - 70} height={24} tone="dark" />
    </Canvas>
  );
}

export const CORPORATE_REPORT_SINGLE = { "corporate.cover": Cover, "corporate.keynote": Keynote, "corporate.figure": Figure, "corporate.pullquote": PullQuote };
export const CORPORATE_REPORT_FULL_SET = { "corporate.review": Review, "corporate.boarddeck": BoardDeck };
