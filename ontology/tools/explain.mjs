// Copyright (c) 2021-2026 Zhang Weidong <zwd@funlang.org>
// SPDX-License-Identifier: MIT
//
// explain: one symbol or topic, from the ontology.
//
//   node ontology/tools/explain.mjs for
//   node ontology/tools/explain.mjs "two way binding"
//   node ontology/tools/explain.mjs api.load-html
//   node ontology/tools/explain.mjs --json "class"
//
// Edit ontology/data/z-data.ontology.mjs and rebuild to change the answer.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import o from "../data/z-data.ontology.mjs";
import { index, render, search, words } from "./ontology.mjs";

const TOOL_DIR = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(TOOL_DIR, "..", "dist");

const args = process.argv.slice(2);
const json = args.includes("--json");
const q = args.filter((a) => a !== "--json").join(" ").trim();

if (!q) {
  console.log(`usage: node ontology/tools/explain.mjs <symbol-or-topic>

  explain.mjs json
  explain.mjs "two way binding"
  explain.mjs api.load-html
  explain.mjs --json class

Data: ontology/data/z-data.ontology.mjs + ontology/dist/api.json`);
  process.exit(1);
}

const byId = index(o);
const exact = byId.get(q) || o.concepts.find((c) => c.name.toLowerCase() === q.toLowerCase());
const hits = search(o, q, 20);
const shown = [];
if (exact) shown.push(exact);
for (const c of hits) {
  if (shown.length >= 6) break;
  if (shown.some((s) => s.id === c.id)) continue;
  const hay = (c.id + " " + c.name + " " + c.summary + " " + (c.card || "")).toLowerCase();
  if (words(q).some((w) => hay.includes(w))) shown.push(c);
}

if (json) {
  console.log(JSON.stringify(shown, null, 2));
  process.exit(0);
}

console.log(`explain: ${q}\n`);
if (!shown.length) {
  console.log("No ontology concept matched.\n");
} else {
  console.log("== Ontology ==\n");
  for (const c of shown) {
    console.log(render(c, exact && c.id === exact.id ? 2 : 1));
  }
}

let api = [];
try {
  api = JSON.parse(fs.readFileSync(path.join(DIST, "api.json"), "utf8"));
} catch {
  // dist/ is optional for explain; the graph is the source.
}
const apiHits = api.filter((c) => {
  const hay = (c.id + " " + c.name + " " + c.summary + " " + (c.syntax || "") + " " + (c.card || "")).toLowerCase();
  return words(q).some((w) => hay.includes(w));
});
if (apiHits.length) {
  console.log("== API and style index ==\n");
  for (const c of apiHits.slice(0, 8)) {
    console.log(`${c.id}  ${c.name}`);
    if (c.syntax) console.log("  " + c.syntax);
    console.log("  " + c.summary);
    console.log();
  }
}

const related = new Map();
for (const c of shown) {
  for (const [edge, targets] of Object.entries(c.relations || {})) {
    for (const id of targets) {
      const t = byId.get(id);
      if (t && !shown.some((s) => s.id === id)) related.set(id, { edge, t });
    }
  }
}
if (related.size) {
  console.log("== Related ==\n");
  for (const { edge, t } of related.values()) {
    console.log(`- ${edge}: \`${t.id}\` ${t.name}: ${t.summary}`);
  }
}
