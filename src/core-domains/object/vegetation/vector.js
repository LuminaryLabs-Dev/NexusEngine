export const finite = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;

export function vector(value, length, fallback, label) {
  const source = Array.isArray(value) ? value : fallback;
  if (!Array.isArray(source) || source.length !== length) throw new TypeError(`${label} must contain ${length} values.`);
  return source.map((entry, index) => finite(entry, fallback[index] ?? 0));
}
