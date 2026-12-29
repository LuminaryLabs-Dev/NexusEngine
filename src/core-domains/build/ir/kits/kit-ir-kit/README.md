# Kit Ir Kit

Create serializable high-level Kit IR with source lineage.

- Domain: `n:build:ir`
- Runtime composition: prohibited
- Project mutation: prohibited

## Application source IR

`application({parsed, entry})` normalizes the supported synchronous source subset
into serializable function, binding, statement and expression records. It retains
compiler identity, source AST hash, diagnostics and content identity. Unsupported
constructs remain errors. Var declarations are hoisted to their module/function;
lexical bindings retain TDZ and const enforcement through the target heap. This
experimental path does not claim complete application compilation.

Supported application IR also includes source-ordered binding patterns, loop
iteration bindings and synchronous completion records for switch/try/finally.
Diagnostics remain fatal for source semantics not yet lowered. Native standard
libraries and actual target integration remain separate acceptance gates.
