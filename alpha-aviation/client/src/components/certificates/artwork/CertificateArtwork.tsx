import { forwardRef } from "react";
import { CERT_FONT } from "@/lib/certificates/fonts";
import { CANVAS, CENTER_X, QR_BOX, type CertificateLayout } from "@/lib/certificates/layout";
import type { CertificateAssets, CertificateWatermark } from "@/lib/certificates/preview";
import { buildQrGeometry } from "@/lib/certificates/qr";
import { signatureFor } from "@/lib/certificates/signatures";
import { CERTIFICATE_TEMPLATE as TPL, CERT_COLORS as C } from "@/lib/certificates/template";
import type { CertificateArtworkData } from "@/lib/certificates/types";
import { formatVerificationCode } from "@/lib/certificates/validation";
import { BrandSymbol, Crest, GoldSeal, Rule } from "./ornaments";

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

/** Frame insets: navy edge, then a double gold keyline. */
const FRAME = { edge: 20, outer: 36, inner: 44 };

/** Signature row: rule baseline and the two signature centres, symmetric about the seal. */
const SIG = { ruleY: 962, offset: 340 };

/** Centred text with tracking is nudged by half a space: browsers add tracking after the last glyph too. */
const tracked = (size: number, em: number) => CENTER_X + (size * em) / 2;

function QrMark({ url, code, symbolHref, ids }: { url?: string | null; code?: string | null; symbolHref: string; ids: { clip: string } }) {
  const { x, y, size } = QR_BOX;
  if (!url) {
    return (
      <g>
        <rect x={x} y={y} width={size} height={size} rx={10} fill="#FFFFFF" stroke={C.line} strokeWidth={2} strokeDasharray="6 6" />
        <g opacity={0.35} fill={C.navy}>
          {[0, 1, 2].map((i) => {
            const fx = i === 1 ? x + size - 46 : x + 14;
            const fy = i === 2 ? y + size - 46 : y + 14;
            return (
              <g key={i}>
                <rect x={fx} y={fy} width={32} height={32} rx={7} fill="none" stroke={C.navy} strokeWidth={5} />
                <rect x={fx + 10} y={fy + 10} width={12} height={12} rx={3} />
              </g>
            );
          })}
        </g>
        <text x={x + size / 2} y={y + size / 2 + 26} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={600} fontSize={11} fill={C.muted}>
          Generated on issue
        </text>
        <text x={x + size / 2} y={y + size + 21} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={800} fontSize={12} letterSpacing={2} fill={C.navy}>
          SCAN TO VERIFY
        </text>
      </g>
    );
  }

  const qr = buildQrGeometry(url);
  const quiet = 2;
  const unit = size / (qr.size + quiet * 2);
  const ox = x + quiet * unit;
  const oy = y + quiet * unit;
  return (
    <g>
      <rect x={x} y={y} width={size} height={size} rx={8} fill="#FFFFFF" stroke={C.line} strokeWidth={1.5} />
      <path d={qr.modulesPath} transform={`translate(${ox} ${oy}) scale(${unit})`} fill={C.navy} />
      {qr.finders.map(([fc, fr], i) => (
        <g key={i} transform={`translate(${ox + fc * unit} ${oy + fr * unit})`}>
          <rect x={unit * 0.5} y={unit * 0.5} width={unit * 6} height={unit * 6} rx={unit * 1.6} fill="none" stroke={C.navy} strokeWidth={unit} />
          <rect x={unit * 2} y={unit * 2} width={unit * 3} height={unit * 3} rx={unit * 0.8} fill={C.blue} />
        </g>
      ))}
      {qr.logo && (
        <g>
          <rect
            x={ox + qr.logo.x * unit + unit * 0.35}
            y={oy + qr.logo.y * unit + unit * 0.35}
            width={qr.logo.size * unit - unit * 0.7}
            height={qr.logo.size * unit - unit * 0.7}
            rx={unit * 1.4}
            fill="#FFFFFF"
          />
          <clipPath id={ids.clip}>
            <rect x={ox + qr.logo.x * unit} y={oy + qr.logo.y * unit} width={qr.logo.size * unit} height={qr.logo.size * unit} />
          </clipPath>
          <g clipPath={`url(#${ids.clip})`}>
            <BrandSymbol
              href={symbolHref}
              x={ox + qr.logo.x * unit + unit * 1.1}
              y={oy + (qr.logo.y + qr.logo.size / 2) * unit - ((qr.logo.size - 2.2) * unit * BrandSymbol.aspect) / 2}
              width={(qr.logo.size - 2.2) * unit}
            />
          </g>
        </g>
      )}
      <text x={x + size / 2} y={y + size + 21} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={800} fontSize={12} letterSpacing={2} fill={C.navy}>
        SCAN TO VERIFY
      </text>
      {code && (
        <text x={x + size / 2} y={y + size + 37} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={600} fontSize={11} letterSpacing={1} fill={C.muted}>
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

/** One accreditation mark, fitted into its slot (logo when supplied, initials otherwise). */
function AccreditationMark({ mark, logo, x, y, w, h }: { mark: string; logo?: string; x: number; y: number; w: number; h: number }) {
  return logo ? (
    <image href={logo} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid meet" />
  ) : (
    <text x={x + w / 2} y={y + h / 2 + 7} textAnchor="middle" fontFamily={CERT_FONT.display} fontWeight={700} fontSize={20} letterSpacing={2} fill={C.navy}>
      {mark}
    </text>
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
  const slot = { w: 118, h: 46, gap: 44 };
  const accStart = CENTER_X - (ACC.items.length * slot.w + (ACC.items.length - 1) * slot.gap) / 2;
  const meta = [
    ["Certificate ID", layout.meta.serial],
    ["Date of Completion", layout.meta.date],
    ["Mode of Training", layout.meta.mode],
  ] as const;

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
        <radialGradient id={ids.paper} cx="0.5" cy="0.42" r="0.8">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#F6F2E8" />
        </radialGradient>
      </defs>

      {/* Frame: slim navy edge, ivory paper, double gold keyline */}
      <rect width={W} height={H} fill={C.night} />
      <rect x={FRAME.edge} y={FRAME.edge} width={W - FRAME.edge * 2} height={H - FRAME.edge * 2} fill={`url(#${ids.paper})`} />
      <rect x={FRAME.outer} y={FRAME.outer} width={W - FRAME.outer * 2} height={H - FRAME.outer * 2} fill="none" stroke={`url(#${ids.gold})`} strokeWidth={2} />
      <rect x={FRAME.inner} y={FRAME.inner} width={W - FRAME.inner * 2} height={H - FRAME.inner * 2} fill="none" stroke={C.gold} strokeOpacity={0.5} strokeWidth={0.8} />
      {[
        [FRAME.outer, FRAME.outer],
        [W - FRAME.outer, FRAME.outer],
        [FRAME.outer, H - FRAME.outer],
        [W - FRAME.outer, H - FRAME.outer],
      ].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x - 6} y={y - 6} width={12} height={12} transform={`rotate(45 ${x} ${y})`} fill={C.gold} />
      ))}

      {/* Faint brand mark behind the award text */}
      <BrandSymbol href={assets.symbolBlue} x={CENTER_X - 290} y={690 - 290 * BrandSymbol.aspect} width={580} opacity={0.035} />

      {/* Header */}
      <Crest cx={CENTER_X} cy={142} r={54} symbolHref={assets.symbolWhite} ids={{ navy: ids.navy, gold: ids.gold }} />
      <text x={tracked(30, 0.14)} y={262} textAnchor="middle" fontFamily={CERT_FONT.display} fontWeight={700} fontSize={30} letterSpacing={30 * 0.14} fill={C.navy}>
        {TPL.institution.name.toUpperCase()}
      </text>
      <text x={tracked(11.5, 0.32)} y={292} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={600} fontSize={11.5} letterSpacing={11.5 * 0.32} fill={C.goldDeep}>
        {TPL.institution.memberLine.toUpperCase()}
      </text>

      {/* Title */}
      <text x={tracked(layout.title.size, 0.16)} y={410} textAnchor="middle" fontFamily={CERT_FONT.display} fontWeight={600} fontSize={layout.title.size} letterSpacing={layout.title.size * 0.16} fill={C.navy}>
        {layout.title.text}
      </text>
      <text x={tracked(22, 0.45)} y={462} textAnchor="middle" fontFamily={CERT_FONT.display} fontWeight={600} fontSize={22} letterSpacing={22 * 0.45} fill={C.gold}>
        {layout.subtitle}
      </text>
      <Rule x1={CENTER_X - layout.subtitleHalfWidth - 110} y1={454} x2={CENTER_X - layout.subtitleHalfWidth - 24} y2={454} thickness={1.2} fill={C.gold} />
      <Rule x1={CENTER_X + layout.subtitleHalfWidth + 24} y1={454} x2={CENTER_X + layout.subtitleHalfWidth + 110} y2={454} thickness={1.2} fill={C.gold} />
      <text x={tracked(12.5, 0.36)} y={532} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={600} fontSize={12.5} letterSpacing={12.5 * 0.36} fill={C.muted}>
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
      <g>
        {meta.map(([label, value], i) => (
          <g key={label}>
            <text x={104} y={896 + i * 50} fontFamily={CERT_FONT.sans} fontWeight={600} fontSize={10.5} letterSpacing={1.6} fill={C.muted}>
              {label.toUpperCase()}
            </text>
            <text
              x={104}
              y={918 + i * 50}
              fontFamily={CERT_FONT.sans}
              fontWeight={600}
              fontSize={layout.meta.valueSize}
              fill={!data.serial && i === 0 ? C.muted : C.navy}
              fontStyle={!data.serial && i === 0 ? "italic" : "normal"}
            >
              {value}
            </text>
          </g>
        ))}
      </g>
      {layout.signatures[0] && <Signature cx={CENTER_X - SIG.offset} sig={layout.signatures[0]} />}
      {layout.signatures[1] && <Signature cx={CENTER_X + SIG.offset} sig={layout.signatures[1]} />}
      <GoldSeal cx={CENTER_X} cy={958} r={66} symbolHref={assets.symbolWhite} ids={{ gold: ids.gold, goldDeep: ids.goldDeep }} />
      <QrMark url={data.verifyUrl} code={data.verificationCode} symbolHref={assets.symbolBlue} ids={{ clip: id("qr-logo") }} />

      {/* Accreditations */}
      <Rule x1={104} y1={1068} x2={W - 104} y2={1068} thickness={0.8} fill={`url(#${ids.goldFade})`} />
      <text x={tracked(10, 0.3)} y={1096} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={600} fontSize={10} letterSpacing={3} fill={C.muted}>
        {ACC.heading.toUpperCase()}
      </text>
      {ACC.items.map((item, i) => (
        <AccreditationMark
          key={item.mark}
          mark={item.mark}
          logo={assets.accreditationLogos?.[item.mark]}
          x={accStart + i * (slot.w + slot.gap)}
          y={1110}
          w={slot.w}
          h={slot.h}
        />
      ))}
      <text x={CENTER_X} y={1182} textAnchor="middle" fontFamily={CERT_FONT.sans} fontWeight={500} fontSize={10.5} letterSpacing={0.8} fill={C.muted}>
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
