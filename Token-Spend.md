# Token spend

Usage is telemetry, not a session or issue spending limit. The pipeline records what it observes; it does not stop a session because of its spend or context size ([`no-session-budgets`](Reimagined-Pipeline#no-session-budgets)). This page is based on the source's usage serializers, tally and report, not a live provider billing measurement.

## Records and locations

A finished session and job produce schema-checked JSON lines in hidden blocks of the issue's signed usage comments. A full comment rolls over to another comment; record lines are validated before serialization and may not terminate the hidden block. Public records contain numeric measurements, booleans, times and constrained identifiers, not task text, free-text replies, prompts or raw tool output. A reply is reduced to its fixed outcome/verdict name or null.

Local run evidence includes `context.jsonl`, `jobs.jsonl`, `pushes.jsonl` and `job.json`. Local logs are recovery/diagnostic records, not durable permission to mutate GitHub. Keep them private as appropriate: the public serializer's restrictions do not promise that every local log is safe to publish.

Usage logging is best effort and must not stop an issue. Serializer refusals are dropped with their reason on stderr in `job.log`; a failed append is retried once, then dropped.

### Verified runtime policy per launch

Each model launch in local `job.json` has a `runtimePolicy` field. Once native RPC state verification and the generated settings/provider-profile integrity checks succeed, it holds the sanitized `runtime_policy` record **before the session prompt is sent**. This applies to every stage and reviewer phase, including read-only sessions.

The record contains only:

- `type: "runtime_policy"`, `provider`, model `id`, `contextWindow` and the validated nonsecret `endpoint`;
- native compaction `enabled`, `targetTokens`, `reserveTokens` and `keepRecentTokens`;
- `settingsSha256`, `providerConfigSha256` and `providerCacheSha256`, matching the exact file bytes used by the launch's integrity checks;
- `nativeVersion` and `providerVersion` from its runtime provenance.

Read `launches[].runtimePolicy` directly from disk to confirm the policy accepted for that launch; no separate `get_state` probe or in-memory callback is needed. Each launch keeps its own record, including after later usage/tool events, session failure or final job-status writes. Native output cannot supply or replace this accepted-policy evidence.

A null policy means there is no recorded accepted policy: ops launches, launches refused before verification, and older records without this field have none. A preparation failure before a child starts may have no launch entry at all. There is no historical backfill. The record is launch-time evidence, not a later runtime probe or proof of session success. Like other local status updates, persistence is best effort; a write failure is reported on stderr and does not introduce a new stop condition.

The policy excludes raw native output, model headers, credentials, environment data and extra native model fields. This allowlist does **not** make the rest of `job.json` or other local logs safe to publish. Policy evidence is local to `job.json`; it is not added to public usage records, `jobs.jsonl` or session transcripts.

### Context log fields for tracing

Session transcripts live under `sessions/<key>.jsonl`; another launch using that key moves the earlier transcript aside to `<key>.<stamp>.jsonl`. Appended `context.jsonl` entries record `key`, `job` and `session` (the transcript basename, or null without a launch record). `headSha` is the code checkout's HEAD at session end; `reviewedSha` is the HEAD a non-writing session read, or null for a writer. Either is null when no head is readable. Without a launch record, the session is `unrecorded`, with numeric measures zero and `firstContext` null, unless job shutdown marks it `killed`.

## Session records

A session record identifies repository, issue, job, job start, launch key, stage, state/phase, role, agent, model and attempt. It records `ended` as `reply`, `error` or `aborted`, a constrained reply name, seconds and turns.

The model identifier may have one provider prefix, such as `anthropic/claude-opus-5-5`. Reviewer phases distinguish hardening, integration and final security. Prompt provenance records the page name, SHA-256 of its pinned bytes and the brain checkout HEAD. The HEAD is a full lowercase 40-hex SHA-1 commit ID only when the brain directory is the root of its own Git checkout. A nested folder does not inherit its containing checkout's HEAD. A directory outside a checkout, an uncommitted checkout, a failed Git read, or empty/malformed HEAD output records null, never an empty or invalid commit. Root and HEAD are queried separately for consistent behavior across supported Linux and macOS Git versions. Missing HEAD provenance does not prevent valid prompt pages from being pinned; their names and byte hashes remain recorded.

Tokens include `input`, `output`, `cacheRead`, `cacheWrite`, optional `cacheWrite1h` and optional `cost` in US dollars. Missing cost is not zero provider spend. The tally reads usage from assistant records; absent usage is not an independently measured provider bill.

`cacheWrite1h` is the subset of `cacheWrite` written at the one-hour rate; five-minute writes are `cacheWrite - cacheWrite1h`. Cost sums pi's reported per-message `cost.total` in US dollars, not provider credits.

`context.first`, `peak` and `atFinish` are the first, largest and final observed per-turn context. Context counts input plus cache-read plus cache-write tokens; it is not cumulative session spend. Output contributes to total tokens, not that context measure. The usage writer still records `window: null`; that telemetry field does not report the separately configured and verified [native runtime window and compaction policy](Reimagined-Pipeline#native-runtime-configuration). Native compaction manages context within the same session, not spend or a stop budget. The record also holds task character count, a task file map, per-tool call/output-character totals and the largest tool output's tool and size. The current writer emits an empty task file map. Unrecognized tool names are grouped as `other`.

## Job records

A job record identifies repository, issue, job, job start and role, and holds the stages visited, outcome, duration and aggregate session tokens. Its totals summarize its sessions: adding job totals to the same session totals double-counts. A job end is not proof that its code or wiki was published. Nor is usage evidence a source-merge, installation, wiki-publication or brain-refresh receipt; record those [effects independently](Reimagined-Pipeline#independent-effect-records). The development identity (hippy) and review/merge identity (lawd) are not the report's Author/Developer/Reviewer model roles.

## Commit and push attribution

A scoped commit carries `Pipeline-Session: <launch key>@<job start>`. Match the launch key and job start to the session usage record; match the launch key and job to push records. The job records each successful push in `job.json` under its launch and as `{key, job, repo, sha, at}` in `pushes.jsonl`. `repo` is `code` or `wiki`; `sha` is the pushed head, which may include several commits. Push records outlive the job status file.

The trailer attributes a commit to a session, not an exact share of that session's cost. A session can create several commits or no commit, and its unsuccessful work still consumes usage. Refused commits remain local; a trailer or local commit is not proof of a push, security clearance or publication. If a trailer or record is missing, exact attribution is unavailable: inspect retained local evidence without inventing a match.

## Reports

Run the installed report program against the configured target:

```bash
node "$ISSUE_PIPELINE_ROOT/report.mjs" usage --config /path/to/repo.json   --since 2026-01-01 --role reviewer --issue 123
```

`--since`, `--role` and `--issue` are optional filters. The report reads review/merge-account-authored issue usage records and groups sessions by role, state and model. It reports median/p90/max context and token measurements, flagged sessions and each role's tools with the most output. Flags annotate the report; nothing acts on them. Job records are not included in those session groups. These are observed records, not budget enforcement or a claim about complete provider billing.

`usageFlags` in repository configuration sets `firstContext` (a positive integer, default 40000) and `toolOutputShare` (default 0.25, greater than 0 and at most 1):

- `first-context` flags first-turn context above `firstContext`.
- `tool-output` flags the largest tool output's character count above `toolOutputShare` of peak context.
- `first-grew` flags a higher-numbered attempt whose first-turn context exceeds the latest earlier session's at the same issue and state.

`past-soft` can annotate historical records that contain a soft threshold; current jobs do not emit one or enforce a spending/context limit. Report flags do not schedule restarts.

The [source audit](Pipeline-Documentation-Audit) records current-source evidence for the retained telemetry and attribution rules; no live provider billing or operator installation is verified here.

## Sources

- [`rpc.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/src/job/rpc.ts), [`runtime-policy.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/src/job/runtime-policy.ts) and [`runtime-profile.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/src/job/runtime-profile.ts): verified policy allowlist, endpoint and integrity provenance.
- [`launch-record.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/src/job/launch-record.ts) and [`status.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/src/job/status.ts): per-launch policy evidence in local `job.json`.
- [`usage-log.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/src/job/usage-log.ts): public record schemas and serialization.
- [`usage-comment.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/src/job/usage-comment.ts): hidden blocks and rollover.
- [`run-usage.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/src/job/run-usage.ts), [`usage-tally.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/src/job/usage-tally.ts) and [`token-usage.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/src/job/token-usage.ts): emitted fields and measurement.
- [`report.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/src/report.ts) and [`report/`](https://github.com/axolotl-logic-io/ecosystem/tree/main/apps/issue-pipeline/src/report): reporting.
- [`commit-push.ts`](https://github.com/axolotl-logic-io/ecosystem/blob/main/apps/issue-pipeline/src/job/commit-push.ts): push attribution and authority checks.
