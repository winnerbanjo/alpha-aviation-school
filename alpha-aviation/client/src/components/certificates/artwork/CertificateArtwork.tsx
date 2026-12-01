import { forwardRef } from "react";
import { CERT_FONT } from "@/lib/certificates/fonts";
import { CANVAS, CENTER_X, QR_BOX, type CertificateLayout } from "@/lib/certificates/layout";
import type { CertificateAssets, CertificateWatermark } from "@/lib/certificates/preview";
import { rosettePath, securityWavesPath } from "@/lib/certificates/patterns";
import { buildQrGeometry, placeQr } from "@/lib/certificates/qr";
import { signatureFor } from "@/lib/certificates/signatures";
import { CERTIFICATE_TEMPLATE as TPL, CERT_COLORS as C } from "@/lib/certificates/template";
import type { CertificateArtworkData } from "@/lib/certificates/types";
import { formatVerificationCode } from "@/lib/certificates/validation";
import {
  BrandSymbol,
  CornerFlourishes,
  Crest,
  GoldSeal,
  GuillocheBorder,
  Rule,
} from "./ornaments";

interface CertificateArtworkProps {
  data: CertificateArtworkData;
  layout: CertificateLayout;
  assets: CertificateAssets;
  /** Inlined @font-face rules, only for standalone (exported) SVG. */
  fontCss?: string;
  watermark?: CertificateWatermark;
  /** Unique per instance so gradient ids never collide when several render on one page. */
  idPrefix: string;
  className?: string;
}

const { width: W, height: H } = CANVAS;

const WATERMARK_TEXT: Record<Exclude<CertificateWatermark, null>, string> = {
  specimen: "SPECIMEN",
  revoked: "REVOKED",
  superseded: "SUPERSEDED",
};

/** Frame insets: navy edge, engraved border band, then a fine inner keyline. */
const FRAME = { edge: 20, outer: 32, inner: 72, keyline: 82 };

/** Signature row: rule baseline and the two signature centres, symmetric about the seal. */
const SIG = { ruleY: 902, offset: 310 };

/** Certificate ID and completion date, stacked left of the signature row. */
const META = { x: 128, labelY: 870, valueY: 894, step: 52 };

/** Centred text with tracking is nudged by half a space: browsers add tracking after the last glyph too. */
const tracked = (size: number, em: number) => CENTER_X + (size * em) / 2;

function QrMark({ url, code }: { url?: string | null; code?: string | null }) {
  const { x, y, size } = QR_BOX;
  const card = (
    <rect x={x} y={y} width={size} height={size} rx={6} fill="#FFFFFF" stroke={C.gold} strokeOpacity={0.7} strokeWidth={1.2} />
  );
  const caption = (
    <text x={x + size / 2 + 1} y={y + size + 22} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={700} fontSize={11} letterSpacing={2.2} fill={C.navy}>
      SCAN TO VERIFY
    </text>
  );
  if (!url) {
    return (
      <g>
        {card}
        <rect x={x + 12} y={y + 12} width={size - 24} height={size - 24} fill="none" stroke={C.line} strokeWidth={1.5} strokeDasharray="5 5" />
        <text x={x + size / 2} y={y + size / 2 + 4} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={600} fontSize={11} fill={C.muted}>
          Generated on issue
        </text>
        {caption}
      </g>
    );
  }
  const qr = buildQrGeometry(url);
  const at = placeQr(qr.size);
  return (
    <g>
      {card}
      <path d={qr.path} transform={`translate(${at.x} ${at.y}) scale(${at.unit})`} fill={C.night} shapeRendering="crispEdges" />
      {caption}
      {code && (
        <text x={x + size / 2} y={y + size + 39} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={600} fontSize={10.5} letterSpacing={1.2} fill={C.muted}>
          {formatVerificationCode(code)}
        </text>
      )}
    </g>
  );
}

/** Box a traced signature is fitted into; its foot overlaps the rule slightly, like real ink. */
const SIGNATURE_BOX = { width: 240, height: 74, bottom: SIG.ruleY + 5 };

function Signature({ cx, sig }: { cx: number; sig: CertificateLayout["signatures"][number] }) {
  const art = signatureFor(sig.name);
  let ink = null;
  if (art) {
    const [, , vbW, vbH] = art.viewBox.split(" ").map(Number);
    const scale = Math.min(SIGNATURE_BOX.width / vbW, SIGNATURE_BOX.height / vbH);
    const w = vbW * scale;
    const h = vbH * scale;
    ink = (
      <svg x={cx - w / 2} y={SIGNATURE_BOX.bottom - h} width={w} height={h} viewBox={art.viewBox} overflow="visible">
        <path d={art.d} fill={C.night} fillRule="evenodd" />
      </svg>
    );
  }
  const y = SIG.ruleY;
  return (
    <g>
      {ink ?? (
        <text x={cx} y={y - 14} textAnchor="middle" fontFamily={CERT_FONT.script} fontWeight={400} fontSize={sig.scriptSize} fill={C.night}>
          {sig.script}
        </text>
      )}
      <Rule x1={cx - 130} y1={y} x2={cx + 130} y2={y} thickness={1.2} fill={C.gold} />
      <text x={cx} y={y + 32} textAnchor="middle" fontFamily={CERT_FONT.serif} fontWeight={600} fontSize={sig.nameSize} fill={C.navy}>
        {sig.name}
      </text>
      {sig.title && (
        <text x={cx} y={y + 54} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={600} fontSize={12} letterSpacing={0.4} fill={C.ink}>
          {sig.title}
        </text>
      )}
      {sig.organisation && (
        <text x={cx} y={y + 72} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={500} fontSize={11.5} fill={C.muted}>
          {sig.organisation}
        </text>
      )}
    </g>
  );
}

/** One accreditation mark, fitted into its slot (logo when supplied, initials otherwise), with its body's name beneath. */
function AccreditationMark({
  mark,
  logo,
  caption,
  x,
  y,
  w,
  h,
}: {
  mark: string;
  logo?: string;
  caption: readonly string[];
  x: number;
  y: number;
  w: number;
  h: number;
}) {
  return (
    <g>
      {logo ? (
        <image href={logo} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid meet" />
      ) : (
        <text x={x + w / 2} y={y + h / 2 + 7} textAnchor="middle" fontFamily={CERT_FONT.display} fontWeight={700} fontSize={20} letterSpacing={2} fill={C.navy}>
          {mark}
        </text>
      )}
      <text textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={500} fontSize={9.5} letterSpacing={0.2} fill={C.muted}>
        {caption.map((line, i) => (
          <tspan key={line} x={x + w / 2} y={y + h + 15 + i * 12}>
            {line}
          </tspan>
        ))}
      </text>
    </g>
  );
}

/**
 * The certificate, drawn on an A4-landscape canvas. Pure function of its props:
 * the same component renders the live preview and the exported files.
 */
export const CertificateArtwork = forwardRef<SVGSVGElement, CertificateArtworkProps>(function CertificateArtwork(
  { data, layout, assets, fontCss, watermark = null, idPrefix, className },
  ref,
) {
  const id = (name: string) => `${idPrefix}-${name}`;
  const ids = {
    gold: id("gold"),
    goldFade: id("gold-fade"),
    goldDeep: id("gold-deep"),
    navy: id("navy"),
    paper: id("paper"),
  };
  const ACC = TPL.accreditations;
  const slot = { w: 150, h: 46, gap: 36 };
  const accStart = CENTER_X - (ACC.items.length * slot.w + (ACC.items.length - 1) * slot.gap) / 2;
  const K = FRAME.keyline;
  const meta = [
    { label: "Certificate ID", value: layout.meta.serial, pending: !data.serial },
    { label: "Date of Completion", value: layout.meta.date, pending: false },
  ];

  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      className={className}
      role="img"
      aria-label={`${layout.title.text} ${layout.subtitle.toLowerCase()} awarded to ${data.fullName}`}
      textRendering="geometricPrecision"
    >
      <defs>
        {fontCss && <style dangerouslySetInnerHTML={{ __html: fontCss }} />}
        <linearGradient id={ids.gold} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E9D4A0" />
          <stop offset="0.45" stopColor={C.gold} />
          <stop offset="0.75" stopColor="#C9A55C" />
          <stop offset="1" stopColor={C.goldDeep} />
        </linearGradient>
        <linearGradient id={ids.goldFade} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={C.gold} stopOpacity="0" />
          <stop offset="0.25" stopColor={C.gold} />
          <stop offset="0.75" stopColor={C.gold} />
          <stop offset="1" stopColor={C.gold} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={ids.goldDeep} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#D9BC78" />
          <stop offset="0.6" stopColor={C.gold} />
          <stop offset="1" stopColor={C.goldDeep} />
        </radialGradient>
        <radialGradient id={ids.navy} cx="0.4" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#1A3A78" />
          <stop offset="1" stopColor={C.night} />
        </radialGradient>
        <radialGradient id={ids.paper} cx="0.5" cy="0.45" r="0.8">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.65" stopColor="#FBF8F1" />
          <stop offset="1" stopColor="#F1EADA" />
        </radialGradient>
      </defs>

      {/* Paper and security background */}
      <rect width={W} height={H} fill={C.night} />
      <rect x={FRAME.edge} y={FRAME.edge} width={W - FRAME.edge * 2} height={H - FRAME.edge * 2} fill={`url(#${ids.paper})`} />
      <path d={securityWavesPath(K, K, W - K * 2, H - K * 2)} fill="none" stroke={C.blue} strokeOpacity={0.05} strokeWidth={0.7} />
      <path d={rosettePath()} transform={`translate(${CENTER_X} 640)`} fill="none" stroke={C.blue} strokeOpacity={0.075} strokeWidth={0.8} />
      <BrandSymbol href={assets.symbolBlue} x={CENTER_X - 210} y={640 - 210 * BrandSymbol.aspect} width={420} opacity={0.04} />

      {/* Engraved border */}
      <GuillocheBorder width={W} height={H} outer={FRAME.outer} inner={FRAME.inner} ids={{ gold: ids.gold }} />
      <rect x={K} y={K} width={W - K * 2} height={H - K * 2} fill="none" stroke={C.gold} strokeOpacity={0.55} strokeWidth={0.8} />
      <CornerFlourishes width={W} height={H} inset={K} />

      {/* Header */}
      <Crest cx={CENTER_X} cy={150} r={46} symbolHref={assets.symbolWhite} ids={{ navy: ids.navy, gold: ids.gold }} />
      <text x={tracked(28, 0.14)} y={254} textAnchor="middle" fontFamily={CERT_FONT.display} fontWeight={700} fontSize={28} letterSpacing={28 * 0.14} fill={C.navy}>
        {TPL.institution.name.toUpperCase()}
      </text>
      <text x={tracked(11.5, 0.32)} y={282} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={600} fontSize={11.5} letterSpacing={11.5 * 0.32} fill={C.goldDeep}>
        {TPL.institution.memberLine.toUpperCase()}
      </text>

      {/* Title */}
      <text x={tracked(layout.title.size, 0.16)} y={386} textAnchor="middle" fontFamily={CERT_FONT.display} fontWeight={600} fontSize={layout.title.size} letterSpacing={layout.title.size * 0.16} fill={C.navy}>
        {layout.title.text}
      </text>
      <text x={tracked(22, 0.45)} y={434} textAnchor="middle" fontFamily={CERT_FONT.display} fontWeight={600} fontSize={22} letterSpacing={22 * 0.45} fill={C.gold}>
        {layout.subtitle}
      </text>
      <Rule x1={CENTER_X - layout.subtitleHalfWidth - 110} y1={426} x2={CENTER_X - layout.subtitleHalfWidth - 24} y2={426} thickness={1.2} fill={C.gold} />
      <Rule x1={CENTER_X + layout.subtitleHalfWidth + 24} y1={426} x2={CENTER_X + layout.subtitleHalfWidth + 110} y2={426} thickness={1.2} fill={C.gold} />
      <text x={tracked(12.5, 0.36)} y={502} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={600} fontSize={12.5} letterSpacing={12.5 * 0.36} fill={C.muted}>
        THIS IS TO CERTIFY THAT
      </text>

      {/* Recipient */}
      {layout.name.lines.map((line) => (
        <text
          key={line.y}
          x={CENTER_X}
          y={line.y}
          textAnchor="middle"
          fontFamily={CERT_FONT.name}
          fontWeight={700}
          fontSize={layout.name.size}
          letterSpacing={line.compressTo ? 0 : layout.name.size * 0.02}
          fill={C.navy}
          {...(line.compressTo ? { textLength: line.compressTo, lengthAdjust: "spacingAndGlyphs" } : {})}
        >
          {line.text}
        </text>
      ))}
      <Rule x1={CENTER_X - layout.rule.halfWidth} y1={layout.rule.y} x2={CENTER_X + layout.rule.halfWidth} y2={layout.rule.y} thickness={1.4} fill={`url(#${ids.goldFade})`} />

      {/* Award statement */}
      <text x={CENTER_X} y={layout.lead.y} textAnchor="middle" fontFamily={CERT_FONT.serif} fontWeight={400} fontSize={layout.lead.size} fill={C.ink}>
        {layout.lead.text}
      </text>
      {layout.programmes.lines.map((line) => (
        <text key={line.y} x={CENTER_X} y={line.y} textAnchor="middle" fontFamily={CERT_FONT.serif} fontWeight={600} fontSize={layout.programmes.size} fill={C.navy}>
          {line.text}
        </text>
      ))}
      {layout.body.lines.map((line) => (
        <text key={line.y} x={CENTER_X} y={line.y} textAnchor="middle" fontFamily={CERT_FONT.serif} fontStyle="italic" fontWeight={400} fontSize={layout.body.size} fill={C.muted}>
          {line.text}
        </text>
      ))}

      {/* Footer row — registry details, signatures and seal, verification */}
      {meta.map((m, i) => (
        <g key={m.label}>
          <text x={META.x} y={META.labelY + i * META.step} fontFamily={CERT_FONT.sans} fontWeight={600} fontSize={10.5} letterSpacing={1.6} fill={C.muted}>
            {m.label.toUpperCase()}
          </text>
          <text
            x={META.x}
            y={META.valueY + i * META.step}
            fontFamily={CERT_FONT.sans}
            fontWeight={600}
            fontSize={layout.meta.valueSize}
            fill={m.pending ? C.muted : C.navy}
            fontStyle={m.pending ? "italic" : "normal"}
          >
            {m.value}
          </text>
        </g>
      ))}
      {layout.signatures[0] && <Signature cx={CENTER_X - SIG.offset} sig={layout.signatures[0]} />}
      {layout.signatures[1] && <Signature cx={CENTER_X + SIG.offset} sig={layout.signatures[1]} />}
      <GoldSeal cx={CENTER_X} cy={892} r={60} symbolHref={assets.symbolWhite} ids={{ gold: ids.gold, goldDeep: ids.goldDeep }} />
      <QrMark url={data.verifyUrl} code={data.verificationCode} />

      {/* Accreditations */}
      <Rule x1={META.x} y1={1022} x2={W - META.x} y2={1022} thickness={0.8} fill={`url(#${ids.goldFade})`} />
      <text x={tracked(10, 0.3)} y={1042} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={600} fontSize={10} letterSpacing={3} fill={C.muted}>
        {ACC.heading.toUpperCase()}
      </text>
      {ACC.items.map((item, i) => (
        <AccreditationMark
          key={item.mark}
          mark={item.mark}
          logo={assets.accreditationLogos?.[item.mark]}
          caption={item.caption}
          x={accStart + i * (slot.w + slot.gap)}
          y={1052}
          w={slot.w}
          h={slot.h}
        />
      ))}
      <text x={CENTER_X} y={1146} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={500} fontSize={10.5} letterSpacing={0.8} fill={C.muted}>
        {TPL.institution.website}
        <tspan fill={C.gold}>{"   \u00B7   "}</tspan>
        EU Participant Register PIC {TPL.institution.euPic}
      </text>

      {watermark && (
        <text
          x={CENTER_X}
          y={700}
          textAnchor="middle"
          transform={`rotate(-22 ${CENTER_X} 700)`}
          fontFamily={CERT_FONT.display}
          fontWeight={700}
          fontSize={watermark === "superseded" ? 150 : 190}
          letterSpacing={16}
          fill={watermark === "specimen" ? C.blue : C.revoked}
          fillOpacity={watermark === "specimen" ? 0.06 : 0.16}
          stroke={watermark === "specimen" ? "none" : C.revoked}
          strokeOpacity={0.35}
          strokeWidth={2}
        >
          {WATERMARK_TEXT[watermark]}
        </text>
      )}
    </svg>
  );
});
