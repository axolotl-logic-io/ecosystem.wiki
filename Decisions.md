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
- [`verify-runs-repo-checks`](Reimagined-Pipeline#verify-runs-repo-checks)
- [`reviewer-hardens-before-merge`](Reimagined-Pipeline#reviewer-hardens-before-merge)
- [`security-review-after-merge`](Reimagined-Pipeline#security-review-after-merge)
- [`approval-is-for-one-revision`](Reimagined-Pipeline#approval-is-for-one-revision)
- [`deterministic-merge-and-publish`](Reimagined-Pipeline#deterministic-merge-and-publish)
- [`base-branch-may-differ-from-default`](Reimagined-Pipeline#base-branch-may-differ-from-default)
- [`simple-target-bound-merge`](Reimagined-Pipeline#simple-target-bound-merge)
- [`bounded-merge-confirmation`](Reimagined-Pipeline#bounded-merge-confirmation)
- [`merge-order`](Reimagined-Pipeline#merge-order)
- [`no-session-budgets`](Reimagined-Pipeline#no-session-budgets)
- [`usage-telemetry-kept`](Reimagined-Pipeline#usage-telemetry-kept)
- [`caller-assigns-the-work`](Reimagined-Pipeline#caller-assigns-the-work)
- [`stage-job-control`](Reimagined-Pipeline#stage-job-control)
- [`prompts-live-in-the-wiki`](Reimagined-Pipeline#prompts-live-in-the-wiki)
- [`claims-without-race-wait`](Reimagined-Pipeline#claims-without-race-wait)
- [`prerequisite-holds`](Reimagined-Pipeline#prerequisite-holds)
- [`three-configurable-models`](Reimagined-Pipeline#three-configurable-models)
- [`allow-listed-input`](Reimagined-Pipeline#allow-listed-input)
- [`one-account-signed-comments`](Reimagined-Pipeline#one-account-signed-comments)
- [`separate-development-and-merge-accounts`](Reimagined-Pipeline#separate-development-and-merge-accounts)
- [`state-comment-on-the-issue`](Reimagined-Pipeline#state-comment-on-the-issue)
- [`declared-runtime-toolchain`](Reimagined-Pipeline#declared-runtime-toolchain)
- [`credential-isolation-limit`](Reimagined-Pipeline#credential-isolation-limit)
- [`commands-leave-no-processes`](Reimagined-Pipeline#commands-leave-no-processes)
- [`rate-limit-defers`](Reimagined-Pipeline#rate-limit-defers)
- [`per-repo-config-kept-local`](Reimagined-Pipeline#per-repo-config-kept-local)
- [`installed-not-merged`](Reimagined-Pipeline#installed-not-merged)

### declared-runtime-toolchain

Use one declared **non-secret** `runtime.toolchainEnv` for the native version probe, Pi and ordinary session tool/check descendants. A probe-only real-node PATH fix leaves npm/mise/checks broken when HOME-relative shims lose their installs or trust state. Declare absolute POSIX PATH entries and HOME-independent `MISE_DATA_DIR`, `MISE_STATE_DIR`, `MISE_CACHE_DIR`, `MISE_CONFIG_DIR` and `MISE_GLOBAL_CONFIG_FILE`; the closed schema rejects other variables. Default `{}` retains an already HOME-independent inherited toolchain. Preserve selected versions and mise locations by explicit operator provisioning, not automatic HOME discovery, profile copying, installation or trust commands.

The dedicated HOME and private generated agent settings still isolate model configuration. Credential filtering, explicit model credentials, disabled personal/project Pi resource discovery and pre-prompt native policy checks remain unchanged; parent job/ops environments and the read-only Git subagent's minimal environment are not modified. Runtime HOME is configuration isolation, **not an OS or credential sandbox**. Equivalence is measured in the same checkout/cwd, not by importing personal Pi resources or npm configuration. Source delivery installs, activates and deploys nothing.

Probe refusals retain required Pi 1.2.0 plus exit status (or unavailable normal status and spawn/timeout/signal cause). Redact known credential values before truncation, remove terminal escapes/unsafe controls, then report at most 2048 UTF-8 bytes of stderr with explicit truncation/empty indication; never attach raw stderr or the child-process Error. This is useful bounded diagnosis, not universal unknown-secret detection. See the [runtime design](Reimagined-Pipeline#declared-runtime-toolchain) and [session contract](Pipeline-Job-Contract#runtime-home-and-toolchain).

## Shared session decisions

- [`worktrees-and-branches`](Pipeline-Job-Contract#worktrees-and-branches)
- [`writers-make-no-load`](Pipeline-Job-Contract#writers-make-no-load)
- [`unrelated-fixes-allowed`](Pipeline-Job-Contract#unrelated-fixes-allowed)

## Related target decisions

Project-buddy's [decisions](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions), [code and tooling](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Code-and-tooling) and [release/integration policy](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Accounts) remain target-owned. They do not establish ecosystem site or deployment policy; ecosystem source uses `main` and has no production deployment.
