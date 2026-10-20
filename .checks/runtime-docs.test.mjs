// Offline documentation checks. Pass the source checkout explicitly; wiki
// checkouts may be standalone clones or reached through a symlink.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const WIKI = fileURLToPath(new URL("../", import.meta.url));
const sourceArgument = process.argv[2];
if (sourceArgument === undefined) {
  throw new Error(
    "usage: node .checks/runtime-docs.test.mjs /absolute/source/checkout",
  );
}
const SOURCE = path.resolve(sourceArgument);
const PAGES = ["Decisions.md", "Reimagined-Pipeline.md"];
const MARKDOWN_FILE = /\.md$/u;
const FENCE = /^\s*```/u;
const HEADING = /^#{1,6}\s+(?<title>.+)$/u;
const SLUG_MARKUP = /[^\p{L}\p{N}_\-\s]/gu;
const SPACES = /\s/gu;
const INLINE_MARKUP = /[`*]/gu;
const POLICY_NUMBERS =
  /target\s+(?<target>\d+)(?:\s+tokens)?(?:\s+and|,)\s+recent-history setting\s+(?<recent>\d+)/gu;
const WINDOW_EXAMPLE =
  /window of (?<window>\d+)(?: gives |, )reserveTokens(?::| is) (?<reserve>\d+)/u;
const DRY_RUN_SCOPE =
  /dry-run[^.]*non-mutating for the installation and operator-owned state[^.]*still builds artifacts in the source checkout/u;
const RESTART_HISTORY = /archives (?:an|the) existing session JSONL/u;
const LINK = /\]\((?<target>[^\s)]+)\)/gu;
const SOURCE_LINK =
  /https:\/\/github\.com\/axolotl-logic-io\/ecosystem\/blob\/(?<revision>[a-f0-9]{40})\/(?<file>[^\s)#]+)/gu;
const pages = new Map(
  fs
    .readdirSync(WIKI)
    .filter((file) => MARKDOWN_FILE.test(file))
    .map((file) => [file, fs.readFileSync(path.join(WIKI, file), "utf8")]),
);
const { wikiProblems } = await import(
  pathToFileURL(path.join(SOURCE, "apps/issue-pipeline/src/wiki-check.ts")).href
);

/** @param {string} text @returns {string[]} */
function proseLines(text) {
  let fenced = false;
  return text.split("\n").filter((line) => {
    if (FENCE.test(line)) {
      fenced = !fenced;
      return false;
    }
    return !fenced;
  });
}

/** @param {string} text @returns {Set<string>} */
function anchors(text) {
  const found = new Set();
  for (const line of proseLines(text)) {
    const { title } = HEADING.exec(line)?.groups ?? {};
    if (title === undefined) {
      continue;
    }
    const slug = title
      .toLowerCase()
      .replace(SLUG_MARKUP, "")
      .replace(SPACES, "-");
    let unique = slug;
    let suffix = 0;
    while (found.has(unique)) {
      suffix += 1;
      unique = `${slug}-${suffix}`;
    }
    found.add(unique);
  }
  return found;
}

/** @param {ReadonlyMap<string, string>} contents @returns {string[]} */
function brokenAnchors(contents) {
  const problems = [];
  for (const file of PAGES) {
    const text = contents.get(file) ?? "";
    for (const match of proseLines(text).join("\n").matchAll(LINK)) {
      const { target = "" } = match.groups ?? {};
      if (target.includes(":") || target.includes("/")) {
        continue;
      }
      const [page, fragment] = target.split("#");
      if (fragment === undefined || fragment === "") {
        continue;
      }
      let destination = file;
      if (page !== "") {
        destination = `${page.replace(MARKDOWN_FILE, "")}.md`;
      }
      if (!anchors(contents.get(destination) ?? "").has(fragment)) {
        problems.push(`${file}: ${target}`);
      }
    }
  }
  return problems;
}

/** @param {string} text @returns {string[]} */
function missingSourceFiles(text) {
  const missing = [];
  for (const match of text.matchAll(SOURCE_LINK)) {
    const { file = "" } = match.groups ?? {};
    if (!fs.existsSync(path.join(SOURCE, file))) {
      missing.push(file);
    }
  }
  return missing;
}

test("both intended pages satisfy the configured wiki link rules", () => {
  assert.ok(PAGES.every((file) => pages.has(file)));
  assert.deepEqual(wikiProblems({ pages, changed: PAGES, added: [] }), []);
});

test("local page fragments resolve, including the existing Decisions index", () => {
  assert.deepEqual(brokenAnchors(pages), []);
});

test("a renamed heading cannot silently break the retained runtime link", () => {
  const changed = new Map(pages);
  changed.set(
    "Reimagined-Pipeline.md",
    (changed.get("Reimagined-Pipeline.md") ?? "").replace(
      "### `pipeline-owned-native-runtime`",
      "### Renamed runtime",
    ),
  );
  assert.ok(
    brokenAnchors(changed).some((problem) =>
      problem.includes("#pipeline-owned-native-runtime"),
    ),
  );
});

/** @param {string} text @param {number} count @returns {void} */
function checkPolicyNumbers(text, count) {
  const plain = text.replace(INLINE_MARKUP, "");
  const policies = [...plain.matchAll(POLICY_NUMBERS)];
  assert.equal(policies.length, count);
  for (const match of policies) {
    assert.equal(match.groups?.target, "175000");
    assert.equal(match.groups?.recent, "30000");
  }
  const example = WINDOW_EXAMPLE.exec(plain);
  assert.equal(example?.groups?.window, "272000");
  assert.equal(example?.groups?.reserve, "97000");
  assert.equal(
    Number(example?.groups?.window) - Number(policies[0]?.groups?.target),
    Number(example?.groups?.reserve),
  );
}

test("both pages retain the explicitly promised policy numbers and versions", () => {
  checkPolicyNumbers(pages.get("Decisions.md") ?? "", 1);
  checkPolicyNumbers(pages.get("Reimagined-Pipeline.md") ?? "", 5);
  for (const file of PAGES) {
    const text = pages.get(file) ?? "";
    for (const version of ["1.2.0", "0.4.3"]) {
      assert.ok(text.includes(version), `${file}: missing ${version}`);
    }
    assert.ok(
      text.includes("window minus 175000") ||
        text.includes("contextWindow - 175000"),
      `${file}: reserve derivation missing`,
    );
    assert.ok(
      text.includes("not an OS, filesystem, keyring or network sandbox"),
      `${file}: configuration-isolation limit missing`,
    );
  }
});

test("one session cannot drift even when other sessions still have the right numbers", () => {
  const text = pages.get("Reimagined-Pipeline.md") ?? "";
  assert.throws(() =>
    checkPolicyNumbers(text.replace("target 175000,", "target 170000,"), 5),
  );
});

test("restart and dry-run guidance disclose their actual boundaries", () => {
  for (const file of PAGES) {
    const text = pages.get(file) ?? "";
    assert.match(text, DRY_RUN_SCOPE);
    assert.match(text, RESTART_HISTORY);
    assert.ok(text.includes("fresh launch"));
  }
});

test("immutable source evidence names existing files without fetching URLs", () => {
  const text = pages.get("Reimagined-Pipeline.md") ?? "";
  assert.deepEqual(missingSourceFiles(text), []);
  const files = new Set(
    [...text.matchAll(SOURCE_LINK)].map((match) => match.groups?.file),
  );
  for (const file of [
    "runtime/README.md",
    "src/job/runtime-policy.ts",
    "src/job/runtime-profile.ts",
    "src/job/runtime-provider.ts",
    "src/job/launch.ts",
    "src/job/rpc.ts",
    "src/job/rpc-protocol.ts",
    "src/config-schema.ts",
    "repos/example.json",
    "install.mjs",
  ]) {
    assert.ok(
      files.has(`apps/issue-pipeline/${file}`),
      `missing source evidence: ${file}`,
    );
  }
});

test("a mistyped source path fails offline validation", () => {
  const text = pages.get("Reimagined-Pipeline.md") ?? "";
  assert.ok(
    missingSourceFiles(
      text.replaceAll(
        "src/job/runtime-policy.ts",
        "src/job/missing-runtime-policy.ts",
      ),
    ).includes("apps/issue-pipeline/src/job/missing-runtime-policy.ts"),
  );
});
