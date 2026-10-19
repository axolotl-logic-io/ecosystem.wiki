# Ecosystem pipeline decisions

Each retained decision has a stable heading slug. Ecosystem owns the reusable pipeline; project-buddy owns its product, site and target rules. [Root `AGENTS.md`](https://github.com/axolotl-logic-io/ecosystem/blob/main/AGENTS.md) sets source contribution rules. The design and [shared job/session contract](Pipeline-Job-Contract) describe the caller-assigned pipeline, not a claim about an operator's installed version.

## Code and tooling

- [`tests-pin-promised-behaviour`](Decisions-Code-and-tooling#tests-pin-promised-behaviour)
- [`pipeline-tests-bounded`](Decisions-Code-and-tooling#pipeline-tests-bounded)
- [`sandbox-ready-jobs`](Decisions-Code-and-tooling#sandbox-ready-jobs)

## Pipeline design and durable controls

- [`author-maintains-gherkin`](Reimagined-Pipeline#author-maintains-gherkin)
- [`trusted-inputs-revision`](Reimagined-Pipeline#trusted-inputs-revision)
- [`implementor-owns-the-change`](Reimagined-Pipeline#implementor-owns-the-change)
- [`linked-draft-prs`](Reimagined-Pipeline#linked-draft-prs)
- [`wiki-flows`](Reimagined-Pipeline#wiki-flows)
- [`wiki-availability-after-merge`](Reimagined-Pipeline#wiki-availability-after-merge): signed pending pages require authoritative `docs/` independently of existing commits; setup holds preserve evidence and never restore code-write authority.
- [`wiki-gitlink-sync-target`](Reimagined-Pipeline#wiki-gitlink-sync-target)
- [`verify-runs-repo-checks`](Reimagined-Pipeline#verify-runs-repo-checks)
- [`reviewer-hardens-before-merge`](Reimagined-Pipeline#reviewer-hardens-before-merge)
- [`security-review-after-merge`](Reimagined-Pipeline#security-review-after-merge)
- [`approval-is-for-one-revision`](Reimagined-Pipeline#approval-is-for-one-revision)
- [`deterministic-merge-and-publish`](Reimagined-Pipeline#deterministic-merge-and-publish)
- [`base-branch-may-differ-from-default`](Reimagined-Pipeline#base-branch-may-differ-from-default)
- [`simple-target-bound-merge`](Reimagined-Pipeline#simple-target-bound-merge)
- [`bounded-merge-confirmation`](Reimagined-Pipeline#bounded-merge-confirmation)
- [`merge-order`](Reimagined-Pipeline#merge-order)
- [`pipeline-owned-native-runtime`](Reimagined-Pipeline#pipeline-owned-native-runtime)
- [`no-session-budgets`](Reimagined-Pipeline#no-session-budgets)
- [`usage-telemetry-kept`](Reimagined-Pipeline#usage-telemetry-kept)
- [`caller-assigns-the-work`](Reimagined-Pipeline#caller-assigns-the-work)
- [`stage-job-control`](Reimagined-Pipeline#stage-job-control)
- [`prompts-live-in-the-wiki`](Reimagined-Pipeline#prompts-live-in-the-wiki)
- [`claims-without-race-wait`](Reimagined-Pipeline#claims-without-race-wait)
- [`prerequisite-holds`](Reimagined-Pipeline#prerequisite-holds)
- [`three-configurable-models`](Reimagined-Pipeline#three-configurable-models)
- [Native runtime configuration](Reimagined-Pipeline#native-runtime-configuration)
- [`allow-listed-input`](Reimagined-Pipeline#allow-listed-input)
- [`one-account-signed-comments`](Reimagined-Pipeline#one-account-signed-comments)
- [`separate-development-and-merge-accounts`](Reimagined-Pipeline#separate-development-and-merge-accounts)
- [`state-comment-on-the-issue`](Reimagined-Pipeline#state-comment-on-the-issue)
- [`credential-isolation-limit`](Reimagined-Pipeline#credential-isolation-limit)
- [`commands-leave-no-processes`](Reimagined-Pipeline#commands-leave-no-processes)
- [`rate-limit-defers`](Reimagined-Pipeline#rate-limit-defers)
- [`per-repo-config-kept-local`](Reimagined-Pipeline#per-repo-config-kept-local)
- [`installed-not-merged`](Reimagined-Pipeline#installed-not-merged)

## Retained native runtime decision

The canonical contract is [`pipeline-owned-native-runtime`](Reimagined-Pipeline#pipeline-owned-native-runtime), with [operator provisioning and cutover](Reimagined-Pipeline#cutover) on the same design page. This record extends the existing index; it does not introduce another decisions hierarchy.

**Decision and reasons.** Ecosystem owns one native runtime policy rather than depending on personal settings or inventing a replacement session runner. Native compaction preserves continuation and raw history. Narrowly supported versions and provider shapes make the startup behavior reviewable; fail-closed verification prevents a successful process or generic acknowledgement from silently authorizing the wrong model. Isolated generated settings prevent personal/project overrides without claiming an OS security boundary.

**Policy and authority.** Author (read-only), Developer (writable), Hardening (writable), Integration (writable) and fresh merged-result Security (read-only) all use native automatic compaction enabled, target **175000** tokens and recent-history setting **30000** tokens, preserving each session's scoped tools and authority. An explicitly expected native window of **272000** gives `reserveTokens: 97000`; another reviewed supported window derives reserve as window minus 175000. Missing expectations, missing/mismatched native metadata and windows at or below the target refuse before the first prompt. Native model metadata is never rewritten to fit an expectation.

Compaction triggers strictly above `contextWindow - reserveTokens` at native evaluation boundaries, not at every token. It continues in the same native session with append-only raw history retained. Recent-history retention follows message/turn boundaries approximately, not exact token slicing.

The target is neither a token/spending hard cap nor a per-token watcher; there is no token-triggered kill, replacement session or model fallback. Wall-clock timeouts, abort and owned-process cleanup remain available.

Same-session continuation describes native compaction, not job restart: a restarted job archives an existing session JSONL and creates a fresh launch with its own isolated policy directory. It preserves earlier histories rather than reusing or erasing them.

**Supported startup and verification.** Separately provision trusted **Pi 1.2.0** and **pi-cliproxyapi 0.4.3**, an explicit provider extension and a dedicated model-child HOME. Support is limited to builtin OpenAI registration through a **distinct proxy endpoint**, with a reviewed profile, applicable discovery cache and explicit model-window expectations. Existing native CLI/RPC remains: `--print` selects this provider version's headless cache-only startup alongside RPC and offline mode. Native offline alone neither controls provider discovery nor forbids later authorized generation. Version drift, missing provisioning and unsupported provider/profile shapes refuse without ambient fallback. Jobs do not discover missing inputs or fabricate caches or context-window metadata.

Private generated agent settings disable personal and project resource discovery; only explicit provider, role and pipeline resources load. Before the first prompt, a correlated successful `get_state` must verify provider, model, native window, endpoint and enabled automatic compaction. Generated-settings, provider-profile and cache integrity are rechecked before prompting. Missing/mismatched state, a generic acknowledgement or changed files cannot authorize a prompt. Reserve/recent-retention evidence is the generated settings and checked hash plus the pinned native contract, not a nonexistent RPC token-settings API. This is configuration isolation, **not an OS, filesystem, keyring or network sandbox**. Parent jobs and credentialed operations retain their own HOME and credential boundary.

**Nonsecret provisioning.** Explicitly configure models for `author`, `implementor` and `reviewer`, with matching `runtime.modelContextWindows`. Keep credential names (`PIPELINE_MODEL_KEY` in `runtime.credentialEnv`), provider references (`$PIPELINE_MODEL_KEY`) and separately supplied opaque values distinct. Bare names and `${NAME}` are not equivalent plugin references. Unsupported profile shapes, literal/command-resolved profile keys, and resolved values beginning `!` or containing `$` are rejected to avoid unsafe command/template interpretation. Never copy, print, commit or include credential values or private native model headers in prompts. No GitHub token reaches model sessions; global/personal provider setup is neither copied nor changed. This guidance requests no operator secrets and performs no credential rotation.

**Stage and publication boundary.** Development, PR, source and private-wiki work uses the configured development identity (hippy for this operator); review, actual exact-head approval and merge uses the distinct review identity (lawd here). These names are configuration, not reusable constants. The flow remains Author → Implement → writable Hardening → caller-serialized writable Integration with checks and exact-head approval → deterministic merge → actual merged-result checks → fresh read-only Security → exact clearance → wiki publication/completion. Rejection preserves already-merged truth while blocking publication/completion. Restart preserves authority and receipts and cannot repeat a recorded merge. This does not assert that #73's not-yet-delivered assignment mode is active or required.

**Activation and supersession.** Source merge, operator installation, wiki publication and pinned-brain refresh are separate facts. The operator separately installs the accepted version, records its installed identity and provisions reviewed inputs before resuming affected jobs.

Installation dry-run is non-mutating for the installation and operator-owned state; it still builds artifacts in the source checkout. Configuration, runtime HOME, retained commits, session histories, signed state, receipts and recovery artifacts survive cutover; no live mixed-version cutover is authorized.

This retains the native-policy decision from checkpoint `81a7208873096665897245c38ee8550f80a05e39` as adapted by [#59](https://github.com/axolotl-logic-io/ecosystem/issues/59), not its old subtree or scheduling rules. It explicitly supersedes first-controlled-issue scheduling, blanket queue-off/launch prerequisites, session-reset requirements and historical install/provision/STOP restrictions. The remaining documentation in [#122](https://github.com/axolotl-logic-io/ecosystem/issues/122) is ordinary backlog work, not a prerequisite for unrelated delivery. It needs no ceremonial binary reinstall, automatic retry of #59, repeat source merge, production release or deployment. Ordinary supported-runtime provisioning still applies when affected jobs actually launch.

**Evidence and delivery.** [Source identities, implementation paths and bounded offline evidence](Reimagined-Pipeline#runtime-source-and-offline-evidence) distinguish #59's historical merge/reviewed head from current source. The [source runtime guide](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/runtime/README.md) carries the pinned API evidence; its historical no-wiki/task wording is not this continuation's checkout status. Existing policy/provider/startup/history/fixture and installer tests remain under the unchanged `mise //apps/issue-pipeline:check` gate; opt-in native no-generation proof is separate. Fake and native no-generation proof is not a live provider smoke test. This record claims no new full-gate run, installation or wiki publication; validation needs no real model/provider, GitHub test mutations or production database.

Both intended pages and their resulting private-wiki diff must pass ordinary wiki-only hardening and configured wiki/link checks. Record the exact wiki revision separately from historical/current source evidence. Revision-bound Security must clear that exact wiki revision before publication and completion; neither a source merge nor this documentation record substitutes for clearance.

## Shared session decisions

- [`worktrees-and-branches`](Pipeline-Job-Contract#worktrees-and-branches)
- [`writers-make-no-load`](Pipeline-Job-Contract#writers-make-no-load)
- [`unrelated-fixes-allowed`](Pipeline-Job-Contract#unrelated-fixes-allowed)

## Documentation evidence and operator actions

- [Source audit and individual restoration dispositions](Pipeline-Documentation-Audit)
- [Quiescent installation and useful restart](Reimagined-Pipeline#cutover)
- [Independent source/install/publication/brain records](Reimagined-Pipeline#independent-effect-records)
- [Explicit retained-work recovery](Pipeline-Job-Contract#operator-recovery-procedure)

The historical `one-account-signed-comments` anchor is retained for incoming links; its current meaning is **merge-account authorship and editor provenance**, not a return to single-account authority. Historical recommendations do not override current source or caller-owned dispatch.

## Related target decisions

Project-buddy's [decisions](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions), [code and tooling](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Code-and-tooling) and [release/integration policy](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Accounts) remain target-owned. They do not establish ecosystem site or deployment policy; ecosystem source uses `main` and has no production deployment.
