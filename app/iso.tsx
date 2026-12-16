"use client";

/* ------------------------------------------------------------------ */
/*  Isometric renderer: SVG prisms on a 2:1 diamond grid.               */
/*  Used by the Iso style for the contribution skyline, month and       */
/*  weekday towers, and the streak cubes.                               */
/* ------------------------------------------------------------------ */

import type { CSSProperties } from "react";

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * (1 + amt))));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export type IsoCell = { c: number; r: number; v: number; color?: string };

/**
 * cells: values on a cols × rows floor. Heights scale to maxH.
 * levels: [floor, l1, l2, l3, l4] colours (low → high).
 */
export function IsoGrid({
  cells,
  cols,
  rows,
  levels,
  maxH = 60,
  tile = 10,
  delay = 0.3,
  step = 0.02,
  minH = 0,
  outline,
  style,
  sqrt,
}: {
  cells: IsoCell[];
  cols: number;
  rows: number;
  levels: string[];
  maxH?: number;
  tile?: number;
  delay?: number;
  step?: number;
  minH?: number;
  outline?: string;
  style?: CSSProperties;
  /** scale heights by √value so one huge day doesn't flatten the rest */
  sqrt?: boolean;
}) {
  const w = tile;
  const q = w / 4; // half of the diamond's height
  const max = Math.max(1, ...cells.map((c) => c.v));
  const minX = -rows * (w / 2) - 2;
  const maxX = cols * (w / 2) + 2;
  const minY = -maxH - q - 4;
  const maxY = (cols + rows) * q + q + 4;
  const sorted = [...cells].sort((a, b) => a.c + a.r - (b.c + b.r) || a.c - b.c);
  const level = (v: number) => (v <= 0 ? 0 : Math.min(4, 1 + Math.floor((v / max) * 3.999)));
  return (
    <svg viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} style={{ width: "100%", height: "auto", overflow: "visible", ...style }} aria-hidden>
      {sorted.map(({ c, r, v, color }) => {
        // centre of the cell's top-left-facing diamond on the floor
        const x = (c - r) * (w / 2);
        const y = (c + r) * q;
        const h = v > 0 ? Math.max(minH || 1.5, (sqrt ? Math.sqrt(v / max) : v / max) * maxH) : 0;
        const top = color ?? levels[level(v)];
        const left = shade(top, -0.14);
        const right = shade(top, -0.28);
        const T = `${x},${y - h - q} ${x + w / 2},${y - h} ${x},${y - h + q} ${x - w / 2},${y - h}`;
        const L = `${x - w / 2},${y - h} ${x},${y - h + q} ${x},${y + q} ${x - w / 2},${y}`;
        const R = `${x},${y - h + q} ${x + w / 2},${y - h} ${x + w / 2},${y} ${x},${y + q}`;
        const stroke = outline ? { stroke: outline, strokeWidth: w / 40, strokeLinejoin: "round" as const } : {};
        if (h === 0) return <polygon key={`${c}-${r}`} points={T} fill={top} {...stroke} />;
        return (
          <g
            key={`${c}-${r}`}
            className="iso-grow"
            style={{ transformBox: "fill-box", transformOrigin: "50% 100%", animationDelay: `${delay + (c + r) * step}s` }}
          >
            <polygon points={L} fill={left} {...stroke} />
            <polygon points={R} fill={right} {...stroke} />
            <polygon points={T} fill={top} {...stroke} />
          </g>
        );
      })}
    </svg>
  );
}

/** The year as GitHub's calendar, extruded into a skyline (53 weeks × 7 days). */
export function yearCells(days: { date: string; count: number }[]): { cells: IsoCell[]; cols: number } {
  if (!days.length) return { cells: [], cols: 1 };
  const first = new Date(days[0].date + "T00:00:00Z").getUTCDay();
  const cells = days.map((d, i) => ({ c: Math.floor((i + first) / 7), r: (i + first) % 7, v: d.count }));
  return { cells, cols: Math.max(...cells.map((c) => c.c)) + 1 };
}

/** A single floating cube for backgrounds. */
export function IsoCube({ size, color, style, className }: { size: number; color: string; style?: CSSProperties; className?: string }) {
  const s = size;
  return (
    <svg width={s} height={s * 1.15} viewBox="0 0 100 115" style={style} className={className} aria-hidden>
      <polygon points="50,0 100,28.75 50,57.5 0,28.75" fill={color} />
      <polygon points="0,28.75 50,57.5 50,115 0,86.25" fill={shade(color, -0.14)} />
      <polygon points="50,57.5 100,28.75 100,86.25 50,115" fill={shade(color, -0.28)} />
    </svg>
  );
}
