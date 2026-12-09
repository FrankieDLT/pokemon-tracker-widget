export interface Fit {
  cols: number;
  size: number;
}

/**
 * Finds the column count that gives the largest square tile such that every group of tiles
 * and every separator fits inside width x height. `groups` holds the tile count of each group;
 * all groups share the column count.
 */
export function computeFit(
  groups: number[],
  separators: number,
  width: number,
  height: number,
  gap: number,
  separatorHeight: number,
  maxSize = 160,
): Fit {
  const largest = Math.max(0, ...groups);
  if (largest === 0 || width <= 0 || height <= 0) return { cols: 1, size: maxSize };
  let best: Fit = { cols: 1, size: 0 };
  for (let cols = 1; cols <= largest; cols++) {
    const rows = groups.reduce((sum, n) => sum + Math.ceil(n / cols), 0);
    const w = (width - gap * (cols - 1)) / cols;
    const h = (height - separators * separatorHeight - gap * (rows + separators - 1)) / rows;
    const size = Math.min(w, h);
    if (size > best.size) best = { cols, size };
  }
  return { cols: best.cols, size: Math.max(1, Math.floor(Math.min(best.size, maxSize))) };
}
