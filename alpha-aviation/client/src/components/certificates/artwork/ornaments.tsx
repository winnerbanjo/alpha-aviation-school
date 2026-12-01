import { CERT_COLORS as C } from "@/lib/certificates/template";
import { CERT_FONT } from "@/lib/certificates/fonts";
import { measureText } from "@/lib/certificates/layout";

// Decorative building blocks for the certificate artwork. Everything is plain
// SVG so it renders identically on screen, in PNG and in PDF exports.

const star = (cx: number, cy: number, outer: number, inner = outer * 0.42) => {
  const points: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    points.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return points.join(" ");
};

export function Star({ cx, cy, r, fill }: { cx: number; cy: number; r: number; fill: string }) {
  return <polygon points={star(cx, cy, r)} fill={fill} />;
}

/** Characters laid along a circle, upright for the top arc and the bottom arc. */
export function RingText({
  text,
  cx,
  cy,
  radius,
  side,
  family,
  weight,
  size,
  tracking,
  fill,
}: {
  text: string;
  cx: number;
  cy: number;
  radius: number;
  side: "top" | "bottom";
  family: string;
  weight: number;
  size: number;
  tracking: number;
  fill: string;
}) {
  const chars = [...text];
  const spec = { family, weight, size };
  const widths = chars.map((ch) => (ch === " " ? size * 0.32 : measureText(ch, spec)));
  const gap = tracking * size;
  const total = widths.reduce((a, b) => a + b, 0) + gap * (chars.length - 1);
  const center = side === "top" ? -Math.PI / 2 : Math.PI / 2;
  const dir = side === "top" ? 1 : -1;
  let cursor = 0;
  return (
    <g fill={fill} fontFamily={family} fontWeight={weight} fontSize={size}>
      {chars.map((ch, i) => {
        const mid = center + dir * (-(total / 2) + cursor + widths[i] / 2) / radius;
        cursor += widths[i] + gap;
        if (ch === " ") return null;
        const x = cx + radius * Math.cos(mid);
        const y = cy + radius * Math.sin(mid);
        const rotate = (mid * 180) / Math.PI + (side === "top" ? 90 : -90);
        return (
          <text
            key={i}
            x={x.toFixed(2)}
            y={y.toFixed(2)}
            textAnchor="middle"
            transform={`rotate(${rotate.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)})`}
          >
            {ch}
          </text>
        );
      })}
    </g>
  );
}

/**
 * Straight rule drawn as a thin rect. A gradient-stroked <line> would vanish:
 * its bounding box has zero width or height, so bounding-box gradients can't paint it.
 */
export function Rule({
  x1,
  y1,
  x2,
  y2,
  thickness,
  fill,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness: number;
  fill: string;
}) {
  const vertical = x1 === x2;
  return vertical ? (
    <rect x={x1 - thickness / 2} y={Math.min(y1, y2)} width={thickness} height={Math.abs(y2 - y1)} fill={fill} />
  ) : (
    <rect x={Math.min(x1, x2)} y={y1 - thickness / 2} width={Math.abs(x2 - x1)} height={thickness} fill={fill} />
  );
}

/** Ink-trimmed crop of the 2048² brand symbol PNG, as fractions of the image. */
const SYMBOL_CROP = { x: 0.07, y: 0.185, w: 0.86, h: 0.625 };

export function BrandSymbol({
  href,
  x,
  y,
  width,
  opacity,
}: {
  href: string;
  x: number;
  y: number;
  width: number;
  opacity?: number;
}) {
  const height = width * (SYMBOL_CROP.h / SYMBOL_CROP.w);
  const S = 1000;
  return (
    <svg
      x={x}
      y={y}
      width={width}
      height={height}
      viewBox={`${SYMBOL_CROP.x * S} ${SYMBOL_CROP.y * S} ${SYMBOL_CROP.w * S} ${SYMBOL_CROP.h * S}`}
      preserveAspectRatio="xMidYMid meet"
      opacity={opacity}
      overflow="hidden"
    >
      <image href={href} width={S} height={S} />
    </svg>
  );
}

BrandSymbol.aspect = SYMBOL_CROP.h / SYMBOL_CROP.w;

/** Header crest: navy roundel with a gold keyline and the white brand mark. */
export function Crest({
  cx,
  cy,
  r,
  symbolHref,
  ids,
}: {
  cx: number;
  cy: number;
  r: number;
  symbolHref: string;
  ids: { navy: string; gold: string };
}) {
  const symbolWidth = r * 1.2;
  const symbolHeight = symbolWidth * BrandSymbol.aspect;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 8} fill="none" stroke={`url(#${ids.gold})`} strokeWidth={1.2} />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${ids.navy})`} />
      <circle cx={cx} cy={cy} r={r - 5} fill="none" stroke={`url(#${ids.gold})`} strokeWidth={1.6} />
      <BrandSymbol href={symbolHref} x={cx - symbolWidth / 2} y={cy - symbolHeight / 2 - r * 0.04} width={symbolWidth} />
    </g>
  );
}

/** Gold foil seal: scalloped edge, the school's name around the rim and the brand mark at its centre. */
export function GoldSeal({
  cx,
  cy,
  r,
  symbolHref,
  ids,
}: {
  cx: number;
  cy: number;
  r: number;
  symbolHref: string;
  ids: { gold: string; goldDeep: string };
}) {
  const teeth = 40;
  const points: string[] = [];
  for (let i = 0; i < teeth * 2; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.93;
    const a = (i * Math.PI) / teeth;
    points.push(`${(cx + radius * Math.cos(a)).toFixed(2)},${(cy + radius * Math.sin(a)).toFixed(2)}`);
  }
  const symbolWidth = r * 0.62;
  const symbolHeight = symbolWidth * BrandSymbol.aspect;
  const ring = { family: CERT_FONT.display, weight: 700, size: r * 0.145, tracking: 0.1, fill: "#FFF6DF" };
  return (
    <g>
      <polygon points={points.join(" ")} fill={`url(#${ids.gold})`} />
      <circle cx={cx} cy={cy} r={r * 0.86} fill={`url(#${ids.goldDeep})`} />
      <circle cx={cx} cy={cy} r={r * 0.82} fill="none" stroke={C.goldLight} strokeWidth={1.2} />
      <circle cx={cx} cy={cy} r={r * 0.5} fill="none" stroke={C.goldLight} strokeWidth={0.9} />
      <RingText text="ALPHA STEP LINKS" cx={cx} cy={cy} radius={r * 0.59} side="top" {...ring} />
      <RingText text="AVIATION SCHOOL" cx={cx} cy={cy} radius={r * 0.7} side="bottom" {...ring} />
      <Star cx={cx - r * 0.66} cy={cy + r * 0.02} r={r * 0.05} fill="#FFF6DF" />
      <Star cx={cx + r * 0.66} cy={cy + r * 0.02} r={r * 0.05} fill="#FFF6DF" />
      <BrandSymbol href={symbolHref} x={cx - symbolWidth / 2} y={cy - symbolHeight / 2} width={symbolWidth} />
    </g>
  );
}
