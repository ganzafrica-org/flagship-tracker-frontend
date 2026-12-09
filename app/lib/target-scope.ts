/** Use the only recorded target, or the larger one when both the 2026–2027 and whole-programme figures exist. */
export function pickTarget(
  target2026: number | null | undefined,
  targetProgramme: number | null | undefined,
): number | null {
  const values = [target2026, targetProgramme].filter((value): value is number => value != null);
  if (values.length === 0) return null;
  return Math.max(...values);
}
