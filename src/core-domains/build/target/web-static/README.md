<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Web Static Target · `n:build:target:web-static`

Own self-contained static Web artifact materialization.

Parent   [`n:build:target`](../README.md)   ·   [Build exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:target:web-static web-static-target-kit` from the checkout root. Look for `createWebStaticTargetKit` and its public entry.

- Required tokens — `n:build:target`
- Optional tokens — None declared
- Contract evidence — [domain-tree.mjs](../../tests/domain-tree.mjs), [full-build-loop.mjs](../../tests/full-build-loop.mjs)

Public entry   `nexusengine/domains/build/target/web-static`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`web-static-target-kit`](kits/web-static-target-kit/index.js) | `createWebStaticTargetKit` from `nexusengine/domains/build/target/web-static/web-static-target` | `build:web-module-linker`, `n:build:target` |

If installation reports `build:web-module-linker` missing, check the provider in [`n:build:compile`](../../compile/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
