<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# World Weather · `n:world:weather`

Own weather conditions, tendencies, regions, layers, sampling, and deterministic evolution.

[World exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:weather weather-state-kit` from the checkout root. Look for `createWeatherKit` and its public entry.

- Required tokens — `n:world`
- Optional tokens — None declared
- Contract evidence — [core-weather-domain-smoke.mjs](../../../../tests/core-domains/core-weather-domain-smoke.mjs)

Public entry   `nexusengine/domains/world/weather`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`weather-state-kit`](weather-domain.js) | `createWeatherKit` from `nexusengine/domains/world/weather` | `n:world` |
| [`layered-weather-kit`](layered-weather-domain/index.js) | `createLayeredWeatherDomain` from `nexusengine/domains/world/weather/layers` | `n:world:weather` |

If installation reports `n:world` missing, check the provider in [`n:world`](../README.md) before changing the consumer.

For a Sequence, inspect `weather.advance` from `weather-state-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `delta (data)`, `forcing (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored weather presets, climate simulation, weather rendering.
<!-- End generated domain guide. -->
