# Decisions: Code and tooling

Part of [Decisions](Decisions). Each decision has a name, which issues and code comments use to refer to it.

## `practices-cover-all-code`

The coding practices cover all code in the Project Buddies software ecosystem, not only the project-buddy site (Axlog, 2026-10-15). That includes the site in `apps/web/`, the issue pipeline in `apps/issue-pipeline/`, the software factory's agents and prompts, and every script and tool beside them. Each decision on this page applies to all of that code unless it names the site's files or frameworks. The general rules in `CONTRIBUTING.md` (Design, Types, Lint, and test-first, flake-free tests) apply to every app. Its Product, UI, Data and Prompts sections describe the site. Code that doesn't meet the practices yet is tracked as an issue, as the issue pipeline is in #162, and isn't exempt from them.

## `aposd-and-strict-typing`

Ousterhout's *A Philosophy of Software Design*, and the strictest available TypeScript and Biome settings (Axlog, 2026-10-10), for all code (`practices-cover-all-code`). Both are written out in `CONTRIBUTING.md`, and reviews check every change against them.

## `biome-for-lint-and-format`

Biome lints and formats instead of ESLint and Prettier, because `eslint-config-next` pulled in `braces@3.0.3` (GHSA-vfj7-8cjw-p6xm), which had no patched release.

## `biome-infos-fail`

Every Biome group is set to `error`, so info diagnostics also fail `npm run check`. Axlog ruled (2026-10-10) that no rule is turned off, the UI may be redesigned to satisfy the rules, and tests get no looser rules. Rules for other frameworks stay off.

## `biome-config-authoritative`

The Biome config is authoritative (Axlog, 2026-10-10): the root `biome.jsonc`, which holds the policy, and `apps/web/biome.jsonc`, which extends it with the site's scoped overrides. Where a description of the lint setup differs from it, the config wins, and reviewers don't report the difference as drift. The Astro, Svelte, React Native, Turborepo, Solid, Qwik and Vue domains stay off. A new override or `biome-ignore` still follows `best-practice-over-lint`.

## `biome-drizzle-meta-exclusion`

`drizzle/meta/` stays excluded from Biome, because drizzle-kit rewrites it on every generate (Axlog, 2026-10-10).

## `best-practice-over-lint`

Axlog, 2026-10-10: "Go with the stricter option, especially if it causes a rewrite that improves the general design. Don't hack around the failing rules, design a better system. Default exports are okay, as it is the prevailing setup. Best practices overrule having a lint rule."
- `noDefaultExport` has a scoped override for Next's special files and the tool configs.
- Next's Metadata API exports (`metadata`, `generateMetadata`, `viewport`) are allowed through `useComponentExportOnlyModules`' `allowExportNames` (orchestrator's reading).
- `noNodejsModules`, `noProcessEnv` and `noConsole` are confined to the smallest platform boundaries, which alone get scoped overrides: `src/env.ts`, `error-log.ts`, CLI entry points, and the email outbox (`src/email/outbox.ts`, `e2e/outbox.ts`). Anthropic's snake_case usage keys get a `useNamingConvention` override on `src/quota/anthropic-usage.ts`, its test and `spend-meter-test-kit.ts` only. In the issue pipeline (`apps/issue-pipeline/biome.jsonc`, #166), the boundary is the CLI entry points (`install.mjs`, `build.ts`, the ops CLI's entry `src/ops.ts`, #187, and the report CLI's entry `src/report.ts`, #302), the spec writer's commit check `src/roles/spec-writer/check.ts`, which runs git and the configured commands and writes their logs (#331), and its `checks-git.ts`, which runs git, the commit check and the test command in the job's checkout and resets the issue's branches (#334), and the ops CLI's modules that run git, gh and commands or keep files on disk (`pipeline-root`, `process`, `config`, `comment-only`, `locks`, `checkouts`, `wiki`, `issue-context`, and the ops `ops/sweep` and `ops/claim`, #183), and the orchestrator's entry `src/orchestrate.ts` with its modules that spawn jobs, check pids or keep files (`orchestrator/args`, `orchestrator/snapshot`, `orchestrator/ledger` and `orchestrator/log`, #234, and `orchestrator/escalation-consult`, which keeps the escalation agent's reply schema and session folder and gives its pi the orchestrator's environment less the gh tokens, #282); its pure modules get no exception. GitHub's snake_case comment times (`created_at`, `updated_at`) get the same `useNamingConvention` override on `src/comments.ts` and on `test/fake-gh.mjs`, the fake gh that answers in that wire format (#219), only. The tests and their kits (`test/**`) and the installer (`install.mjs`) also get the pipeline's Node-API override, because they need `node:test`, `node:fs`, `child_process` and `process` (Axlog, 2026-10-15, #219).
- `as const` stays on the `<SECTION>_COPY` objects in `src/ui/copy/`, as every copy module already does; everywhere else annotates the type (orchestrator, 2026-10-12). Rejected: annotating every copy section.
- No lint dodges: no computed keys, bracket reads or `process.getBuiltinModule` to slip past a rule. A Biome bug with no supported fix goes back to Axlog.

## `biome-css-class-rules`

Biome's `noUndeclaredClasses` and `noUnusedClasses` follow imports, and pages escape both because nothing imports them. Roles are plain classes in layered CSS files (`page-roles.css`, `chat.css`). Axlog approved (2026-10-11) a scoped override of both rules on the root layout, the site frame it imports (header, footer, theme picker) and the global CSS files, so the layout can use Tailwind utilities.

## `use-cases-drive-tests`

`use-cases/` (one file per area, conventions in its `README.md`) drives the tests. A case is tested by a Vitest component or browser test (`src/**/*.test.tsx`; browser tests are `*.browser.test.tsx`, run by `npm test` in headless Chromium and WebKit) titled by its slug, or by a Vitest server test or a Playwright e2e test as [`e2e-visual-and-auth-only`](#e2e-visual-and-auth-only) decides. A server test is `src/**/*.server.test.ts`, run in Node against the test database by `npm run test:server` (and first by `npm run test:e2e`, never by `npm test`), and `use-cases.test.ts` reads its titles as it reads the other src tests' (#342). That decision replaced the earlier rule "a case that needs a real server, database or navigation stays a Playwright e2e test" (2026-10-17). `use-cases/use-cases.test.ts` checks that every case has a test or group titled exactly its slug, in an e2e file or a src test, or is pending in `e2e/pending-cases.ts`, never both; that every slug title names a case; that every e2e test outside `e2e/visual/` sits under a slug title; and that every link resolves. In src files only the titles of Vitest's `test`, `it` and `describe` are checked: a slug title there must name a case, other src tests keep plain titles, and other text may name any slug. Rejected: keeping every use case in Playwright, because it was too slow (#131). Version 1 is not done until every case has a passing test. Tests use the mock model against a non-production database; only smoke tests use real Claude. A test that needs the browser's time zone is `*.zoned.browser.test.tsx`, which the plain `browser` project skips; `ZONES` in `vitest.config.mts` gives each zone its own Vitest project, `browser-<zone>`, whose Chromium and WebKit instances each set the zone and a locale through Playwright's context options (#140). Likewise a test that needs a touch screen is `*.touch.browser.test.tsx`, which the plain `browser` project skips and the `browser-touch` project runs, with `hasTouch` in its Chromium and WebKit instances' context options, since Vitest can't turn touch on per test; `isMobile` stays off, because Vitest renders the test in an iframe, so it would scale the runner's page rather than the page under test (#348). The phone checks (`src/app/phone-pages.touch.browser.test.tsx`, over `PHONE_PAGES` in `src/app/phone-pages-test-kit.tsx`) run there. A browser test that measures a layout calls `installThemeFonts()` once and then awaits `loadFonts()` before measuring, both from `src/themes/theme-fonts-test-kit.ts`, since the fallback fonts lay text out differently (#140). The screen sizes and `MINIMUM_TARGET_PX` live once, in `src/viewports-test-kit.ts`, for both the browser tests and Playwright.

## `e2e-visual-and-auth-only`

Axlog, 2026-10-17: "e2e should only test for visual regressions and the auth workflows."

Playwright e2e tests cover only two things. The first is visual regressions: the screenshot tests in `e2e/visual/`. The second is the auth workflows: sign-up, sign-in, sign-out, the sign-in limits, and the signed-out access gate, where a signed-out visitor, or one whose session has lapsed, is sent to log in. Every use case still has a test titled by its slug (`use-cases-drive-tests`), wherever that test lives.

Every other case is tested in Vitest:
- A case that needs a real server or database gets a server test against the test database in `.env.test`. The test calls the Server Action, route handler or store with real users and sessions, not through a browser.
- A case that needs only the UI gets a component or browser test (`*.browser.test.tsx`).
- Account isolation (`use_case_private_data`) becomes a server test with two users, so it stays covered.

Reason: the e2e suite is the slowest one. It runs twice in the flake gate on every pipeline verify (`e2e-test-database-speed`), and it has timed out under load. Most of its cases don't need a browser.

Rollout:
- The rule applies to new work from 2026-10-17.
- Issues already past spec on that day (#309, #316) keep the e2e tests their specs name.
- #341 moves the existing e2e tests out, about 85 of them, in parts. Its first part, #342, built the server-test harness: `vitest.server.config.mts`, whose setup file checks `.env.test`'s environment and mocks next/headers' `cookies()`, and the kit in `src/test-database/`, which gives each test its own users (`testUser`), their data through the stores (`testData`), real sessions (`signIn`, `signOut`, `lapsed`), requests that carry the session (`requestWithSession`), and the redirect and not-found checks (`expectRedirect`, `expectNotFound`), and deletes them after the test. Since #310 the setup file also mocks next/server's `after()`, which Next's own throws outside a request scope, with the kit's `after-test-kit.ts`: it runs each task at once and keeps it, and `afterTasksDone()` waits for every task, and the tasks they start, so a test can read what a reply saved; the setup's `afterEach` awaits it before cleanup, so no task outlives its test. Before it, no Vitest test reached a real database, because the store tests stub it with `src/db/fake-neon-http.ts`. Rejected for the kit: a Vitest `test.extend` fixture object like Playwright's, because every server test would then import a kit-specific `test`; plain functions keep Vitest's own `test`, with cleanup in the setup file's `afterEach`. Rejected for the config: a `server` project in `vitest.config.mts`, which would need a `--project` filter on every `npm test`.
- #346 moved the project, interview, memory and buddy cases into server, component and browser tests. It left `src/test-database/` alone, so the parts could run side by side, and added three kits beside its tests for the last part to merge:
  - `src/tutor/after-tasks-test-kit.ts`: stand-ins for next/server's `after()` and `connection()`, plus `finishAfterTasks()`. Each test file that calls `POST /api/chat` mocks next/server with it.
  - `src/tutor/tutor-chat-test-kit.ts`: `tutorReply`, `tutorPrompt` and `tutorEdits`. Each one posts a message to the route as `currentUser()` and returns the saved reply, the prompt or the `update_memory` output.
  - `src/memory/memory-form-test-kit.ts`: `saveFromEditor` and `restoreFromHistory`, over the memory Server Actions. Their test files mock next/cache's `refresh()`, which throws outside a Server Action.
  - The chat kit reads the owner from `currentUser()` rather than taking it as an argument, because every caller is signed in anyway. That keeps the interface smaller. Rejected: an `owner` first argument, which only repeated the session.
- #350 moved `use_case_private_data` from the three `e2e/accounts-isolation*.spec.ts` files to `src/accounts/private-data*.server.test.ts`, split by layer to stay within 300 lines: pages and lists, buddies, chats and the chat API, Server Actions, and the stores. Each test makes two real users, with their data through the stores, and a real session; another user's id must get exactly the answer an unknown id gets. Pages are called as async Server Components, inside `expectNotFound`, and the lists are rendered with `renderToStaticMarkup`. It left `src/test-database/` alone and added one kit beside its tests for the last part to merge, `src/accounts/two-users-test-kit.ts`:
  - `twoUsers()`: two users made with `testUser()` and `testData()`, with the first signed in.
  - `postChat(chatId, text)`: posts to `POST /api/chat` as the signed-in user and returns the status and the whole body, whatever the status, once every `after()` task is done. `tutorReply` throws on any status but 200, so it can't check a 404.
  - `deleteAccount(user)` and `reopenAccount(user)`: delete the user's row, and make a new account at the same address, which is deleted when the test finishes, since `testUser`'s cleanup knows only the account it made.
- A server test that needs a whole database to itself, such as a full reindex of the manual or a migration from an old schema, runs in a scratch database of its own beside `.env.test`'s, named by a suffix no other test uses, from `scratchDatabase` in `src/db/scratch-database-test-kit.ts`; it resets the database first and drops it at the end (#347). So no server test needs the shared test database to itself or last, and #347 left no e2e test tagged `WHOLE_DATABASE_TAG`. Rejected: a whole-database Vitest project run alone after the others, which would serialize the suite as Playwright's `whole-database` project did.
- Its last part, #351, makes `use-cases.test.ts` fail any e2e test outside `e2e/visual/` that isn't an auth case.

Rejected: the earlier rule that a case needing a real server, database or navigation stays in Playwright (#131), because that rule put most cases in the slowest suite.

## `tests-pin-promised-behaviour`

Tests pin promised behaviour, not internals (#230, #255): what the wiki and the README promise, the ops replies' shapes (`{ ok, op, posted, ... }`, `status`, `code`, `label`), stop codes and their `agent:stopped-<control>` labels, caps and limits (lease hours, the no-checks grace, the CI wait's deadline, the comment length clip), GitHub-visible effects, and past bugs named by issue number. A GitHub-visible effect is checked through gh's writes only (the calls `ghIsRead` doesn't count as reads: comments posted or edited on which issue or PR, labels added or removed, claims closed, issues and sub-issues opened), so a test passes whatever reads come between them; in the issue pipeline's tests `writes()` (`test/fake-gh.mjs`, `test/ops-cli-test-kit.mjs`) and `test/gh-effects.mjs` name them. A comment's body is checked for the facts the wiki promises it holds, such as a stop comment's control, label, what it checks, reason and how to resume, not copied whole. A test that asserts internals is rewritten to assert the promise, or removed when it protects nothing promised. This complements `use-cases-drive-tests`, which says which behaviour a test covers. Rejected: copied constants, prompts, comment or log text the wiki doesn't promise word for word; call-order, gh-argv or launch-key assertions and object key order that nothing promises; and whole-trace snapshots, which the issue pipeline's tests no longer use (#259): its `workflow-stages-*` scenarios assert the summary, the ops requests, the state saved at release and the sessions that ran, through `test/stage-outcome-test-kit.mjs`.

## `e2e-test-database-speed`

The test database's password is hashed with one SCRAM iteration, in `compose.test-db.yml` only, because the local Neon proxy authenticates every HTTP query (about 8 ms per query instead of 76) (orchestrator, 2026-10-12). The visual projects run in parallel, and the chat screenshots are built from stored rows. Rejected: switching the tests to the websocket `Pool`, which production doesn't use; and dropping the second full run at merges, which is the flake gate.

Local runs use 80% of the cores as workers, 8 on a 10-core laptop: a full `npm run test:e2e` took 69–70 s instead of 80–81 s with the default of half the cores, and 73 s with 10 (issue #20, 2026-10-13). CI keeps half the cores, unmeasured there. Rejected, as neither moved the full run's wall time: halving `MOCK_SLOW_DELAY_MS` to 4 s (70–72 s; the slow test isn't on the critical path, and 4 s is only twice the slowest second-tab exchange seen, 1.9 s), and polling `toPass()` every 100 ms (71 s; the summed test time stayed at about 472 s). Locator assertions such as `toHaveText` poll on a fixed schedule Playwright 1.64 doesn't let a config change.

## `flakes-are-failures`

A flake is a failure: fix its cause or the measurement, and never rerun until it passes (Axlog). A passing repeat adds no evidence, and a diagnosis gets two hours before it goes back to Axlog.

## `web-tests-under-load`

A web test waits for the event that marks async work done, where one exists, rather than for a clock (orchestrator, #355). For example, `chat-message.browser.test.tsx` awaits `loadCodeHighlighting("python")` (`src/components/code-highlighting-test-kit.ts`, which warms the very highlighter Streamdown uses, from `src/components/code-highlighting.ts`) in a `beforeAll`, and `chat-view-citations.test.tsx` awaits the chat reading the stubbed reply's body to its end. Neither wait has a clock of its own.

A clocked wait that remains covers only work with no event, such as Streamdown's lazy code-block chunk and one React commit. Its timeout is a top-level named constant, with a comment that gives what it covers, the worst time measured, and the load it was measured under (how the load was made and its load average), and it is set to at least 3 times that worst time. Under load (1-minute load averages of 43-83 on 10 cores), the colour poll as it was before #355 failed in both browsers at `expect.poll`'s default 1000 ms on a first run, with a cold grammar import inside it.

Rejected: raising the global Vitest or Testing Library timeouts, which would hide the next slow wait as well; and rerunning until green (`flakes-are-failures`).

## `pipeline-tests-bounded`

In the issue pipeline's tests, what a test starts ends with it, and what it waits for has a deadline (#372). `test/bounded-test-kit.mjs` holds the rule: `endsWithTest(stop)` registers a cleanup that one top-level `afterEach` runs, newest first, when the test ends, whether it passed, failed or timed out; `waitFor(what, check, withinMs?)` rejects naming `what` at its deadline. The job kit (`test/job-test-kit.mjs`) uses it, so a job `startJob` started and every fake pi in the place's `pi.log` are killed at the test's end, and `runJob`'s `spawnSync` has a bound, since a blocked `spawnSync` blocks the event loop and the test timeout with it. `mise //apps/issue-pipeline:check` gives `node --test` a `--test-timeout`. The timeout, `waitFor`'s default deadline and `runJob`'s bound are each sized as `web-tests-under-load` says, and the deadline and the bound sit below the timeout, so a missed marker fails naming itself first.

Rejected: `--test-force-exit`, which would let a leaked job or pi outlive its test unseen; and `startJob(t, place, args)` with `t.after`, because every caller would pass `t` for something the kit already knows.

## `biome-overload-false-positive`

Biome's `noDeprecatedImports` checks imports, not calls, so it reports drizzle's `primaryKey` because one of its overloads (the variadic one) is deprecated, even where code calls the documented `primaryKey({ columns })`. Biome closed biomejs/biome#7636 as a trade-off of the rule's design, so no release will fix it (Axlog, 2026-10-14). `src/db/tables/monthly-spend.ts` calls `primaryKey({ columns })` and suppresses the rule on that one import with a `biome-ignore` that gives this reason and links the issue; `src/db/monthly-spend-table.test.ts` checks it is the only `biome-ignore` in `src/`. The rule stays on. Rejected: drizzle's undocumented `PrimaryKeyBuilder` class, turning the rule off, and waiting for a Biome release.

## `gitguardian-false-positive`

GitGuardian's `NODE_CRYPTO_TOKEN` alert on `src/auth/session-token.test.ts` is a false positive: a known-answer token signed with the in-repo test secret (Axlog). Don't rotate it, rewrite history, or derive the fixture at test time.

## `monorepo-layout`

The repo is a monorepo of npm workspaces, with mise monorepo tasks across the apps (Axlog, 2026-10-14). The site lives in `apps/web/` and the issue pipeline in `apps/issue-pipeline/` (#160). The root holds only the shared tooling and the top-level docs: one `package.json` that declares the `apps/*` workspaces and holds Biome and the `overrides`, the one `package-lock.json`, `mise.toml` (the monorepo root, pinning node), the Biome policy in `biome.jsonc`, `AGENTS.md`, `CONTRIBUTING.md` and the README. Each app has its own `mise.toml` with its tasks, run from anywhere as `mise //apps/web:check`, or `mise //...:check` for every app.

Rejected: Turborepo, because its cache would replay the flake gate's second e2e run, its hashes miss the test database and `.env.test`, fresh pipeline worktrees never hit the cache, and two packages gain nothing from its task graph. Nx and moon, which are built for many projects and languages and have the same caching concern. Bazel, Buck2 and Pants, which need BUILD files per target and a build engineer to maintain them.

## `sandbox-ready-jobs`

Scripts come first: each issue-pipeline stage job declares its boundary, its role (reader, writer or merger), its checkout (since #250 its own per-job checkout, `work/<slug>/jobs/issue-N-<stage>`, cloned from a bare mirror and removed on exit), the names of the environment its model sessions get and its network, so it is ready to run in a sandbox, and the sandbox comes later (orchestrator, #231, #249). `src/job/roles.ts` holds one table from stage to role and two rules for sessions: `commitsOf(agent)`, true for `issue-pipeline-writer` and `issue-pipeline-specifier`, gives a session `pipeline_commit` and its commit scope, and `heldToLimits(agent)`, true for the writer only until #335, holds it to `contextLimits` and records its context budget; every other session reads only, and no session runs as merger (#334, which replaced `sessionRoleOf`). Since #303 no session gets a token: every session's env drops gh's token variables and every role's `jobRoles.<role>.tokenEnv` variable, and only the job, with its ops, holds a token. A writer session commits through the `pipeline_commit` tool, and the job pushes for it over its control socket. `tokenEnv` now only names a variable hidden from sessions. Before #303 a writer or merger session got the token its `tokenEnv` named, as `GH_TOKEN`. The network lists are recorded, not enforced. `job.mjs --print-boundary` prints the boundary (see [Issue-Pipeline](Issue-Pipeline#job-boundaries)).

Rejected: a role table keyed by launch names (`StageName | "conflicts" | "ci-fix"`), because those two are launches inside sync and checks, not stages `--stage` accepts, so nothing could look them up; stage-only session roles, which would give the writer's token to the reader sessions inside fix and checks; and, in #303, keeping `GH_TOKEN` in writer sessions, because a session that can push can skip the job's commit checks and its record of pushes.
