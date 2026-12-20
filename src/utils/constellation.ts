export interface StarNode {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

export interface ConstellationEdge {
  from: number;
  to: number;
}

export interface ConstellationPattern {
  nodes: StarNode[];
  edges: ConstellationEdge[];
}

// Clean minimalist geometric stroke glyph coordinates for spelling short words in stars
const GLYPHS: Record<string, { pts: Array<[number, number]>; lines: Array<[number, number]> }> = {
  '2': {
    pts: [[0, 0.2], [0.5, 0], [1, 0.2], [1, 0.45], [0, 1], [1, 1]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]],
  },
  '0': {
    pts: [[0.2, 0], [0.8, 0], [1, 0.5], [0.8, 1], [0.2, 1], [0, 0.5]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]],
  },
  '7': {
    pts: [[0, 0], [1, 0], [0.45, 0.5], [0.28, 1]],
    lines: [[0, 1], [1, 2], [2, 3]],
  },
  A: { pts: [[0, 1], [0.5, 0], [1, 1], [0.25, 0.6], [0.75, 0.6]], lines: [[0, 1], [1, 2], [3, 4]] },
  B: { pts: [[0, 0], [0, 1], [0.75, 0], [0.9, 0.25], [0.65, 0.5], [0.95, 0.75], [0.75, 1], [0, 0.5]], lines: [[0, 1], [0, 2], [2, 3], [3, 4], [4, 7], [4, 5], [5, 6], [6, 1]] },
  C: { pts: [[1, 0.15], [0.3, 0], [0, 0.5], [0.3, 1], [1, 0.85]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  D: { pts: [[0, 0], [0, 1], [0.65, 0.05], [1, 0.5], [0.65, 0.95]], lines: [[0, 1], [0, 2], [2, 3], [3, 4], [4, 1]] },
  E: { pts: [[1, 0], [0, 0], [0, 0.5], [0.75, 0.5], [0, 1], [1, 1]], lines: [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5]] },
  F: { pts: [[1, 0], [0, 0], [0, 0.5], [0.75, 0.5], [0, 1]], lines: [[0, 1], [1, 2], [2, 3], [2, 4]] },
  G: { pts: [[1, 0.2], [0.3, 0], [0, 0.5], [0.3, 1], [0.95, 0.9], [0.95, 0.55], [0.55, 0.55]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] },
  H: { pts: [[0, 0], [0, 1], [0, 0.5], [1, 0.5], [1, 0], [1, 1]], lines: [[0, 1], [2, 3], [4, 5]] },
  I: { pts: [[0.2, 0], [0.8, 0], [0.5, 0], [0.5, 1], [0.2, 1], [0.8, 1]], lines: [[0, 1], [2, 3], [4, 5]] },
  J: { pts: [[0.8, 0], [0.8, 0.8], [0.45, 1], [0.1, 0.75]], lines: [[0, 1], [1, 2], [2, 3]] },
  K: { pts: [[0, 0], [0, 1], [0, 0.55], [0.9, 0], [0.95, 1]], lines: [[0, 1], [2, 3], [2, 4]] },
  L: { pts: [[0.1, 0], [0.1, 1], [0.95, 1]], lines: [[0, 1], [1, 2]] },
  M: { pts: [[0, 1], [0, 0], [0.5, 0.55], [1, 0], [1, 1]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  N: { pts: [[0, 1], [0, 0], [1, 1], [1, 0]], lines: [[0, 1], [1, 2], [2, 3]] },
  O: { pts: [[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] },
  P: { pts: [[0, 1], [0, 0], [0.75, 0], [0.95, 0.25], [0.75, 0.5], [0, 0.5]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
  Q: { pts: [[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 0.95], [0.25, 0.95], [0, 0.5], [0.6, 0.68], [1, 1]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [6, 7]] },
  R: { pts: [[0, 1], [0, 0], [0.75, 0], [0.95, 0.25], [0.75, 0.5], [0, 0.5], [0.95, 1]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6]] },
  S: { pts: [[0.95, 0.15], [0.3, 0], [0.05, 0.25], [0.5, 0.5], [0.95, 0.75], [0.5, 1], [0.05, 0.85]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] },
  T: { pts: [[0, 0], [1, 0], [0.5, 0], [0.5, 1]], lines: [[0, 1], [2, 3]] },
  U: { pts: [[0, 0], [0, 0.75], [0.5, 1], [1, 0.75], [1, 0]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  V: { pts: [[0, 0], [0.5, 1], [1, 0]], lines: [[0, 1], [1, 2]] },
  W: { pts: [[0, 0], [0.25, 1], [0.5, 0.45], [0.75, 1], [1, 0]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  X: { pts: [[0, 0], [1, 1], [1, 0], [0, 1]], lines: [[0, 1], [2, 3]] },
  Y: { pts: [[0, 0], [0.5, 0.5], [1, 0], [0.5, 1]], lines: [[0, 1], [1, 2], [1, 3]] },
  Z: { pts: [[0, 0], [1, 0], [0, 1], [1, 1]], lines: [[0, 1], [1, 2], [2, 3]] },
};

export function sanitizeConstellationWord(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 8);
  return cleaned || '2027';
}

export function buildConstellationPattern(rawWord: string): ConstellationPattern {
  const word = sanitizeConstellationWord(rawWord);
  const chars = word.split('').filter((ch) => ch === ' ' || Boolean(GLYPHS[ch]));
  const totalUnits = Math.max(1, chars.length);

  // Fit cleanly across upper sky (x: 0.16..0.84, y: 0.14..0.28)
  const maxWidth = 0.66;
  const charGapRatio = 0.42;
  const unitWidth = Math.min(0.085, maxWidth / (totalUnits + (totalUnits - 1) * charGapRatio));
  const gap = unitWidth * charGapRatio;
  const drawnWidth = totalUnits * unitWidth + (totalUnits - 1) * gap;
  const startX = 0.5 - drawnWidth / 2;
  const topY = 0.145;
  const letterH = Math.min(0.145, unitWidth * 1.9);

  const nodes: StarNode[] = [];
  const edges: ConstellationEdge[] = [];

  chars.forEach((ch, idx) => {
    if (ch === ' ') return;
    const glyph = GLYPHS[ch];
    if (!glyph) return;
    const offsetX = startX + idx * (unitWidth + gap);
    const baseIdx = nodes.length;

    for (const [px, py] of glyph.pts) {
      nodes.push({
        x: offsetX + px * unitWidth,
        y: topY + py * letterH,
      });
    }
    for (const [a, b] of glyph.lines) {
      edges.push({ from: baseIdx + a, to: baseIdx + b });
    }
  });

  return { nodes, edges };
}
