# Rust Lowering Kit

Lower supported Execution IR into deterministic Rust source.

- Domain: `n:build:compile`
- Runtime composition: prohibited
- Project mutation: prohibited

## Typed scalar control flow

The existing numeric ABI remains `f64` in/out. Structured function IR also lowers
number/boolean locals, lexical block scopes, numeric mutation, if/conditional
expressions, while/for loops, unlabeled break/continue, same-module static calls,
and boolean/numeric short-circuit expressions. Numeric conditions use JS truthiness
(including NaN and signed zero); logical expressions preserve operand values.
Private helpers are compiled but omitted from numeric ABI exports. Relative named
imports resolve to actual compiled functions; unresolved/invalid/arity-mismatched
imports fail IR validation.

Automatic admission requires the existing explicit numeric type contract. The
`nexusBuildMode="native"` numeric contract remains supported. Local fixed numeric records/arrays, numeric Map/Set, UTF-16 strings and captured
numeric callbacks are supported within the scalar ABI. Synchronous exceptions use
checked Rust results internally and typed thread-local error status at the C boundary;
the Node binding reconstructs primitive throws and Error/TypeError/RangeError values.
try/catch/finally preserves return, throw, break and continue completion precedence.

## Experimental application compilation

`application(executionIr)` and `applicationBundle(bundle)` emit native Rust
functions over a traced value heap. Original source factories can return records
and closures, retain mutable lexical state and call other source modules through
live aliases. Native functions carry environment handles, not source or opcodes.
Collection occurs at operation boundaries with explicit host roots; collecting
mid-call additionally requires transient roots.

The frontend currently handles a bounded synchronous subset: default plain
parameters, records/arrays, ordinary property reads/writes, method receivers,
closures, block/if/return/throw, let/const/var, scalar expressions and optional
chains. Module linking supports default/named/namespace imports, named reexports,
default value snapshots and live binding aliases. Strict unsupported diagnostics
remain for syntax not implemented by this profile.

Every result retains `semanticParity:false` and explicit incomplete-library and
target/transport requirements. This API is not automatic native admission. Complete
JavaScript coercions, prototypes and standard libraries, asynchronous operations,
remaining syntax, structured host transport and actual application target assembly
still require implementation and evidence. Scalar-profile coverage above does not
imply equivalent coverage of this experimental general application profile.

## Source construction and native library preparation

The experimental frontend also lowers computed keys/methods, object/array/call
spreads, nested binding patterns, defaults/rest, catch and loop bindings,
while/do/for/for-of, switch fallthrough, synchronous completion through finally,
numeric bitwise/shift/power operations, logical assignment, property presence and
strict deletion. Array/string iteration preserves live array growth, terminal
exhaustion and string codepoint iteration. Property indexing remains UTF-16.
Unimplemented custom iterator/prototype/coercion behavior remains a completion gate.

Application results record the pinned ryu-js native source for ECMAScript number
formatting. Target preparation uses Toolchain provisioning to verify/materialize
that source in the isolated stage. `write(stage,result,{nativeDependencies})`
requires matching source receipts and stage-bound paths, emits exact Cargo paths/
versions and native-source metadata, and performs no downloads. Scalar output
continues without this dependency. Native libraries are compiled and linked Rust;
no JavaScript parser or opcode interpreter is part of the generated application.

## Recovered native provider checkpoint — 2026-10-24

Named function expressions keep private immutable self bindings, parameter/body
shadowing, captures and name/length metadata. A shared realm supplies Object,
Math, Number, String, Boolean and Array provider functions. Ordinary objects,
arrays and functions have traced prototype links. Object providers cover own-key
ordering, entries/values, assignment, creation/prototype changes, data descriptors,
freezing, extensibility and SameValue. Function call/apply/bind uses the native
callback ABI and traced environments. Array providers cover sparse callback and
reduction operations, construction/from/of, indexing/search, slicing, mutation,
joining and reversal. These providers do not establish full ECMAScript support.

NexusAuditor recovery frontend/modules passed; named-function and object parity
passed. The complete seven-scenario foundation passed before Array integration.
Array repair iteration 2 passed 237 actual-source observations. The earlier Rust
match-guard syntax error is preserved in native-arrays-1. Full application
admission remains false pending constructors/classes, collection/iterator,
coercion/accessor, regex/async/library and target transport evidence.

### Constructors, classes and accessors

Source new/instanceof lowers to the native value heap, with ordinary and bound
constructor state and prototype selection. Class declarations/expressions support
instance/static methods, base constructors, default derived constructors and
inheritance. Explicit derived constructor super initialization, fields/private
elements and other unsupported syntax remain fatal frontend diagnostics.
Object and class accessors use traced compiled getter/setter functions. Reads and
writes preserve the original receiver and thrown values; descriptor changes,
freezing, copies and inherited lookup use the same provider. Collection is still
limited to explicit operation boundaries. native-accessor-foundation passes all
seven foundation scenarios, including 274 source observations. None of these
results enables full Agora native admission or completes target transport.

### Native collection and explicit error providers

The shared realm now supplies Map, Set, WeakMap and WeakSet constructors, branded
methods, accessor sizes and live standard iterators. Array.from and compiled
for-of/spread/patterns consume those iterators. Iterator protocol callbacks retain
receivers, read done before value and cache next. Heap collection traces iterator
targets, keeps weak keys weak and compacts tombstones only when no live iterator
requires the old positions. Physical collection capacity is resource-bounded.
Explicit Error/TypeError/RangeError providers preserve prototype identity, causes,
messages and native stack diagnostics. Complete implicit-fault materialization,
custom iterator/Symbol protocols and unsupported native library behavior remain
application admission gates. native-collections-foundation passed all seven
foundation scenarios with 318 source observations; this is not Agora delivery.

### Native serialization profile

Structured clone preserves supported object/array/collection graphs, shared
identity, cycles, sparse data, descriptor normalization and native Error values.
Functions and weak containers reject cloning. Serialization nesting is bounded
to 128; unsupported transfer/buffer providers remain open requirements.
JSON's current native profile implements the single-argument calls used by the
actual Agora closure, preserving UTF-16, well-formed string output, number text,
ordering, omissions, toJSON, getter effects and parser/syntax errors. Optional
reviver/replacer/indentation profiles are not admitted. Function.toString uses
static source metadata; dynamic function source execution remains a separate
JavaScript-provider requirement. No JS source interpreter is generated.
