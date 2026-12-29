# Execution Ir Kit

Create deterministic dependency-ordered Execution IR.

- Domain: `n:build:ir`
- Runtime composition: prohibited
- Project mutation: prohibited

## Application composition

`application(kitIr)` preserves source lineage. `applicationBundle` resolves exact
module graph edges to exported bindings, reports missing imports, retains each
source module identity, and orders synchronous module evaluation. The target
predeclares environments and links live aliases before evaluation. Namespace
imports share an immutable namespace object reading those bindings. This does not
establish complete ECMAScript linking or asynchronous-module support.
