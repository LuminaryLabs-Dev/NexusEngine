# Runtime Abi Kit

Define the stable native runtime handle and batch-operation ABI.

- Domain: `n:build:compile`
- Runtime composition: prohibited
- Project mutation: prohibited


The scalar descriptor may declare `checked-scalar-v1` errors. The generated runtime
owns a thread-local exception until explicit clear or the next exported scalar call.
Callers inspect status before using the numeric result. UTF-16 messages copy into a
caller-owned bounded buffer; no borrowed runtime pointer escapes. Primitive numeric
and string throws and Error/TypeError/RangeError are preserved by the native host
binding. This is synchronous error transport, not a structured application ABI or
an asynchronous callback contract.
