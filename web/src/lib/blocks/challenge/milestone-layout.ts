/** Applies manual positions only after the automatic layout has run. Unknown
 * placeholders never get saved positions, even if they share an ID. */
export function overlayManualPositions<T>(
  base: Record<string, T>,
  nodes: readonly { key: string; phantom?: boolean }[],
  saved: Record<string, T>,
  moved: Record<string, T>
): Record<string, T> {
  let positions = base;
  for (const { key, phantom } of nodes) {
    if (phantom) continue;
    const manual = moved[key] ?? saved[key];
    if (manual === undefined) continue;
    if (positions === base) positions = { ...base };
    positions[key] = manual;
  }
  return positions;
}
