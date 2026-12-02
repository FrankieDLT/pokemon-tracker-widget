export interface Fit {
  cols: number;
  size: number;
}

/**
 * Finds the column count that gives the largest square tile such that
 * `count` tiles fit completely inside width x height.
 */
export function computeFit(count: number, width: number, height: number, gap: number, maxSize = 160): Fit {
  if (count <= 0 || width <= 0 || height <= 0) return { cols: 1, size: maxSize };
  let best: Fit = { cols: 1, size: 0 };
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    const w = (width - gap * (cols - 1)) / cols;
    const h = (height - gap * (rows - 1)) / rows;
    const size = Math.min(w, h);
    if (size > best.size) best = { cols, size };
  }
  return { cols: best.cols, size: Math.max(1, Math.floor(Math.min(best.size, maxSize))) };
}
