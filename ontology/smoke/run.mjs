// Copyright (c) 2021-2026 Zhang Weidong <zwd@funlang.org>
// SPDX-License-Identifier: MIT
//
// Run the z-data task smoke test against the reference solutions. This is a
// correctness smoke suite, not a model benchmark; a model control group is a
// separate exercise.
//
//   node ontology/smoke/run.mjs --all
//   node ontology/smoke/run.mjs --json

import { createPage } from "../tools/page.mjs";
import tasks from "./tasks.mjs";

const json = process.argv.includes("--json");
const results = [];

for (const task of tasks) {
  const page = createPage();
  let ok = true;
  let detail = "";
  const fail = (msg) => {
    ok = false;
    detail = msg;
  };
  try {
    page.mount(task.html);
    if (task.setup) page.run(task.setup);
    page.timers.flush();
    if (task.expect != null && page.text() !== task.expect) {
      fail(`text ${JSON.stringify(page.text())} != ${JSON.stringify(task.expect)}`);
    }
    for (const s of task.expectHtml || []) {
      if (ok && !page.html().includes(s)) fail(`HTML does not contain ${JSON.stringify(s)}`);
    }
    for (const s of task.expectCss || []) {
      if (ok && !page.css().includes(s)) fail(`CSS does not contain ${JSON.stringify(s)}`);
    }
    if (ok && page.warnings().length) fail("warning: " + page.warnings()[0].text);
  } catch (e) {
    fail("harness error: " + (e && e.message ? e.message : e));
  }
  results.push({ name: task.name, ok, detail });
}

const passed = results.filter((r) => r.ok).length;
if (json) {
  console.log(JSON.stringify({ passed, total: results.length, results }, null, 2));
} else {
  for (const r of results) {
    console.log(`${r.ok ? "PASS" : "FAIL"} ${r.name}${r.ok ? "" : "  " + r.detail}`);
  }
  console.log(`smoke: ${passed}/${results.length} tasks passed`);
}
if (passed !== results.length) process.exit(1);
