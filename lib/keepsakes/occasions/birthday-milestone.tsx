import { Fragment } from "react";
import { FULL_SET_SLOTS } from "../geometry";
import type { CollectionInput } from "./collection-kit";
import { At, Canvas, dateDots, dateLong, dateWords, fitSize, Foil, FH, FW, H, joinMeta, Lock, lockW, Pic, quote, R, S, Shade, Stack, tag, TAG, Tx, W, windowIn } from "./collection-kit";
import { GOLD_CSS, GOLD_DEEP_CSS, metalDefs } from "./birthday-deco";
import type { FullSetProps, SingleProps } from "./kit";
import { ageOf, honoreeOf, initialOf } from "./names";

/**
 * Birthday · Milestone editorial (D34): the age as a giant Didone numeral, black and gold, in
 * magazine layouts. The mark is the age, or the honoree's initial when the name has no number.
 * The prototype clipped a photo to the numeral's outline; a single photo stays whole here, so
 * the numeral stands beside it instead. "The 30 issue", "No. 30", "FEATURE", "CONTENTS" and
 * "A PHOTO ESSAY" are fixed flavour copy awaiting product sign-off (docs/progress.md).
 */

const C = { black: "#0E0D0C", ivory: "#F5F0E6", ink: "#141210", inkSoft: "#5A534A", goldSoft: "#D9C08A", paper: "#F7F1E6", rule: "#8C7440", page: "#F3EDE2" };

/** Text colour pairs, for `collection-contrast.test.ts`. */
export const MILESTONE_GROUNDS = [
  { bg: C.black, text: [C.paper, C.goldSoft, C.page, "#E9E1D2"] },
  { bg: C.ivory, text: [C.ink, C.inkSoft] },
] as const;

function bits(input: CollectionInput) {
  const who = honoreeOf(input.event.name);
  const age = ageOf(input.event.name);
  return { who, age, mark: age ?? initialOf(who ?? input.event.name) };
}

const SCRIMS = `<linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".8"/><stop offset=".3" stop-color="#000" stop-opacity="0"/></linearGradient><linearGradient id="bot" x1="0" y1="0" x2="0" y2="1"><stop offset=".48" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".9"/></linearGradient>`;

/** The mark in gold foil (Abril Fatface), sized to its box. */
function Mark({ t, mark, x, y, w, h, size, align = "center", kind = "gold" }: { t: SingleProps["target"]; mark: string; x: number; y: number; w: number; h: number; size: number; align?: "center" | "left" | "right"; kind?: "gold" | "deep" }) {
  const s = Math.min(size, Math.floor(w / (Array.from(mark).length * 0.68)));
  return (
    <Foil t={t} face="abril-400" size={s} kind={kind} depth={Math.max(3, Math.round(s * 0.012))} x={x} y={y} w={w} h={h} align={align} ls={-Math.round(s * 0.03)}>
      {mark}
    </Foil>
  );
}

// ------------------------------------------------------------------------------- Cover

function Cover({ input, target: t }: SingleProps) {
  const { who, age, mark } = bits(input);
  const ph = windowIn(input, W / 2, H / 2);
  const title = (who ?? input.event.name).toLocaleUpperCase("en");
  const short = dateLong(input.event.date)?.split(" · ")[1] ?? null;
  return (
    <Canvas input={input} target={t} bg={C.black}>
      <Pic src={input.photo.src} {...ph} radius={ph.w >= W ? 0 : undefined} />
      <S x={0} y={0} w={W} h={H} svg={`<rect width="${W}" height="${H}" fill="url(#top)"/><rect width="${W}" height="${H}" fill="url(#bot)"/><rect x="60" y="236" width="${W - 120}" height="1.5" fill="url(#g1)"/>`} defs={metalDefs("g1", "gold") + SCRIMS} />
      <At x={60} y={36} w={W - 120} style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <Tx t={t} face="abril-400" size={fitSize(title, 190, 740, 0.62, 0.36)} color={C.paper} align="left" lh={1} ls={-4} w={740}>{title}</Tx>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", marginTop: 34 }}>
          {short && <Tx t={t} face="body" weight={700} size={19} color={C.paper} ls={4} align="right">{short}</Tx>}
          {age && <Tx t={t} face="body" weight={700} size={19} color={C.goldSoft} ls={4} align="right" style={{ marginTop: 8 }}>{`NO. ${age}`}</Tx>}
        </div>
      </At>
      <At x={60} y={252} w={W - 120}>
        <Tx t={t} face="instrument-italic-400" size={34} color={C.paper} align="left">{who && age ? `The ${age} issue` : input.event.name}</Tx>
      </At>
      <At x={50} y={H - 400} w={560} h={320} style={{ flexDirection: "column", justifyContent: "flex-end" }}>
        {input.message && <Tx t={t} face="instrument-italic-400" size={58} color="#FFFFFF" align="left" lines={3} lh={1.08} w={540}>{quote(input.message)}</Tx>}
        {tag(input) && <Tx t={t} face="body" weight={600} size={20} color={C.goldSoft} ls={2} align="left" style={{ marginTop: 10 }}>{tag(input)}</Tx>}
      </At>
      <Mark t={t} mark={mark} x={560} y={H - 470} w={480} h={420} size={420} align="right" />
      <Lock x={60} y={H - 56} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Numeral

function Numeral({ input, target: t }: SingleProps) {
  const { who, mark } = bits(input);
  const probe = windowIn(input, 0, 0);
  const portrait = probe.w < 700;
  const ph = portrait ? windowIn(input, W - 70 - probe.w / 2, 650) : windowIn(input, W / 2, 770);
  const meta = joinMeta(dateLong(input.event.date), TAG(input));
  const name = who ?? input.event.name;
  return (
    <Canvas input={input} target={t} bg={C.black} svg={`<rect width="${W}" height="${H}" fill="url(#vg)"/>`} defs={`<radialGradient id="vg" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="#22201C"/><stop offset="1" stop-color="#0B0A09"/></radialGradient>`}>
      <Stack x={60} y={50} w={W - 120}>
        <Tx t={t} face="pinyon-400" size={fitSize(name, 124, W - 160, 0.4)} color={C.goldSoft} grad={GOLD_CSS} lh={1.25} style={{ paddingLeft: 20, paddingRight: 20 }}>{name}</Tx>
      </Stack>
      {portrait ? <Mark t={t} mark={mark} x={30} y={300} w={600} h={700} size={560} align="left" /> : <Mark t={t} mark={mark} x={60} y={210} w={W - 120} h={250} size={260} />}
      <Shade x={ph.x} y={ph.y} w={ph.w} h={ph.h} rx={0} alpha={0.5} />
      <Pic src={input.photo.src} {...ph} />
      <S x={ph.x - 14} y={ph.y - 14} w={ph.w + 28} h={ph.h + 28} svg={`<rect x="1" y="1" width="${ph.w + 26}" height="${ph.h + 26}" fill="none" stroke="url(#g1)" stroke-width="2"/>`} defs={metalDefs("g1", "gold")} />
      <Stack x={60} y={1100} w={W - 120} gap={12}>
        {input.message && <Tx t={t} face="instrument-italic-400" size={46} color={C.page} lines={2} lh={1.1} w={W - 160}>{quote(input.message)}</Tx>}
        {meta && <Tx t={t} face="body" weight={700} size={20} color={C.goldSoft} ls={5}>{meta}</Tx>}
      </Stack>
      <Lock x={(W - lockW(22)) / 2} y={H - 56} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Feature

function Feature({ input, target: t }: SingleProps) {
  const { mark } = bits(input);
  const ph = windowIn(input, 685, 460);
  const words = dateWords(input.event.date);
  return (
    <Canvas input={input} target={t} bg={C.ivory} svg={`<rect x="60" y="90" width="2" height="740" fill="${C.ink}"/><rect x="60" y="${H - 100}" width="${W - 120}" height="1.5" fill="${C.ink}"/>`}>
      <Shade x={ph.x} y={ph.y} w={ph.w} h={ph.h} rx={0} color="#3a2a10" alpha={0.16} spread={12} dy={8} />
      <Pic src={input.photo.src} {...ph} radius={0} />
      <At x={84} y={90} w={250} style={{ flexDirection: "column" }}>
        <Tx t={t} face="body" weight={800} size={18} color={C.ink} ls={5} align="left">FEATURE</Tx>
        <Tx t={t} face="instrument-400" size={56} color={C.ink} align="left" lines={4} lh={1.02} w={250} style={{ marginTop: 26 }}>{input.event.name}</Tx>
        {words && <Tx t={t} face="instrument-italic-400" size={30} color={C.inkSoft} align="left" lines={4} lh={1.2} w={250} style={{ marginTop: 22 }}>{words}</Tx>}
      </At>
      <At x={30} y={860} w={W - 60} h={400} style={{ alignItems: "flex-end" }}>
        <Tx t={t} face="abril-400" size={Math.min(400, Math.floor(560 / (Array.from(mark).length * 0.68)))} color={C.ink} lh={1} ls={-14} w={600}>{mark}</Tx>
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 50, marginBottom: 60, maxWidth: 420 }}>
          {input.message && <Tx t={t} face="pinyon-400" size={72} color={C.ink} grad={GOLD_DEEP_CSS} align="left" lines={2} lh={1.3} w={420} style={{ paddingRight: 20 }}>{input.message}</Tx>}
          {tag(input) && <Tx t={t} face="body" weight={700} size={19} color={C.inkSoft} ls={3} align="left" w={420} style={{ marginTop: 8 }}>{tag(input)}</Tx>}
        </div>
      </At>
      {dateDots(input.event.date) && (
        <At x={60} y={H - 76} w={500}>
          <Tx t={t} face="body" weight={700} size={17} color={C.inkSoft} ls={4} align="left">{dateDots(input.event.date)}</Tx>
        </At>
      )}
      <Lock x={W - 60 - lockW(22)} y={H - 78} />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Contents

function Contents({ input, target: t }: SingleProps) {
  const { who, mark } = bits(input);
  const ph = windowIn(input, W / 2, 390);
  const date = dateLong(input.event.date)?.replace(" · ", ", ") ?? null;
  const all: [string, string | null][] = [["Honouree", who ?? input.event.name], ["Date", date], ["Hashtag", tag(input)], ["Note", input.message ? quote(input.message) : null]];
  const rows = all.filter((r): r is [string, string] => !!r[1]);
  return (
    <Canvas input={input} target={t} bg={C.black}>
      <Pic src={input.photo.src} {...ph} />
      <At x={70} y={740} w={400} style={{ flexDirection: "column" }}>
        <Tx t={t} face="body" weight={700} size={18} color={C.goldSoft} ls={6} align="left">CONTENTS</Tx>
      </At>
      <Mark t={t} mark={mark} x={50} y={790} w={410} h={380} size={330} align="left" />
      <At x={480} y={780} w={W - 550} style={{ flexDirection: "column" }}>
        {rows.map(([k, v], i) => (
          <div key={k} style={{ display: "flex", flexDirection: "column", borderTop: `1.5px solid ${C.rule}`, paddingTop: 14, paddingBottom: 16 }}>
            <Tx t={t} face="body" weight={700} size={15} color={C.goldSoft} ls={4} align="left">{`${String(i + 1).padStart(2, "0")}   ${k.toLocaleUpperCase("en")}`}</Tx>
            <Tx t={t} face="instrument-400" size={36} color={C.page} align="left" w={W - 550} style={{ marginTop: 4 }}>{v}</Tx>
          </div>
        ))}
      </At>
      <Lock x={70} y={H - 62} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Black grid (five)

function BlackGrid({ input, target: t }: FullSetProps) {
  const { who, mark } = bits(input);
  const slots = FULL_SET_SLOTS["birthday.blackgrid"].map(R);
  const name = who ?? input.event.name;
  return (
    <Canvas input={input} target={t} bg={C.black} svg={`<rect x="70" y="352" width="${FW - 140}" height="1.5" fill="url(#g1)"/>`} defs={metalDefs("g1", "gold")}>
      <At x={70} y={40} w={680} h={300} style={{ flexDirection: "column", justifyContent: "flex-end" }}>
        <Tx t={t} face="pinyon-400" size={fitSize(name, 120, 660, 0.4)} color={C.goldSoft} grad={GOLD_CSS} align="left" lh={1.3} w={680} style={{ paddingRight: 20 }}>{name}</Tx>
        {dateLong(input.event.date) && <Tx t={t} face="body" weight={700} size={20} color="#E9E1D2" ls={5} align="left" style={{ marginTop: 6, marginBottom: 20 }}>{dateLong(input.event.date)}</Tx>}
      </At>
      <Mark t={t} mark={mark} x={760} y={30} w={FW - 830} h={320} size={300} align="right" />
      {slots.map((c, i) => (
        <Fragment key={i}>
          <Pic src={input.photos[i].src} {...c} />
          <At x={c.x} y={c.y - 30} w={80} style={{ flexDirection: "column" }}>
            <Tx t={t} face="body" weight={700} size={16} color={C.goldSoft} ls={4} align="left" w={80}>{`0${i + 1}`}</Tx>
          </At>
        </Fragment>
      ))}
      {tag(input) && (
        <At x={FW / 2} y={FH - 64} w={FW / 2 - 70} style={{ justifyContent: "flex-end" }}>
          <Tx t={t} face="body" weight={600} size={20} color={C.goldSoft} ls={2} align="right" w={FW / 2 - 70}>{tag(input)}</Tx>
        </At>
      )}
      <Lock x={70} y={FH - 62} height={24} tone="dark" />
    </Canvas>
  );
}

// ------------------------------------------------------------------------------- Photo essay (five)

function Essay({ input, target: t }: FullSetProps) {
  const { mark } = bits(input);
  const slots = FULL_SET_SLOTS["birthday.essay"].map(R);
  const words = dateWords(input.event.date);
  const ms = Math.min(460, Math.floor(560 / (Array.from(mark).length * 0.68)));
  const foot = joinMeta(dateDots(input.event.date), tag(input));
  return (
    <Canvas input={input} target={t} bg={C.ivory} svg={`<rect x="70" y="520" width="${FW - 140}" height="2" fill="${C.ink}"/><rect x="70" y="${FH - 100}" width="${FW - 140}" height="1.2" fill="${C.ink}"/>`}>
      <At x={40} y={20} w={FW - 80} h={490} style={{ alignItems: "flex-end" }}>
        <Tx t={t} face="abril-400" size={ms} color={C.ink} lh={1} ls={-14} w={600}>{mark}</Tx>
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 50, marginBottom: 46, maxWidth: 500 }}>
          <Tx t={t} face="body" weight={800} size={18} color={C.ink} ls={6} align="left">A PHOTO ESSAY</Tx>
          <Tx t={t} face="instrument-400" size={fitSize(input.event.name, 70, 1000, 0.45)} color={C.ink} align="left" lines={2} lh={1} w={500} style={{ marginTop: 10 }}>{input.event.name}</Tx>
          {words && <Tx t={t} face="instrument-italic-400" size={30} color={C.inkSoft} align="left" lines={2} w={500} style={{ marginTop: 12 }}>{words}</Tx>}
        </div>
      </At>
      {slots.map((c, i) => (
        <Pic key={i} src={input.photos[i].src} {...c} radius={0} />
      ))}
      {foot && (
        <At x={70} y={FH - 76} w={760}>
          <Tx t={t} face="body" weight={700} size={18} color={C.inkSoft} ls={3} align="left" w={760}>{foot}</Tx>
        </At>
      )}
      <Lock x={FW - 70 - lockW(24)} y={FH - 78} height={24} />
    </Canvas>
  );
}

export const BIRTHDAY_MILESTONE_SINGLE = { "birthday.cover": Cover, "birthday.numeral": Numeral, "birthday.feature": Feature, "birthday.contents": Contents };
export const BIRTHDAY_MILESTONE_FULL_SET = { "birthday.blackgrid": BlackGrid, "birthday.essay": Essay };

