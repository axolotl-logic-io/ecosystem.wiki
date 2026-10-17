# Coding practices digest

This page summarises `AGENTS.md`, `CONTRIBUTING.md` and [Code and tooling decisions](Decisions-Code-and-tooling); the full files win where they differ.

The issue pipeline's spec writer reads this page in place of those files and opens a full file only for a rule that bears on its work. To change a practice this page covers, change the full file and update this page in the same wiki commit.

## Scope

- The practices cover all code in the Project Buddies ecosystem: the site in `apps/web/`, the issue pipeline in `apps/issue-pipeline/`, and every script and tool beside them (`practices-cover-all-code`).
- Design, Types, Lint and the general test rules apply to every app. The Product, UI, Data, Prompts, site test, and Secrets and production sections of `CONTRIBUTING.md` describe the site, with paths relative to `apps/web/`.
- Where `CONTRIBUTING.md` and a config file disagree, the config file wins: `tsconfig.json`, the root `biome.jsonc`, `apps/web/biome.jsonc` and `playwright.config.ts` (`biome-config-authoritative`).
- The repo is a monorepo of npm workspaces under `apps/`, with one root `package-lock.json` and mise tasks in each app's `mise.toml`, such as `mise //apps/web:check` (`monorepo-layout`).
- Before you change the site, read `apps/web/AGENTS.md`. Before you change the issue pipeline, read its `README.md`: a merge changes nothing that runs until the operator installs it.

## Design

The code follows John Ousterhout's *A Philosophy of Software Design* (`aposd-and-strict-typing`).

- **Deep modules:** small interfaces over substantial functionality. No pass-through methods, thin renaming wrappers, or classes that hold one call.
- **Information hiding:** each design decision lives in one module, such as the model choice, prompt assembly, the storage layout or the manual's URL scheme. A route or page is a thin adapter over a domain module.
- **Pull complexity downward:** a module handles its own hard cases instead of pushing options or steps onto callers.
- **Define errors out of existence:** an unknown or malformed id is "not found" (`undefined`), and deletes and re-indexes are idempotent. Errors that remain go through `src/errors/app-error.ts`.
- **Layers:** UI, domain and storage each speak their own vocabulary. Split code by the knowledge it hides, not by the order things happen.
- **Somewhat general-purpose:** interfaces fit today's needs without one caller's special case.
- **Design it twice:** for a new module interface, sketch two alternatives and say which you chose and why.
- **Comments and names:** interface comments say what a module promises, not how. Implementation comments explain only what the code can't. Names are precise and consistent.
- **Review red flags:** shallow module, information leakage, temporal decomposition, pass-through method, overexposure, repetition, special-general mixture, conjoined methods, vague names, and code that is hard to describe.

## Types

- TypeScript is at its strictest (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), with `allowJs` off.
- No `any`, no non-null `!`, and no `as` casts except at one validated boundary.
- External data is parsed with zod at the boundary: request bodies, form data, env vars, JSON columns and model tool inputs.
- Types come in with `import type`. Switches over unions are exhaustive, with a `never` check. Discriminated unions beat bags of optional fields.
- Ids that can be mixed up get their own types, such as `ProjectId` and `ChatId`.
- No `satisfies` and no `as const`: annotate the type, and check a structural fit with a type test. The one exception is `as const` on the `<SECTION>_COPY` objects in `src/ui/copy/`.

## Lint

- Biome runs its `all` preset with every group at `error`, so info diagnostics fail too (`biome-infos-fail`). `npm run check` runs `biome check --error-on-warnings`.
- No rule is turned off, and tests get no looser rules. If code is hard to satisfy or to test, redesign its interface.
- No dodges: computed keys, bracket reads, `process.getBuiltinModule` and `biome-ignore` are not allowed. The one `biome-ignore` is on drizzle's `primaryKey` import (`biome-overload-false-positive`).
- A scoped override is allowed only where a framework's prevailing practice requires the pattern, at the smallest boundary, with the reason in the config (`best-practice-over-lint`). Node APIs, `process.env` and `console` are confined to named boundary files; in the pipeline, `apps/issue-pipeline/biome.jsonc` lists them, and its tests (`test/**`) may use Node APIs.
- Limits: 300 lines per file and 50 per function; `describe` callbacks count as functions.
- Patterns the rules force:
  - Imports name the file extension, in Biome's order. To fix one file, run `npx biome check --write FILE`.
  - Regexes are top-level, named and use the `u` flag.
  - Parameter and return types are explicit; interfaces use property-style signatures; exports come last.
  - No ternaries, and no `void` on promises. An optional boolean is tested with `=== true`.
  - Specs use `test`, not `it`; skipped tests and `test.fixme` stubs fail lint.
  - `noSecrets` flags long camelCase identifiers in strings, so test titles name the behaviour, not a long function name.
  - In the site, env vars are read only through `src/env.ts` and logs go only through `src/errors/error-log.ts`. Importing `Suspense` fails lint.

## Tests

- **Test-first.** `npm run check` and `npm audit` with 0 vulnerabilities pass before every merge.
- **Tests pin promised behaviour, not internals** (`tests-pin-promised-behaviour`): what the wiki and the README promise, reply shapes, stop codes, caps and limits, GitHub-visible effects and past bugs by issue number. Copied constants, prompt or log text, call order, argv and whole-trace snapshots are not promised.
- **A flake is a failure** (`flakes-are-failures`). Fix the cause or the measurement; never rerun until it passes. No test depends on timing.
- **Waits** follow `web-tests-under-load`: wait for the event that marks work done. A clocked wait that remains is a named constant, with its worst measured time and load, set to at least 3 times that time.
- **Pipeline tests are bounded** (`pipeline-tests-bounded`): what a test starts ends with it, through `test/bounded-test-kit.mjs`, and every wait has a deadline.
- **Helpers** sit beside the code they fake, named `fake-*.ts`, `*-fixtures.ts` or `*-test-kit.ts`.
- **Site tests** (`use-cases-drive-tests`, `e2e-visual-and-auth-only`):
  - Each use case in `use-cases/*.md` has a test or group titled exactly by its `use_case_*` slug, or is listed in `e2e/pending-cases.ts`, never both. New behaviour gets a variation line in its area's use-case file.
  - Playwright covers only visual regressions (`e2e/visual/`) and the auth workflows in `use-cases/auth-cases.ts`. Every other case is a Vitest test.
  - A case that needs a real server or database is a server test, `src/**/*.server.test.ts`, run by `npm run test:server` against `.env.test`'s database with the kit in `src/test-database/`.
  - A case that needs only the UI is a component test (`*.test.tsx`) or a browser test (`*.browser.test.tsx`, Chromium and WebKit). Time-zone tests are `*.zoned.browser.test.tsx`, and touch tests are `*.touch.browser.test.tsx`.
  - Tests use the mock tutor (`TUTOR_MODEL=mock`), never real Claude.
  - A visual change commits its new baselines in the same commit. A new page gets a visual spec and a `PHONE_PAGES` entry.
  - A new bare import in browser code goes into `PREBUNDLED_DEPS` (`browser-deps-prebundled`).

## Site rules

- **Product:** invited users only, each with private data and a $5 monthly Claude quota. The Blender manual comes only from a `git clone` of its source (`manual-via-git-clone`), never by scraping. A buddy changes tone, not facts. The AI provider stays swappable through the Vercel AI SDK.
- **UI:** copy lives in `src/ui/copy/`. Every colour, font, radius, shadow and spacing step is a semantic token from `src/themes/contract.css`. Pages and layouts stay Server Components. WCAG AA in every theme, no sideways scroll at 320 px, and touch targets set through `--target-size`.
- **Data:** every query on user data builds its `where` from `src/accounts/owner-scope.ts`, and a foreign id reads as not found. Schema changes go only through migrations (`npm run db:generate`), and a migration must work with the build that is live.
- **Prompts:** prompt and buddy texts say "the user" and "their".

## Secrets and production

- Never connect to the production database, never print a `.env*` file, and never copy a secret into code, docs, logs, issues or commits.
- Pull requests target `integration`; a merge deploys only a preview. Releases are manual, through `scripts/deploy.sh`; never push to `main` by hand.
- In the issue pipeline, no session holds a gh token; writers commit through `pipeline_commit` and the job pushes (`sandbox-ready-jobs`).
