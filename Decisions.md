# Ecosystem pipeline decisions

Each decision has a stable slug used by issues and code comments. Ecosystem owns pipeline decisions; project-buddy owns its product, site and target-specific decisions. The current ecosystem contribution rules live in [root `AGENTS.md`](https://github.com/axolotl-logic-io/ecosystem/blob/main/AGENTS.md). Historical decision descriptions do not replace those rules or establish what runtime is installed.

Paths in pipeline pages refer to the pipeline source or installed root as each page specifies, not to `apps/web/`. Link to decisions by page and heading anchor. Accepted historical API and file names remain unchanged pending a separately reviewed cutover update.

## Pipeline code and tooling — ecosystem

- [`tests-pin-promised-behaviour`](Decisions-Code-and-tooling#tests-pin-promised-behaviour)
- [`pipeline-tests-bounded`](Decisions-Code-and-tooling#pipeline-tests-bounded)
- [`sandbox-ready-jobs`](Decisions-Code-and-tooling#sandbox-ready-jobs)

## Reimagined pipeline — ecosystem

- [`author-maintains-gherkin`](Reimagined-Pipeline#author-maintains-gherkin)
- [`trusted-inputs-revision`](Reimagined-Pipeline#trusted-inputs-revision)
- [`implementor-owns-the-change`](Reimagined-Pipeline#implementor-owns-the-change)
- [`verify-runs-repo-checks`](Reimagined-Pipeline#verify-runs-repo-checks)
- [`reviewer-hardens-before-merge`](Reimagined-Pipeline#reviewer-hardens-before-merge)
- [`security-review-after-merge`](Reimagined-Pipeline#security-review-after-merge)
- [`approval-is-for-one-revision`](Reimagined-Pipeline#approval-is-for-one-revision)
- [`deterministic-merge-and-publish`](Reimagined-Pipeline#deterministic-merge-and-publish)
- [`simple-target-bound-merge`](Reimagined-Pipeline#simple-target-bound-merge)
- [`no-session-budgets`](Reimagined-Pipeline#no-session-budgets)
- [`usage-telemetry-kept`](Reimagined-Pipeline#usage-telemetry-kept)
- [`caller-assigns-the-work`](Reimagined-Pipeline#caller-assigns-the-work)
- [`prompts-live-in-the-wiki`](Reimagined-Pipeline#prompts-live-in-the-wiki)
- [`claims-without-race-wait`](Reimagined-Pipeline#claims-without-race-wait)
- [`prerequisite-holds`](Reimagined-Pipeline#prerequisite-holds)
- [`three-configurable-models`](Reimagined-Pipeline#three-configurable-models)
- [`legacy-issues-migrate`](Reimagined-Pipeline#legacy-issues-migrate)

## Pipeline design and history — ecosystem

- [`allow-listed-input`](Issue-Pipeline#allow-listed-input)
- [`deterministic-ops-tool`](Issue-Pipeline#deterministic-ops-tool)
- [`state-comment-on-the-issue`](Issue-Pipeline#state-comment-on-the-issue)
- [`labels`](Issue-Pipeline#labels)
- [`stop-labels`](Issue-Pipeline#stop-labels)
- [`leases-and-recovery`](Issue-Pipeline#leases-and-recovery)
- [`worktrees-and-branches`](Issue-Pipeline#worktrees-and-branches)
- [`triage`](Issue-Pipeline#triage)
- [`implementer-handoff`](Issue-Pipeline#implementer-handoff)
- [`three-lens-review`](Issue-Pipeline#three-lens-review)
- [`bounded-fix-loop`](Issue-Pipeline#bounded-fix-loop)
- [`token-allocation`](Issue-Pipeline#token-allocation)
- [`budgets-bound-context`](Issue-Pipeline#budgets-bound-context)
- [`wrap-up-at-175k`](Issue-Pipeline#wrap-up-at-175k)
- [`sonnet-compaction-default`](Issue-Pipeline#sonnet-compaction-default)
- [`verification`](Issue-Pipeline#verification)
- [`commands-leave-no-processes`](Issue-Pipeline#commands-leave-no-processes)
- [`one-account-signed-comments`](Issue-Pipeline#one-account-signed-comments)
- [`merge-by-script`](Issue-Pipeline#merge-by-script)
- [`sync-only-at-merge`](Issue-Pipeline#sync-only-at-merge)
- [`merge-order`](Issue-Pipeline#merge-order)
- [`conflicts-never-stop`](Issue-Pipeline#conflicts-never-stop)
- [`lanes`](Issue-Pipeline#lanes)
- [`claim-comments`](Issue-Pipeline#claim-comments)
- [`linked-draft-prs`](Issue-Pipeline#linked-draft-prs)
- [`no-skip-label`](Issue-Pipeline#no-skip-label)
- [`spec-step`](Issue-Pipeline#spec-step)
- [`wiki-docs`](Issue-Pipeline#wiki-docs)
- [`per-repo-config-kept-local`](Issue-Pipeline#per-repo-config-kept-local)
- [`installed-not-merged`](Issue-Pipeline#installed-not-merged)
- [`spec-reads-practices`](Issue-Pipeline#spec-reads-practices)
- [`base-branch-may-differ-from-default`](Issue-Pipeline#base-branch-may-differ-from-default)
- [`spawn-cap`](Issue-Pipeline#spawn-cap)
- [`stage-carry`](Issue-Pipeline#stage-carry)
- [`sweep-driver`](Issue-Pipeline#sweep-driver)
- [`stage-job-control`](Issue-Pipeline#stage-job-control)
- [`security-review`](Issue-Pipeline#security-review)
- [`security-skip-unchanged`](Issue-Pipeline#security-skip-unchanged)
- [`review-keeps-on-clean-rebase`](Issue-Pipeline#review-keeps-on-clean-rebase)
- [`credential-isolation-limit`](Issue-Pipeline#credential-isolation-limit)
- [`stage-jobs-replace-lanes`](Issue-Pipeline#stage-jobs-replace-lanes)
- [`orchestrator-watchdog`](Issue-Pipeline#orchestrator-watchdog)
- [`wiki-flows`](Issue-Pipeline#wiki-flows)
- [`stacked-branches`](Issue-Pipeline#stacked-branches)
- [`rate-limit-defers`](Issue-Pipeline#rate-limit-defers)
- [`orchestrator-closes-parents`](Issue-Pipeline#orchestrator-closes-parents)
- [`no-file-lists`](Issue-Pipeline#no-file-lists)
- [`unrelated-fixes-allowed`](Issue-Pipeline#unrelated-fixes-allowed)
- [`writers-make-no-load`](Issue-Pipeline#writers-make-no-load)
- [`roles-6-10-scope`](Issue-Pipeline#roles-6-10-scope)
- [`spec-extends-changed-interfaces`](Issue-Pipeline#spec-extends-changed-interfaces)
- [`spec-checks-in-session`](Issue-Pipeline#spec-checks-in-session)
- [`spec-read-ledger`](Issue-Pipeline#spec-read-ledger)
- [`spec-practices-digest`](Issue-Pipeline#spec-practices-digest)

## Role split design and history — ecosystem

- [`sync-at-edges`](Pipeline-Roles#sync-at-edges)
- [`roles-6-10-scope`](Pipeline-Roles#roles-6-10-scope)
- [`no-work-skips-stages`](Pipeline-Roles#no-work-to-do-proposed-no-work-skips-stages)

## Related decisions — project-buddy

These links name project-buddy's canonical decisions, not ecosystem branch or site policy:

- [All project-buddy decisions](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions)
- [Code and tooling](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Code-and-tooling), including the shared principles and historical monorepo decision:
  - [`test-code-in-test`](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Code-and-tooling#test-code-in-test)
  - [`agents-md-holds-the-rules`](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Code-and-tooling#agents-md-holds-the-rules)
  - [`practices-cover-all-code`](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Code-and-tooling#practices-cover-all-code) (retired; not current guidance)
  - [`aposd-and-strict-typing`](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Code-and-tooling#aposd-and-strict-typing)
  - [`biome-for-lint-and-format`](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Code-and-tooling#biome-for-lint-and-format)
  - [`biome-infos-fail`](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Code-and-tooling#biome-infos-fail)
  - [`biome-config-authoritative`](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Code-and-tooling#biome-config-authoritative)
  - [`best-practice-over-lint`](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Code-and-tooling#best-practice-over-lint)
  - [`flakes-are-failures`](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Code-and-tooling#flakes-are-failures)
  - [`web-tests-under-load`](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Code-and-tooling#web-tests-under-load)
  - [`monorepo-layout`](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Code-and-tooling#monorepo-layout) (historical project-buddy layout; pipeline source has moved to [ecosystem](https://github.com/axolotl-logic-io/ecosystem))
- Target-specific [release workflow](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Accounts#release-workflow) and [integration branch](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Accounts#integration-branch) remain project-buddy decisions. Ecosystem source uses `main` and has no production deployment.
