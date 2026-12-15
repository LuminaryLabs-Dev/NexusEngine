// Compare exact JS strings, independent of host collation or Unicode equivalence.
export const compareId = (a, b) => a < b ? -1 : a > b ? 1 : 0;

// The public display ID is ambiguous when a proxy ID contains "|".
export const pairKey = pair => JSON.stringify([
  pair.proxyAId, pair.proxyBId, pair.colliderAId, pair.colliderBId
]);

export function comparePairs(a, b) {
  return compareId(a.id, b.id) || compareId(pairKey(a), pairKey(b));
}
