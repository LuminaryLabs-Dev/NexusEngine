export function rustIdentifier(value) {
  const normalized = String(value).replace(/[^A-Za-z0-9_]/g, "_");
  const identifier = /^[A-Za-z_]/.test(normalized) ? normalized : `n_${normalized}`;
  const reserved = new Set([
    "Self", "abstract", "as", "async", "await", "become", "box", "break", "const", "continue",
    "crate", "do", "dyn", "else", "enum", "extern", "false", "final", "fn", "for", "gen", "if",
    "impl", "in", "let", "loop", "macro", "match", "mod", "move", "mut", "override", "priv", "pub",
    "ref", "return", "self", "static", "struct", "super", "trait", "true", "try", "type", "typeof",
    "union", "unsafe", "unsized", "use", "virtual", "where", "while", "yield"
  ]);
  return reserved.has(identifier) ? `n_${identifier}` : identifier;
}


export function rustString(value) {
  return JSON.stringify(String(value));
}
