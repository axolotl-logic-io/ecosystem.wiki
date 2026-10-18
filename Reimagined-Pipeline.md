This page is the target design for the reimagined issue pipeline: a rewrite with four serialized stages and three model roles: Author, Developer and Reviewer. The Reviewer hardens the change, integrates it, then performs a final security-only review of the merged result. Actual merge and publication mutations remain deterministic. **It is not installed yet.** Until the operator installs it at cutover, the pipeline that runs is the one on [Issue pipeline](Issue-Pipeline), [Running the issue pipeline](Running-the-Issue-Pipeline), [Agent labels](Agent-Labels), [Token spend](Token-Spend) and [Pipeline roles](Pipeline-Roles). Those pages stay accurate for the installed version until the cutover rewrites them.

The design was settled by the operating session in automatic mode on 2026-10-18, from Axlog's plan for the rewrite. It says what the pipeline must do and what it must never do. It leaves the code's structure to the implementation, except where a decision below names it.

## Goal

The goal is unchanged: take each allowed user's issue to a merged pull request with no human in the loop. The rewrite keeps the safety rules and drops the machinery that grew around the old roles: triage, the spec writer, review lenses, session budgets and handoffs, lanes and the escalation agent.

## Stages and roles

An issue moves through four stages:

```text
author ──Gherkin──> implement ──draft, pushed──> review [harden] ──hardened──> merge [integrate → check → merge → security review → publish] ──> done
```

It goes back when something changes or fails:

- **Questions:** the author asks, and the issue waits at `author` for an allowed user's answer.
- **Design and correctness defects:** the Reviewer fixes them during hardening. The final session does not repeat that work or request another design pass.
- **Security findings:** the final security review, run on the merged result, stops the issue for one of the existing security categories before wiki publication and completion.
- **A failure at merge:** the Reviewer resolves integration conflicts or check failures in its integration state, within the configured bounds. Product ambiguity stops for an answer; it is not permission to weaken the requirements or the checks.
- **Unexpected movement after approval:** external code or wiki changes invalidate the approval. The Reviewer's own final synchronization, conflict resolutions and check fixes are recorded separately and checked deterministically, without another model review.
- **New input:** a change to the trusted inputs sends the issue from any stage to `author`.

| Stage | Who works | What it produces |
|---|---|---|
| `author` | The author, a model session that reads only | One signed Gherkin comment on the issue, or questions |
| `implement` | The Developer, a model session that writes | Code, tests and wiki commits, pushed as a draft |
| `review` | The Reviewer: writable hardening | A checked, pushed hardening revision and a ready PR |
| `merge` | The Reviewer: integration, then a fresh read-only security review, with deterministic credentialed ops | A final checked revision, the squash merge, one signed security verdict on the merged result, and published wiki commits |

Gherkin is the plain-text `Feature`, `Scenario`, `Given`, `When`, `Then` notation for behaviour. Only three model roles exist: Author, Developer and Reviewer. Existing serialized `implement`/`implementor` names may remain for compatibility. Integration is a Reviewer state, not a fourth model role. Each stage remains plain code that runs its ops and at most its one role; the rewrite adds no state-machine framework.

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

The merge job checks the revision again just before it merges, so an input that changed after hardening holds the merge back at once. It doesn't wait for the caller's next dispatch to notice.

### `implementor-owns-the-change`

The implementor reads `AGENTS.md` and the Gherkin, then makes the change on the issue's branch:

- It starts from the work already on the branch, keeping what fits the Gherkin and changing or removing the rest.
- It writes the code and the tests.
- It updates the wiki pages the change affects. That is part of its job, so its stage writes both the code checkout and the wiki checkout.
- It may run targeted checks while building, but the Reviewer owns mandatory hardening and its fixes.
- It does not synchronize at entry, on resume or during development. Branch synchronization is deferred to the Reviewer's final integration state.
- Its PR stays a draft until hardening passes.

It commits only through `pipeline_commit`, and the job pushes. The rules that already bound writers still apply: [`unrelated-fixes-allowed`](Issue-Pipeline#unrelated-fixes-allowed), [`writers-make-no-load`](Issue-Pipeline#writers-make-no-load) and [`conflicts-never-stop`](Issue-Pipeline#conflicts-never-stop).

### `verify-runs-repo-checks`

The job verifies the work, never a model's assertion that it passed. Reviewer hardening runs the repo's configured commands, the lockfile and migration safeguards, and `wiki-check` for a change that touches the wiki. Final integration checks the exact resulting heads after synchronization or conflict/check fixes. An unchanged exact head may retain its successful verification; a changed head cannot.

The mechanical test rules go: the spec's failing tests and stubs, `fails-before-fix` and the requirement for new tests. Reviewer hardening judges whether the tests are enough for the Gherkin and fixes the design and correctness issues. The final session does not reassess them.

The pipeline's own automated tests use a fake pi and a mock model, never a real model ([`pipeline-tests-bounded`](Decisions-Code-and-tooling#pipeline-tests-bounded)).

### `reviewer-hardens-before-merge`

The Reviewer first enters a writable hardening state. It reads the Gherkin and the change adversarially, adds useful regression and edge-case tests, fixes underlying defects and runs the configured checks. It may commit code and wiki changes through `pipeline_commit`. It does not synchronize with the base here.

Hardening is not making the output look green. It must not weaken requirements, assertions, coverage, check commands, lint or type rules to evade a failure. A genuinely wrong test can be corrected with evidence. An unresolved product requirement goes back for an answer rather than being invented. The exact pushed code, wiki and trusted-input revision that passed hardening is checkpointed, so interruption does not discard completed work.

### `security-review-after-merge`

Hardening authorizes integration; no model approves the change before it merges. Once the PR is squash-merged into the integration branch and GitHub confirms the merge commit, the Reviewer runs exactly one fresh read-only **security review**, without write tools, commit authority or a token. It reads the merge commit's own diff (conflict resolutions included), the final wiki change, the Gherkin and `AGENTS.md`, as context for the four security categories: `user-harm`, `rights`, `financial-harm` and `abuse-risk`.

This session consists entirely of security review. Hardening is trusted to do and fix the design, correctness and test-adequacy work; there is no second design or acceptance pass and no generic changes verdict. Its structured reply reports a security category and reason, or no finding. The pipeline records the outcome against the exact merged revision. A finding stops the issue with that category's label before the wiki is published or the issue is closed. The code is already in the integration branch: the stop says so, nothing rolls it back, and `main` is untouched. Lifting the stop does not re-run the review on the same rejected revision; remediation needs a new revision or a separate issue. Wiki publication and completion, including any replay of a partial completion, require a recorded approval of the exact merged revision. A wiki-only change gets the same review of its final wiki change before publication.

There are no lenses, aggregator or separate acceptance session. Structured output validates the security reply, and revision guards discard a verdict if the code, wiki or trusted inputs moved while the session ran.

### `approval-is-for-one-revision`

The hardening checkpoint records exactly the code head, wiki head and trusted-input revision that passed hardening. That record never changes to imply that later conflict resolutions were hardened.

The serialized integration window belongs to the issue at the head of the merge queue. Only here does the Reviewer synchronize the code and wiki branches. It resolves conflicts and fixes resulting check failures within the configured limits, then checks the exact resulting heads. Those own integration changes do **not** trigger another model review. Their receipt binds the hardened revision to the final integrated and checked revision; the deterministic merge guard uses that bound revision. The security review after the merge covers the result. Public summaries distinguish hardened, integrated and security-reviewed revisions. A later review from integration to main is separate.

An unchanged revision keeps its approval. Unexpected external code or wiki movement is not an own integration and invalidates approval. Trusted input cannot change across an integration receipt: it always returns the issue to the Author. After code is merged, no further code push is allowed; wiki-only completion and recovery keep their authoritative merge provenance and checked-publication guards.

This supersedes the earlier target rule that every clean rebase or conflict resolution required a model re-review. It does not relax exact-head checking, merge-queue ordering or trusted-input guards.

### `deterministic-merge-and-publish`

Actual merge, wiki publication and issue completion are deterministic ops, not model commands. The Reviewer may run a bounded writer session for integration work, but its environment receives no GitHub token or merge authority; the credentialed job alone performs the mutations.

The job checks the approval chain, merge order, base, exact final checked heads, wiki checks and CI when configured. It squash-merges with the head matched (`--match-head-commit`), publishes the checked wiki commits and closes the issue. It records authoritative GitHub merge provenance. Partial completion replays finish/publication safely, without another code merge or unnecessary model session.

Synchronization, conflict resolution and check-fix loops retain their configured bounds, including `maxSyncs`, `maxConflictFixes` and `maxCiFixes`. They remain in the Reviewer's integration state, rather than bouncing the issue to the Developer.

[`credential-isolation-limit`](Issue-Pipeline#credential-isolation-limit) still applies. Sessions get no GitHub token, but a session with a shell can still use the account's own login, and the rewrite doesn't enforce keyring isolation.

### `no-session-budgets`

The product no longer limits a session's context. These go: `contextLimits`, the soft-limit steer and the hard stop, writer handoffs and continuations, the wrap-up prompts, the watchdog's budget kills, and the heuristic steers for repeated reading and repeated tool failures.

Bounds come from the configured check-fix, conflict and synchronization limits (`maxCiFixes`, `maxConflictFixes`, `maxSyncs`), the bounded restart of a dead job (`maxResumes`), and the wall-clock timeouts on commands and sessions. Each stop still gets its own `agent:stopped-<control>` label and a comment naming the control, the reason and how to resume ([`stop-labels`](Issue-Pipeline#stop-labels)).

### `usage-telemetry-kept`

Removing budgets doesn't remove the records of what sessions spend. The rewrite keeps the context log (`context.jsonl`), the attribution of cost, sessions, commits and pushes to each other (session keys, commit trailers and push records), and the spend reports where they still fit the new roles. They are records, not budgets: nothing stops a session or an issue for what it spent. [Token spend](Token-Spend) describes the records as installed today.

### `caller-assigns-the-work`

The pipeline doesn't sweep for issues. Its caller, an operating session or another tool, chooses the work: which issues run, how a large issue splits, prerequisites, how many run at once, which issue holds the merge turn, and when a stopped job restarts. Each invocation runs one stage of one issue on one branch, named by the required `--issue` and `--branch`. The branch must be a valid literal branch name and never the base, wiki or default branch. The issue's saved state records its branch, and a resume with a different branch is refused before anything changes. An issue the installed version was working on keeps its existing `agent/issue-N` branch.

### `prompts-live-in-the-wiki`

The roles' behavioural instructions are wiki pages, not code: [Author](Pipeline-Prompt-Author), [Developer](Pipeline-Prompt-Developer), [Hardening](Pipeline-Prompt-Hardening), [Integration](Pipeline-Prompt-Integration) and [Security](Pipeline-Prompt-Security). The caller passes the required `--brain-path`, a cloned wiki, and the job reads each prompt from it. A missing or unreadable page fails the job; there is no copy in the code to fall back to. The job reads each page once, keeps that text for the whole job and records where it came from, so a prompt can't change under a running job. The code still enforces tools, credentials, the allow-list and every guard; a prompt can't widen them.

### `claims-without-race-wait`

One caller assigns a given issue at a time. A claim is still a signed claim comment with a lease, and a live lease still keeps other claimants off the issue ([`claim-comments`](Issue-Pipeline#claim-comments), [`leases-and-recovery`](Issue-Pipeline#leases-and-recovery)). The random wait before a claim counts goes, since no second claimant races it.

### `prerequisite-holds`

The caller holds an issue whose `after` mark names an open prerequisite until that prerequisite is done. Branch stacking, which started a dependent on its prerequisite's unmerged branch ([`stacked-branches`](Issue-Pipeline#stacked-branches)), isn't part of the target and may be removed.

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
- A provider's rate limit or a transport error defers the issue and the caller backs off; it is not a stop ([`rate-limit-defers`](Issue-Pipeline#rate-limit-defers)).
- The config's setup and teardown commands run as today.
- The pipeline runs from an installed copy, and the install refuses dirty checkouts and backs up what it replaces ([`installed-not-merged`](Issue-Pipeline#installed-not-merged)).
- No file is off limits because of what it is, and the only content-based stops are the security categories ([Rules](Issue-Pipeline#rules)).

## What the rewrite removes

| Removed | Replaced by |
|---|---|
| Triage, the spec writer, splitting, spec tests and stubs | The author's Gherkin comment |
| Three review lenses, the aggregator, re-reviewers and separate check-fix roles | Design/correctness/test hardening, then one fresh security-only final session |
| The acceptance and security sessions | Hardening owns acceptance; the final session reviews security only |
| `fails-before-fix` and the required new tests | The reviewer's judgment of the tests |
| Review skips: patch-id keeps, the security skip and the tests-only retest | `approval-is-for-one-revision` |
| Context limits, handoffs, continuations and budget kills | Round limits, dead-job restarts and timeouts |
| The heuristic steers for repeated reading and failing tools | Dead-job restarts and timeouts |
| The escalation agent | Stop labels and their comments |
| Lanes, the sweep and its schedules | The caller's assignment of one issue and branch per stage job |
| Behavioural prompts in the code | Prompt pages in the wiki, read from `--brain-path` |
| The reply-check framework | Schema validation of each structured reply |
| The random claim wait | One caller assigning each issue |

## Cutover

Merging the rewrite changes nothing that runs, as with every pipeline change ([`installed-not-merged`](Issue-Pipeline#installed-not-merged)). The operator installs it only once its review and tests pass. Before installation the operator stops new scheduling, stops or drains only owned jobs, confirms their leases and processes are released, and snapshots installed configuration and state. Pushed commits, accurate stage/checkpoints and uncommitted recovery patches must survive; an interrupted job exits with its signal status and resumes from saved GitHub state. Validate and independently review the candidate, dry-run the install, then install only while no old-version job is running. Restart from the saved work; never mix installed versions under live jobs.

The operator answers needs-info questions under delegated automode, records substantive decisions, handles genuine stops and pipeline faults, and pauses/upgrades/resumes when needed. It does not bypass failed checks, lose branch work or deploy main. At cutover the pages linked at the top of this page are rewritten for the new pipeline, and the decisions this page replaces are marked superseded there. Until then, read them as the record of the installed version.
