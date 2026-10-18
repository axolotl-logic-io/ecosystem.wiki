This page is the target design for the reimagined issue pipeline: a rewrite with four stages, three model roles and a merge that is code only. **It is not installed yet.** Until the operator installs it at cutover, the pipeline that runs is the one on [Issue pipeline](Issue-Pipeline), [Running the issue pipeline](Running-the-Issue-Pipeline), [Agent labels](Agent-Labels), [Token spend](Token-Spend) and [Pipeline roles](Pipeline-Roles). Those pages stay accurate for the installed version until the cutover rewrites them.

The design was settled by the operating session in automatic mode on 2026-10-18, from Axlog's plan for the rewrite. It says what the pipeline must do and what it must never do. It leaves the code's structure to the implementation, except where a decision below names it.

## Goal

The goal is unchanged: take each allowed user's issue to a merged pull request with no human in the loop. The rewrite keeps the safety rules and drops the machinery that grew around the old roles: triage, the spec writer, review lenses, session budgets and handoffs, lanes and the escalation agent.

## Stages and roles

An issue moves through four stages:

```text
author ──Gherkin──> implement ──verified, pushed──> review ──approve──> merge ──merged, published──> done
```

It goes back when something changes or fails:

- **Questions:** the author asks, and the issue waits at `author` for an allowed user's answer.
- **Changes requested:** `review` sends the issue to `implement` with the findings.
- **A failure at merge:** a conflict, a failed retest, a failed CI check or a failed wiki check sends the issue from `merge` to `implement`.
- **A new head after approval:** any code or wiki change after the review, such as the merge job's own clean rebase, sends the issue from `merge` to `review`.
- **New input:** a change to the trusted inputs sends the issue from any stage to `author`.

| Stage | Who works | What it produces |
|---|---|---|
| `author` | The author, a model session that reads only | One signed Gherkin comment on the issue, or questions |
| `implement` | The implementor, a model session that writes | Commits on the issue's code and wiki branches, verified and pushed |
| `review` | The reviewer, one model session that reads only | One signed review comment on the PR, with a verdict |
| `merge` | Deterministic code, with no model session | The squash merge and the published wiki commits |

Gherkin is the plain-text `Feature`, `Scenario`, `Given`, `When`, `Then` notation for behaviour. Only three model roles exist: author, implementor and reviewer. Each stage is plain code that runs its ops and at most its one role; the rewrite adds no state-machine framework to replace the old one.

## Design

### `author-maintains-gherkin`

The author reads the issue as the pipeline filters it, the repo's `AGENTS.md` and the wiki. It then does one of two things:

- writes the issue's behaviour as Gherkin in one signed comment on the issue, or updates that comment in place when the issue changed, so GitHub keeps its edit history;
- asks its questions and labels the issue `agent:needs-info`.

The author doesn't approve its own Gherkin or wait for anyone to approve it. It doesn't split issues, write tests or stubs, or add Gherkin files to the repo. The repo's use cases and [`use-cases-drive-tests`](Decisions-Code-and-tooling#use-cases-drive-tests) are unaffected.

The implementor and the reviewer read the Gherkin from that comment. A comment counts as the Gherkin only when it carries the pipeline's marker and the pipeline's account wrote it.

### `trusted-inputs-revision`

The Gherkin comment records the revision of the trusted inputs it was written from: the issue's title and body and the comments of allowed users who are still collaborators ([`allow-listed-input`](Issue-Pipeline#allow-listed-input)). When those inputs change, the issue goes back to the author, whatever stage it is at, and the author updates the Gherkin if the change needs it. An approval given before the change no longer holds ([`approval-is-for-one-revision`](#approval-is-for-one-revision)).

Only trusted human input wakes the author:

- A visitor's comment never changes the revision, so a visitor can't make the pipeline re-author or re-review.
- No comment the pipeline wrote changes it: state, claim, Gherkin, review, stop and usage comments, and the comment markers of the installed version, which the rewrite still recognizes. None of them ever counts as a person's input.
- A comment an allowed user posts keeps counting as theirs, including an answer posted for them by their own operating session, since only the pipeline's marker makes a comment the pipeline's ([`one-account-signed-comments`](Issue-Pipeline#one-account-signed-comments)).

The merge job checks the revision again just before it merges, so an input that changed after the review holds the merge back at once. It doesn't wait for the orchestrator's next tick to notice.

### `implementor-owns-the-change`

The implementor reads `AGENTS.md` and the Gherkin, then makes the change on the issue's branch:

- It starts from the work already on the branch, keeping what fits the Gherkin and changing or removing the rest.
- It writes the code and the tests.
- It updates the wiki pages the change affects. That is part of its job, so its stage writes both the code checkout and the wiki checkout.
- It resolves rebase conflicts, fixes failing checks and answers the reviewer's findings.

It commits only through `pipeline_commit`, and the job pushes. The rules that already bound writers still apply: [`unrelated-fixes-allowed`](Issue-Pipeline#unrelated-fixes-allowed), [`writers-make-no-load`](Issue-Pipeline#writers-make-no-load) and [`conflicts-never-stop`](Issue-Pipeline#conflicts-never-stop).

### `verify-runs-repo-checks`

The job verifies the implementor's work, never the implementor's reply. Verification runs the repo's configured commands, the lockfile and migration safeguards, and `wiki-check` for a change that touches the wiki.

The mechanical test rules go: the spec's failing tests and stubs, `fails-before-fix` and the requirement for new tests. The reviewer judges whether the tests are enough for the Gherkin.

The pipeline's own automated tests use a fake pi and a mock model, never a real model ([`pipeline-tests-bounded`](Decisions-Code-and-tooling#pipeline-tests-bounded)).

### `one-review-session`

Each review round is exactly one reviewer session. It reads the Gherkin, `AGENTS.md`, the code diff and the wiki diff, and the previous round's findings. It judges correctness, the tests, whether the change does what the Gherkin says, and the four security categories: `user-harm`, `rights`, `financial-harm` and `abuse-risk`.

A security finding stops the issue with that category's stop label, even when the verdict says approve. Otherwise `approve` sends the issue to `merge`, and `changes` sends it back to `implement` with the findings, up to `maxFixRounds` rounds.

There are no lenses, aggregator, separate acceptance or security sessions, or rules that skip a review. The reply is checked only by the schema of its structured output.

### `approval-is-for-one-revision`

An approval holds for the exact revision the reviewer saw: the code head, the wiki head and the trusted-inputs revision. The merge job merges the code, and publishes the wiki, only while all three still match.

- **A change after review voids the approval.** That includes a code or wiki commit, a resolved conflict, a check fix, and the merge job's own clean rebase onto a newer base, even when verification then passes. The issue goes back to the reviewer on the resulting head before it merges.
- **An unchanged head keeps its approval.** That is the same revision the reviewer saw, not a skip for a head that changed.
- **A wiki correction after the code merged is reviewed too.** When publishing needs new wiki commits after the code merge, the reviewer sees them before they are published. That the code already merged is not permission to publish an unreviewed wiki.

The final merge window is serialized: one issue at a time rebases, verifies, is reviewed again if needed, and merges. That issue may keep its place at the head of the merge queue while it is reviewed again, so other merges don't push it behind the base in a loop. The merge job records the code, wiki and input revisions it merged.

This replaces [`review-keeps-on-clean-rebase`](Issue-Pipeline#review-keeps-on-clean-rebase) and the rule in [`merge-by-script`](Issue-Pipeline#merge-by-script) that a clean rebase after a lost merge race re-runs only the tests.

### `deterministic-merge-and-publish`

Merge and wiki publishing are code, never a model session, so no model runs in a job that holds merge credentials. The merge job checks the approval, the merge order, the base, the wiki rebase and its `wiki-check`, and CI when the config requires it. It then squash-merges with the head matched (`--match-head-commit`), publishes the reviewed wiki commits, and closes the issue as merged.

A conflict, a failed retest, a failed CI check or a failed wiki check goes back to `implement` with what failed. These returns are bounded by `maxSyncs` and `maxConflictFixes`.

[`credential-isolation-limit`](Issue-Pipeline#credential-isolation-limit) still applies. Sessions get no GitHub token, but a session with a shell can still use the account's own login, and the rewrite doesn't enforce keyring isolation.

### `no-session-budgets`

The product no longer limits a session's context. These go: `contextLimits`, the soft-limit steer and the hard stop, writer handoffs and continuations, the wrap-up prompts, the watchdog's budget kills, and the heuristic steers for repeated reading and repeated tool failures.

Bounds come from the round limits (`maxFixRounds`, `maxCiFixes`, `maxConflictFixes`, `maxSyncs`), the bounded restart of a dead job (`maxResumes`), and the wall-clock timeouts on commands and sessions. Each stop still gets its own `agent:stopped-<control>` label and a comment naming the control, the reason and how to resume ([`stop-labels`](Issue-Pipeline#stop-labels)).

### `usage-telemetry-kept`

Removing budgets doesn't remove the records of what sessions spend. The rewrite keeps the context log (`context.jsonl`), the attribution of cost, sessions, commits and pushes to each other (session keys, commit trailers and push records), and the spend reports where they still fit the new roles. They are records, not budgets: nothing stops a session or an issue for what it spent. [Token spend](Token-Spend) describes the records as installed today.

### `claims-without-race-wait`

The orchestrator is the only process that claims issues for a repo. A claim is still a signed claim comment with a lease, and a live lease still keeps other claimants off the issue ([`claim-comments`](Issue-Pipeline#claim-comments), [`leases-and-recovery`](Issue-Pipeline#leases-and-recovery)). The random wait before a claim counts goes, since no second claimant races it.

### `prerequisite-holds`

An issue whose `after` mark names an open prerequisite is held until that prerequisite is done. Branch stacking, which started a dependent on its prerequisite's unmerged branch ([`stacked-branches`](Issue-Pipeline#stacked-branches)), isn't part of the target and may be removed.

The author never splits an issue. The deterministic close of a parent issue whose sub-issues are finished ([`orchestrator-closes-parents`](Issue-Pipeline#orchestrator-closes-parents)) isn't removed only for that reason, so issues grouped by hand keep it where it is inexpensive to keep.

### `three-configurable-models`

The config names a model for each role: author, implementor and reviewer. A config written for the installed version keeps working. Its model ids carry over to the new roles through an explicit mapping with documented fallbacks; the pipeline never invents a model id or silently replaces the configured choice. A config field the rewrite no longer uses is ignored with a warning, not refused.

### `legacy-issues-migrate`

An issue the installed version was working on keeps its branch, its PR and its wiki branch. Its saved state migrates to `author`, so it gets a Gherkin comment first, and then goes to `implement`. The implementor builds on the existing branch work, and the job verifies the result afresh: tests the old pipeline wrote or reported passing don't let the issue skip verification or review. The old pipeline's comments stay on the issue as history.

## Rules kept

The rewrite keeps these rules from [Issue pipeline](Issue-Pipeline) unchanged:

- Code, not prompts, enforces the allow-list and the collaborator check ([`allow-listed-input`](Issue-Pipeline#allow-listed-input)).
- Every pipeline comment is signed and carries the pipeline's marker ([`one-account-signed-comments`](Issue-Pipeline#one-account-signed-comments)).
- GitHub is the only source of truth; local files are a disposable cache ([`state-comment-on-the-issue`](Issue-Pipeline#state-comment-on-the-issue)).
- No model session gets a GitHub token, and merges match the head they were checked on ([Job boundaries](Issue-Pipeline#job-boundaries)).
- A job saves what a checkout left uncommitted before it removes the checkout, and never applies it on its own.
- Writers make no artificial load, and a command leaves no process behind ([`writers-make-no-load`](Issue-Pipeline#writers-make-no-load), [`commands-leave-no-processes`](Issue-Pipeline#commands-leave-no-processes)).
- Every loop has a limit, and a stop is a failed control with its own label ([`stop-labels`](Issue-Pipeline#stop-labels)).
- A provider's rate limit or a transport error defers the issue and the orchestrator backs off; it is not a stop ([`rate-limit-defers`](Issue-Pipeline#rate-limit-defers)).
- The config's setup and teardown commands run as today.
- The pipeline runs from an installed copy, and the install refuses dirty checkouts and backs up what it replaces ([`installed-not-merged`](Issue-Pipeline#installed-not-merged)).
- No file is off limits because of what it is, and the only content-based stops are the security categories ([Rules](Issue-Pipeline#rules)).

## What the rewrite removes

| Removed | Replaced by |
|---|---|
| Triage, the spec writer, splitting, spec tests and stubs | The author's Gherkin comment |
| Three review lenses, the aggregator, re-reviewers and check-fix reviewers | One reviewer session per round |
| The acceptance and security sessions | The same reviewer session |
| `fails-before-fix` and the required new tests | The reviewer's judgment of the tests |
| Review skips: patch-id keeps, the security skip and the tests-only retest | `approval-is-for-one-revision` |
| Context limits, handoffs, continuations and budget kills | Round limits, dead-job restarts and timeouts |
| The heuristic steers for repeated reading and failing tools | Dead-job restarts and timeouts |
| The escalation agent | Stop labels and their comments |
| Lanes, the sweep and its schedules | The orchestrator's stage jobs |
| The reply-check framework | Schema validation of each structured reply |
| The random claim wait | One orchestrator per repo |

## Cutover

Merging the rewrite changes nothing that runs, as with every pipeline change ([`installed-not-merged`](Issue-Pipeline#installed-not-merged)). The operator installs it only once its review and tests pass. At cutover the pages linked at the top of this page are rewritten for the new pipeline, and the decisions this page replaces are marked superseded there. Until then, read them as the record of the installed version.
