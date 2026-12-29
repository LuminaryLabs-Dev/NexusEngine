# Javascript Ast Kit

Parse JavaScript and TypeScript with a real compiler AST.

- Domain: `n:build:analysis`
- Runtime composition: prohibited
- Project mutation: prohibited

The scalar native profile now records structured bodies, lexical binding identity,
local fixed numeric records/arrays, numeric Map/Set, UTF-16 strings, captured numeric
callbacks and synchronous try/catch/finally. Relative named numeric function imports
are linked by Execution IR and checked for export identity and arity. Default,
side-effect and callback-value imports remain outside this profile until their
module initialization/value ABI is implemented.

Automatic compilation retains explicit numeric function type requirements. The
existing native mode is a numeric boundary contract, not permission to silently
coerce JavaScript inputs. Captured reference cycles require a tracing lifetime
provider and are rejected in this reference-counted scalar profile.
