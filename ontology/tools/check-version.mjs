// Copyright (c) 2021-2026 Zhang Weidong <zwd@funlang.org>
// SPDX-License-Identifier: MIT
//
// check-version.mjs: fail when package.json and the release tag disagree.
// Locally it compares with the nearest tag. On a tag build it compares with
// the tag that triggered the run, so a release cannot ship a stale version.
//
//   node ontology/tools/check-version.mjs

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const pkgVersion = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version;

let tag = "";
if (process.env.GITHUB_REF_TYPE === "tag" && process.env.GITHUB_REF_NAME) {
  tag = process.env.GITHUB_REF_NAME;
} else {
  try {
    tag = execFileSync("git", ["describe", "--tags", "--abbrev=0"], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    tag = "";
  }
}

if (!tag) {
  console.log("version: no tag available, skipped");
  process.exit(0);
}

const tagVersion = tag.replace(/^v/, "");
if (tagVersion !== pkgVersion) {
  const message = `version: tag ${tag} != package.json ${pkgVersion}`;
  if (process.env.GITHUB_REF_TYPE === "tag") {
    console.error(message);
    process.exit(1);
  }
  // A version bump can land on main before its tag. Warn there, but still
  // fail a tag build, where the mismatch would ship a stale version.
  console.warn(message + " (warning on a branch build)");
  process.exit(0);
}
console.log(`version: ${tag} == package.json ${pkgVersion}`);
