# Run a Runtime or Simulation

Start a clock, place two objects, or run a mill for one second. All three
work without a camera, renderer or player. Use the examples independently.

## Choose the package that will answer

In a fresh checkout of the `0.0.9` development branch, run the following
from the repository root with a POSIX shell, Git, Node 24 and npm. This
branch starts from package `0.0.8`. Keep the commit, package version and
lockfile together when comparing results.

```sh
git rev-parse HEAD
node --version
node -p 'require("./package.json").version'
npm ci --ignore-scripts --no-audit --no-fund
node examples/guide/basic-engine.mjs
```

Expect `guide basic engine example ok`. The script calls `engine.tick(1 / 60)`
and verifies that the frame count advanced by one. A second display refresh
can read the same frame. Advance time only when simulation work is due.

## Make a working copy

Use this route once to try the project examples outside the checkout.
It installs a local archive into a fresh directory and leaves the original
examples intact. The last two copies supply the optional particle exercise.
Start at the repository root.

```sh
scratch=$(mktemp -d)
archive=$(npm pack --ignore-scripts --silent --pack-destination "$scratch")
cp -R examples/guide/monarch "$scratch/lesson"
cp examples/factories/particles/particle-leaf.nexus "$scratch/lesson/"
cp examples/factories/particles/particle-parent.nexus "$scratch/lesson/"
cd "$scratch/lesson"
npm init -y
npm install --ignore-scripts --no-audit --no-fund "$scratch/$archive"
pwd
node --input-type=module -e 'console.log(import.meta.resolve("nexusengine"))'
```

Keep the printed working directory for later commands. The resolved URL
should point into its `node_modules/nexusengine`. If Node cannot find the
package, check your directory and installation before changing any example.
The browser and PNG exercises install their own optional tools in this copy.

## Place one object twice

```sh
node find078.mjs
node place078.mjs
```

1. `find078.mjs` searches for placement. The owner is `n:object:placement`.
   The corresponding runtime API is `objectPlacement`. Its value is
   `undefined` in this first engine because the script installed only the
   services needed to inspect the catalog.
2. The plan orders `object-registry-kit` before `object-placement-kit`.
   In `place078.mjs` the registry supplies `object:descriptor-contract`.
   Omit the registry from the installation array in a copy to see the
   missing token. Restore it before continuing.
3. Expect `east post` and `west post`. Each placement has its own ID.
   Move one instance by changing its transform. Edit the shared source
   when both should change.

To find an unfamiliar Kit, start with the **Generated Domain Index**, then
check the required tokens in **Generated Dependency Table** and the Kit's
public import in its domain README. For example, the family
`n:simulation:economy` contains accounts and cargo. The account constructor
is available at `nexusengine/domains/simulation/economy/accounts`.
A semantic path can have several children and no same-name package export.

## Run a mill without a game

Run `node mill078.mjs` in the working copy. The small installation uses
the transaction ledger, simulation, accounts, lifecycle progression,
facility operations and the adapters that connect their receipts.

| Step | Cash | Observable result |
| --- | --- | --- |
| Admit an opening at 20 | 20 | The account can afford 5 |
| Apply the opening receipt | 17 | Pay 5 and receive 2 |
| Retry `pay:1` with the same receipt | 17 | The prior result is returned |
| Apply the facility effect and advance one second | 20 | The open mill produces 4 and consumes 1 |
| Start a separate run at 4 | 4 | Declined, still closed, no reward |

Change the output from 4 to 6 in the copy. The first run now ends at 22.
The declined run stays unchanged. If the mill opens without a matching
debit, inspect which lifecycle receipt reached each adapter. The sample
has one writer. For concurrent orders, obtain a confirmed debit or
reservation from the account owner before granting the effect.

For equipment connected to a live source, continue with **Connect a
Sensor with Custom Kits**. For reusable data that different consumers
can run, use **Reuse a .nexus Factory**.
