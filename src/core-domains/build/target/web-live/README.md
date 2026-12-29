<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Web Live Target · `n:build:target:web-live`

Own verified live ESM loading and content-hash browser caching.

Parent   [`n:build:target`](../README.md)   ·   [Build exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:target:web-live web-live-target-kit` from the checkout root. Look for `createWebLiveTargetKit` and its public entry.

- Required tokens — `n:build:target`
- Optional tokens — None declared
- Contract evidence — [domain-tree.mjs](../../tests/domain-tree.mjs), [full-build-loop.mjs](../../tests/full-build-loop.mjs)

Public entry   `nexusengine/domains/build/target/web-live`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`web-live-target-kit`](kits/web-live-target-kit/index.js) | `createWebLiveTargetKit` from `nexusengine/domains/build/target/web-live/web-live-target` | `build:web-module-linker`, `n:build:target` |

If installation reports `build:web-module-linker` missing, check the provider in [`n:build:compile`](../../compile/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
