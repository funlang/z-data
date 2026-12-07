// Copyright (c) 2021-2026 Zhang Weidong <zwd@funlang.org>
// SPDX-License-Identifier: MIT
//
// page.mjs: load the real z-data source and the real atomic-CSS runtime into
// the tiny DOM from dom.mjs, then drive a single example deterministically.

import fs from "node:fs";
import vm from "node:vm";
import {
  createDocument,
  CustomEvent,
  Event,
  MutationObserver,
  FakeTimers,
} from "./dom.mjs";

const CORE = fs.readFileSync(new URL("../../src/z-data.js", import.meta.url), "utf8");
const CSS = fs.readFileSync(new URL("../../css/z-css.js", import.meta.url), "utf8");

const cssEscape = (s) => String(s).replace(/[^a-zA-Z0-9_\u00a0-\uffff-]/g, (c) => "\\" + c);

export function createPage() {
  const document = createDocument();
  const timers = new FakeTimers();
  const logs = [];
  const format = (args) =>
    args
      .map((a) => {
        if (typeof a === "string") return a;
        try {
          return JSON.stringify(a);
        } catch {
          return String(a);
        }
      })
      .join(" ");

  const console = {
    log: (...args) => logs.push({ level: "log", text: format(args) }),
    warn: (...args) => logs.push({ level: "warn", text: format(args) }),
    error: (...args) => logs.push({ level: "error", text: format(args) }),
  };

  const window = {
    document,
    addEventListener() {},
    removeEventListener() {},
    setTimeout: (fn, ms) => timers.setTimeout(fn, ms),
    clearTimeout: (id) => timers.clearTimeout(id),
  };

  const sandbox = {
    document,
    window,
    console,
    CSS: { escape: cssEscape },
    CustomEvent,
    Event,
    MutationObserver,
    setTimeout: (fn, ms) => timers.setTimeout(fn, ms),
    clearTimeout: (id) => timers.clearTimeout(id),
    setInterval: () => 0,
    clearInterval: () => 0,
    requestAnimationFrame: (fn) => timers.setTimeout(() => fn(0), 16),
    cancelAnimationFrame: (id) => timers.clearTimeout(id),
  };
  vm.createContext(sandbox);

  vm.runInContext(CORE + "\n;globalThis.ZData = ZData;\n", sandbox, { filename: "src/z-data.js" });
  vm.runInContext(
    CSS +
      "\n;globalThis.ZDataStyle = ZDataStyle;" +
      "globalThis.qs2json = qs2json;" +
      "globalThis.json2qs = json2qs;" +
      "globalThis.css2json = css2json;" +
      "globalThis.json2css = json2css;\n",
    sandbox,
    { filename: "css/z-css.js" }
  );

  const ZData = sandbox.ZData;

  const page = {
    document,
    window,
    sandbox,
    timers,
    logs,
    ZData,
    setHTML(html) {
      document.body.innerHTML = html;
      return page;
    },
    start() {
      ZData.start();
      timers.flush();
      return page;
    },
    mount(html) {
      page.setHTML(html);
      page.start();
      return page;
    },
    run(code) {
      return vm.runInContext(code, sandbox, { filename: "example.js" });
    },
    text() {
      return document.body.textContent;
    },
    html() {
      return document.body.innerHTML;
    },
    css() {
      const el = document.querySelector("style#z-data-ss");
      return el ? el.textContent : "";
    },
    warnings() {
      return logs.filter((l) => l.level === "warn" || l.level === "error");
    },
    logText() {
      return logs.map((l) => l.text).join("\n");
    },
    fire(el, type, init = {}) {
      return el.dispatchEvent(new Event(type, { bubbles: true, ...init }));
    },
  };
  return page;
}
