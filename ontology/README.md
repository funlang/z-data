# z-data AI ontology layer

An executable, versioned knowledge graph that teaches an AI how to build
interfaces with z-data. It is not a second manual. It is the machine-facing
projection of the manual, the source, the atomic CSS runtime, the executable
examples, and the mistakes models actually make.

Status: **seed (v0.2.0)**. 87 concepts, 92 runnable examples, zero stale
relations. Counts and generated artifacts live under `dist/`.

The design is copied from the Fun language ontology in the neighbouring
`fun` repository, adapted to a browser framework: the source of truth is a
small JavaScript data module, and every example runs against the real
`src/z-data.js` and `css/z-css.js`.

## Why

An LLM writes a framework well when four things line up: prior exposure,
relevant context, a tool that answers grounded questions, and a fast
verification loop. z-data has a small pretraining footprint and borrows syntax
from Vue, Alpine, Angular and Tailwind. That invites negative transfer:
`v-model` instead of `::value`, `@click` on a non-scope root, `key=id`
instead of `key=v.id`, `:title` when an attribute is required.

The ontology compensates by making the framework small, explicit and
checkable:

- every concept has a stable id (`syntax.template-for`, `pit.key-not-literal`);
- every concept has a one-line card usable in a token budget;
- every concept has cross-framework anchors (`from.vue`, `from.alpine`);
- every claim points at a runnable example with exact evidence;
- the build fails on a stale relation, a broken example or an unexpected
  warning.

## Layout

```text
ontology/
  schema/ontology.schema.json     JSON Schema for the graph
  data/z-data.ontology.mjs        source of truth (a JS module)
  tools/ontology.mjs              loader, search, context compiler, validator
  tools/dom.mjs                   tiny dependency-free DOM and HTML parser
  tools/page.mjs                  loads the real core and CSS runtime
  tools/build.mjs                 validate + project + execute examples
  tools/explain.mjs               symbol/topic lookup
  tools/mcp-server.mjs            MCP stdio server
  smoke/                          task smoke suite (7 reference tasks)
  dist/                           generated, safe to delete
    z-data.ontology.json
    z-data.ontology.jsonld
    index.json
    api.json
    examples.json
    llms.txt
    llms-full.txt
    AGENTS.md
    cards/level0.md
    cards/level1.md
    cards/level2.md
    cards/pitfalls.md
```

## Commands

From the repository root:

```text
node ontology/tools/build.mjs              # validate and write dist/
node ontology/tools/build.mjs --check      # execute every example
node ontology/tools/explain.mjs json       # one symbol or topic
node ontology/tools/mcp-server.mjs         # MCP server over stdio
node ontology/smoke/run.mjs --all          # reference tasks: 7/7
node ontology/tools/check-version.mjs      # package.json must match the tag
node ontology/tools/browser-check.mjs      # repeat the examples in Chromium
node ontology/tools/check-reflection.mjs   # audit the reflection tables in Chromium
```

Typical output:

```text
ontology: 87 concepts, v0.2.0
ontology: relations OK
ontology: wrote .../ontology/dist
examples: 92 run, 0 failed
smoke: 7/7 tasks passed
```

## How examples are executed

`tools/dom.mjs` is a small DOM, not a browser. It implements the surface
z-data actually touches: an HTML parser, element/text/fragment nodes,
attributes, classList, style, events, `querySelector(All)`, `closest`,
`innerHTML`, `textContent`, `MutationObserver` and setTimeout. `tools/page.mjs`
loads the real `src/z-data.js` and `css/z-css.js` into that DOM with Node's
`vm` module.

An example can assert:

| Field | Meaning |
| --- | --- |
| `expect` | exact body text (`html` runner) or exact log text (`js` runner) |
| `expectText` | exact body text after a `js` runner |
| `expectLog` | exact `console.log` output after a `setup` script |
| `expectHtml` | substrings that must appear in the serialized body |
| `expectCss` | substrings that must appear in `<style id="z-data-ss">` |
| `expectError` | a warning or throw is expected |
| `allowWarnings` | tolerate an expected warning |
| `runnable: false` | documentation-only example (components, browser data) |

The harness is intentionally strict: an unexpected `console.warn` fails the
build, because z-data reports failed expressions there.

`dom.mjs` also models HTML IDL reflection per element interface: `title`,
`lang`, `dir` and `hidden` reflect on every element, `href` on `<a>`, `src`
and `alt` on `<img>`, `disabled` on form controls. Reflection uses the IDL
name, so lowercase `tabindex`/`contenteditable`/`accesskey`/`readonly` are
expandos; write `:tab-index.camel` or `.attr`. `value`, `checked` and
`selected` intentionally do not reflect, which is what `binding.attr` and
`pit.attr-vs-property` demonstrate.

`tools/browser-check.mjs` runs every runnable example in real Chromium with
the same assertions. It is the machine reference for the reflection table,
class token validation and style serialization, and CI runs it on every push.
`tools/check-reflection.mjs` reads the five tables in `dom.mjs` and probes each
entry in Chromium, so a hand-edited table cannot silently drift. CI runs both.

Search is CJK-aware: a Chinese query such as `双向绑定` is also indexed as its
overlapping bigrams, so it matches `双向` and `绑定`. The level-0 spine is used
only for an empty query; it never inflates a real search.

Known limits: it is not a layout engine, it does not implement `fetch`, and it
does not model every browser reflection rule. Components that need a network
or a real browser are marked `runnable: false`.

## Projections

`cards/level0.md` is the irreducible card: about 3 KB, suitable for a system
prompt or an `AGENTS.md` block. `cards/level1.md` adds common directives, APIs
and styles with one example each. `cards/level2.md` is the full reference.
`llms.txt` is the discovery file; `llms-full.txt` is the full text.
`AGENTS.md` contains a ready-to-paste instruction block and a task pack.

`z-data.ontology.json` is the normalized graph, `z-data.ontology.jsonld` the
JSON-LD projection, `index.json` the compact id index, `api.json` the API and
style slice, and `examples.json` the executed results when `--check` runs.

## MCP tools, resources and prompts

The server speaks newline-delimited JSON-RPC 2.0 and negotiates MCP protocol
versions 2024-11-05 through 2025-06-18. It exposes:

| Tool | Arguments | Returns |
| --- | --- | --- |
| `zdata_search` | `query`, `limit` | ranked concept summaries |
| `zdata_get` | `id` | one full concept and its examples |
| `zdata_context` | `task`, `budget`, `detail` | budgeted context pack |
| `zdata_render` | `html`, `setup` | text, HTML, injected CSS, logs, warnings |
| `zdata_ss` | `name`, `value` | atomic property or compiled rule |

Resources: `ontology://index` and `ontology://concepts/{id}`. Prompt:
`zdata-task {task}`.

## Using the ontology as an agent

1. Call `zdata_context` with the task, or read `cards/level0.md` into the
   system prompt.
2. Ask `zdata_get` for the exact concept before writing a directive, template
   or atomic CSS token.
3. Call `zdata_render` with the candidate markup. Read `warnings` before
   trusting the output.
4. If a task fails, look for the matching `pit.*` concept instead of guessing.

## Adding a concept

1. Add an object to `data/z-data.ontology.mjs`.
2. Give it a dotted id, a type, a level, a summary and at least one example.
3. Point every relation at an existing id. The build rejects stale edges.
4. Write an example that can fail: assert text, HTML, CSS, a log or an error.
5. Run `node ontology/tools/build.mjs --check`.
6. Commit the source and the regenerated `dist/`.

A concept earns its place only if deleting it would make an AI more likely to
write z-data wrong. If not, it is documentation, not ontology.

## Relationship to the Fun ontology

The Fun ontology is the model: stable ids, typed entities, explicit relations,
runnable evidence, multi-view projections and an MCP protocol. The differences
are deliberate:

- the source is a JavaScript module, because z-data is a JavaScript framework
  and examples embed HTML, JS and CSS;
- the execution harness is a small DOM around the real sources, because the
  product is a browser runtime;
- the `from` anchors point at Vue, Alpine, Angular and Tailwind, because those
  are the frameworks an AI is likely to transfer from.

## License

MIT. See [../LICENSE](../LICENSE).
