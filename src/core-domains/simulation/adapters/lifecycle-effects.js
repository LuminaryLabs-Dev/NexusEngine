export function lifecycleEffectRecords(result) {
  if (Array.isArray(result.effects)) return result.effects;
  if (result.effects && typeof result.effects === "object") return [{ itemId: result.item?.id ?? null, effects: result.effects }];
  return [];
}
