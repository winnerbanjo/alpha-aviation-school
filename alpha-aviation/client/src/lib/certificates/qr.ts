import { create } from "qrcode";
import { QR_BOX } from "./layout";

export interface QrGeometry {
  /** Modules per side, excluding the quiet zone. */
  size: number;
  /** Dark modules merged into horizontal runs: [column, row, length], in module units. */
  runs: Array<[number, number, number]>;
  /** One path of every dark module (finders included), in module units. */
  path: string;
}

export interface QrPlacement {
  /** Top-left of the code itself (quiet zone excluded), in canvas units. */
  x: number;
  y: number;
  /** Width of one module, a whole number of canvas units so edges land on pixels. */
  unit: number;
}

const QUIET_MODULES = 2;

const cache = new Map<string, QrGeometry>();

/**
 * Encodes `text` as a plain, square-module QR (level Q: robust to print wear
 * without growing the code). Runs are merged so no seams appear between modules.
 */
export const buildQrGeometry = (text: string): QrGeometry => {
  const hit = cache.get(text);
  if (hit) return hit;

  const qr = create(text, { errorCorrectionLevel: "Q" });
  const { size, data } = qr.modules as unknown as { size: number; data: Uint8Array };

  const runs: QrGeometry["runs"] = [];
  for (let r = 0; r < size; r += 1) {
    let c = 0;
    while (c < size) {
      if (data[r * size + c] !== 1) {
        c += 1;
        continue;
      }
      const start = c;
      while (c < size && data[r * size + c] === 1) c += 1;
      runs.push([start, r, c - start]);
    }
  }
  const path = runs.map(([c, r, len]) => `M${c} ${r}h${len}v1h-${len}z`).join("");

  const geometry: QrGeometry = { size, runs, path };
  cache.set(text, geometry);
  return geometry;
};

/** Centres a code of `size` modules in QR_BOX at the largest whole-unit module width. */
export const placeQr = (size: number): QrPlacement => {
  const unit = Math.max(1, Math.floor(QR_BOX.size / (size + QUIET_MODULES * 2)));
  const span = unit * size;
  return {
    x: Math.round(QR_BOX.x + (QR_BOX.size - span) / 2),
    y: Math.round(QR_BOX.y + (QR_BOX.size - span) / 2),
    unit,
  };
};
