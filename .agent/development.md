# Engine-backed repository development

## Branch workflow

Use Git branches in one NexusEngine directory. Inventory staged, unstaged,
untracked and ignored data, linked dependencies, stashes and detached tips.
Before consolidation, preserve file manifests and raw archives outside the tree.
Verify the archived contents and Git history by readback. Retire only the assigned
worktrees through Git after checking for new work and resolving dependent paths.

Expand capabilities, audit enabled combinations and limit fixes to observed
deficiencies. Reconcile every affected owner, example, guide and derived record.
Run validation after integration. Repeat affected checks after repairs and qualify
the clean commit with an external report directory. Report installed-package
behavior, platform builds and device observations separately.

Use the existing Engine Agent task/session and optional production host; no replacement controller, tracker, or runtime layer is required.

1. Read AGENTS.md, the current authorized goal, applicable source and relevant entries in lesson.json; preserve unrelated targets.
2. Execute the existing workflow in an untracked workspace (including .agent/runs/ if necessary), retaining transient goal, plan, task/session IDs, command records and checkpoints only while work is active or blocked.
3. Validate actual source, tests, installed consumers and required artifacts; retain essential proof outside transient state at a stable reference with source identity and hashes, and keep release matrices and project requirements authoritative.
4. At a meaningful completed, partial or blocked outcome, append one JSON object to records/outcomes-0001.jsonl (or the current numbered shard): id, status, a single-sentence summary, and evidence/source references; do not append for routine steps or duplicate results.
5. Add or refine a lesson in lesson.json only when the outcome teaches reusable engineering knowledge; cite the outcome ID and consolidate duplicate lessons rather than copying a workflow.
6. Verify evidence is recoverable before discarding completed temporary workflow records; keep unresolved work recoverable locally, and never commit raw workflow packets, logs, plans, stage receipts or new run directories.

## Records

- [Outcome records](records/outcomes-0001.jsonl) are the single logical historical outcome collection; rotate to a new numbered UTF-8 JSONL shard at 10 MB and retrieve relevant lines only.
- [Lessons](lesson.json) is the single deduplicated lesson collection.
- Historical migration: all 57 former run folders are indexed in the outcome shard; their exact original files are recoverable at [pinned Git history](https://github.com/LuminaryLabs-Dev/NexusEngine/tree/5e9d6e260febd165c8779879e2858375c7ff98cc/.agent/runs) or via `git show 5e9d6e260febd165c8779879e2858375c7ff98cc:<original-path>`. The archive commit is an ancestor, not a new copy or branch. These recorded historical results are not current-SHA qualification.
- The configured-scene runtime's existing manifest directly references .agent/runs/2026-10-24-drift-runtime/validation.json; retain this exact proof file until a separately validated manifest migration relocates it. No new permanent workflow records.
- Older evidence and integration ledgers retain original relative references; resolve removed run paths against the pinned archive commit. Do not rewrite historical evidence or release acceptance gates.

The original retired Editor tracker remains historical. Preserve the Engine Agent runtime and current authorization boundaries; task completion is not proof of correctness. No publication or ref mutation follows from a successful check.
