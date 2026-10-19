Welcome to the ecosystem wiki!

# Ecosystem issue pipeline

Ecosystem is the home of the reusable issue pipeline. Its [source, operator instructions and tests](https://github.com/axolotl-logic-io/ecosystem/tree/main/apps/issue-pipeline) live in the ecosystem code repository; jobs still work on project-buddy as their configured target. Project-buddy's [product documentation](https://github.com/axolotl-logic-io/project-buddy/wiki/Home), target rules and target wiki remain separate.

## Scope and runtime status

Pages describe the reimagined pipeline design. What is installed is recorded in the operator's install, not here. Accepted older operating and role pages are retained as historical design evidence until a separately reviewed cutover update; their installed-version wording is not an attestation of the new runtime's installation. Current ecosystem code rules are in [root `AGENTS.md`](https://github.com/axolotl-logic-io/ecosystem/blob/main/AGENTS.md); retired blanket-scope guidance in historical pages is not revived.

## Issue pipeline

- [Issue pipeline](Issue-Pipeline): goals, rules and design decisions.
- [Running the issue pipeline](Running-the-Issue-Pipeline): accepted historical setup, operation and recovery.
- [Pipeline roles](Pipeline-Roles): older role boundaries, state machines and role work.
- [Agent labels](Agent-Labels): label meanings and how to resume a stopped issue.
- [Token spend](Token-Spend): usage records and how to trace a commit to its sessions and cost.
- [Reimagined pipeline](Reimagined-Pipeline): the target design for the pipeline's rewrite; publication is not installation.
- [Pipeline Decisions](Decisions) and [Code and tooling decisions](Decisions-Code-and-tooling): canonical pipeline choices and links to project-buddy-owned decisions.
- [Coding practices digest](Coding-Practices-Digest): ecosystem's rules, subordinate to its authoritative `AGENTS.md`.

## Pinned behavioral prompts

- [Author](Pipeline-Prompt-Author)
- [Developer](Pipeline-Prompt-Developer)
- [Hardening](Pipeline-Prompt-Hardening)
- [Integration](Pipeline-Prompt-Integration)
- [Security](Pipeline-Prompt-Security)

These five accepted pages are preserved byte-for-byte. The operator supplies a clean, independently pinned checkout of this wiki through `--brain-path`. The runtime snapshots only the stage's mapped prompt pages, not Decisions or older role specifications. It does not install or fetch this wiki. A brain pin does not change the configured target: project-buddy jobs continue to use project-buddy's target wiki as writable job `docs/`. Any additional local pipeline reference checkout must be provided and pinned explicitly; it is not automatically loaded by `--brain-path`.

## Edit and pin this wiki

Follow the [wiki style guide](style-guide), migrated in full from the accepted wiki. Wiki edits belong to `axolotl-logic-io/ecosystem.wiki.git`, on its `master` publication branch, not the code repository's `main`. Work in a local wiki clone and have changes independently reviewed before publication. Pin the reviewed commit in the caller-owned checkout rather than following a mutable branch at job launch; verify its clean state and the five accepted prompt hashes before use. Recording any wiki gitlink in a code repository is a separate reviewed change; no ecosystem code submodule is assumed here.

Publishing source or wiki changes does not install a runtime. Installation and trial work require their own operator approval and exact-source review. See the [pipeline README](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/README.md) and [cutover design](Reimagined-Pipeline#cutover). Do not repoint project-buddy's target wiki to this repository.

The [sidebar](_Sidebar) links every retained reference page, including the older role specifications.
