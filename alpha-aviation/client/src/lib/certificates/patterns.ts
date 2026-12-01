// Security-paper line patterns for the certificate background. Plain path
// strings, cached because the geometry never changes.

let rosetteCache: string | null = null;

/** Hairline guilloché rosette, centred on the origin. */
export const rosettePath = () => {
  if (rosetteCache) return rosetteCache;
  const parts: string[] = [];
  const rings = [
    { R: 320, a: 36, n: 14, curves: 12 },
    { R: 200, a: 22, n: 20, curves: 9 },
    { R: 110, a: 14, n: 12, curves: 6 },
  ];
  for (const ring of rings) {
    for (let k = 0; k < ring.curves; k += 1) {
      const phase = (k * 2 * Math.PI) / (ring.curves * ring.n);
      let d = "";
      for (let step = 0; step <= 180; step += 1) {
        const t = (step / 180) * Math.PI * 2;
        const r = ring.R + ring.a * Math.sin(ring.n * t + phase * ring.n);
        d += `${step === 0 ? "M" : "L"}${(r * Math.cos(t)).toFixed(1)} ${(r * Math.sin(t) * 0.84).toFixed(1)}`;
      }
      parts.push(`${d}Z`);
    }
  }
  rosetteCache = parts.join("");
  return rosetteCache;
};

const wavesCache = new Map<string, string>();

/** Fine wavy security lines filling a rectangle, like banknote paper. */
export const securityWavesPath = (x: number, y: number, w: number, h: number, spacing = 13) => {
  const key = `${x},${y},${w},${h},${spacing}`;
  const cached = wavesCache.get(key);
  if (cached) return cached;
  let d = "";
  const rows = Math.floor(h / spacing);
  const steps = Math.ceil(w / 16);
  for (let row = 0; row <= rows; row += 1) {
    const baseY = y + row * spacing;
    for (let i = 0; i <= steps; i += 1) {
      const px = x + (i / steps) * w;
      const py = baseY + 3.2 * Math.sin(px / 46 + row * 0.55) + 1.6 * Math.sin(px / 17 - row * 0.3);
      d += `${i === 0 ? "M" : "L"}${px.toFixed(1)} ${py.toFixed(1)}`;
    }
  }
  wavesCache.set(key, d);
  return d;
};
