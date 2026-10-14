# Decisions: Personas

Part of [Decisions](Decisions). Each decision has a name, which issues and code comments use to refer to it.

## `persona-spoof-names`

Personas have spoof names, like the themes (Autumn, 2026-10-11, renamed 2026-10-12): Hippy (the default), Mr. Tee, Fjord Tines, Span Tines, Argon Sprangler and Roland Dustchain (ids `hippy`, `mr-tee`, `fjord-tines`, `span-tines`, `argon-sprangler`, `roland-dustchain`). Fjord and Span are brothers. Only real names are out. A chat saved under an unknown id reads as Hippy.

## `personas-as-text`

Personas are text (Autumn, 2026-10-11). The six built-ins are text in the repo, and each user's personas are stored as text. A user creates a persona by cloning one, then edits it. A chat keeps the persona text it started with, as a snapshot, so editing a persona doesn't change existing chats.

## `personas-and-prompts-rulings`

Autumn asked on 2026-10-12 for cloning, the interview at project creation, and editable prompt parts. Details are the orchestrator's (2026-10-12) unless marked.
- **Every static prompt part is editable** (Autumn): the user sees the prompt as named parts and edits them; a persona is its full set of static parts (voice, teaching rules, interview, tool, citation and memory mechanics). Dynamic parts (memory, project name, date, manual version) show read-only. Each part has "reset to default"; mechanics parts warn that changes can break citations, memory or search. Built-in personas are read-only; customizing one starts a clone. The mechanics parts (`MECHANICS_PARTS`) sit behind the Settings extra `persona-mechanics`, off by default (orchestrator, 2026-10-14, issue #104): hidden by display only, they stay in the form and save unchanged, and once the switch is on they show and stay editable, with the warning.
- **What counts as a part:** tool descriptions (`search_manual`, `cite_manual`, `update_memory`) are editable, built per request by a typed `tutorTools(descriptions)` factory; input-field descriptions show read-only. The kickoffs and the answer-now note are parts, and their recognisers (`isNeutralKickoff`, `isOpeningKickoff`) move with them; the mock recognises them by text, since position can't tell a site-started chat from a seeded one. The memory part's intro is editable; its `<project_memory>` tags are locked. `PERSONA_SHARED_RULES` ("facts don't change with voice") is its own part. Date and manual version go in the second system message, so the shared prefix stays cached.
- **Cloning:** a built-in persona or one of the user's own, into their own as "<name> (clone)". A built-in persona offers Customize, a clone of her own opened to edit; one of her own offers Tweak, which edits it in place, and Clone (Autumn, 2026-10-14, issue #110). This refines the ruling: both kinds can still be cloned.
- **No sharing** (Autumn, 2026-10-12): a persona is never visible to another user. No share links, no share table, no share page. Rejected earlier: a live shared persona and a gallery.
- **One persona per chat** (Autumn, 2026-10-12): no multi-persona chats. A chat keeps the one persona it started with, as a snapshot (name and parts) on the chat row. Rejected: a `chat_personas` table and `messages.chat_persona_id`, which only multiple personas needed.
- **Interview at project creation:** only the creation chat interviews, while the memory lacks any of goal, skill level, purpose or milestones, and the project page links back to it. It is marked by `projects.interview_chat_id`, set by `startProject`.
- **Caching cost is measured, not capped:** each release's smoke test records `cacheRead` and `cacheWrite` for an edited persona.

## `no-banned-lists`

No banned-word lists, no content guardrails on the personas, and no tests of what the personas say (Autumn, 2026-10-12). Kept: the shared rules that keep steps, menu paths, shortcuts and citations exact, and their tests. Catchphrases, in-world words and franchise nods are allowed everywhere; words already removed stay removed unless Autumn asks. Reviews and smoke tests don't judge a persona's voice; a smoke test checks the persona's name and that the reply answers.
