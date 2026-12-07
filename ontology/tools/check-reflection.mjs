// Copyright (c) 2021-2026 Zhang Weidong <zwd@funlang.org>
// SPDX-License-Identifier: MIT
//
// check-reflection.mjs: audit the reflection tables in dom.mjs against real
// Chromium. browser-check.mjs proves the examples agree with a browser; this
// proves the shim's element interface agrees with a browser too, which is the
// other half of the same claim.
//
// Reflection is per element interface, not per tag name: `disabled` is on
// every form control, `required` only on input/select/textarea, and
// `crossOrigin`/`dateTime` are camelCase IDL names. A table entry that Chrome
// does not reflect makes the shim write an attribute where a browser writes an
// expando, which is how `:title` used to pass as evidence.
//
//   npm install && npx playwright install chromium
//   node ontology/tools/check-reflection.mjs
//   node ontology/tools/check-reflection.mjs --json
//   node ontology/tools/check-reflection.mjs --report   # print, never exit 1

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const DOM = path.join(ROOT, "ontology", "tools", "dom.mjs");
const JSON_OUT = process.argv.includes("--json");
const REPORT_ONLY = process.argv.includes("--report");

async function loadChromium() {
  try {
    return (await import("playwright")).chromium;
  } catch {
    const require = createRequire(import.meta.url);
    for (const candidate of [process.env.PLAYWRIGHT_CORE]) {
      if (!candidate) continue;
      try {
        return require(candidate).chromium;
      } catch {
        // try the next candidate
      }
    }
    throw new Error("playwright is not installed: run npm install and npx playwright install chromium");
  }
}

// Read `const NAME = ...` out of dom.mjs and evaluate the literal. The tables
// are authored data, not code, so this stays a parse of one balanced bracket
// rather than a second copy of the table.
function table(source, name) {
  const at = source.indexOf(`const ${name} =`);
  if (at < 0) throw new Error(`dom.mjs: ${name} not found`);
  const from = source.indexOf("=", at);
  const starts = ["[", "{"].map((c) => source.indexOf(c, from)).filter((i) => i > 0);
  if (!starts.length) throw new Error(`dom.mjs: ${name} has no literal`);
  const start = Math.min(...starts);
  const open = source[start];
  const close = open === "[" ? "]" : "}";
  let depth = 0;
  let end = start;
  for (; end < source.length; end++) {
    const ch = source[end];
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) break;
    }
  }
  return new Function(`return ${source.slice(start, end + 1)};`)();
}

// The value a page would assign. Chrome normalizes invalid tokens
// (contentEditable only accepts true/false/inherit), so probe with values the
// interface actually accepts.
const VALUE = {
  contentEditable: "true",
  tabIndex: 5,
  width: 42,
  height: 42,
  start: 7,
};

function probes() {
  const source = fs.readFileSync(DOM, "utf8");
  const strings = table(source, "REFLECTED_STRINGS");
  const booleans = table(source, "REFLECTED_BOOLEANS");
  const formAttrs = table(source, "FORM_ATTRS");
  const tagStrings = table(source, "TAG_STRINGS");
  const tagBooleans = table(source, "TAG_BOOLEANS");
  const out = [];
  for (const name of strings) out.push({ tag: "div", name, bool: false, scope: "every element" });
  for (const name of booleans) out.push({ tag: "div", name, bool: true, scope: "every element" });
  for (const [tag, names] of Object.entries(formAttrs)) {
    for (const name of names) out.push({ tag, name, bool: !name.startsWith("!"), scope: "form control" });
  }
  for (const [tag, names] of Object.entries(tagStrings)) {
    for (const name of names) out.push({ tag, name, bool: false, scope: tag });
  }
  for (const [tag, names] of Object.entries(tagBooleans)) {
    for (const name of names) out.push({ tag, name, bool: true, scope: tag });
  }
  return out;
}

async function main() {
  const list = probes();
  const chromium = await loadChromium();
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.setContent("<body></body>");
  const results = await page.evaluate(
    ({ list, VALUE }) => {
      const out = [];
      for (const p of list) {
        const el = document.createElement(p.tag);
        const name = p.name.replace(/^!/, "");
        const value = p.bool ? true : VALUE[name] ?? "v";
        let error = null;
        try {
          el[name] = value;
        } catch (e) {
          error = String(e && e.message ? e.message : e);
        }
        const attribute = el.getAttribute(name.toLowerCase());
        out.push({ tag: p.tag, name, reflected: attribute !== null, error });
      }
      return out;
    },
    { list, VALUE }
  );
  await browser.close();

  const bad = results.filter((r) => !r.reflected);
  if (JSON_OUT) {
    console.log(JSON.stringify({ probes: results.length, mismatches: bad.length, results }, null, 2));
  } else {
    for (const b of bad) {
      console.log(`MISMATCH ${b.tag}.${b.name}: Chromium keeps it as an expando, the shim writes an attribute`);
    }
    console.log(`reflection: ${results.length - bad.length}/${results.length} entries reflect in Chromium, ${bad.length} mismatch`);
    if (bad.length) {
      console.log("fix: narrow the interface (required/readOnly/multiple belong to specific controls),");
      console.log("     use the IDL spelling (crossOrigin, dateTime), or drop names that do not reflect (muted).");
    }
  }
  if (bad.length && !REPORT_ONLY) process.exit(1);
}

main().catch((e) => {
  console.error("reflection: " + (e && e.message ? e.message : e));
  process.exit(1);
});
