// Offline wiki acceptance checks. Run from the job folder with:
// node --test docs/_checks/documentation.test.mjs
// Requires the sibling repo's locked dependencies; never contacts GitHub.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const DOCS = fileURLToPath(new URL("../", import.meta.url));
// Resolve the explicitly supplied job layout, not the wiki's physical location:
// docs/ may be a symlink to repo/wiki or a separate checkout.
const REPO = path.resolve("repo");
const { openBrain } = await import(
  pathToFileURL(path.join(REPO, "apps/issue-pipeline/src/job/brain.ts")).href
);
const { wikiProblems } = await import(
  pathToFileURL(path.join(REPO, "apps/issue-pipeline/src/wiki-check.ts")).href
);
const MERGED = "7ed907e4ebc5f3ae120344613d73468ef9865989";
const RETAINED = "0a5d3567c5df2ea2734977fe5df691b930df68c1";
const HEADING = /^#{1,6}\s+(.+)$/gmu;
const INLINE_LINK = /(?<!!)\[[^\]\n]*\]\(([^)\s]+)\)/gu;
const REFERENCE = /^\[[^\]\n]+\]:\s+(\S+)/gmu;
const WIKI_LINK = /\[\[([^\]\n]+)\]\]/gu;
const SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/u;
const PUNCTUATION = /[^\p{L}\p{N}_\- ]/gu;
const SPACES = / /gu;
const MD_SUFFIX = /\.md$/u;
const FENCED_CODE = /^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1[^\n]*$/gmu;
const SOURCE_LINK =
  /https:\/\/github\.com\/axolotl-logic-io\/ecosystem\/(blob|tree)\/([^/]+)\/([^\s)#]+)(?:#L(\d+)(?:-L(\d+))?)?/gu;
const FINDING = /^\| (\d{2}) ·/gmu;
const pages = new Map(
  fs
    .readdirSync(DOCS)
    .filter((name) => name.endsWith(".md"))
    .map((name) => [name, fs.readFileSync(path.join(DOCS, name), "utf8")]),
);

/** @param {string[]} args @returns {string} */
function git(args) {
  return execFileSync("git", ["-C", REPO, ...args], {
    encoding: "utf8",
    timeout: 30000,
    stdio: ["ignore", "pipe", "pipe"],
  }).trimEnd();
}

/** @param {string} text @returns {Set<string>} */
function anchors(text) {
  const counts = new Map();
  const result = new Set();
  for (const [, heading] of text.replace(FENCED_CODE, "").matchAll(HEADING)) {
    const base = heading
      .toLowerCase()
      .replace(PUNCTUATION, "")
      .replace(SPACES, "-");
    const count = counts.get(base) ?? 0;
    counts.set(base, count + 1);
    let slug = base;
    if (count > 0) {
      slug += `-${count}`;
    }
    result.add(slug);
  }
  return result;
}

/** @param {ReadonlyMap<string, string>} texts @returns {string[]} */
function anchorProblems(texts) {
  const problems = [];
  for (const [file, text] of texts) {
    const prose = text.replace(FENCED_CODE, "");
    const targets = [
      ...Array.from(prose.matchAll(INLINE_LINK), (match) => match[1]),
      ...Array.from(prose.matchAll(REFERENCE), (match) => match[1]),
      ...Array.from(prose.matchAll(WIKI_LINK), (match) =>
        match[1].split("|").at(-1),
      ),
    ];
    for (const raw of targets) {
      if (!raw || SCHEME.test(raw) || raw.includes("/")) {
        continue;
      }
      const [page, anchor] = decodeURIComponent(raw).split("#");
      if (!anchor) {
        continue;
      }
      let target = file;
      if (page) {
        target = `${page.replace(MD_SUFFIX, "").replace(SPACES, "-")}.md`;
      }
      if (!anchors(texts.get(target) ?? "").has(anchor)) {
        problems.push(`${file}: ${raw}`);
      }
    }
  }
  return problems;
}

test("all wiki page targets and ordinary incoming links resolve", () => {
  const files = [...pages.keys()];
  assert.deepEqual(wikiProblems({ pages, changed: files, added: files }), []);
});

test("wiki validation refuses broken targets and self-linked new pages", () => {
  const fixture = new Map([
    ["Home.md", "[absent](Absent)"],
    ["New.md", "[self](New)"],
    ["_Special.md", "special"],
  ]);
  assert.deepEqual(
    wikiProblems({
      pages: fixture,
      changed: ["Home.md"],
      added: [...fixture.keys()],
    }),
    [
      { kind: "broken-link", page: "Home", target: "Absent" },
      { kind: "orphan", page: "New" },
    ],
  );
});

test("wiki navigation and decision heading anchors resolve", () => {
  assert.deepEqual(anchorProblems(pages), []);
});

test("anchor validation catches drift and handles repeated headings", () => {
  const fixture = new Map([
    [
      "Home.md",
      "[good](Target#decision-name) [duplicate](Target#decision-name-1) [bad](Target#removed)",
    ],
    ["Target.md", "## `Decision name`\n\n## Decision name\n"],
  ]);
  assert.deepEqual(anchorProblems(fixture), ["Home.md: Target#removed"]);
});

test("ecosystem source citations exist at their stated revision and line range", () => {
  const checked = new Set();
  for (const text of pages.values()) {
    for (const [url, kind, revision, file, start, end] of text.matchAll(
      SOURCE_LINK,
    )) {
      if (checked.has(url)) {
        continue;
      }
      checked.add(url);
      let resolved = revision;
      if (revision === "main") {
        resolved = MERGED;
      }
      const object = `${resolved}:${file}`;
      const type = git(["cat-file", "-t", object]);
      assert.equal(type, kind, url);
      if (start) {
        const lines = git(["show", object]).split("\n").length;
        assert.ok(Number(start) > 0 && Number(start) <= lines, url);
        if (end) {
          assert.ok(Number(end) >= Number(start) && Number(end) <= lines, url);
        }
      }
    }
  }
  assert.ok(checked.size > 0);
});

test("local retained and merged trees agree without changing the checkout", () => {
  assert.equal(
    git(["rev-parse", `${RETAINED}^{tree}`]),
    git(["rev-parse", `${MERGED}^{tree}`]),
  );
});

test("every historical finding has its own disposition", () => {
  const ids = Array.from(
    (pages.get("Pipeline-Documentation-Audit.md") ?? "").matchAll(FINDING),
    (match) => Number(match[1]),
  );
  assert.deepEqual(
    ids,
    Array.from({ length: 34 }, (_, index) => index + 1),
  );
});

test("all stage prompts pin exact candidate bytes and wiki provenance", () => {
  const stages = ["author", "implement", "review", "merge"];
  const pinnedPages = new Set();
  const wikiHead = execFileSync("git", ["-C", DOCS, "rev-parse", "HEAD"], {
    encoding: "utf8",
    timeout: 30000,
  }).trim();
  for (const stage of stages) {
    const brain = openBrain(DOCS, stage);
    for (const pinned of brain.pinned) {
      const bytes = fs.readFileSync(path.join(DOCS, pinned.page));
      assert.equal(
        pinned.sha256,
        createHash("sha256").update(bytes).digest("hex"),
      );
      assert.equal(pinned.head, wikiHead);
      pinnedPages.add(pinned.page);
    }
  }
  assert.equal(pinnedPages.size, 5);
});
