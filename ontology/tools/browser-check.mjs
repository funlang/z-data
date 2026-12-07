// Copyright (c) 2021-2026 Zhang Weidong <zwd@funlang.org>
// SPDX-License-Identifier: MIT
//
// browser-check.mjs: execute every runnable ontology example in real Chromium
// and compare the same assertions the shim runner uses. This is the machine
// reference that keeps dom.mjs from drifting: property/attribute reflection,
// class token validation and style serialization are all browser facts.
//
//   npm install && npx playwright install chromium
//   node ontology/tools/browser-check.mjs
//   node ontology/tools/browser-check.mjs --json

import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import data from "../data/z-data.ontology.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const SRC = path.join(ROOT, "src", "z-data.js");
const CSS = path.join(ROOT, "css", "z-css.js");
const JSON_OUT = process.argv.includes("--json");

async function loadChromium() {
  try {
    return (await import("playwright")).chromium;
  } catch {
    // Local development fallback: use an existing playwright-core if the repo
    // has not run npm install yet.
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

async function captureConsole(page) {
  await page.evaluate(() => {
    window.__logs = [];
    const fmt = (a) => {
      if (typeof a === "string") return a;
      try {
        return JSON.stringify(a);
      } catch {
        return String(a);
      }
    };
    for (const level of ["log", "warn", "error"]) {
      console[level] = (...args) => window.__logs.push({ level, text: args.map(fmt).join(" ") });
    }
  });
}

async function runOne(browser, concept, ex, n) {
  const label = `${concept.id} #${n}`;
  const fail = (msg) => ({ ok: false, label, msg });
  const page = await browser.newPage();
  try {
    await page.setContent("<!doctype html><html><head></head><body></body></html>");
    await captureConsole(page);
    await page.addScriptTag({ path: SRC });
    await page.addScriptTag({ path: CSS });
    const settle = /debounce/.test(ex.code) || /debounce/.test(ex.setup || "") ? 250 : 20;

    let threw = null;
    if ((ex.runner || "html") === "js") {
      try {
        await page.evaluate(ex.code);
      } catch (e) {
        threw = e;
      }
      await page.waitForTimeout(settle);
    } else {
      try {
        await page.evaluate((html) => {
          document.body.innerHTML = html;
          ZData.start();
        }, ex.code);
      } catch (e) {
        threw = e;
      }
      if (ex.setup && !threw) {
        try {
          await page.evaluate(ex.setup);
        } catch (e) {
          threw = e;
        }
      }
      await page.waitForTimeout(settle);
    }

    const snap = await page.evaluate(() => {
      const style = document.querySelector("style#z-data-ss");
      return {
        text: document.body.textContent,
        html: document.body.innerHTML,
        css: style ? style.textContent : "",
        logs: window.__logs || [],
      };
    });

    if (threw) {
      if (ex.expectError) return { ok: true, label };
      return fail("unexpected throw: " + threw.message);
    }

    const warnings = snap.logs.filter((l) => l.level === "warn" || l.level === "error");
    if (ex.expectError) {
      if (warnings.length === 0) return fail("expected a warning");
      return { ok: true, label };
    }
    if (!ex.allowWarnings && warnings.length) return fail("unexpected warning: " + warnings[0].text);

    const logText = snap.logs.map((l) => l.text).join("\n");
    if (ex.expect != null) {
      const actual = (ex.runner || "html") === "js" ? logText : snap.text;
      if (actual !== ex.expect) {
        return fail(`expected ${JSON.stringify(ex.expect)}, got ${JSON.stringify(actual)}`);
      }
    }
    if (ex.expectLog != null && logText !== ex.expectLog) {
      return fail(`expected log ${JSON.stringify(ex.expectLog)}, got ${JSON.stringify(logText)}`);
    }
    if (ex.expectText != null && snap.text !== ex.expectText) {
      return fail(`expected text ${JSON.stringify(ex.expectText)}, got ${JSON.stringify(snap.text)}`);
    }
    for (const s of ex.expectHtml || []) {
      if (!snap.html.includes(s)) return fail(`expected HTML to contain ${JSON.stringify(s)}, got ${snap.html}`);
    }
    for (const s of ex.expectCss || []) {
      if (!snap.css.includes(s)) return fail(`expected CSS to contain ${JSON.stringify(s)}, got ${snap.css}`);
    }
    return { ok: true, label };
  } catch (e) {
    return fail("harness error: " + (e && e.stack ? e.stack : e));
  } finally {
    await page.close();
  }
}

const chromium = await loadChromium();
const browser = await chromium.launch({ headless: true });
const results = [];
try {
  for (const c of data.concepts) {
    const list = c.examples || [];
    for (let i = 0; i < list.length; i++) {
      const ex = list[i];
      if (ex.runnable === false) continue;
      results.push(await runOne(browser, c, ex, i + 1));
    }
  }
} finally {
  await browser.close();
}

const passed = results.filter((r) => r.ok).length;
if (JSON_OUT) {
  console.log(JSON.stringify({ passed, total: results.length, results }, null, 2));
} else {
  for (const r of results) {
    if (!r.ok) {
      console.log("FAIL " + r.label);
      console.log("  " + r.msg);
    }
  }
  console.log(`browser: ${passed}/${results.length} examples passed`);
}
if (passed !== results.length) process.exit(1);
