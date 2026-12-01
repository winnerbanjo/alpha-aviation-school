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

// ─── Security-paper patterns ─────────────────────────────────────────────────

/** Interlaced sine strands along a straight run, in local coords: x from 0 to `length`, centred on y = 0. */
const ropePath = (length: number, amplitude: number, wavelength: number, strands: number) => {
  const waves = Math.max(1, Math.round(length / wavelength));
  const lambda = length / waves;
  const steps = waves * 14;
  let d = "";
  for (let k = 0; k < strands; k += 1) {
    const phase = (k * 2 * Math.PI) / strands;
    for (let i = 0; i <= steps; i += 1) {
      const x = (i / steps) * length;
      const y = amplitude * Math.sin((2 * Math.PI * x) / lambda + phase);
      d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(2)}`;
    }
  }
  return d;
};

/**
 * Engraved border: a tinted band between two gold keylines, filled with a gold
 * and navy guilloché rope, with navy corner blocks covering the joins.
 */
export function GuillocheBorder({
  width,
  height,
  outer,
  inner,
  ids,
}: {
  width: number;
  height: number;
  outer: number;
  inner: number;
  ids: { gold: string };
}) {
  const band = inner - outer;
  const mid = (outer + inner) / 2;
  const across = width - inner * 2;
  const down = height - inner * 2;
  const goldRope = { across: ropePath(across, band * 0.3, 26, 3), down: ropePath(down, band * 0.3, 26, 3) };
  const navyRope = { across: ropePath(across, band * 0.16, 13, 2), down: ropePath(down, band * 0.16, 13, 2) };
  const sides = [
    { t: `translate(${inner} ${mid})`, run: "across" as const },
    { t: `translate(${inner} ${height - mid})`, run: "across" as const },
    { t: `translate(${mid} ${inner}) rotate(90)`, run: "down" as const },
    { t: `translate(${width - mid} ${inner}) rotate(90)`, run: "down" as const },
  ];
  const corners = [
    [outer, outer],
    [width - inner, outer],
    [outer, height - inner],
    [width - inner, height - inner],
  ];
  return (
    <g>
      <path
        d={`M${outer} ${outer}H${width - outer}V${height - outer}H${outer}Z M${inner} ${inner}V${height - inner}H${width - inner}V${inner}Z`}
        fill="#EFE5CC"
        fillOpacity={0.55}
        fillRule="evenodd"
      />
      {sides.map(({ t, run }) => (
        <g key={t} transform={t} fill="none">
          <path d={navyRope[run]} stroke={C.navy} strokeOpacity={0.28} strokeWidth={0.7} />
          <path d={goldRope[run]} stroke={C.gold} strokeOpacity={0.9} strokeWidth={0.9} />
        </g>
      ))}
      <rect x={outer} y={outer} width={width - outer * 2} height={height - outer * 2} fill="none" stroke={`url(#${ids.gold})`} strokeWidth={2} />
      <rect x={inner} y={inner} width={width - inner * 2} height={height - inner * 2} fill="none" stroke={`url(#${ids.gold})`} strokeWidth={1.4} />
      {corners.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width={band} height={band} fill={C.night} stroke={`url(#${ids.gold})`} strokeWidth={1.4} />
          <rect x={x + band * 0.2} y={y + band * 0.2} width={band * 0.6} height={band * 0.6} fill="none" stroke={C.goldLight} strokeWidth={0.8} />
          <Star cx={x + band / 2} cy={y + band / 2} r={band * 0.22} fill={C.goldLight} />
        </g>
      ))}
    </g>
  );
}

/** Small gold flourish set just inside each inner corner of the border. */
export function CornerFlourishes({ width, height, inset }: { width: number; height: number; inset: number }) {
  const flips = [
    "",
    `translate(${width} 0) scale(-1 1)`,
    `translate(0 ${height}) scale(1 -1)`,
    `translate(${width} ${height}) scale(-1 -1)`,
  ];
  const a = inset + 14;
  return (
    <g fill="none" stroke={C.gold} strokeLinecap="round">
      {flips.map((t) => (
        <g key={t || "tl"} transform={t || undefined}>
          <path d={`M${a} ${a + 86} V${a} H${a + 86}`} strokeWidth={1.4} />
          <path d={`M${a + 8} ${a + 44} C${a + 8} ${a + 22} ${a + 22} ${a + 8} ${a + 44} ${a + 8}`} strokeWidth={1} strokeOpacity={0.8} />
          <circle cx={a + 86} cy={a} r={2.4} fill={C.gold} stroke="none" />
          <circle cx={a} cy={a + 86} r={2.4} fill={C.gold} stroke="none" />
          <rect x={a - 4} y={a - 4} width={8} height={8} transform={`rotate(45 ${a} ${a})`} fill={C.gold} stroke="none" />
        </g>
      ))}
    </g>
  );
}
