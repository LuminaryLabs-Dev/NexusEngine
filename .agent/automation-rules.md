# NexusEngine Automation Rules

Status: active

## Before Running

- Read `AGENTS.md`, `.agent/start-here.md`, `.agent/development.md` and the applicable temporary goal. Resume Engine task/session state from the recorded workspace; the old tracker is historical only.
- Run `npm run automation:preflight` before writing an automation packet.
- Prefer current source, tests, and canonical docs over packet history.

## Safety

- Audit lanes do not edit production source, tests, public docs, package
  metadata, release claims, or other repositories.
- Automations may record non-Core suggestions but may not implement them.
- Automations may not create or update ProtoKits.
- Automations may not add niche, genre, platform, or product production behavior
  to NexusEngine.
- Core implementation requires the ownership gate in
  `docs/KIT-OWNERSHIP.md` and explicit implementation approval.
- Reusable non-Core implementation targets NexusEngine-Kits or another trusted
  registry only after approval.
- Complete game behavior targets an experiment or game repository.
- Do not store secrets, credentials, tokens, or private URLs.

## Evidence

- Name what was inspected and the exact command, file, or public URL.
- Preserve failures and identify one next repair.
- A suggestion is not an implementation decision.
- Use temporary packets for execution; retain only required evidence and the compact outcome/lesson records defined in development.md. Do not commit raw workflow packets.

## Priority

1. Core ownership and public-entrypoint integrity
2. Trusted registry installability
3. Experiment and game proof
4. Public package consumption
5. Runtime and long-term ecosystem risks
