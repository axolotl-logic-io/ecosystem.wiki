Every model session the issue pipeline runs spends tokens. This page lists each place in development work that spends them, what each place records about its spend, and how to get from a commit to the sessions that produced it and what they cost. Paths are relative to `$ISSUE_PIPELINE_ROOT`, the installed pipeline's root, as on [Running the issue pipeline](Running-the-Issue-Pipeline). `<slug>` is the repo as `<owner>__<repo>`, and `N` is the issue's number. Every time in these records is in UTC.

The pipeline records only its own sessions. Spend outside it, such as an operator's own agent sessions, isn't recorded by the pipeline.

## Places that spend tokens

Under the [orchestrator](Running-the-Issue-Pipeline#orchestrator), each stage job runs its sessions as `pi --mode rpc` (`runLaunch` in `src/job/launch.ts`). The stage's code chooses the agent and the model, and the job names each session by a launch key, `iN-<name>-<seq>`, where `<seq>` counts the job's launches. The model comes from `MODELS` in `src/workflow/sweep-config.ts`, and a repo config's `models` key overrides any of them. The model a session actually ran with is in its [context log](#spend-records) line, since a config can change between sessions.

| Place | Stage | Launch name | Agent | Model key (default) | Commits it makes |
|---|---|---|---|---|---|
| Triage | `triage` | `triage` | `issue-pipeline-reader` | `triage` (Opus) | None |
| Spec writer | `spec` | `spec` | `issue-pipeline-specifier` | `spec` (Opus) | Tests, stubs, the spec draft and wiki pages, ending `Pipeline-Agent: spec writer` |
| Implementer | `implement` | `implement` | `issue-pipeline-writer` | `implementer` (Opus) | Code, ending `Pipeline-Agent: implementer` |
| Review lenses | `review` | `review-<lens>` | `issue-pipeline-reader` | `correctness` and `tests` (Opus), `scope` (Sonnet) | None |
| Aggregator, only when a lens found something blocking | `review` | `aggregate` | `issue-pipeline-reader` | `aggregator` (Sonnet) | None |
| Fixer | `fix` | `fix-r<round>` | `issue-pipeline-writer` | `fixer` (Opus) | Code, ending `Pipeline-Agent: fixer round <round>` |
| Re-reviewers | `fix` | `rereview-<lens>-r<round>` | `issue-pipeline-reader` | the lens's key | None |
| CI fixer (check fixer) | `checks` | `cifix-<attempt>` | `issue-pipeline-writer` | `fixer` (Opus) | Code, ending `Pipeline-Agent: check fixer` |
| Check-fix reviewers | `checks` | `cifix-review-<lens>-<attempt>` | `issue-pipeline-reader` | the lens's key | None |
| Acceptance verifier | `accept` | `accept` | `issue-pipeline-reader` | `verifier` (Sonnet) | None |
| Security reviewer | `security` | `security` | `issue-pipeline-reader` | `security` (Opus) | None |
| Conflict resolver | `sync` for the code; `merge` and `publish` for the wiki | `conflicts-<attempt>` | `issue-pipeline-writer` | `fixer` (Opus) | The rebased commits, which keep their own messages, and any repair after the rebase, ending `Pipeline-Agent: conflict resolver` |

A continuation of a writer or spec writer session adds `-c<k>` to its name. Triage and the spec writer run on the role runner (`src/roles/registry.ts`); every other place runs on the sweep's stage code in `src/workflow/stages/`. `MODELS` also has an `acceptance` key, but no launch reads it: the acceptance verifier uses `verifier`.

Two more places spend tokens outside stage jobs:

- **Escalation agent.** The orchestrator runs it once in a tick that wrote a new escalation, as `pi --mode json` with `escalationAgentModel` (default Sonnet). It is off unless `escalationAgent` is set. Its session is `runs/<slug>/escalation-agent/session-<time>.jsonl`. It makes no commits.
- **Lanes.** A lane's sweep (`workflow.js`, superseded by the orchestrator) runs the same roles as pi-subagents children. pi-subagents keeps those sessions; nothing on this page records them.

These steps use no model: the ops (`ops.mjs`; the `issue-pipeline-ops` agent is an external command), `wiki-check` (a link check), verify and CI, merge, publish (except its conflict resolver) and cleanup. Two commits come from code, not a session: `start-pr`'s first commit, "Start work on #N" with `Pipeline-Agent: coordinator`, and the WIP commit the job makes when it stops a writer at its context limit, with `Pipeline-Agent: stage job`.

The repo's other development tooling spends no tokens. The CI workflows (`.github/workflows/integration.yml` and `release.yml`) smoke-test with signed-out requests only, and no script calls a model. The web app's tests refuse to run unless `TUTOR_MODEL` is `mock` (`apps/web/scripts/test-db/test-database.ts`, `apps/web/playwright.config.ts`).

At runtime, the web app spends tokens on users' buddy chats, metered per user under [`claude-spend-quota`](Decisions-Accounts#claude-spend-quota). That spend isn't commit-driven, so this page doesn't cover it.

## Spend records

A stage job writes most of its records into the issue's run folder, `runs/<slug>/issue-N/`. That folder exists only on the machine that ran the job, and `runs/` is disposable. The records on GitHub survive anywhere.

| Record | Where | Kept | Tokens | Cost | Session key |
|---|---|---|---|---|---|
| Session transcript | `runs/<slug>/issue-N/sessions/<key>.jsonl` | Local. A later session with the same key moves the earlier file aside to `<key>.<stamp>.jsonl`. | Per call: `input`, `output`, `cacheRead`, `cacheWrite`, `totalTokens` | Per call: `usage.cost` in US dollars, as pi prices the model | The file name |
| Context log | `runs/<slug>/issue-N/context.jsonl` | Local, appended, never overwritten | Per session: `usage` (the four counts summed), `peakContext`, `firstContext`, `contextTokens` | None | `key`, with `role`, `stage`, `model` and `at` |
| Job status | `runs/<slug>/issue-N/job.json` | Local. The next job overwrites it. | Per launch, as in the context log | None | `key`, and the SHAs each writer session pushed (`pushes`) |
| Last push | `runs/<slug>/issue-N/pushed.json` | Local, last push only | None | None | None: `{ sha, op, at }` |
| Job log | `runs/<slug>/issue-N/job.log` | Local, appended | None | None | None: each job's summary line |
| Rate ledger | `runs/<slug>/orchestrator.json` | Local, one hour | Per launch: input, output and cache writes | None | The launch key |
| Usage comment | A hidden comment on the issue, marker `<!-- issue-pipeline:N:usage -->` | GitHub | Per triage or spec writer job: its sessions' four counts summed | None | None; the job's id is random |
| State comment | The issue's machine state, `reportedTokens` | GitHub | One running total of input, output and cache writes | None | None |
| Signed comments | Each pipeline comment on the issue and PR | GitHub | None | None | `run <key>` in the signature, except for triage and the spec writer |
| Commit trailers | The last line of each pipeline commit message, such as `Pipeline-Agent: implementer` | GitHub, and in the squash commit's body | None | None | None: the role only |

The fields of `job.json` and of the context log are listed under [Stage jobs](Running-the-Issue-Pipeline#stage-jobs). The usage record's planned fields are in [Pipeline roles: shared](Pipeline-Roles-Shared#usage-log-proposed-log-usage-at-finish).

Token counts mean different things in different records. A transcript's `totalTokens` and the context log's `usage` include cache reads, which every call re-reads, so they are far larger than what `reportedTokens` and the rate ledger count. The only cost figure is the transcript's: pi's dollar price for each call. The pipeline records no credits.

## Trace a commit to its spend

To find the sessions behind a commit on `integration` and what they spent, follow these steps on the machine that ran the issue. `SHA` is the commit, `SLUG` is the repo as `<owner>__<repo>`, and `ISSUE_NUMBER` is the issue that step 1 finds.

1. Find the PR and its branch. Each squash commit's title ends with `(#<issue>) (#<pr>)`, and GitHub lists the PR a commit came from:

   ```sh
   gh api "repos/OWNER/REPO/commits/SHA/pulls" --jq '.[] | [.number, .head.ref] | @tsv'
   ```

   `OWNER/REPO` is the repo, such as `axolotl-logic/project-buddy`. The branch is `agent/issue-ISSUE_NUMBER`.

2. Read which roles committed. The squash commit's body keeps every branch commit's message, trailer included:

   ```sh
   git log -1 --format=%B SHA | grep '^Pipeline-Agent:'
   ```

3. List the issue's sessions, with their model, peak context and tokens:

   ```sh
   RUN="$ISSUE_PIPELINE_ROOT/runs/SLUG/issue-ISSUE_NUMBER"
   jq -r '[.at, .key, .role, .model, .peakContext,
           (.usage | .input + .output + .cacheRead + .cacheWrite)] | @tsv' \
     "$RUN/context.jsonl"
   ```

4. Price each session from its transcript:

   ```sh
   for f in "$RUN"/sessions/*.jsonl; do
     jq -s -r --arg f "$(basename "$f" .jsonl)" '
       [.[] | select(.type == "message" and .message.role == "assistant") | .message.usage]
       | [$f, length, (map(.totalTokens) | add), (map(.cost.total) | add)] | @tsv' "$f"
   done
   ```

   Each line gives the session, its calls, its tokens and its cost in dollars.

5. _Optional:_ To find the session that made one commit, search the writers' `pipeline_commit` results for the commit's subject. `SUBJECT` is the commit's first line, from step 2's body:

   ```sh
   jq -r --arg s "SUBJECT" '
     select(.type == "message" and .message.toolName == "pipeline_commit")
     | .message.content[0].text | select(contains($s)) | fromjson
     | [input_filename, .code.sha // .wiki.sha] | @tsv' "$RUN"/sessions/*.jsonl
   ```

   The SHA it prints is the commit as the session made it. A rebase in `sync` or `merge` gives the branch's commit a new SHA with the same message.

To start from a commit on an agent branch instead, skip step 1: the branch `agent/issue-N` names the issue, and the commit's own trailer names its role. Wiki commits keep their messages and trailers when `publish` lands them on the wiki's `master`, so steps 2 to 5 work for them too.

Sessions that commit nothing (triage, the reviewers, the aggregator, the acceptance verifier and the security reviewer) belong to the PR as a whole. Their spend is the rest of the list from steps 3 and 4. The PR's signed comments name each sweep-stage session's key, so the PR itself lists them on GitHub even when the run folder is gone.

## Example: issue #381

Commit `ad7243c` on `integration` is "Orchestrator: schedule lifted issues at their stopped stage (#381) (#384)", the squash merge of PR #384 from `agent/issue-381`.

1. GitHub lists PR #384 for the commit, with head `agent/issue-381`.
2. The body holds two branch commits: "Start work on #381" with `Pipeline-Agent: coordinator`, and the change with `Pipeline-Agent: implementer`.
3. `runs/<slug>/issue-381/context.jsonl` holds eight sessions. The issue had no fix round, CI fix or conflict.
4. The transcripts price them at $7.13 in all:

   | Session | Model | Peak context | Tokens | Cost |
   |---|---|---|---|---|
   | `i381-triage-2` | Opus | 40,710 | 256,242 | $0.47 |
   | `i381-spec-4` | Opus | 132,591 | 3,112,224 | $2.25 |
   | `i381-implement-4` | Opus | 118,124 | 3,474,448 | $2.15 |
   | `i381-review-correctness-5` | Opus | 75,542 | 1,156,969 | $0.98 |
   | `i381-review-tests-6` | Opus | 61,553 | 340,374 | $0.66 |
   | `i381-review-scope-7` | Sonnet | 37,568 | 84,492 | $0.16 |
   | `i381-accept-4` | Sonnet | 34,713 | 105,001 | $0.16 |
   | `i381-security-4` | Opus | 35,652 | 105,482 | $0.30 |

5. `i381-implement-4`'s `pipeline_commit` results show code commit `ce51dd8` and wiki commit `006d5e6`. The rebase before merge made the code commit `f27df36`, the PR's head, which `pushed.json` records with op `sync-base`. `publish` landed the wiki commit as `08a0e55`, still ending `Pipeline-Agent: implementer`.

On GitHub alone, the chain is shorter. The PR's comments name six session keys, from `i381-implement-4` to `i381-security-4`. #381's spec writer still ran on the sweep's stage code, so its comment on the issue names `i381-spec-4`; triage's names none. The issue's usage comment holds one record, the triage job's tokens. The state comment's `reportedTokens` is 559,398: the input, output and cache writes of every session but triage's.

## Gaps not yet recorded

Each of these breaks the chain from a commit to its spend today. They are not yet recorded, not limits by design.

- **Session usage records.** No `session` record reaches the usage comment. The record's `model` must match a name pattern with no `/`, so a model such as `anthropic/claude-opus-5-5` makes the serializer refuse the record, and the job drops it silently.
- **Usage comments for most stages.** Only triage and spec writer jobs write usage records. Jobs for the sweep's stages, from implement to merge, write none.
- **Cost outside transcripts.** No record but the transcript carries cost. The context log, `job.json` and the usage records hold token counts only.
- **A session key on commits.** A commit's trailer names its role, not its session. With two fix rounds or a continuation, the role alone doesn't say which session made a commit, and step 5 depends on the local transcripts.
- **Commit SHAs per session.** `job.json`'s `pushes` maps each push to its session, but the next job overwrites it, and `pushed.json` keeps only the last push, with no key.
- **Triage and spec in `reportedTokens`.** Sessions on the role runner don't add to the state's `reportedTokens`, so the issue's total leaves them out.
- **Session keys in role-runner comments.** Triage and spec writer comments are signed with no `run` key.

## Usage report

Each triage and spec writer job leaves a record in its issue's hidden usage comment (see "Usage log" in [Pipeline roles: shared](Pipeline-Roles-Shared#usage-log-proposed-log-usage-at-finish)). To see where context bloats, run:

```bash
node "$ISSUE_PIPELINE_ROOT/report.mjs" usage --config "$ISSUE_PIPELINE_ROOT/repos/<owner>__<repo>.json" [--since <date>] [--role <role>] [--issue <n>]
```

It reads the repo's issue comments in one paged listing (changed at or after `--since`, when given), keeps the config account's usage comments, and leaves out records from before `--since`. It prints:

- per role, state and model, the session count and the median, 90th percentile and maximum of the first turn's context, the peak context and the total tokens, by nearest rank;
- the flagged sessions, each with its reasons: `first-context` (the first turn's context passed `usageFlags.firstContext`), `past-soft` (the peak passed `soft`), `tool-output` (the largest tool output passed `usageFlags.toolOutputShare` of the peak) and `first-grew` (the first turn's context grew from the previous attempt's at the same issue and state);
- each role's five tools with the most output.

The report reads only `session` records, so until those reach the usage comment (see [Gaps not yet recorded](#gaps-not-yet-recorded)) it finds no sessions. For context sizes today, read the context log as shown under [Stage jobs](Running-the-Issue-Pipeline#stage-jobs).

`usageFlags` in the repo config sets the thresholds (defaults: `firstContext` 40000 tokens, `toolOutputShare` 0.25, which must be above 0 and at most 1). The flags only label the report: they stop nothing. A missing `--config`, an unknown flag or a bad date, role or issue exits 1 with the reason.
