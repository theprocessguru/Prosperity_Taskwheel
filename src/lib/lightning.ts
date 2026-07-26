/**
 * Lightning list parsing — one line becomes one circle.
 * Supports plain lines, bullets, numbers, and blank-line skips.
 */
export function parseLightningList(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^\s*([•·▪►→*\-–—]|\d+[.)])\s+/, '')
        .trim(),
    )
    .filter((line) => line.length > 0)
    // De-dupe consecutive identical lines (paste accidents)
    .filter((line, i, arr) => i === 0 || line !== arr[i - 1])
}

export function countLightningLines(raw: string): number {
  return parseLightningList(raw).length
}
