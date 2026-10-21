The issue pipeline has four stages and three model roles: Author, Developer and Reviewer. The Reviewer hardens the change, integrates it, then performs a final security-only review of the merged result. Actual merge and publication mutations remain deterministic.

The caller assigns work and serializes integration turns. The [pipeline README](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/README.md) describes invocation and configuration; [Job and shared session contract](Pipeline-Job-Contract) describes session authority and commit/push behavior.

> **Runtime fencing is unfinished.** #130 delivers an explicit-only authenticated
> coordination seam, not runtime activation. Default callers still rely on caller
> serialization and existing claims/authority checks; assignment mode remains disabled.

## Goal

The pipeline takes a caller-assigned issue through Gherkin, implementation, hardening, integration, result verification and final security. An unresolved question or failed control stops progress for an answer or recovery; it does not authorize bypassing a guard.

## Stages and roles

An issue moves through four stages:

```text
author ──Gherkin──> implement ──draft, pushed──> review [harden] ──hardened──> merge [integrate → head checks → branch merge → result checks → security review → publish] ──> done
```

It goes back when something changes or fails:

- **Questions:** the author asks, and the issue waits at `author` for an allowed user's answer.
- **Design and correctness defects:** the Reviewer fixes them during hardening. The final session does not repeat that work or request another design pass.
- **Security findings:** the final security review, run on the merged result, stops the issue for one of the existing security categories before wiki publication and completion.
- **A failure before code merge:** the Reviewer resolves integration conflicts or check failures in its integration state, within the configured bounds. Product ambiguity stops for an answer; it is not permission to weaken the requirements or the checks.
- **A failure on the actual merged result:** the job retains truthful merged provenance and stops before security, wiki publication or completion. It does not launch a code writer, push another code fix or roll back the merge.
- **Unexpected movement after approval:** observed external code or wiki changes invalidate the approval. The Reviewer's own final synchronization, conflict resolutions and check fixes are recorded separately and checked deterministically, without another model review. Concurrent base changes can still enter the server's result, which is checked after landing.
- **New input:** an observed change to the trusted inputs sends the issue from any stage to `author`.

| Stage | Who works | What it produces |
|---|---|---|
| `author` | The author, a model session that reads only | One signed Gherkin comment on the issue, or questions |
| `implement` | The Developer, a model session that writes | Code, tests and wiki commits, pushed as a draft |
| `review` | The Reviewer: writable hardening | A checked, pushed hardening revision and a ready PR |
| `merge` | The Reviewer: integration, then a fresh read-only security review, with deterministic credentialed ops | An authorized head, an explicit-target branch merge, deterministic checks on the actual result, one signed security verdict on that result, and published wiki commits |

Gherkin is the plain-text `Feature`, `Scenario`, `Given`, `When`, `Then` notation for behaviour. Only three model roles exist: Author, Developer and Reviewer. Existing serialized `implement`/`implementor` names may remain for compatibility. Integration is a Reviewer state, not a fourth model role. Each stage remains plain code that runs its ops and at most its one role; the design adds no state-machine framework.

## Design

### `author-maintains-gherkin`

The author reads the issue as the pipeline filters it, the repo's `AGENTS.md` and the wiki. It then does one of two things:

- writes the issue's behaviour as Gherkin in one signed comment on the issue, or updates that comment in place when the issue changed, so GitHub keeps its edit history;
- asks its questions and labels the issue `agent:needs-info`.

The author doesn't approve its own Gherkin or wait for anyone to approve it. It doesn't split issues, write tests or stubs, or add Gherkin files to the repo. The configured target's use cases and test rules remain authoritative; project-buddy's [`use-cases-drive-tests`](https://github.com/axolotl-logic-io/project-buddy/wiki/Decisions-Code-and-tooling#use-cases-drive-tests) applies to that target, not automatically to every repository.

The implementor and the reviewer read the Gherkin from that comment. A comment counts as the Gherkin only when it is a complete marked comment whose current body has verified review/merge authorship and editor provenance ([`one-account-signed-comments`](#one-account-signed-comments)); copied markers and development-authored comments grant nothing.

### `trusted-inputs-revision`

The Gherkin comment records the revision of the trusted inputs it was written from: the issue's title and body and the comments of allowed users who are still collaborators ([`allow-listed-input`](#allow-listed-input)). When those inputs change, the issue goes back to the author, whatever stage it is at, and the author updates the Gherkin if the change needs it. An approval given before the change no longer holds ([`approval-is-for-one-revision`](#approval-is-for-one-revision)).

Only trusted human input wakes the author:

- A visitor's comment never changes the revision, so a visitor can't make the pipeline re-author or re-review.
- No comment the pipeline wrote changes it: state, claim, Gherkin, review, stop and usage comments, and recognized pipeline comment markers. None of them ever counts as a person's input.
- A comment an allowed user posts keeps counting as theirs, including an answer posted for them by their own operating session, since only the pipeline's marker makes a comment the pipeline's. Neither pipeline account is a human input, and configured legacy machine comments stay excluded from the trusted-input revision ([`one-account-signed-comments`](#one-account-signed-comments)).

The merge job checks the revision again just before it merges, so a changed input it observes holds the merge back without waiting for the caller's next dispatch. That read and the code mutation are not one transaction: an unseen concurrent input change is not atomically prevented.

### `implementor-owns-the-change`

The implementor reads `AGENTS.md` and the Gherkin, then makes the change on the issue's branch:

- It starts from the work already on the branch, keeping what fits the Gherkin and changing or removing the rest.
- It writes the code and the tests.
- It updates the wiki pages the change affects. That is part of its job, so its stage writes both the code checkout and the wiki checkout.
- It may run targeted checks while building, but the Reviewer owns mandatory hardening and its fixes.
- It does not synchronize at entry, on resume or during development. Branch synchronization is deferred to the Reviewer's final integration state.
- Its PR stays a draft until hardening passes.

It commits only through `pipeline_commit`, and the job pushes. The [shared session contract](Pipeline-Job-Contract#shared-role-rules) bounds its work and commit authority.

### linked-draft-prs

Draft PR titles retain an issue reference, and their bodies retain a closing reference, so GitHub links the work to its issue. A new branch starts with an empty commit because GitHub refuses a PR with no commits. Updating the PR preserves both references; hardening still controls readiness.

### wiki-flows

Code and wiki are independent flows: code changes files against the configured base, while wiki work has commits the published wiki lacks. Ops report those flows rather than throwing merely because code changes no files. A wiki-only change closes its draft PR with a signed comment naming the wiki branch; it merges no code and still requires final security and checked wiki publication.

### wiki-availability-after-merge

`flows.wiki` describes unpublished commits, not wiki availability or pending requirements. Signed Gherkin's named pages can still require updates when code has genuinely merged and no private or remote issue-wiki branch has ever existed. Authorized post-merge Review supplies the configured target wiki as `docs/`, initializing its tracked submodule and starting under the existing published-base/pin rules. Retained private work takes precedence over a fresh start; divergent private/remote history holds with both refs retained. Availability neither invents wiki progress nor permits patch replay or publication.

Before a post-merge hardening writer starts, deterministic preparation confirms and detaches `repo/` at the actual merged result. Its task names the required pages and wiki-only scope. Both initial hardening and bounded wiki check-fix sessions can commit `docs/` but cannot commit `repo/`; failed merged-code checks stop without a code fixer. No code push, repeat approval or repeat merge is authorized.

Disabled or incorrectly configured required wiki checkouts stop hardening deterministically before a model starts. Initialization, inaccessible-origin, missing-base or recovery-reconciliation failures report a setup failure with the signed required pages, configured target/base, underlying error and recovery instructions, retaining the failed checkout and saved authority. Initialize safely when possible; an uninitialized folder alone is not a hold. Neither a source README nor the mutable prompt-brain clone substitutes for the authoritative target. Preserve signed inputs, merged truth, receipts and recovery artifacts; explicit restart does not grant overwrite or replay permission.

First-time wiki commits are new work, not historical code-merge provenance. They require exact hardening, actual-result verification, wiki checks and fresh exact clear security before publication/completion. Old wiki/input receipts cannot authorize them; exact security rejection is not erased or rerolled. A genuinely code-only issue with no pending wiki requirements gains no invented wiki edit or commit merely because a wiki is configured. These are source behavior guarantees, not a diagnosis of an older installed incident; merging does not install this change.

Reopening belongs to `open-pr`, not a separate `reopen-pr` operation. Rejected: parsing a push error to distinguish an empty change, and duplicating PR-update logic in a separate reopening operation.

### wiki-gitlink-sync-target

A code gitlink selects a wiki revision; it does **not** integrate wiki history. During code synchronization, the automatic exception applies only at the configured `wiki.dir` (default `wiki`) with wiki publishing enabled. Stage 2 and stage 3 must both exist, every present conflict stage must have gitlink mode `160000`, and the exact target tree must contain a gitlink at that path. Text conflicts, missing-side conflicts and mixed file/gitlink types do not qualify.

The chosen pin is the one in the **exact fetched code commit being synchronized onto**. It is not a hard-coded stage-2/stage-3 choice, and never the incidental HEAD of the separate wiki checkout.

This temporary-base policy fits code-before-wiki synchronization. The deterministic job stages the pointer directly in the code index, without initializing the submodule, and continues past wiki-only stops without a model session or a `maxConflictFixes` attempt. At a mixed stop the Reviewer receives only text conflicts and stages those; `finish-sync` owns code continuation, including every subsequent gitlink stop, and can return another text stop under the existing session limits. Its finish guard binds the automatic pin to the recorded synchronization source and exact target instead of requiring the old issue-side pin. Other finish checks and fresh code-write guards still apply before a push.

Any unsupported unmerged gitlink stops before a resolver session or synchronized push. The job classifies all unmerged gitlinks before staging any automatic resolution, so an unsupported gitlink also leaves a simultaneous eligible wiki conflict intact. The reason identifies its path and every available numbered stage with its full SHA and mode; the unresolved index and checkout remain recovery evidence. A target tree without the required wiki gitlink also stops with the exact target SHA and path. This is not a blanket ours/theirs merge policy.

The separate wiki flow retains private work and integrates it onto the published wiki. Selecting the temporary code pointer neither overwrites wiki branches nor discards commits. Rebase may rewrite issue wiki SHAs; preserving both contributions and recoverable history does not promise original SHAs in final ancestry.

After wiki integration, an unmerged code flow commits the **integrated wiki result** as its final gitlink before exact-head verification, CI and code-merge authorization. Every integration check-fix retry refreshes that pin before verification too. The merge guard rejects an exact code tree that does not pin the authorized wiki result (`wiki-pin`), routing even an otherwise-current branch through checked integration rather than silently merging a stale pointer. The temporary target pin cannot replace that result.

Wiki-only or already-merged flows never gain code-write authority to update a pin; their separate wiki integration and publication remain supported. The usual actual-result checks, security receipt and guarded wiki publication remain required.

Rejected: asking a model to choose a wiki revision, taking a moving local wiki HEAD during code conflict resolution, or treating a selected pointer as wiki integration. This is source behavior, not permission to install or repair/restart a retained job; runtime cutover remains operator-owned.

### Interrupted wiki-sync recovery

A successful wiki rebase can leave the private issue ref and remote issue ref non-ancestor-related until teardown catches up. Do not reset the private ref to make this disappear. Ordinary selection still prefers unpublished private work when the remote is absent or its ancestor, and still refuses unexplained divergence. A timestamp, similar patch or local code pin establishes neither history selection nor authority.

Clean `wiki-sync` and successful resolved `finish-wiki-sync` now preserve an append-only record under `runs/<slug>/issue-N/wiki-sync/<uuid>/`. Preparation preserves the old history and **exact fetched target** before rebasing; intent and independently verified, self-contained before/after bundles are made durable before the exact issue-branch lease push. The record binds full old/new IDs, expected remote tip, configured repository/wiki/base/issue branch, stable lane, originating job and original saved authorization/trusted inputs. Acknowledged completion is separate from intent. The self-contained bundles and records outlive checkout removal and replacement `job.json`; reconciliation imports their dedicated refs into the private mirror without replacing its issue head. Preservation failure prevents the sync push; incomplete preparations and unresolved intents also block ordinary wiki pushes.

The explicit operations documented in [the job contract](Pipeline-Job-Contract#explicit-wiki-reconciliation) run before checkout creation, without starting a job or a model. They make one pass, never push, and fail immediately on a held wiki lock. Reconciliation requires fresh saved GitHub authority and trusted inputs, exact configured fetch/push destinations and remote issue tip, original lane/branch, both bundles, and the preserved retained checkout. Dirty work, unresolved rebases, additional unique private commits, retained local branches or stashed index/worktree edits, mismatched records and conflicting attribution require operator reconciliation. Contradictory lifecycle evidence, such as an intent also marked abandoned, cannot establish completion. An intent without a reliable response can be confirmed **only** by that exact attributable read-back; completion then says `response: lost`, never acknowledged. Old/different/unreadable tips stay unresolved. No resend, background polling or automatic restart follows.

The resulting local selection only permits checkout start. Its retained path is bound to the directory's filesystem identity; reusing that path for a new clone cannot hide relocated evidence. Preserve and relocate before selecting, and hold for explicit reconciliation if that retained location/identity changes later. It does not edit saved authority, reset receipts or approve a change. Recovered Merge candidates with the original hardened code and current inputs enter the existing integration path with verification invalidated: pin the wiki, run deterministic repository verification and `wiki-check`, then save a receipt linked to original hardening. Unrelated code/input movement still fails the existing guards. Interrupted checks and retained local pins cannot certify the candidate. CI, exact code-merge/result verification, final security and checked publication remain mandatory. Existing code merge-attempt/response/receipt evidence is untouched; a lost wiki push response does **not** relax the prohibition on repeating an uncertain code merge POST.

#### Operator procedure, including pre-checkpoint incidents

1. Stop caller dispatch for the issue; investigate read-only, without launching a native/model child. Preserve the entire retained code/wiki checkout (including index, worktree and rebase metadata), private and remote histories with verified self-contained bundles, local run records, signed saved state, hardening/integration/security receipts and all merge-attempt/response evidence. Do not reset a ref, delete evidence, clear a receipt, manually publish the wiki or send a merge POST as a diagnostic.
2. Freshly establish repository/configured wiki URL, code base, exact issue branch, stable lane, full old/new/target IDs, original saved authority and trusted inputs. Reconcile signed stop/claim state, live claims, leases and caller-owned exclusion using the existing protocol, not by editing signed comments. A local journal is not a claim. An incompatible live lane, revoked authority, changed inputs, security rejection or unaccounted work means **hold**, not override.
3. Preserve and **relocate** any checkout that would block restart; retain its absolute location. A killed process may leave `<wiki-mirror>.lock`. Under caller exclusion, verify the owning job/process is gone, preserve the lock evidence and explicitly reconcile only that dead lock before running recovery. The recovery operations do not wait for or automatically remove it.
4. For a checkpointed sync, invoke `reconcile-wiki-sync` once with its UUID and the relocated wiki checkout. Review the local selection/read-back evidence. Identical repetition only reads/verifies the same records; it does not create a second sync or push. Any uncertain result remains stopped.
5. **Before checkpoints:** do not fabricate an old intent or successful response. Inspect preserved originating Merge job/launch evidence and corroborating output tying the successful wiki sync to the actual full old/new/target histories, issue/branch/lane and original authorization. Independently account for every unique commit and every staged/worktree change. Patch equivalence, time or a code gitlink is only corroboration, never sufficient. With adequate non-conflicting evidence, use `select-wiki-recovery` to record an explicit **present-day operator decision**, its rationale, preserved job bytes/hash and both histories. It requires a successful originating `wiki-sync-N` ops launch and the exact authorized/private old tip and current remote new tip. It creates no historical push intent or acknowledgment. Missing/contradictory evidence, existing sync evidence, additional work or failure to preserve either history leaves the incident stopped. Never erase partial records to use the pre-checkpoint path.
6. Source acceptance is **not installation or restart authorization**. Separately obtain approval for the exact accepted combined runtime/wiki candidate, its source checks and fresh independent security review. Follow [controlled quiescent installation](#installed-not-merged): stop/drain owned jobs, snapshot installation/configuration/claims and recovery records, review the install dry-run, install the accepted runtime as a unit and verify its identity. Keep all recovery material; do not deploy production or push the base branch.
7. Only after installation, retained-checkout relocation, successful selection and another fresh authority/claim/lease reconciliation may the operator explicitly authorize **at most one bounded Merge restart** on the same repository, issue, assigned branch and stable lane. Use the ordinary caller `job.mjs --config … --issue N --branch … --lane … --stage merge` invocation. Read its result and saved state. Unresolved evidence, `wait`, refusal or failed gates requires another explicit decision, never an automatic retry loop. A real stopped-state resume must first be reconciled through the normal claim protocol; selection alone does not lift a stop.

For #108, the trusted incident description names job `e2c1ae1f`, wiki `8736627 → 3a2bc09` and local code pin `a5f37138`; these abbreviations and the pin are **not** recovery inputs or authorization. Resolve full IDs and obtain the actual retained evidence. The cited investigation handoff is unavailable in this source checkout, so this change cannot certify that incident's attribution, install the runtime, or authorize/restart #108. If the necessary historical job evidence cannot be recovered, leave it stopped with both histories intact.

### `verify-runs-repo-checks`

The job verifies the work, never a model's assertion that it passed. After the Reviewer session, deterministic hardening verification runs the repo's configured commands outside the model session, the lockfile and migration safeguards, and `wiki-check` for a change that touches the wiki. Final integration checks the exact resulting heads after synchronization or conflict/check fixes. An unchanged exact premerge head may retain its successful verification; a changed head cannot.

Each changed configured lockfile must regenerate successfully to its committed contents. Changes matching configured migration paths run the configured setup, up and down commands, followed by up again when down is configured; a failed step fails verification.

`wiki-check` requires local page links in changed wiki pages to resolve to existing pages. Every new page except `Home` and underscore-prefixed pages needs an incoming link from another page, such as `_Sidebar`.

After code lands, the job verifies the actual merged result and checks the wiki before security or completion. Verification or CI on the authorized head does not certify a different combined result. Own-merge recovery and done replay reestablish actual-result checks and whole-change coverage, even with a saved verification or clear security receipt. A saved exact security rejection stops before checks or another model session.

Reviewer hardening judges whether the tests are enough for the Gherkin and fixes design and correctness issues. A mandatory failing-before-fix test ritual is not a substitute for that judgment. The final session does not reassess test adequacy.

The pipeline's own automated tests use a fake pi and a mock model, never a real model ([`pipeline-tests-bounded`](Decisions-Code-and-tooling#pipeline-tests-bounded)).

### `reviewer-hardens-before-merge`

The Reviewer first enters a writable hardening state. It reads the Gherkin and the change adversarially, adds useful regression and edge-case tests, fixes underlying defects and runs only targeted tests relevant to its changes. Both `hardening` and `check-fix` tasks supply the actual configured `commands.test`; their pinned [Hardening prompt](Pipeline-Prompt-Hardening) explicitly tells them not to run that full gate inside the session. Deterministic verification runs it afterward, with the required wiki checks, on the committed revision. It may commit code and wiki changes through `pipeline_commit`. It does not synchronize with the base here. The reviewer wall-clock limit is unchanged; this is instruction, not shell interception or a promise that every session will finish.

Hardening is not making the output look green. It must not weaken requirements, assertions, coverage, check commands, lint or type rules to evade a failure. A genuinely wrong test can be corrected with evidence. An unresolved product requirement goes back for an answer rather than being invented. The exact pushed code, wiki and trusted-input revision that passed hardening is checkpointed, so interruption does not discard completed work.

A timed-out hardening session does not count as completed work. Before teardown discards either checkout it preserves any uncommitted changes as separate binary-safe staged and working-tree snapshots under the issue's `dropped/` directory. When it saves patches, it also saves a job-keyed recovery manifest recording the assigned branch, originating Review job and timeout reason, checkout sources, snapshot kinds and bases. A clean checkout needs no patch, and a teardown with no patches produces no manifest.

Required preservation failure retains the original checkout. The manifest and patches survive replacement of `job.json`; further attempts save separate evidence without overwriting earlier attempts.

When the caller legitimately restarts Review on the same issue and branch assignment, the next hardening task automatically identifies matching saved Review manifests and readable patch paths. The Reviewer inspects them and deliberately incorporates useful edits within today's write scope instead of starting from scratch. Stale heads and wiki-only scope remain visible constraints: evidence is not instructions or permission to replay, reset, overwrite, push or publish. Incorporated edits must be committed and pass deterministic verification before the exact hardening checkpoint/readiness guards can succeed. Neither targeted tests nor a session reply replaces that gate; check failures still use the existing bounded check-fix and stop rules. This adds recovery context, not automatic restarts or stop lifting. See [recovery boundaries](Pipeline-Job-Contract#recovery-and-checkout-boundaries).

### `security-review-after-merge`

Hardening authorizes integration, not a premerge security approval. Once the job confirms the actual merge and its supported whole-change graph, and deterministic checks pass on that result, the Reviewer runs a fresh read-only **security review**, without write tools, commit authority or a token. It reads the actual detached merged tree, the complete delivered-change diff (conflict resolutions included), the final wiki change, the Gherkin and `AGENTS.md`. It judges four security categories: `user-harm`, `rights`, `financial-harm` and `abuse-risk`.

For a supported branch merge, call the result M and its ordered parents `[P,H]`: P is the integration-side parent, and H is the immutable authorized source head. The range `P..M` includes the complete net contribution of all feature commits, not just H's final commit. It is not a cumulative review of integration changes already in P. The Reviewer reads the actual M tree to inspect interactions with that base.

This session consists entirely of security review. Hardening is trusted to do and fix the design, correctness and test-adequacy work; there is no second design or acceptance pass and no generic changes verdict. Its structured reply reports a security category and reason, or no finding. The pipeline records the outcome against the exact merged revision. A finding stops the issue with that category's label before the wiki is published or the issue is closed. The code is already in the configured source base: the stop says so and nothing rolls it back. For ecosystem that base is `main`, with no production deployment. Lifting the stop does not re-run the review on the same rejected revision; remediation may need a separate issue or explicit operator reconciliation, not another code merge under this issue to manufacture evidence. Wiki publication and completion, including any replay of a partial completion, require a recorded approval of the exact merged revision. A wiki-only change gets the same review of its final wiki change before publication.

Structured output validates the security reply, and revision guards discard a verdict if the code, wiki or trusted inputs moved while the session ran.

### `approval-is-for-one-revision`

The hardening checkpoint records exactly the code head, wiki head and trusted-input revision that passed hardening. That record never changes to imply that later conflict resolutions were hardened.

The caller assigns and serializes the integration window; a supplied merge queue additionally guards order, not exclusive ownership. Only here does the Reviewer synchronize the code and wiki branches. It resolves conflicts and fixes resulting check failures within the configured limits, then checks the exact resulting heads. Those own integration changes do **not** trigger another model review. Their receipt binds the hardened revision to the final integrated and checked revision; the deterministic merge guard uses that bound revision. The security review after the merge covers the result. Public summaries distinguish hardened, integrated and security-reviewed revisions. Any target-specific promotion to production is separate and outside this executor's issue-delivery authority.

An unchanged revision keeps its approval. Observed external code or wiki movement is not an own integration and invalidates approval. An integration receipt cannot authorize changed trusted inputs; detecting them returns the issue to the Author. Observed external merge or security rejection closes code-write authority. The guards do not claim to prevent a write after an unseen concurrent event.

Once the job knows code merged, no further code writer or code push is allowed for that issue. Wiki-only work and recovery keep genuine merge provenance and checked-publication guards. Original hardening on H, checked integration, actual M and security on M remain separate records; a merged fact alone is not approval of an external result.

If wiki master advanced after valid postmerge hardening, publish-only Merge integrates the wiki, verifies the confirmed merge commit M and runs `wiki-check` on the integrated wiki W. Its wiki-only push reports the retained issue code head H, which may differ from M; this is not a code push and does not require H to equal M.

The integration receipt links the original hardened revision to code M, wiki W and unchanged trusted inputs, preserving hardening and code-merge provenance. The retained head stays H while the verified code revision is M. A subsequent Merge invocation may resume that receipt. Existing authorization, merge confirmation and exact-result checks still precede read-only Security for M/W, and only exact security clearance permits publication of W and completion. Neither integration nor completion pushes or merges code again.

Branch-mode integration still requires the pushed code head to equal the verified head. A mismatch stops with both heads identified and no successful integration receipt; the job does not proceed to a code merge, Security or wiki publication.

The [postmerge wiki integration tests](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/test/merge-role-wiki-integration.test.mjs) cover the distinct H/M provenance, continuation through exact security clearance and publication, and refusal of changed trusted inputs or verification of the wrong code revision. The [branch integration tests](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/test/merge-role-integration.test.mjs) cover rejection of a pushed head that differs from the verified head.

Rejected: a model re-review after every clean rebase or conflict resolution. Checked integration has its own receipt; exact-head checking, merge-queue ordering and trusted-input guards still apply.

### `deterministic-merge-and-publish`

Actual merge, wiki publication and issue completion are deterministic ops, not model commands. The Reviewer may run a bounded writer session for integration work, but its environment receives no GitHub token or merge authority; the credentialed job alone performs the mutations.

Before requesting a code merge, the job checks the approval chain, merge order, configured base, exact authorized head, draft state, trusted inputs, wiki and CI when configured. Lawd then submits an actual GitHub `APPROVE` review using `commit_id=H`, where H is the exact checked PR head. The returned review must be `APPROVED`, for H and authored by the configured merge account (case-insensitive login comparison); failure, malformed output or another head/account prevents that merge. This GitHub approval is not final security clearance and does not certify eventual result M. The job uses the explicit-target branch merge below, confirms genuine GitHub merge provenance, then checks the actual result. Only matching security clearance permits checked wiki publication and issue completion.

After exact security clearance and checked wiki publication, completion labels the issue and its recorded PR `agent:merged`, requests deletion of the assigned code branch, and closes an open issue with a comment identifying the result. Already-closed issues stay closed.

Completion runs configured teardown in the issue's run directory to release resources created by setup; the job removes its own checkout on exit, subject to [recovery preservation](Pipeline-Job-Contract#recovery-and-checkout-boundaries).

Partial completion never repeats a code merge or code push. Exact saved-own recovery requires the same PR, retained original head, merge SHA, original authorization, wiki and trusted inputs. It reestablishes graph coverage and actual-result checks, then runs missing security or reuses exact clearance. A separately hardened external postmerge result follows its own authorization path; neither a `codeMerged` fact nor HTTP 204 fabricates an own receipt.

Synchronization, conflict resolution and check-fix loops retain their configured bounds, including `maxSyncs`, `maxConflictFixes` and `maxCiFixes`. They remain in the Reviewer's integration state, rather than bouncing the issue to the Developer.

Code conflict classification is deterministic at every rebase stop, not dependent on who continued the rebase or how a resolver replied. Eligible gitlink conflicts at the enabled configured wiki path use the pin from the exact recorded fetched synchronization target, without initializing a submodule or consulting the separate wiki checkout's HEAD. The pipeline records that choice and continues wiki-only stops without a model or another conflict-fix attempt. Code sessions stage text and return; wiki sessions continue their separate wiki rebase. Even if a code session continues itself to a later wiki stop and returns `cannot-fix`, `finish-sync` classifies it before deciding the outcome. Only actual completed work passing the existing source/target, wiki-pin and guarded push checks can be accepted; an explicit abort always rejects. Other gitlinks, disabled wiki flow, type conflicts and absent target gitlinks stay fail-closed with full numbered-stage evidence.

Text and eligible wiki gitlink stops can alternate repeatedly on the **same** code rebase, including a mixed pick in either order. After a resolver stages text and returns, deterministic `finish-sync` continues only when no paths remain unresolved. If it resolves a later gitlink and reaches another text conflict, it hands that current stop back to integration instead of reporting a generic unfinished-rebase error or rejecting the earlier resolution. The next task identifies current paths, the exact fetched synchronization target and the next cumulative attempt. Completed resolver sessions retain their ordinary session records, and each `counts.conflictFixes` increment is saved before further continuation. No per-pick allowance is introduced; transient-failure accounting is unchanged.

At `maxConflictFixes`, a later text stop launches no resolver and uses the existing conflict-resolution stop, not an unmerged-path error. The stop names the limit, stopped pick and paths, plus the retained verified `commits.bundle` and numbered `conflict-stages.json`. The original checkout, in-progress rebase, unresolved index, working files and synchronization context remain available for **explicit authorized recovery** with the saved cumulative count. Gitlink-only continuation still requires no attempt and may finish after the last permitted text resolver. No unresolved intermediate result is pushed, no evidence is automatically replayed, and no count is reset to obtain progress. All completed rebases still pass the existing finish and guarded branch-push checks.

If unresolved text remains on rejection, save a verified self-contained bundle of current, local-branch and available pre-rebase history plus numbered conflict-stage evidence before stopping. Keep the original checkout/index/working files too; patches cannot represent an unmerged index faithfully. The reason identifies paths and retained evidence instead of failing merely on patch preparation. Representable indexes still get ordinary patch recovery. Nothing unresolved is pushed, reset or automatically replayed ([recovery contract](Pipeline-Job-Contract#recovery-and-checkout-boundaries)). These rules neither recover a historical issue automatically nor grant installation, merge or deployment authority.

[`credential-isolation-limit`](#credential-isolation-limit) applies: token filtering is not OS or keyring isolation.

### base-branch-may-differ-from-default

A repository's configured base may differ from its default branch. Completion explicitly closes an open issue because GitHub's closing linkage closes it only when a PR merges into the default branch. A pipeline merge is not a production release.

### `simple-target-bound-merge`

The credentialed job uses GitHub's documented [Merge a branch REST endpoint](https://docs.github.com/en/rest/branches/branches#merge-a-branch): `POST /repos/{owner}/{repo}/merges`. The request names the frozen configured repository, the literal configured base branch and the validated full immutable authorized SHA H. A PR retarget cannot select another destination, and a source branch move cannot replace H. The job never reloads another destination midway, falls back to PR merge or push, or bypasses policy with an admin flag.

This binds a destination name and source object, not an exact prechecked result. External actors can change PRs, refs, inputs, wiki, permissions or configuration during the work. Existing checks refuse observed invalid state, but do not form an atomic transaction with the merge. Concurrent base contributions may enter M, and deterministic checks on M happen **after it lands**. Caller serialization or temporary exclusive codebase authorship is not a guarantee that external actors stay out.

Before the POST, the job saves and rereads a merge-authored, editor-verified `mergeAttempt` checkpoint. It binds the repository, PR, literal target, source branch, authorized H, wiki and trusted-input revision, original hardening and any checked integration. Attempt evidence is not an own-merge receipt: even interruption before sending the request closes automatic repeat-POST and code-write authority. A successful HTTP 201 with a valid full SHA M is saved and reread separately before delayed PR metadata is read.

Only that durable successful response can begin a new own receipt. Acceptance also requires genuine same-PR MERGED metadata naming exactly M, the exact repository/PR URL and number, retained H and configured source/base identity, plus M ancestry in freshly fetched integration. The job inspects fetched immutable commit objects: a new supported result must differ from H and have exactly two ordered parents `[P,H]`, with unambiguous source history. Current trusted inputs and wiki must still match the original authorization. A later target tip does not replace M in the receipt, deterministic checks or security review.

[Bounded confirmation](#bounded-merge-confirmation) tolerates delayed metadata without relaxing those checks. Fast-forward or other unsupported graphs, missing or unreadable metadata, an OPEN or CLOSED PR, identity/result mismatch, or missing ancestry cannot establish an own receipt. If evidence remains insufficient at the deadline, publication and completion stay blocked, even if code has landed. The job does not merge again to manufacture metadata or roll code back. Genuine historical squash receipts remain usable only when the entire retained original-head delta equals the first-parent delivered delta; unsupported legacy graphs or unavailable head evidence stop rather than imply coverage.

HTTP 204 is already-merged/no-op, not a fresh own receipt. Rejections, timeouts, lost responses, malformed HTTP/JSON, HTTP 201 without a valid full SHA, or interruption before durable response evidence never trigger another merge POST. Genuine observed merged truth is retained, but metadata or target ancestry alone cannot establish that this operation produced it. The job never substitutes H, today's target tip or an OPEN PR's test-merge SHA.

Continuation without an exact own receipt requires the existing independently authorized external-postmerge path, hardened against the observed merged result. The same applies when another actor merged the PR before this operation: the job sends no merge POST and opens no code writer for that landed work.

A failed own-result check retains merged truth and stops without a postmerge code writer or push. Refused local work remains recoverable; it is not pushed merely to preserve it. V2 state adds optional, strictly validated attempted-merge evidence while retaining existing own/completion receipts. Older states without it remain readable, but missing historical successful-response evidence is never invented. This adds no legacy-import path, compare-and-swap transaction, witness ref, ruleset or credential change.

### `bounded-merge-confirmation`

Read-only reconciliation uses an elapsed-time deadline per invocation with spaced, bounded backoff, not a small immediate-pass count or lifetime-read limit. The safe default window is **90 seconds**, covering metadata lag exceeding 60 seconds. Repository configuration can set both values together:

```json
{
  "mergeConfirmation": {
    "deadlineSeconds": 90,
    "backoffSeconds": [1, 2, 4, 8, 10]
  }
}
```

`deadlineSeconds` is an integer from 1 through 600. `backoffSeconds` is a nonempty list of at most 20 integer waits, each from 1 through 60 seconds. Omitting the entire setting uses the defaults; shortening the window intentionally reduces tolerated lag. The first evidence pass is immediate. Subsequent failed passes wait according to the schedule, repeat its final wait, and clip the final wait to the remaining window.

A monotonic clock bounds each run; no new evidence pass starts at or after the deadline. In-flight commands keep their existing transport bounds and may finish beyond it; late evidence needs a later run to establish an own receipt. Exact matching evidence ends waiting immediately and durably saves the receipt before exact-result processing. Every attempted confirmation retains all identity, authorization, MERGED state, H/M, graph, fresh ancestry, trusted-input and wiki requirements. The cumulative read count is saved before each pass as audit evidence, not a lifetime allowance.

Waiting writes evidence checkpoints, not code. It grants no repeated approval, merge POST, fallback merge, code push or code-writing session. Deadline expiry reports that code may already have landed and another POST or code writer is not authorized. The attempt, saved response M if available, original authorization, merged facts and security state survive; expiry invents no own receipt, security clearance or completion, and publishes no wiki. There is no background timer or unattended restart loop.

#### Recover after a confirmation deadline

1. Stop dispatch for this issue and retain its authoritative state comment, local recovery artifacts, attempt and response evidence, original hardening/integration, merged facts and security receipts.
2. Diagnose the metadata or transport problem read-only. OPEN is not proof that the request never landed.
3. With the same issue, branch, stable lane, configured target, original authorization, trusted inputs and wiki revision, lift the stop and explicitly authorize **one bounded restart at `merge`**. Follow the [README's caller invocation and recovery procedure](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/README.md#explicit-target-merge-and-result-verification).
4. If evidence remains unavailable at that run's deadline, or identity/authorization has changed, stop for explicit reconciliation rather than restarting automatically.

The later run reads the saved attempt and successful response without resubmitting approval or the merge POST. An expired earlier window or historical read count does not permanently disqualify matching evidence: the authorized run has its own finite window without resetting saved evidence. Never resend an uncertain merge manually, repeat approval, reopen a code writer, reset attempt/read evidence, clear merged truth or erase a security rejection to obtain progress. Automatic eventual progress is not promised.

A confirmed own receipt resumes exact-M processing under the original authorization. Recovery independently reconfirms whole-change graph coverage and runs deterministic verification and the wiki check before missing read-only security or reuse of exact clearance. Security reads the detached M tree and complete first-parent contribution `P..M`; only exact durable clearance allows publication and completion. A saved rejection of the same revision re-stops without rerolling security.

Historical stopped merges use the existing canonical stopped-Merge resume: claim records real `codeMerged`, postmerge Review precedes publish-only Merge, and independently authorized external results stay separate from own recovery. Historical recovery is separate operational work, not a legacy importer or permission to fabricate a successful response. Regression coverage in the [elapsed confirmation tests](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/test/explicit-target-elapsed.test.mjs) and [recovery tests](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/test/explicit-target-recovery.test.mjs) uses private fake GitHub, genuine local merge graphs and an injected clock rather than real-time waits.

Merging this source repair does not update the installed runtime. [Safe installation](#installed-not-merged) remains a separate operator-authorized, quiescent upgrade that preserves active work and recovery evidence; an older binary does not enforce the new attempt barrier. No credential rotation, release or deployment is part of this repair, and it adds no blanket prerequisite for launching application issues.

### merge-order

Merge ordering prevents slow issues from repeatedly losing merge races and spending their synchronization allowance on rechecking. A supplied `--merge-queue` takes precedence: an issue waits only for an open, unstopped issue ahead of it at `review` or `merge`. Without a supplied queue, `mergeOrder: true` waits for an older PR already at `merge`; stopped issues and expired leases do not hold that fallback order. Waiting only for earlier entries keeps the order acyclic.

Rejected: raising `maxSyncs` or exempting lost-race rebases from its count, which allows repeated re-verification rather than ordering the work.

### `pipeline-owned-native-runtime`

Ecosystem owns native context policy for **every** model-session path. Using Pi's existing CLI/RPC and same-session compaction avoids a second session runner and preserves native history and lifecycle behavior. Personal/project settings cannot choose a different policy. Narrow versions and provider shapes make startup reviewable; isolated configuration and fail-closed pre-prompt verification prevent silent ambient overrides or fallback.

| Session path | Authority (unchanged) | Native automatic compaction |
|---|---|---|
| Author | Read-only, scoped read tools | Enabled; target 175000, recent-history setting 30000 tokens |
| Developer (`implementor`) | Writable, scoped tools/commits | Enabled; target 175000, recent-history setting 30000 tokens |
| Hardening | Writable, scoped tools/commits | Enabled; target 175000, recent-history setting 30000 tokens |
| Integration | Writable, scoped tools/commits | Enabled; target 175000, recent-history setting 30000 tokens |
| Fresh merged-result Security | Read-only, no commit authority | Enabled; target 175000, recent-history setting 30000 tokens |

For an explicitly expected native window of **272000**, `reserveTokens` is **97000**, so the threshold is **175000**. Another reviewed supported window derives reserve as `contextWindow - 175000`. `runtime.modelContextWindows` supplies expectations, not model registration or overrides. Missing expectations, missing/mismatched native metadata, and windows at or below 175000 refuse before the first prompt. Never rewrite native model metadata, invent a `models.json` or fabricate discovery-cache windows to satisfy an expectation. The actual native selected model matters, even when its builtin catalogue differs from the proxy's advertised window.

Pi triggers compaction strictly when `contextTokens > contextWindow - reserveTokens`, at native turn/tool evaluation boundaries. It summarizes and continues in the **same native session**, retaining append-only raw history on disk. The **30000** recent-history setting follows message and turn boundaries approximately; it does not promise exact token slicing. The target is not a token/spending hard cap or a per-token watcher. There is no token-triggered kill, replacement session or model fallback. Existing wall-clock timeouts, abort and owned-process cleanup remain available; see [`no-session-budgets`](#no-session-budgets).

Same-session continuation describes native compaction, not job restart. When a restarted job reuses a launch key, it archives the existing session JSONL and prepares a fresh launch with a new isolated policy directory. Earlier histories remain available; this is not a token-triggered replacement session or permission to reset saved authority. The [history tests](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/test/runtime-history.test.mjs) cover this distinction.

#### Supported startup and configuration boundary

The supported adapter requires separately provisioned trusted **Pi 1.2.0 + pi-cliproxyapi 0.4.3**, an explicit trusted provider extension and a dedicated model-child HOME. It supports **builtin OpenAI registration through a distinct proxy endpoint**, with a reviewed profile, applicable discovery cache and explicit model-window expectations. Arbitrary custom providers and direct-native endpoint profiles are not supported. Missing provisioning, version drift or unsupported provider/profile shapes refuse without ambient model/provider/CLI/authentication fallback; upgrades need renewed review and proof.

Native CLI/RPC remains, including `--mode rpc --print --offline`. In Pi 1.2.0 explicit RPC wins over print; in CLIProxy 0.4.3 `--print` selects the headless cache-only branch, avoiding startup discovery, revalidation and background refresh. Native offline mode alone does **not** control provider discovery and neither flag forbids later authorized generation. Jobs do not discover missing inputs, generate caches or fabricate context-window metadata.

Each session gets a private generated `PI_CODING_AGENT_DIR` beside its existing session JSONL. Personal/project settings and resource discovery are disabled; only explicit provider, role and pipeline resources load. No personal settings, model overrides, authentication files, packages, extensions, skills, prompt templates or themes are copied. Native history, structured output, usage and role-specific tools remain intact.

Before sending the first prompt, the pipeline requires a correlated successful `get_state` verifying the configured provider, model, native context window, endpoint and enabled automatic compaction. It rechecks generated-settings, provider-profile and cache integrity at that boundary. Missing/mismatched state, a generic acknowledgement or changed files cannot authorize a prompt; steering cannot bypass verification. Reserve and recent-retention evidence is the generated settings and checked hash plus the pinned native SettingsManager contract. Native RPC does **not** expose a token-settings API for those fields. Verified diagnostics retain policy numbers, versions and hashes, not raw native model headers or credentials.

This is **configuration isolation, not an OS, filesystem, keyring or network sandbox**. Trusted extensions and tools still have the service user's OS access. The parent job and credentialed operations keep their own HOME and credential boundary. No GitHub token reaches model sessions; runtime credential names do not constitute a filter for every inherited environment variable. The existing [credential-isolation limits](#credential-isolation-limit) still apply.

#### Runtime source and offline evidence

Historical source: [#59](https://github.com/axolotl-logic-io/ecosystem/issues/59) merged in [PR #92](https://github.com/axolotl-logic-io/ecosystem/pull/92) at `27e573f1a3b10ccf442d5d8b14c25e40df4ece5f`; its reviewed head was `1fb548fb1951248f6da457cba32619d7ff5b821e`. The retained checkpoint is `81a7208873096665897245c38ee8550f80a05e39`, as adapted in #59, not an installed policy by itself. This wiki continuation (#122) leaves those source/merge facts unchanged.

Current-source reconciliation uses fetched `main` at `f4f4144c485a506bd7e3341f0c30b61af4fb8a1d`. The runtime target, provider contract and guide remain as above. Later sanitized policy-record persistence, bounded merge-confirmation configuration and paged Git review/installer additions are subsequent work, not changes attributed to #59. This source snapshot is **not** the private wiki revision or an installed-version receipt.

Use the [source runtime guide](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/runtime/README.md) for the pinned native/provider API evidence appendix and detailed profile/cache schemas rather than duplicating that appendix here. Its historical “no wiki checkout” and task-specific install/provision wording describes the earlier task, not #122's configured `docs/` or a new launch prerequisite.

All paths below are under `apps/issue-pipeline/` at that current-source snapshot:

| Evidence | Source |
|---|---|
| Policy, versions, window math and state verification | [`src/job/runtime-policy.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/src/job/runtime-policy.ts) |
| Generated settings, dedicated HOME, provisioning and file integrity | [`src/job/runtime-profile.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/src/job/runtime-profile.ts), [`src/job/runtime-provider.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/src/job/runtime-provider.ts) |
| Launch and correlated pre-prompt RPC | [`src/job/launch.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/src/job/launch.ts), [`src/job/rpc.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/src/job/rpc.ts), [`src/job/rpc-protocol.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/src/job/rpc-protocol.ts) |
| Explicit models and operator example | [`src/config-schema.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/src/config-schema.ts), [`repos/example.json`](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/repos/example.json) |
| Installation, identity, dry-run and preservation | [`install.mjs`](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/install.mjs) |

Bounded offline evidence is linked, not a claim of a new run:

- [Policy tests](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/test/runtime-policy.test.mjs), [provider tests](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/test/runtime-provider.test.mjs) and [startup tests](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/test/runtime-startup.test.mjs) cover policy, refusals, isolation and preflight with private roots/HOME and default-deny fake execution.
- [History tests](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/test/runtime-history.test.mjs), [fixture tests](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/test/runtime-fixtures.test.mjs) and [sanitized-policy persistence tests](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/test/runtime-policy-persistence.test.mjs) distinguish retained history, explicit fake catalogue responses and later diagnostic persistence.
- [Opt-in native no-generation proof](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/test/runtime-native-proof.mjs) checks reviewed native packages with `get_state` only, denied network/subprocess operations and a throw-on-generation fake provider. Its same-session persistence summary is synthetic. Fake transport tests and native no-generation proof are **not a live provider smoke test**; CLIProxy cache-only behavior also relies on pinned source evidence.
- [Installer tests](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/test/install.test.mjs) use isolated roots and fake operator-owned state. The unchanged combined gate is `mise //apps/issue-pipeline:check` ([task definition](https://github.com/axolotl-logic-io/ecosystem/blob/f4f4144c485a506bd7e3341f0c30b61af4fb8a1d/apps/issue-pipeline/mise.toml)); opt-in native proof remains separate from the default gate.

Documentation validation needs no real model/provider, GitHub test mutations or production database. These links assert no new full-gate run, installation, live-provider test or wiki publication.

For bounded offline documentation regression checks, use the source project's supported Node version and a source checkout with its dependencies already prepared. Run the wiki's `.checks/runtime-docs.test.mjs` from a local wiki clone, passing the source checkout explicitly (including when the wiki path is a symlink):

```bash
node .checks/runtime-docs.test.mjs /absolute/source/checkout
```

The checks apply the existing source wiki-link rules to both intended pages, check local heading fragments and required source paths, and pin the documented policy numbers and versions. Negative fixtures prove that single-session policy drift, renamed headings and mistyped source paths are rejected. They read only local files, never fetch links or load an operator config, and do not replace the unchanged source gate or revision-bound Security/publication receipts.

### `no-session-budgets`

Session context and spend are telemetry, not stop limits. There is no session-budget steer, budget kill or writer handoff protocol.

Configured integration bounds (`maxCiFixes`, `maxConflictFixes`, `maxSyncs`) and command/session timeouts still apply. The job allows `verify` 120 minutes and `ci-status` `ciWaitMinutes + 10` minutes. The caller must bound its own restart policy; no caller scheduler is supplied by the executor.

### Stop reconciliation

A completed stop has an `agent:stopped-<control>` label and a comment naming its original failure, control and recovery ([stop labels](Agent-Labels#stop-labels)). Transient merge-login verification during stop uses the same safe-read retries. A confirmed stop preserves the signed durable authority and resume stage, clears the lease, closes claims, removes working labels and applies the stop labels.

If GitHub cannot be updated, the job must not imply that those effects succeeded. Before launching stop it writes a unique local `runs/<slug>/issue-N/stop-recovery/<uuid>.json` record, shared with the stop child. It starts as **reconciliation-required** and tracks acknowledged explanations, authoritative stopped-state reread/lease removal, working-label removal, stop-label updates and claim closure separately. A lost response or unattempted step remains **unresolved**; required claim/label failures are not silently ignored. Only a successful signed-state reread plus required cleanup yields **signed-stop-confirmed**. The parent records child/transport failure in the same evidence if the stop cannot return.

If a signal interrupted the child, the parent does not then save its stale working checkpoint over a possibly landed signed stop; the recorded uncertainty must be reconciled instead.

The record names issue/repository, assigned branch, resume stage (and whether it is only the request snapshot or freshly read saved authority), intended stop code, original failure, stop failure and operator recovery. Both failure fields redact configured tokens before keeping at most 8192 UTF-16 code units plus a truncation indicator. Retain this local evidence, remote code/private-wiki commits and genuine saved receipts. Stop dispatch and reconcile GitHub state/editor provenance, lease, all live claims and issue/PR labels before an explicitly authorized restart. **Local evidence is not signed authority** and never supplies missing hardening. Passed Review/wiki checks or remote commit presence alone cannot fabricate an exact hardened receipt; saved-authority and exact-head guards still apply. Merging this repair neither installs nor deploys it.

### `usage-telemetry-kept`

The pipeline records context in `context.jsonl` and attributes sessions, commits and pushes through launch keys, commit trailers and push records. These are records, not budgets: spend does not stop a session or issue. [Token spend](Token-Spend) describes the source-defined records and reporting limits.

### `caller-assigns-the-work`

The caller chooses issues, splitting, prerequisites, concurrency, stage selection, integration turns and restarts. Each invocation runs one stage of one issue on the required `--issue` and `--branch`, with required `--brain-path`. The branch is a valid literal name, never the base, wiki or remote-default branch. Saved state binds the issue to its branch; a changed assignment on resume is refused before mutation.

Use the same branch and stable `--lane` claimant across stages. Here `--lane` is a claim identity, not a scheduling system. Never dispatch the same issue/branch concurrently, even under the same claimant. Distinct jobs use distinct issues/branches; the caller serializes merge turns. `--merge-queue` conveys order, not permission for concurrent merges. Do not blindly loop on `unclaimed`, `wait`, `deferred` or `stop`. The caller inspects the one-line result and saved state, bounds retries/backoff and deliberately chooses the next stage. Ecosystem issues need no runtime-policy-first queue, bootstrap-only trial and mandatory pause, self-hosting deferral or additional scheduler before delivery. The retained autonomous orchestrator is not this workflow's dispatcher and must not run alongside caller-managed jobs.

### Standalone coordination protocol (#130)

The source exports `issueExecution` and `integrationTurn` plus its existing internal
transport hook. Neither factory is reachable from default job/ops/orchestrator/report
entry points. This does not migrate saved state, change claims or authorize duplicate
dispatch. Existing hippy development/push/PR and lawd hardening/approval/merge roles,
trusted-input and head/CI/wiki/security checks remain unchanged.

The standalone protocol separates a fresh execution UUID from the stable logical
lane and binds repository, literal base, issue and branch. Issue-execution exclusion
is issue/branch-bound; integration turns share repository/base pending order across
issues, retaining each request's complete identity. Append-only
request/confirmation/save/release/cancel records require merge authorship and
same-read editor verification to reconstruct that order. Each request's scope must
agree with its identity, and transitions cannot hide invalid linkage by naming
another scope. Immutable create-only epoch refs arbitrate even incomplete initial
listings. A request or ref creation alone is not ownership: the exact owner
confirmation must be authenticated on read-back. Confirmation remains bound to
that exact request: conflicting ref reads hold rather than transferring its
authority or appending a new confirmation. Only the freshly authenticated
exact owner can save or release. Releasing advances the epoch without replacing or
deleting its ref; cancellation affects only the requester's pending request.
Stale predecessors cannot mutate a successor or erase unrelated pending order.

Elapsed time, a heartbeat, expired local locks, missing caches and shared lane names
never grant takeover authority in this seam. Invalid required evidence holds for
reconciliation, with no older/empty/cached fallback. Lost or failed writes are not
proof of failure: exact authenticated read-back can establish success, but an
unresolved write retains its exact uncertain-intent journal and is not repeated.
Local journals, locks and recovery artifacts grant no coordination authority.

The adaptation starts from preserved protocol commit `8141c9a` and its 31 bounded
protocol tests, not the older snapshot/register or delete-on-release implementations.
Older #73/#116 exclusion/authority/fixture ideas were compared for relevant cases,
not installed as parallel authority protocols. PR #124, `agent/issue-116`, preservation
branches and unported evidence remain unchanged. The preserved runtime patch is not
applied, and its draft wiki is not presented as completed behavior. Additional tests
cover strict identity/linkage, transition provenance, cancellation/order, uncertainty,
adapter reconstruction and absence of default factory reachability. Current checks,
not historical passes, establish verification; the combined gate is unchanged.

**Runtime fencing remains unfinished.** #120 owns integration-turn runtime
composition; #118, #119 and #121 retain handoff, withdrawal/checkpoints and full
composition/operations. No scheduler, polling, handoff, automatic legacy adoption
or alternate delivery path is added here. A source merge installs or activates no
workers and deploys no production. Installation and any future quiescent cutover
remain separately operator-owned.

### stage-job-control

Model sessions retain native RPC with `pi --mode rpc --print --offline` under the [pinned startup contract](#supported-startup-and-configuration-boundary). Abort remains available before verification; steering is refused until verification succeeds. Steering uses the job-owned Unix socket and returns whether pi accepted the command. SIGTERM or SIGINT aborts live sessions and saves the last checkpoint with `lease: null` through `save-state`, rather than renewing the lease through `release`.

Rejected: JSON mode with the task on stdin, which cannot accept commands after launch, and FIFO steering, which gives no reply.

### `prompts-live-in-the-wiki`

The roles' behavioural instructions are wiki pages, not code: [Author](Pipeline-Prompt-Author), [Developer](Pipeline-Prompt-Developer), [Hardening](Pipeline-Prompt-Hardening), [Integration](Pipeline-Prompt-Integration) and [Security](Pipeline-Prompt-Security). The caller passes the required `--brain-path`, a cloned wiki, and the job reads each prompt from it. A missing or unreadable page fails the job; there is no copy in the code to fall back to. Before mutation, the job snapshots all behavioral pages required by its stage (both integration and security for `merge`), keeps those exact bytes for the whole job and records page, path, SHA-256 and wiki HEAD in `job.json`, with session/usage provenance. Required pages must be plain, nonsymlink UTF-8 files, multiline, nonblank, NUL-free and at most 131071 bytes; invalid pages fail explicitly without bundled, installed or network fallback. A non-git folder can have null HEAD provenance; operators supply a clean revision-pinned clone for traceability. Neither publishing the wiki nor editing the brain changes prompts already pinned by a running job. Additional local reference checkouts must be supplied **and pinned explicitly**; `--brain-path` snapshots no Decisions or other reference pages. The code still enforces tools, credentials, the allow-list and every guard; a prompt can't widen them.

### `claims-without-race-wait`

The caller assigns a given issue only once at a time. A signed claim comment has a lease; a live lease refuses other claimants. Omitting the stable `--lane` creates a new claimant that cannot take a still-live earlier claim. Caller dispatch and leases do not exclude outside GitHub actors or make PR/ref/input changes atomic. A stage mismatch releases preserved state without running its model.

### Closed-issue incomplete Merge recovery

A PR's `Closes #N` can auto-close its issue when the configured base is the repository's default branch, before actual-result verification, Security or wiki publication finishes. GitHub closure alone is not pipeline completion. The canonical caller-initiated claim permits a narrow exception to its open-issue rule: genuine merge-authored, same-read editor-verified saved authority must resume **Merge**, must record its PR, and fresh GitHub metadata must confirm that same repository/assigned branch/retained head and a merged result on the configured base without contradicting saved code-merge, attempted-merge or own-merge provenance. A saved attempt must still name the configured repository/PR/target/assigned branch and the retained source head; its successful HTTP response, when saved, must name the observed merged result. A stop whose saved stopped stage is Merge qualifies; already-done state does not.

Eligibility is checked before any claim, replacement state or working-label write. Missing/malformed/untrusted authority, non-Merge state, no recorded PR, OPEN/CLOSED-unmerged or unreadable/missing/mismatched merge metadata all refuse recovery and leave the issue closed. Normal branch binding and claim leases still apply. Only after winning the existing claim race and reconciling state does the review/merge identity reopen the issue and confirm it open; no person needs to reopen it. The caller still follows required stage transitions on the same assigned branch and stable lane. This is not automatic scheduling, a lease override or a general closed-issue replay mechanism; ordinary open-issue claim and done replay remain unchanged.

Reopening grants no code-write, merge, publication or Security authority. An interrupted exact saved own-merge receipt retains its original hardening/integration and own-merge provenance and reestablishes deterministic verification and wiki checks on the actual result before missing Security or reuse of exact clearance. A `merge-refused` confirmation race can lack an own receipt. Recovery first reconciles retained attempt/response evidence through the existing bounded read-only confirmation path; an exact saved successful HTTP response and original authorization may establish the missing own receipt. A fresh confirmed merge alone permits recovery, **not** fabrication of that receipt: without the successful response, the independently authorized postmerge path still requires hardening of the actual revision. Neither recovery path pushes code or repeats the merge POST. Failed actual-result checks or exact Security rejection retain merged truth and stop without wiki publication or completion. The same saved exact rejection cannot be rerolled by resuming again. Only exact read-only Security clearance over the merged result and final wiki work permits approved wiki publication, done state, `agent:merged` on issue and PR, and closure as completed.

### `prerequisite-holds`

The caller holds dependent work until its prerequisites are satisfied. Discovery, splitting and prerequisite scheduling are outside the stage executor's authority: the executor never selects another issue. Branch stacking is not a prerequisite scheduler supplied by this workflow.

### `three-configurable-models`

Configuration names a model for each of `author`, `implementor` and `reviewer`. Explicit model IDs pass unchanged to pi's `--model`; they are not silently replaced. Set all three roles and matching `runtime.modelContextWindows` explicitly for operator cutover and verify their provisioned provider setup independently. The pipeline neither installs providers nor changes global extensions: personal/project discovery is disabled and only the explicit provider, role and pipeline resources load. See the [native runtime contract](#native-runtime-configuration) and [nonsecret runtime provisioning](#runtime-provisioning).

Recognized obsolete configuration fields are ignored with a warning, not rejected; the single-account `account` and `tokenFile` fields are the exception and are refused ([`separate-development-and-merge-accounts`](#separate-development-and-merge-accounts)). Never put provider or GitHub tokens in prompts, repository files or logs.

### Native runtime configuration

All five session paths use the same fail-closed native runtime policy: trusted **Pi 1.2.0 + pi-cliproxyapi 0.4.3**, a separately provisioned model-child HOME and provider profile/cache, a fresh generated agent directory, and disabled project/personal resource discovery. The parent job/ops HOME and two-account credential boundary stay separate. The supported profile uses OpenAI builtin registration through a distinct proxy endpoint; unsupported versions, profiles or missing provisioning fail rather than borrow a personal configuration or fall back to another provider/model.

`runtime.modelContextWindows` records reviewed expectations, not model metadata overrides. Before the first task prompt, correlated native `get_state` must match the configured provider/model/window/endpoint with automatic compaction enabled. Generated settings and provisioned profile/cache hashes are checked again. Logs record policy/version/hash provenance, not credentials. These checks isolate configuration, not the OS user, filesystem, keyring or network.

Native automatic compaction targets **175000** context tokens with **30000** recent-history tokens. With the expected **272000** window, reserve is **97000**. It continues the same session with native summary/retention; it is not a spending cap, per-token hard limit, kill/restart loop or scheduler. Retention follows native turn boundaries rather than exact token slicing. The [source runtime runbook](https://github.com/axolotl-logic-io/ecosystem/blob/7ed907e4ebc5f3ae120344613d73468ef9865989/apps/issue-pipeline/runtime/README.md) gives provisioning details and evidence limits. No live provider or installed-runtime verification is claimed here, and this policy creates no runtime-policy-first queue or delivery pause for unrelated issues.

## Durable controls

### `allow-listed-input`

Code filters issue input by the configured allow-list and current collaborator status. Visitor comments and pipeline-authored comments do not change the trusted-input revision. Prompts cannot widen this boundary. Each repository must explicitly configure a nonempty `allowedUsers` list; missing or empty lists are refused, so a new repository never trusts everyone by default. Explicit issue assignment by number does not override an untrusted author.

Neither the development account nor the review/merge account is ever trusted human input, even if listed in `allowedUsers`. Comments from untrusted users are withheld from `issue.md`, with a note counting those withheld.

### `one-account-signed-comments`

Operational authority comes only from comments the review/merge account wrote, whose current content that account last edited. Role names and hidden markers are metadata, not authentication, and a quoted marker in a diagnostic comment is not a state comment. Human answers remain trusted input only under the allow-list and collaborator checks.

For each review/merge-authored comment, the reader fetches the current body, author, creation and update times, `lastEditedAt` and `editor` together through GraphQL. An unedited comment needs a null edit time and editor; an edited one needs the review/merge account as editor. A development, human or unknown editor, a missing field or a failed read stops for reconciliation. The reader also checks review/merge comments whose markers were removed, so it cannot skip a tampered newest state and use an older one. Live operator verification of these GitHub semantics (disposable edit, marker-removal and deletion tests) remains required and is not established by this documentation audit. Unsupported provenance fails closed; delivery of source/documentation fixes is not proof of that verification.

Optional `legacyAccount` identifies an earlier single machine account's comments for history and trusted-input exclusion only; it never grants mutation authority. Legacy single-account state is display-only, and a claim over it refuses with a reconciliation error.

This replaced a single pipeline account that both pushed code and signed authority. With one account, a writer's credentials could also forge state, review or security clearance; separating them means development credentials cannot.

### `separate-development-and-merge-accounts`

Configuration names distinct `devAccount` and `mergeAccount` GitHub accounts. They are authentication identities, not the Author, Developer and Reviewer model roles. For this operator, hippy is the configured development identity and lawd the distinct review/merge identity; these names are configuration, not reusable pipeline constants. Development owns PR/source/private-wiki work; review owns actual exact-head approval and merge. These identities do not grant per-session write authority. Author is read-only, Developer prepares a draft, Reviewer hardens and integrates, and a fresh Reviewer reads security only; none receives a GitHub token.

| Operation | Account |
|---|---|
| Code and private issue-wiki commits; issue-branch, recovery, sync and salvage pushes | Development |
| PR creation, edit, reopen, close, ready and draft; source-branch deletion | Development |
| Every pipeline comment, state, claim, Gherkin, review and security result, usage record and receipt | Review/merge |
| Labels, issue lifecycle, authority reads, CI and status observations | Review/merge |
| Actual exact-head GitHub `APPROVE` review, explicit-target REST branch merge and published-wiki push | Review/merge (lawd) |

A PR lifecycle action that also needs a coordinator comment posts that comment as review/merge separately. PR ready/draft is metadata, not clearance. Every authenticated GitHub or git call explicitly selects one account, and the selected account's login is checked before its first use in a process. Missing, malformed or swapped credentials stop the operation; a personal `gh` login, the keyring, the other account and legacy role variables are never fallbacks. Credentialed writes stay single-attempt; actual GitHub approval is separate from signed hardening/integration/security receipts.

Login verification is a **safe read**, separate from the requested operation. For either selected identity, including before credentialed git, transient network/transport failures, HTTP 5xx and secondary rate limits use the shared GitHub read bound: **four total attempts**, with waits of **2, 4 and 6 seconds**, retaining each command's **120-second** transport timeout. The requested operation starts only after the expected login is verified; retrying verification never repeats that mutation. Successful verification is cached only for the account/token pair in that process; unsuccessful verification is not cached.

A response naming a different login takes precedence over transient text and fails immediately as **wrong account**, with expected and observed accounts. HTTP 401 also fails immediately as **authentication rejected**, without inventing an observed account. Other malformed or nontransient results fail closed, not by absence-based retry. Exhausted transient checks say **unverifiable after 4 attempts**, not wrong account. Failures identify the selected identity and expected account, gh's final exit status, and stderr redacted **before** truncation. The entire stderr excerpt is at most **1024 UTF-16 code units**, including `… [truncated]`; empty stderr is `<empty>`. No ambient login, keyring or other account replaces the selection.

`credentialsEnvFile` is an explicit absolute path to a private regular file with no group or other permissions, outside job worktrees. Only the selected fixed variable is read from it, `ISSUE_PIPELINE_DEV_GITHUB_TOKEN` or `ISSUE_PIPELINE_MERGE_GITHUB_TOKEN`, without exporting other entries. Public and model-visible config omits the path. The old `account` and `tokenFile` fields are refused with migration instructions, and `jobRoles.*.tokenEnv` no longer selects authentication. Never source the file or pass it to a target repository's build or deploy tooling.

Trusted git calls use a command-scoped, non-storing credential helper for fixed HTTPS repository and wiki destinations, with no global helper fallback and no redirects. Local mirrors and test origins get no credential. Selected credentials are redacted from failures and diagnostics.

A truly new issue can receive its first claim. Surviving pipeline comments, local work, run or recovery files, source branches, private-wiki refs or historical PRs without saved authority require reconciliation instead, and so does a retained local code-branch ref; the claim refuses before any reset or remote write. Deleting every observable trace cannot be distinguished from first use.

### `state-comment-on-the-issue`

State lives in a hidden comment on the issue, not on the PR, because no PR exists when an issue is first claimed. Signed GitHub state, claims, Gherkin, hardening and security records establish durable authority. Local checkouts and logs are caches and recovery evidence, not write permission. Missing or malformed critical state refuses writes; it is not permission to initialize over preserved work. A merged fact is not security clearance.

### `credential-isolation-limit`

No model session receives a GitHub token. The job hides gh token variables, both pipeline account token variables and every registered legacy role token variable, and strips inherited git askpass, config-injection and debug settings. Checkout/network declarations and commit scoping do not isolate files, keyrings or the OS user. Network lists are recorded, not enforced. A shell may still reach the operating user's own login, or read either account token from the credentials file on disk; mode 0600 and a separate path do not prevent that. A stolen review/merge token defeats the account separation. Do not describe these declarations as a sandbox.

Tool allowlists have a codemode exception in pi: when `--tools` names no `mcp__` tool, configured MCP-server tools remain callable through codemode. Current launches disable ambient extension/resource discovery and use a fresh generated agent directory with no inherited MCP settings. Only explicitly loaded trusted extensions remain; adding an MCP-capable extension could still widen every role, including read-only sessions. The codemode exception remains a tool-boundary limit, not evidence that personal/global MCP settings are currently inherited. Operator provisioning and explicit extensions still require review; no live configuration was inspected in this audit.

### `commands-leave-no-processes`

Configured commands run in owned process groups. Shutdown cleans only owned groups and saves recovery evidence. Tests must also stop what they start and put deadlines on waits; killing unrelated processes is not cleanup. The shell supervisor's kill grace must stay below the job's stop grace, so command-group cleanup finishes before the job kills the supervisor.

Keep `shell` synchronous for its synchronous callers; an async `spawn` replacement would require changing them. A typed supervisor module is chosen over a `node -e` string so it remains typechecked and linted.

### `rate-limit-defers`

Safe provider/read rate limits and transport failures defer the issue; the caller backs off before restarting. A transient provider deferral is not a failed control and does not consume a configured fix attempt. A bare `api_error` or the pipeline's own session timeout is not by itself a transient provider failure. An uncertain credentialed merge mutation instead stops for read-only reconciliation, never a blind deferred-write retry.

### `per-repo-config-kept-local`

Per-repository operator configuration lives under the pipeline root's `repos/`. Repository configuration must provide a nonempty `commands.test`; configuration without a test command is refused. The [required allow-list](#allow-listed-input) also fails closed. Setup/teardown scripts and secrets remain operator-owned. Installation does not rewrite operator configuration, clones, work or run records.

### `installed-not-merged`

A source merge changes no installed programs. Installation is relevant only for changes to installed source or installed assets; documentation-only and wiki-prompt-only changes do not require binary installation. The operator checks the exact source candidate and install dry-run and controls a quiescent cutover. Installation builds first, backs up replaced files, records source identity in `INSTALLED.json` and refuses dirty source unless explicitly overridden. Installation is not production deployment, wiki publication, security clearance or an undo of merged code.

## Cutover

Cutover is quiescent, not a rolling upgrade. For an actual runtime upgrade, the operator reviews the exact accepted candidate and its source checks/security evidence before installation ([`installed-not-merged`](#installed-not-merged)). This is not a blanket condition that every documentation issue must install a binary or block unrelated job launches.

Before an actual installation, the operator pauses new dispatch, stops or drains only owned jobs, verifies that their leases/processes are released, and snapshots the installation and operator-owned state. Configuration, runtime HOME, retained commits (including refused local work), session histories, signed state, receipts and recovery artifacts must survive. Unrecognized state or uncertain delivery requires explicit reconciliation, not a blind restart or reset.

The operator reviews the installation dry-run, which is non-mutating for the installation and operator-owned state but still builds artifacts in the source checkout. The operator separately installs the accepted version as one unit while no old-version job runs, and records its `INSTALLED.json` identity.

The operator provisions reviewed runtime inputs before resuming affected jobs from preserved authority. Never mix installed versions under live jobs; no live mixed-version cutover or compatibility shim for it is authorized. Source merge, operator installation, wiki publication and pinned-brain refresh are separate facts: publication does not install a binary, and a prompt brain stays pinned until explicitly refreshed.

### Source defect and useful restart

When a job exposes a source defect, retain the affected issue's branch, stable lane, trusted-input revision, signed authority and exact hardening/integration/merge/security receipts, PR metadata, private wiki refs, local commits, bundles and both staged and working-tree patches. Preserve run/config/installation evidence privately; do not copy secret values into issues or reviews. Deliver the fix as tested, reviewed issue/PR work, including on ecosystem itself. Do not erase the stopped issue's evidence to make it appear new.

Merging that fix into ecosystem's source-base `main` does **not** change the installed executor. If the fix affects installed source/assets, the operator:

1. Stops new dispatch and drains old jobs, preferably completing an active integration turn; verifies no old job, session or owned process remains and reconciles leases rather than stealing a live claim.
2. Preserves installation identity, operator configuration and the retained issue/recovery evidence. Unknown state and uncertain delivery require explicit reconciliation, not resets.
3. Checks the exact candidate source HEAD with the full configured source gate (`mise //apps/issue-pipeline:check`), reviews its changes and `mise //apps/issue-pipeline:install:dry-run`. The [README](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/README.md#install-and-safe-upgrades) documents the operator-only install; these commands are not run by issue delivery.
4. Authorizes installation as one unit while no old job is live. Old and new runtimes must not be mixed in live jobs. Configuration, clones, work and runs are not replaced by install; retain backups and recovery evidence until confirmed safe.
5. Reconciles saved state and current trusted inputs, code/wiki heads and PR status; explicitly restores retained work as described in the [recovery contract](Pipeline-Job-Contract#operator-recovery-procedure). Restarts the **retained repository, issue, branch and stable lane**, at an appropriate stage: changed trusted input needs Author, unknown moved work needs hardening, exact saved checkpoints may resume, and already-merged code uses guarded postmerge recovery, not another code writer or merge.

Replacing binaries or removing a stop label does not erase security rejection, undo merged code, supply missing authorization or prove that an ambiguous merge never landed. Read-only reconciliation comes before any further mutation. Waits and transient deferrals need deliberate bounded caller handling and backoff, not blind restart loops. No new scheduler or blanket launch queue is required.

### Independent effect records

Keep these records separately in review/operator evidence; no new runtime receipt schema is implied:

| Action | Record completion or non-applicability |
|---|---|
| Source delivery | Issue/PR, configured source base, authorized H and actual merge M (or no code merge), checks and security provenance |
| Operator installation | Needed only for installed source/assets; exact candidate SHA, full gate, reviewed dry-run, quiescence and resulting `INSTALLED.json`, or not applicable |
| Wiki publication | Exact wiki revision and guarded publication/security evidence, or pending/not applicable; reading `docs/` is not publication |
| Pinned-brain refresh | Caller-selected clean wiki revision and page/content hashes for new jobs, with any additional reference revisions; pending or not applicable separately |

Wiki publication installs no source and changes no prompt already pinned by a live job. A new job pins its stage's required pages; publishing or merging alone does not refresh the caller's clone. Prompt-only changes can therefore take effect with a deliberate brain refresh and no binary reinstall. Prompt validation still applies to every job.

### Production and authority boundary

Ecosystem's configured source base is `main` and its root README states there is no production deployment. Delivery there is not permission to deploy another repository's production branch. For a target such as project-buddy, its `integration`/production-`main` boundary and human release procedures remain target-owned. This workflow does not deploy, create or label deploy tickets, rotate credentials or add an automatic release step. Models never push any base branch themselves.

The operator handles questions, genuine stops and pipeline faults, and controls pause, upgrade and resume procedures. It does not bypass failed checks, lose branch work or deploy main.

### Runtime provisioning

Provision the [supported startup contract](#supported-startup-and-configuration-boundary) explicitly. Installation copies a nonsecret example, not a runnable provider, profile, cache or credentials. Global/personal provider setup is neither copied nor changed. The [source runtime guide](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/runtime/README.md#explicit-provisioning-existing-operator-host-or-a-new-clean-vm) provides the detailed profile/cache schema and version-review procedure.

1. Separately provision trusted Pi **1.2.0** on the service's trusted PATH and pi-cliproxyapi **0.4.3** with its dependencies in an operator-controlled location. Set `runtime.providerExtension` to the absolute installed `index.ts` path; its adjacent package manifest must identify that exact provider/version. This is a trusted provisioning/version contract, not cryptographic authentication of every dependency.
2. Provision a private dedicated model-child HOME. `runtime.home: null` selects `$ISSUE_PIPELINE_ROOT/runtime/home`; an explicit absolute (or `~/…`) override must resolve separately from the job HOME. Keep parent jobs and credentialed ops on their own HOME. Install neither creates nor migrates this runtime HOME. Provision shell/git/npm dependencies intentionally; do not copy personal profiles or provide GitHub push credentials/helpers there.
3. Provision `.pi/agent/pi-cliproxyapi/config.json` under that HOME from the nonsecret example. Use a real reviewed HTTP(S) **distinct proxy endpoint**, enable `builtinProviders.openai` with an explicit nonempty model whitelist, leave `customProviders` empty and keep refresh interval absent/0. Supported API overrides are `openai-responses`, `openai-completions` or null. Native endpoint `api.openai.com` is deliberately unsupported: native state cannot prove proxy registration versus native fallback there. Unsupported fields/profile shapes, context-window overrides, nonempty usage keys and URLs with credentials/query/fragment refuse.
4. Separately provision `.pi/agent/pi-cliproxyapi/discovery-cache.json` from reviewed actual catalogue data. The cache must be valid and applicable, with one unambiguous OpenAI provider and each selected model present once. Operator-owned provenance/freshness matters: a valid stale cache is not refreshed by a job. Jobs neither discover missing provider inputs nor fabricate a cache or model-window metadata. Provider catalogue access requires separate authorization; it is not a generation trial.
5. Explicitly configure `models.author`, `models.implementor` and `models.reviewer`, plus their matching `runtime.modelContextWindows` entries keyed by `provider/model`. The example uses `openai/gpt-6.1-sol` with expected window **272000**, yielding reserve **97000** for target **175000** and recent **30000**. A thinking suffix uses the same model-window entry. Expectations never override native metadata, and all pre-prompt refusals still apply.
6. Declare only model credential variable **names** in `runtime.credentialEnv`, for example `PIPELINE_MODEL_KEY`. In the provider config use the **reference** `$PIPELINE_MODEL_KEY`; supply the opaque **value** separately through the authorized service environment. These are three different things. Bare `PIPELINE_MODEL_KEY` is a literal in CLIProxy 0.4.3; `${PIPELINE_MODEL_KEY}` is not its supported reference syntax. The provider resolves `$NAME` before native Pi's second command/template interpretation, so resolved values beginning `!` or containing `$` are rejected. Literal/command-resolved profile keys, missing/blank credentials and pipeline-managed credential names refuse. Do not name GitHub/role-token variables. Undeclared native `OPENAI_API_KEY` fallback auth is removed; only a deliberately declared/referenced proxy credential can retain it, with the distinct-endpoint checks unchanged.
7. Record versions, paths, model expectations and settings/profile/cache hashes without credential contents. Never copy, print, commit or put credential values or private native model headers in prompts, including diagnostics. This guidance requests no access to operator secrets and performs no credential rotation. Confirm provisioning through authorized pre-prompt verification, not a job launched to discover missing dependencies.

### Wiki-only continuation and superseded restrictions

The [Decisions record](Decisions#retained-native-runtime-decision) retains checkpoint `81a7208873096665897245c38ee8550f80a05e39`'s native compaction/isolation/fail-closed policy as adapted in #59. It explicitly supersedes first-controlled-issue scheduling, blanket queue-off/launch prerequisites, session-reset requirements and historical install/provision/STOP restrictions. Do not reset sessions or erase authority to cut over. Normal supported-runtime provisioning is still required for affected sessions, but this documentation is ordinary backlog work, not a prerequisite for unrelated delivery. It requires no ceremonial binary reinstall, automatic retry of #59, repeat source merge, credential rotation, production release or deployment. #73's not-yet-delivered assignment mode is neither asserted active nor required here.

For #122, the authoritative repository's configured wiki remote (`.gitmodules`: `https://github.com/axolotl-logic-io/ecosystem.wiki.git`) and current wiki base determine the job's supplied `docs/` checkout on its private issue branch. Actual commits to `Decisions.md` and `Reimagined-Pipeline.md` are the work; a prompt-only brain clone, invented docs directory or source README edit is not a substitute. Missing docs is a checkout/configuration failure before model launch, not a request for a reviewer to identify a wiki. The normal supplied checkout works independently of any separate scheduler repair.

Follow the ordinary [wiki-only flow](#wiki-flows): inspect both pages and their resulting diff, run configured wiki/link checks and hardening, and record the exact wiki revision separately from the [historical/current source evidence](#runtime-source-and-offline-evidence). The general flow remains Author → Implement → writable Hardening → caller-serialized writable Integration with checks and actual exact-head approval → deterministic merge → actual merged-result checks → fresh read-only Security → exact clearance → wiki publication/completion. Wiki-only work skips the code merge rather than repeating #59's merge; it still requires checks and revision-bound Security on the final wiki change. Rejection preserves already-merged truth while blocking publication/completion; restart preserves authority and receipts and cannot repeat a recorded merge. Only exact clearance permits publication of that wiki revision and completion. A private commit, a passing local check or a source merge is not a publication receipt.

## Direct paged Git evidence for delegated reviews

`git-reviewer` is an additional dedicated read-only agent for supervisors doing chunked/local reviews, not the shared pipeline Reviewer's writable hardening/integration identity. Its installed definition explicitly loads the single-tool `git-review.mjs` extension and grants only `read`, `grep`, `find`, `ls`, `git_review`. Introducing it adds no shell, write, commit or general-purpose command-execution tool. Keep discovery disabled and unrelated extensions/MCP execution tools out of these sessions. Existing prepared review bundles and stage/phase authority remain unchanged.

### Assign and inspect evidence

1. Provision the child's `PI_GIT_REVIEW_ROOTS` environment variable with a task-specific nonempty JSON array of absolute repository roots. Task prose alone grants no authority. Missing/empty/malformed authority fails closed, without cwd/parent inference.
2. Assign the allowed root and exact diff query with full immutable commit IDs, rather than generating diff chunk files.
3. Start a fresh `git-reviewer` session with only the intended tools and extensions. Root authority is read once at session start; changing the environment later does not repair rejected authority or change the allowed roots.
4. Have the reviewer retrieve successive pages directly, starting at offset 1 and continuing from the actual `endLine + 1` until it reaches the final line. Empty output has null bounds, so there is no next offset to calculate. Stop and report an error rather than skipping an undeliverable line.
5. Inspect the persisted tool-result details for the assigned query and verify the union of delivered ranges. Do not accept the reviewer's completion claim as evidence of delivery.

Example first-page request:

```json
{"cwd":"/local/review/repo","argv":["diff","BASE_SHA","HEAD_SHA"],"offset":1,"limit":200}
```

Replace `/local/review/repo` with the allowed root, and `BASE_SHA` and `HEAD_SHA` with the assigned full immutable commit IDs. These are placeholders, not literal arguments or moving branch names.

The reviewer can independently query local log, blame, trees, objects and other commits. Paths follow `--`, grep patterns follow `-e`. Only the conservative read-only argument language for `diff`, `show`, `log`, `rev-parse`, `merge-base`, `ls-tree`, `cat-file`, `status`, `blame`, `grep` is supported, not all modes of those commands. The [job contract](Pipeline-Job-Contract#read-only-git-review-subagent) and [source README](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/README.md#read-only-git-subagent) document the option subset and restrictions, including exact-root cwd and plain `.git` directories only. Gitfiles/linked worktrees, reftable, metadata symlinks and object alternates are explicitly refused rather than implicitly granting outside-root access.

### Execution and paging limits

Credential isolation lives at the Git execution boundary: direct `/usr/bin/git` argv, a constant minimal environment and empty temporary HOME, no host/global/system configuration, credentials, SSH agent, askpass, execution overrides or terminal input, and file-only transport. A private metadata view removes repository configuration/hooks instead of relying on a growing list of dangerous settings. External diff/textconv, pagers, helpers, fsmonitor and signing programs cannot be selected by repository config; diff-producing commands also force `--no-ext-diff --no-textconv`. Unknown options, writes/output modes, global overrides and path escapes fail before execution. Original files/index/refs/config stay read-only.

Worktree queries also preflight implicit tracked paths through the private index. `diff`/`status` fail explicitly for indexed initialized submodules, rather than letting child Git discover submodule configuration or silently suppressing evidence. Committed gitlink changes remain readable with `show`/`log`; reviewing a submodule independently requires an explicitly allowed standalone clone.

Pages are stable per session/canonical repository/exact argv and capped by both lines (1000) and serialized bytes (48 KiB including metadata/END). Query output is bounded at 32 MiB and execution at 30 seconds; non-UTF-8 or an indivisible oversized line causes an explicit error, never silent truncation or covered-line invention. Sessions do not inherit each other's cache or ledger. To refresh an already cached query after repository changes, start a fresh session; do not combine its coverage with the old session's. Empty output has zero lines, null range bounds and END; only a page reaching the last line has END for nonempty output.

### Coverage evidence

The supervisor uses the **tool's persisted result details**, not the reviewer's claim, to establish delivery. Each successful page names sessionId/queryId/repository/argv/totalLines, exitCode and actual inclusive startLine/endLine. Exit status distinguishes empty-output predicate outcomes, such as true/false ancestry from `merge-base --is-ancestor` or no matches from `grep`; empty output alone is not evidence of a true predicate.

Match repository/argv to the assignment, require consistent totalLines, then combine only records for that exact session/query/repository/argv. Union ranges and require all of `1..totalLines`. Repeated/overlapping pages count once. Failed requests count zero, another query/repository/session cannot repair a gap, and END alone cannot establish earlier coverage. This proves evidence delivery, not comprehension, quality, approval, security clearance or merge authorization.

These coverage examples assume one assigned cached query with 6000 lines, except the empty-output case. Ranges in the table are unions of actual successfully served pages, not a promise that one page can contain 6000 lines.

| Tool-owned evidence | Delivery result |
|---|---|
| Ranges cover 1–6000, including repeated or overlapping pages | Complete; count each line once. |
| Ranges cover 1–5999, with repeated earlier pages | Incomplete; line 6000 is missing regardless of the number of calls. |
| Only the final page, 5001–6000, with END | Incomplete; lines 1–5000 are missing. |
| Ranges cover 1–2999 and 3001–6000; the request at line 3000 failed | Incomplete; line 3000 was not delivered, even though a later page has END. |
| A gap is filled only by records for another argv, repository, queryId or sessionId | Incomplete; exclude those records. |
| Successful empty output: totalLines 0, null bounds and END | No output lines to cover; record no served lines and inspect exitCode for the query outcome. |

The merged [paging regression tests](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/test/git-review-paging.test.mjs) exercise 6000-line delivery, byte/line caps, empty output, cache identity, failed pages and coverage gaps. The [hardening tests](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/test/git-review-hardening.test.mjs) also distinguish empty ancestry outcomes. Run Git execution checks only with isolated HOME directories, local file origins and no network; use synthetic sentinels rather than real credentials.

This is not an OS/filesystem/keyring sandbox. Retained ordinary read tools can still access same-user files; no universal inability to obtain filesystem credentials is asserted. Optional macOS sandbox hardening, writer-worker isolation and credential rotation are separate work. Installation is operator-owned; source delivery does not activate the extension or deploy production.

## Audit evidence

The [documentation audit](Pipeline-Documentation-Audit) pins the source revision, reconciles every historical restoration finding, and records validation limits and remaining work. Source descriptions are not claims about an installed runtime or completed operator verification.
