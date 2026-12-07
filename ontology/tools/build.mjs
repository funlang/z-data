// Copyright (c) 2021-2026 Zhang Weidong <zwd@funlang.org>
// SPDX-License-Identifier: MIT
//
// build.mjs: validate the z-data AI ontology and project it into model-facing
// artifacts.
//
//   node ontology/tools/build.mjs                 # validate + write dist/
//   node ontology/tools/build.mjs --check         # also execute every example
//   node ontology/tools/build.mjs --out build/ai  # write somewhere else
//
// Outputs under ontology/dist/:
//   z-data.ontology.json      normalized graph
//   z-data.ontology.jsonld    JSON-LD projection
//   index.json                compact id -> card index
//   api.json                  API and style reference index
//   examples.json             executed example results when --check runs
//   llms.txt                  discovery file for AI crawlers
//   llms-full.txt             full text projection
//   AGENTS.md                 copy-paste instructions for coding agents
//   cards/level0.md           irreducible z-data card
//   cards/level1.md           common tasks with one example each
//   cards/level2.md           everything, with examples
//   cards/pitfalls.md         the anti-pattern sheet

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPage } from "./page.mjs";
import data from "../data/z-data.ontology.mjs";
import { SIZE_LABEL, ZDATA_VERSION } from "../meta.mjs";
import {
  ORDERED_TYPES,
  TYPE_TITLES,
  cardOf,
  codeBlock,
  context,
  render,
  validate,
} from "./ontology.mjs";

const TOOL_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(TOOL_DIR, "..");
let DIST = path.join(ROOT, "dist");
let CHECK = false;

{
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--check") CHECK = true;
    else if (args[i] === "--out" && args[i + 1]) DIST = path.resolve(args[++i]);
  }
}

const warn = (msg) => console.log("ontology: warn " + msg);

function write(rel, text) {
  const file = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function renderIndex(o) {
  return o.concepts.map((c) => {
    const n = { id: c.id, type: c.type, name: c.name, level: c.level, card: cardOf(c), summary: c.summary };
    if (c.tags) n.tags = c.tags;
    if (c.intent) n.intent = c.intent;
    return n;
  });
}

function renderApi(o) {
  const out = [];
  for (const c of o.concepts) {
    if (!["api", "utility", "style", "component"].includes(c.type)) continue;
    const n = { id: c.id, type: c.type, name: c.name, summary: c.summary };
    if (c.syntax) n.syntax = c.syntax;
    if (c.card) n.card = c.card;
    if (c.tags) n.tags = c.tags;
    out.push(n);
  }
  return out;
}

function renderJsonLd(o) {
  const graph = o.concepts.map((c) => {
    const n = {
      "@id": "zdata:" + c.id,
      "@type": "zdata:" + c.type,
      name: c.name,
      description: c.summary,
      level: c.level,
    };
    for (const key of ["card", "syntax", "tags", "intent", "notes", "since", "status"]) {
      if (c[key] != null) n[key] = c[key];
    }
    if (c.from) n.transfer = c.from;
    if (c.relations) {
      n.relations = {};
      for (const [k, vs] of Object.entries(c.relations)) n.relations[k] = vs.map((v) => "zdata:" + v);
    }
    if (c.examples) {
      n.examples = c.examples.map((e) => {
        const x = { code: e.code, runner: e.runner || "html" };
        if (e.expect != null) x.expect = e.expect;
        if (e.expectHtml) x.expectHtml = e.expectHtml;
        if (e.expectCss) x.expectCss = e.expectCss;
        if (e.expectError) x.expectError = true;
        if (e.runnable === false) x.runnable = false;
        if (e.kind) x.kind = e.kind;
        return x;
      });
    }
    return n;
  });
  return {
    "@context": {
      name: "https://schema.org/name",
      description: "https://schema.org/description",
      level: "zdata:level",
      card: "zdata:card",
      syntax: "zdata:syntax",
      tags: "zdata:tags",
      transfer: "zdata:transfer",
      relations: "zdata:relations",
      examples: "zdata:examples",
    },
    "@id": "zdata:ontology",
    "@graph": graph,
  };
}

function renderLlms(o) {
  let out = "# z-data\n\n";
  out +=
    `> z-data is a ${SIZE_LABEL}, zero-dependency, VDOM-less front-end framework. ` +
    "It drives the H5 DOM with template directives and an embedded atomic CSS engine. " +
    "This file is the AI entry point.\n\n";
  out += `Ontology v${o.meta.version} for z-data ${o.meta.zdataVersion}.\n\n`;
  out += "## Start here\n\n";
  out += "- [README](https://github.com/Funlang/z-data/blob/main/README.md): human guide and API reference\n";
  out += "- [Ontology](https://github.com/Funlang/z-data/tree/main/ontology): source graph and executable examples\n";
  out += "- [Full ontology text](https://raw.githubusercontent.com/Funlang/z-data/main/ontology/dist/llms-full.txt): every concept and example\n";
  out += "- [Level 0 card](https://raw.githubusercontent.com/Funlang/z-data/main/ontology/dist/cards/level0.md): irreducible syntax\n\n";
  out += "## Core concepts\n\n";
  for (const c of o.concepts) {
    if (c.level !== 0) continue;
    out += `- [${c.id}](https://github.com/Funlang/z-data/blob/main/ontology/dist/cards/level2.md): ${c.name}. ${c.summary}\n`;
  }
  out += "\nThe full index is in llms-full.txt.\n";
  return out;
}

function renderFull(o) {
  let out = "# z-data, full AI context\n\n";
  out += `Ontology v${o.meta.version} for z-data ${o.meta.zdataVersion}. `;
  out += "Every example below is executed by `node ontology/tools/build.mjs --check`.\n\n";
  for (const t of ORDERED_TYPES) {
    let any = false;
    for (const c of o.concepts) {
      if (c.type !== t) continue;
      if (!any) {
        out += `## ${TYPE_TITLES[t] || t}\n\n`;
        any = true;
      }
      out += render(c, 2) + "\n";
    }
  }
  return out;
}

function quickstart(o) {
  return o.concepts.find((c) => c.id === "task.quickstart") || null;
}

function renderCard(o, maxLevel, withExamples) {
  let out = "# z-data card\n\n";
  out += `z-data ${o.meta.zdataVersion}, ontology v${o.meta.version}.\n\n`;
  const qs = quickstart(o);
  if (maxLevel === 0 && qs) {
    out += "## Quick start\n\n";
    out += qs.summary + "\n\n";
    const ex = (qs.examples || []).find((e) => e.runnable !== false);
    if (ex) out += codeBlock(ex.runner === "js" ? "js" : "html", ex.code) + "\n\n";
  }
  for (const t of ORDERED_TYPES) {
    let any = false;
    for (const c of o.concepts) {
      if (c.type !== t || c.level > maxLevel) continue;
      if (maxLevel === 0 && c.id === "task.quickstart") continue;
      if (!any) {
        out += `## ${TYPE_TITLES[t] || t}\n\n`;
        any = true;
      }
      out += `- \`${cardOf(c)}\` (${c.id}): ${c.summary}\n`;
      if (withExamples || c.type === "task") {
        const ex = (c.examples || []).find((e) => e.runnable !== false);
        if (ex) out += "\n" + codeBlock(ex.runner === "js" ? "js" : "html", ex.code) + "\n";
      }
    }
    if (any) out += "\n";
  }
  return out;
}

function renderPitfalls(o) {
  let out = "# z-data pitfalls\n\n";
  out += "Habits imported from other frameworks that break z-data. Each item is executable evidence.\n\n";
  for (const c of o.concepts) {
    if (c.type !== "pitfall") continue;
    out += `## ${c.name} (${c.id})\n\n${c.summary}\n\n`;
    out += `- Do not: \`${cardOf(c)}\`\n`;
    for (const e of c.examples || []) {
      if (e.runnable === false) continue;
      out += "\n" + codeBlock(e.runner === "js" ? "js" : "html", e.code) + "\n";
      if (e.expect != null) out += "Output:\n\n" + codeBlock("text", e.expect) + "\n";
      if (e.expectHtml) out += "Expected HTML contains:\n\n" + codeBlock("text", e.expectHtml.join("\n")) + "\n";
      if (e.expectCss) out += "Expected CSS contains:\n\n" + codeBlock("text", e.expectCss.join("\n")) + "\n";
    }
    out += "\n";
  }
  return out;
}

function renderAgents(o) {
  let out = "# AGENTS.md snippet\n\n";
  out += "Use this block in an agent instruction file, a system prompt, or a tool description.\n\n";
  out += "```text\n";
  out += "When writing z-data (plain HTML plus the z-data JS file):\n";
  out += "- Create a scope with `z-data=\"{...}\"` on a DOM element. The object is the reactive data.\n";
  out += "- Bind with `:attr=expr` (one-way) and `::attr=expr` (two-way). Values are JS expressions, not strings.\n";
  out += "- Use `.name=expr` for classes, `..name=expr` / `#name=expr` for style properties, and `!name=text` for string values.\n";
  out += "- Repeat with `<template for='k:v,i in items' key=v.id>`; branch with `<template if=...>`, `<template else if=...>`, `<template else>`.\n";
  out += "- Events use `@click=...`; `this` is the element, data names are in scope. Add modifiers such as `.prevent`, `.stop`, `.once`, `.debounce.300ms`.\n";
  out += "- Atomic CSS lives in attributes: `p1`, `hover=p2`, `s:p0`, `bd=\"style:solid; color:red\"`.\n";
  out += "- Default bindings set DOM properties. Use `.attr` (or `:!name`) when a visible attribute is required.\n";
  out += "- Verify with `node ontology/tools/build.mjs --check` or call the z-data MCP server.\n";
  out += "```\n\n";
  out += "## Task pack\n\n" + codeBlock("text", context(o, "general z-data development", 2400, 1));
  return out;
}

// --- example execution -----------------------------------------------------

function runExample(concept, ex, n) {
  const page = createPage();
  const label = `${concept.id} #${n}`;
  const fail = (msg) => ({ ok: false, label, msg });
  try {
    if ((ex.runner || "html") === "js") {
      let threw = null;
      try {
        page.run(ex.code);
      } catch (e) {
        threw = e;
      }
      page.timers.flush();
      if (ex.expectError) {
        if (!threw && page.warnings().length === 0) return fail("expected an error or warning");
        return { ok: true, label };
      }
      if (threw) return fail("unexpected throw: " + threw.message);
      if (!ex.allowWarnings && page.warnings().length) return fail("unexpected warning: " + page.warnings()[0].text);
      const actual = page.logText();
      if (ex.expect != null && actual !== ex.expect) {
        return fail(`expected log ${JSON.stringify(ex.expect)}, got ${JSON.stringify(actual)}`);
      }
      if (ex.expectText != null && page.text() !== ex.expectText) {
        return fail(`expected text ${JSON.stringify(ex.expectText)}, got ${JSON.stringify(page.text())}`);
      }
      for (const s of ex.expectHtml || []) {
        if (!page.html().includes(s)) return fail(`expected HTML to contain ${JSON.stringify(s)}, got ${page.html()}`);
      }
      for (const s of ex.expectCss || []) {
        if (!page.css().includes(s)) return fail(`expected CSS to contain ${JSON.stringify(s)}, got ${page.css()}`);
      }
      return { ok: true, label };
    }

    let threw = null;
    try {
      page.mount(ex.code);
    } catch (e) {
      threw = e;
    }
    if (ex.setup && !threw) {
      try {
        page.run(ex.setup);
      } catch (e) {
        if (ex.expectError) return { ok: true, label };
        return fail("setup threw: " + e.message);
      }
      page.timers.flush();
    }
    if (threw) {
      if (ex.expectError) return { ok: true, label };
      return fail("unexpected throw: " + threw.message);
    }
    const warnings = page.warnings();
    if (ex.expectError) {
      if (warnings.length === 0) return fail("expected a warning");
      return { ok: true, label };
    }
    if (!ex.allowWarnings && warnings.length) return fail("unexpected warning: " + warnings[0].text);
    if (ex.expect != null && page.text() !== ex.expect) {
      return fail(`expected text ${JSON.stringify(ex.expect)}, got ${JSON.stringify(page.text())}`);
    }
    for (const s of ex.expectHtml || []) {
      if (!page.html().includes(s)) return fail(`expected HTML to contain ${JSON.stringify(s)}, got ${page.html()}`);
    }
    for (const s of ex.expectCss || []) {
      if (!page.css().includes(s)) return fail(`expected CSS to contain ${JSON.stringify(s)}, got ${page.css()}`);
    }
    if (ex.expectLog != null && page.logText() !== ex.expectLog) {
      return fail(`expected log ${JSON.stringify(ex.expectLog)}, got ${JSON.stringify(page.logText())}`);
    }
    if (ex.expectText != null && page.text() !== ex.expectText) {
      return fail(`expected text ${JSON.stringify(ex.expectText)}, got ${JSON.stringify(page.text())}`);
    }
    return { ok: true, label };
  } catch (e) {
    return fail("harness error: " + (e && e.stack ? e.stack : e));
  }
}

function runExamples(o) {
  let total = 0;
  let failed = 0;
  const results = [];
  for (const c of o.concepts) {
    const list = c.examples || [];
    for (let i = 0; i < list.length; i++) {
      const ex = list[i];
      if (ex.runnable === false) continue;
      total++;
      const r = runExample(c, ex, i + 1);
      results.push({ ...r, runner: ex.runner || "html" });
      if (!r.ok) {
        failed++;
        console.log("FAIL " + r.label);
        console.log("  " + r.msg);
      }
    }
  }
  console.log(`examples: ${total} run, ${failed} failed`);
  if (failed > 0) throw new Error("examples failed");
  return results;
}

// --- main -----------------------------------------------------------------

const o = data;
console.log(`ontology: ${o.concepts.length} concepts, v${o.meta.version}`);
if (o.meta.zdataVersion !== ZDATA_VERSION) {
  throw new Error(
    `meta.zdataVersion ${o.meta.zdataVersion} != package.json version ${ZDATA_VERSION}`
  );
}
const { errors, notes } = validate(o);
for (const n of notes) warn(n);
if (errors.length) {
  for (const e of errors) console.log("ontology: FAIL " + e);
  throw new Error(`${errors.length} validation error(s)`);
}
console.log("ontology: relations OK");

fs.mkdirSync(DIST, { recursive: true });
fs.mkdirSync(path.join(DIST, "cards"), { recursive: true });

write("z-data.ontology.json", JSON.stringify(o, null, 2) + "\n");
write("z-data.ontology.jsonld", JSON.stringify(renderJsonLd(o), null, 2) + "\n");
write("index.json", JSON.stringify(renderIndex(o), null, 2) + "\n");
write("api.json", JSON.stringify(renderApi(o), null, 2) + "\n");
write("llms.txt", renderLlms(o));
write("llms-full.txt", renderFull(o));
write("AGENTS.md", renderAgents(o));
write("cards/level0.md", renderCard(o, 0, false));
write("cards/level1.md", renderCard(o, 1, true));
write("cards/level2.md", renderCard(o, 2, true));
write("cards/pitfalls.md", renderPitfalls(o));
console.log("ontology: wrote " + DIST);

if (CHECK) {
  const results = runExamples(o);
  write("examples.json", JSON.stringify(results, null, 2) + "\n");
}
