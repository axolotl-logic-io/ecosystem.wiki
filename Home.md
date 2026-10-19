Welcome to the ecosystem wiki!

# Ecosystem issue pipeline

Ecosystem owns the reusable issue pipeline under [`apps/issue-pipeline/`](https://github.com/axolotl-logic-io/ecosystem/tree/main/apps/issue-pipeline). Its caller assigns one issue, branch and stage per invocation. Jobs still work on project-buddy as their configured target; project-buddy's [product documentation](https://github.com/axolotl-logic-io/project-buddy/wiki/Home), target rules and writable target wiki remain separate.

## Scope and runtime status

This wiki describes the pipeline in the ecosystem source. It makes no assertion about the runtime an operator has installed. The [pipeline README](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/README.md) provides invocation, configuration, upgrade and recovery procedures; [root `AGENTS.md`](https://github.com/axolotl-logic-io/ecosystem/blob/main/AGENTS.md) sets source contribution rules.

## Issue pipeline

- [Reimagined pipeline](Reimagined-Pipeline): four stages, three model roles, revision-bound hardening, integration and final security.
- [Job and shared session contract](Pipeline-Job-Contract): session authority, `pipeline_commit`, push replies and recovery boundaries.
- [Agent labels](Agent-Labels): status labels, stop controls and recovery meaning.
- [Token spend](Token-Spend): usage records, prompt provenance and commit/push attribution.
- [Pipeline decisions](Decisions) and [code and tooling decisions](Decisions-Code-and-tooling): durable constraints and rejected alternatives.
- [Coding practices digest](Coding-Practices-Digest): ecosystem's contribution rules, subordinate to its authoritative `AGENTS.md`.

## Pinned behavioral prompts

- [Author](Pipeline-Prompt-Author)
- [Developer](Pipeline-Prompt-Developer)
- [Hardening](Pipeline-Prompt-Hardening)
- [Integration](Pipeline-Prompt-Integration)
- [Security](Pipeline-Prompt-Security)

The caller supplies a separately pinned wiki checkout through `--brain-path`. The job snapshots only the stage's mapped prompt pages, not Decisions or reference pages. It does not install or fetch this wiki. A brain pin does not change the configured target: project-buddy jobs use project-buddy's target wiki as writable job `docs/`.

Other reference material must be supplied explicitly; any additional local pipeline-reference checkout must also be pinned explicitly. It is not automatically loaded by `--brain-path`.

## Edit and pin this wiki

Follow the [wiki style guide](style-guide). Wiki edits belong to `axolotl-logic-io/ecosystem.wiki.git`, on its `master` publication branch, not the code repository's `main`. Review changes independently before publication. Pin the reviewed commit in the caller-owned checkout and verify its clean state and prompt hashes before use. Recording a wiki gitlink in a code repository is a separate reviewed change; no ecosystem code submodule is assumed here.

Publication is not installation. Installation requires its own operator approval and exact-source review; see the [cutover procedure](Reimagined-Pipeline#cutover). Do not repoint project-buddy's target wiki to this repository. The [sidebar](_Sidebar) links every reference page.
