// Copyright (c) 2021-2026 Zhang Weidong <zwd@funlang.org>
// SPDX-License-Identifier: MIT
//
// ontology.mjs: shared loader, search and context compiler for the z-data AI
// ontology. The build tool, explain CLI and MCP server all use this module, so
// they select and render the same way.

import fs from "node:fs";
import { SIZE_LABEL } from "../meta.mjs";

export const TYPES = new Set([
  "construct",
  "directive",
  "binding",
  "template",
  "api",
  "utility",
  "component",
  "style",
  "semantic",
  "pitfall",
  "error",
  "tool",
  "platform",
  "capability",
  "task",
]);

export const TYPE_TITLES = {
  construct: "Syntax",
  directive: "Directives",
  binding: "Data binding",
  template: "Templates",
  api: "API",
  utility: "Utilities",
  component: "Components",
  style: "Atomic CSS",
  semantic: "Semantics",
  pitfall: "Pitfalls",
  error: "Errors",
  tool: "Tooling",
  platform: "Platforms",
  capability: "Capabilities",
  task: "Tasks",
};

export const ORDERED_TYPES = [
  "construct",
  "directive",
  "binding",
  "template",
  "api",
  "utility",
  "component",
  "style",
  "semantic",
  "pitfall",
  "error",
  "tool",
  "platform",
  "capability",
  "task",
];

export function load(path) {
  return JSON.parse(fs.readFileSync(path, "utf8"));
}

export function index(o) {
  const m = new Map();
  for (const c of o.concepts) m.set(c.id, c);
  return m;
}

export function cardOf(c) {
  return c.card || c.syntax || c.name;
}

export function join(xs, sep = " ") {
  return Array.isArray(xs) ? xs.join(sep) : "";
}

const CJK_RUN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+/g;

// Tokenize a query. English is split on punctuation. CJK has no spaces, so a
// run also contributes its overlapping bigrams: 双向绑定 -> 双向, 向绑, 绑定.
// The full run is kept as well, because an exact phrase is the strongest hit.
export function words(q) {
  const tokens = String(q || "")
    .toLowerCase()
    .replace(/[,;:/\\|()[\]{}"'`]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const out = [];
  for (const token of tokens) {
    out.push(token);
    for (const run of token.match(CJK_RUN) || []) {
      for (let i = 0; i + 1 < run.length; i++) out.push(run.slice(i, i + 2));
    }
  }
  return [...new Set(out)];
}

export function haystack(c) {
  const parts = [c.id, c.name, c.summary, c.card || "", c.syntax || "", c.notes || ""];
  if (c.aliases) parts.push(...c.aliases);
  if (c.tags) parts.push(...c.tags);
  if (c.intent) parts.push(...c.intent);
  if (c.from) for (const [k, v] of Object.entries(c.from)) parts.push(k, String(v));
  if (c.relations) for (const [k, vs] of Object.entries(c.relations)) parts.push(k, ...vs);
  return parts.join(" ").toLowerCase();
}

export function score(c, q, ws) {
  if (!q) {
    let spine = c.level === 0 ? 2 : 0;
    if (c.type === "pitfall") spine += 1;
    return spine;
  }
  let result = 0;
  if (c.type === "pitfall") result += 1;
  const id = c.id.toLowerCase();
  const hay = haystack(c);
  if (id.includes(q.toLowerCase())) result += 12;
  if (hay.includes(q.toLowerCase())) result += 6;
  for (const w of ws) {
    if (!w) continue;
    if (id.includes(w)) result += 6;
    if (hay.includes(w)) result += 2;
  }
  return result;
}

// Ranked concepts. Ties keep ontology order. Empty query returns the level-0
// spine first, then level 1, then the rest.
export function search(o, q = "", limit = 12) {
  const ws = words(q);
  const used = new Set();
  const out = [];
  const total = o.concepts.length;
  if (!limit || limit < 1) limit = 12;
  while (out.length < limit && out.length < total) {
    let best = null;
    let bestScore = -1;
    for (const c of o.concepts) {
      if (used.has(c.id)) continue;
      const s = score(c, q, ws);
      if (s > bestScore) {
        bestScore = s;
        best = c;
      }
    }
    if (!best) break;
    if (q && bestScore <= 0) break;
    used.add(best.id);
    out.push(best);
  }
  return out;
}

export function codeBlock(lang, code) {
  let body = code || "";
  if (body && !body.endsWith("\n")) body += "\n";
  return "```" + lang + "\n" + body + "```";
}

export function langOf(ex) {
  return ex.runner === "js" ? "js" : "html";
}

export function render(c, detail = 1) {
  let out = `### ${c.name} (\`${c.id}\`)\n\n${c.summary}\n\n`;
  if (c.card && detail < 2) out += codeBlock(langOf(c.examples?.[0] || {}), c.card) + "\n\n";
  if (detail >= 1 && c.syntax) out += "Syntax:\n\n" + codeBlock(langOf(c.examples?.[0] || {}), c.syntax) + "\n\n";
  if (detail >= 1 && c.from) {
    out += "Transfer:";
    for (const [k, v] of Object.entries(c.from)) out += ` ${k} \`${v}\`;`;
    out += "\n\n";
  }
  if (detail >= 2 && c.examples) {
    for (const ex of c.examples) {
      if (ex.runnable === false) continue;
      if (ex.kind === "bad") out += "Do not:\n";
      out += codeBlock(langOf(ex), ex.code);
      if (ex.expect != null) out += "\nExpected:\n" + codeBlock("text", ex.expect);
      if (ex.expectHtml) out += "\nExpected HTML contains:\n" + codeBlock("text", ex.expectHtml.join("\n"));
      if (ex.expectCss) out += "\nExpected CSS contains:\n" + codeBlock("text", ex.expectCss.join("\n"));
      out += "\n";
    }
  }
  return out;
}

export function header(o) {
  return (
    "# z-data context\n\n" +
    `> ${o.meta.name} v${o.meta.version} for z-data ${o.meta.zdataVersion}\n\n` +
    `z-data is a ${SIZE_LABEL}, zero-dependency, VDOM-less front-end framework. ` +
    "Add `z-data=\"{...}\"` to an element to create a scope. Bind with `:attr`, `::attr`, " +
    "`.class`, `..style`, `#style`, `!style` and `@event`. Use `<template for>` and " +
    "`<template if>`, with `@` events and atomic CSS attributes such as `p1`, `hover=p2`.\n\n"
  );
}

// Assemble a task-specific pack under `budget` characters (~4 chars/token).
// detail: 0 card only, 1 summary + syntax, 2 summary + syntax + examples.
export function context(o, task = "", budget = 4000, detail = 1) {
  if (!budget) budget = 4000;
  if (detail == null) detail = 1;
  let out = header(o);
  if (task) out += `## Task\n\n${task}\n\n`;
  out += "## Concepts\n\n";
  const picked = search(o, task, 40);
  const included = new Set();
  for (const c of picked) {
    let block = render(c, detail);
    if (out.length + block.length > budget) {
      if (detail > 0) block = `- \`${cardOf(c)}\` (${c.id})\n`;
      else continue;
    }
    if (out.length + block.length > budget) continue;
    out += block + "\n";
    included.add(c.id);
  }
  if (budget >= 2000) {
    out += "## Pitfalls\n\n";
    for (const c of o.concepts) {
      if (c.type === "pitfall" && !included.has(c.id)) {
        const line = `- \`${cardOf(c)}\` (${c.id}): ${c.summary}\n`;
        if (out.length + line.length <= budget) out += line;
      }
    }
  }
  return out;
}

export function validate(o) {
  const errors = [];
  const notes = [];
  const ids = new Map();
  const idRe = /^[a-z][a-z0-9]*(\.[a-z0-9][a-z0-9-]*)+$/;
  for (const c of o.concepts) {
    const where = c.id || "(no id)";
    if (!c.id) errors.push("concept without id");
    else if (!idRe.test(c.id)) errors.push(`bad id: ${c.id}`);
    else if (ids.has(c.id)) errors.push(`duplicate id: ${c.id}`);
    else ids.set(c.id, c);
    if (!TYPES.has(c.type)) errors.push(`bad type on ${where}: ${c.type || "nil"}`);
    if (!Number.isInteger(c.level) || c.level < 0 || c.level > 2) errors.push(`bad level on ${where}`);
    if (!c.summary) errors.push(`missing summary on ${where}`);
    if (!c.card && !c.syntax) notes.push(`no card/syntax on ${where}`);
    if (!c.examples || c.examples.length === 0) notes.push(`no example on ${where}`);
    if (c.examples) {
      c.examples.forEach((ex, i) => {
        if (!ex.code) errors.push(`missing code on ${where} #${i + 1}`);
        const exp =
          ex.expect != null ||
          ex.expectLog != null ||
          ex.expectText != null ||
          (ex.expectHtml && ex.expectHtml.length) ||
          (ex.expectCss && ex.expectCss.length) ||
          ex.expectError;
        if (!exp && ex.runnable !== false) notes.push(`no expectation on ${where} #${i + 1}`);
      });
    }
  }
  for (const c of o.concepts) {
    if (!c.relations) continue;
    for (const [edge, targets] of Object.entries(c.relations)) {
      for (const t of targets) {
        if (!ids.has(t)) errors.push(`${c.id}.${edge} -> ${t} (missing concept)`);
      }
    }
  }
  return { ids, errors, notes };
}
