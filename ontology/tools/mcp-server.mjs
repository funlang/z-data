// Copyright (c) 2021-2026 Zhang Weidong <zwd@funlang.org>
// SPDX-License-Identifier: MIT
//
// mcp-server: a Model Context Protocol server over stdio (newline-delimited
// JSON-RPC 2.0). It exposes the z-data ontology and a render sandbox to any
// MCP-capable agent.
//
//   node ontology/tools/mcp-server.mjs
//
// Client configuration:
//   { "command": "node", "args": ["ontology/tools/mcp-server.mjs"] }
//
// Tools:
//   zdata_search  {query, limit}          ranked concepts
//   zdata_get     {id}                    one full concept
//   zdata_context {task, budget, detail}  task-specific prompt pack
//   zdata_render  {html, setup}           render with the real sources
//   zdata_ss      {name, value}           atomic CSS lookup or compile
//
// Resources:
//   ontology://index                      id/name/level/summary JSON
//   ontology://concepts/{id}              one full concept as JSON
//
// Prompts:
//   zdata-task {task}                     task-specific prompt pack

import o from "../data/z-data.ontology.mjs";
import { cardOf, context, index, search } from "./ontology.mjs";
import { createPage } from "./page.mjs";

const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER = { name: "z-data-ontology", version: o.meta.version };
const byId = index(o);

const TOOLS = [
  {
    name: "zdata_search",
    description: "Search the z-data ontology by intent, directive, API name or keyword.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Natural language or identifier search terms" },
        limit: { type: "integer", description: "Maximum results, default 10" },
      },
      required: ["query"],
    },
    annotations: { readOnlyHint: true, idempotentHint: true },
  },
  {
    name: "zdata_get",
    description: "Return one concept with summary, syntax, transfer notes and executable examples.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "Concept id, for example syntax.template-for" } },
      required: ["id"],
    },
    annotations: { readOnlyHint: true, idempotentHint: true },
  },
  {
    name: "zdata_context",
    description: "Compile a character-budgeted z-data context pack for a task.",
    inputSchema: {
      type: "object",
      properties: {
        task: { type: "string", description: "What the agent is trying to build" },
        budget: { type: "integer", description: "Character budget, default 4000 (~1000 tokens)" },
        detail: { type: "integer", description: "0 card, 1 syntax, 2 examples" },
      },
      required: ["task"],
    },
    annotations: { readOnlyHint: true, idempotentHint: true },
  },
  {
    name: "zdata_render",
    description:
      "Render an HTML fragment with the real src/z-data.js and css/z-css.js in a small DOM, and return text, HTML, injected CSS, logs and warnings.",
    inputSchema: {
      type: "object",
      properties: {
        html: { type: "string", description: "Markup containing one or more z-data scopes" },
        setup: { type: "string", description: "Optional JavaScript run after the markup is mounted" },
      },
      required: ["html"],
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "zdata_ss",
    description:
      "Look up an atomic CSS abbreviation, or compile a rule. With no value, `brad` returns `border-radius`. With a value, `p1` and an empty value returns its CSS rule.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Atomic token, for example brad, p1, hover" },
        value: { type: "string", description: "Optional value; use an empty string to compile the token" },
      },
      required: ["name"],
    },
    annotations: { readOnlyHint: true, idempotentHint: true },
  },
];

const RESOURCES = [
  {
    uri: "ontology://index",
    name: "concept-index",
    description: "All z-data concepts as id/name/level/summary JSON.",
    mimeType: "application/json",
  },
];

const PROMPTS = [
  {
    name: "zdata-task",
    description: "Compile a token-budgeted z-data context pack for a task.",
    arguments: [{ name: "task", description: "What the agent is trying to build", required: true }],
  },
];

function textResult(value) {
  return { content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }] };
}

function errorResult(message) {
  return { isError: true, content: [{ type: "text", text: message }] };
}

function doSearch(a) {
  const hits = search(o, a.query || "", a.limit || 10);
  return textResult(
    hits.map((c) => ({ id: c.id, name: c.name, level: c.level, card: cardOf(c), summary: c.summary }))
  );
}

function doGet(a) {
  const c = byId.get(a.id);
  if (!c) return errorResult("Unknown concept: " + (a.id || ""));
  return textResult(c);
}

function doContext(a) {
  return textResult(context(o, a.task || "", a.budget || 4000, a.detail == null ? 1 : a.detail));
}

function doRender(a) {
  const page = createPage();
  try {
    page.mount(a.html || "");
    if (a.setup) page.run(a.setup);
    page.timers.flush();
    return textResult({
      text: page.text(),
      html: page.html(),
      css: page.css(),
      logs: page.logs,
      warnings: page.warnings(),
    });
  } catch (e) {
    return textResult({ error: String(e && e.stack ? e.stack : e), warnings: page.warnings() });
  }
}

function doSs(a) {
  const page = createPage();
  page.mount('<div z-data="{}"></div>');
  if (a.value === undefined) return textResult(page.ZData.ss(a.name));
  return textResult(page.ZData.ss(a.name, a.value));
}

const TOOL_HANDLERS = {
  zdata_search: doSearch,
  zdata_get: doGet,
  zdata_context: doContext,
  zdata_render: doRender,
  zdata_ss: doSs,
};

function resourceIndex() {
  return o.concepts.map((c) => ({ id: c.id, name: c.name, level: c.level, summary: c.summary }));
}

function readResource(uri) {
  if (uri === "ontology://index") {
    return [{ uri, mimeType: "application/json", text: JSON.stringify(resourceIndex(), null, 2) }];
  }
  const m = /^ontology:\/\/concepts\/(.+)$/.exec(uri);
  if (m) {
    const c = byId.get(decodeURIComponent(m[1]));
    if (!c) throw new Error("Unknown concept: " + m[1]);
    return [{ uri, mimeType: "application/json", text: JSON.stringify(c, null, 2) }];
  }
  throw new Error("Unknown resource: " + uri);
}

function send(message) {
  process.stdout.write(JSON.stringify(message) + "\n");
}

function reply(id, result) {
  send({ jsonrpc: "2.0", id, result });
}

function fail(id, code, message) {
  send({ jsonrpc: "2.0", id, error: { code, message } });
}

function handle(msg) {
  const { id, method, params } = msg;
  if (method === "initialize") {
    const requested = params && params.protocolVersion;
    const version = PROTOCOL_VERSIONS.includes(requested) ? requested : PROTOCOL_VERSIONS[0];
    return reply(id, {
      protocolVersion: version,
      capabilities: {
        tools: { listChanged: false },
        resources: { subscribe: false, listChanged: false },
        prompts: { listChanged: false },
      },
      serverInfo: SERVER,
      instructions:
        "z-data is a VDOM-less front-end framework driven by HTML attributes. Call zdata_context before writing markup, zdata_get for exact syntax, zdata_ss for atomic CSS, and zdata_render to verify the result.",
    });
  }
  if (method === "notifications/initialized" || method === "notifications/cancelled") return;
  if (method === "ping") return reply(id, {});
  if (method === "tools/list") return reply(id, { tools: TOOLS });
  if (method === "tools/call") {
    const name = params && params.name;
    const handler = TOOL_HANDLERS[name];
    if (!handler) return fail(id, -32602, "Unknown tool: " + name);
    try {
      return reply(id, handler(params.arguments || {}));
    } catch (e) {
      return reply(id, errorResult(String(e && e.message ? e.message : e)));
    }
  }
  if (method === "resources/list") return reply(id, { resources: RESOURCES });
  if (method === "resources/templates/list") {
    return reply(id, {
      resourceTemplates: [
        {
          uriTemplate: "ontology://concepts/{id}",
          name: "concept",
          description: "One full z-data concept as JSON.",
          mimeType: "application/json",
        },
      ],
    });
  }
  if (method === "resources/read") {
    try {
      return reply(id, { contents: readResource(params && params.uri) });
    } catch (e) {
      return fail(id, -32602, String(e.message || e));
    }
  }
  if (method === "prompts/list") return reply(id, { prompts: PROMPTS });
  if (method === "prompts/get") {
    const task = (params && params.arguments && params.arguments.task) || "";
    return reply(id, {
      description: "z-data task pack",
      messages: [{ role: "user", content: { type: "text", text: context(o, task, 4000, 1) } }],
    });
  }
  if (id != null) fail(id, -32601, "Method not found: " + method);
}

let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let i;
  while ((i = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, i).trim();
    buffer = buffer.slice(i + 1);
    if (!line) continue;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      fail(null, -32700, "Parse error");
      continue;
    }
    handle(msg);
  }
});
process.stdin.on("end", () => process.exit(0));
