# AGENTS.md snippet

Use this block in an agent instruction file, a system prompt, or a tool description.

```text
When writing z-data (plain HTML plus the z-data JS file):
- Create a scope with `z-data="{...}"` on a DOM element. The object is the reactive data.
- Bind with `:attr=expr` (one-way) and `::attr=expr` (two-way). Values are JS expressions, not strings.
- Use `.name=expr` for classes, `..name=expr` / `#name=expr` for style properties, and `!name=text` for string values.
- Repeat with `<template for='k:v,i in items' key=v.id>`; branch with `<template if=...>`, `<template else if=...>`, `<template else>`.
- Events use `@click=...`; `this` is the element, data names are in scope. Add modifiers such as `.prevent`, `.stop`, `.once`, `.debounce.300ms`.
- Atomic CSS lives in attributes: `p1`, `hover=p2`, `s:p0`, `bd="style:solid; color:red"`.
- Default bindings set DOM properties. Use `.attr` (or `:!name`) when a visible attribute is required.
- Verify with `node ontology/tools/build.mjs --check` or call the z-data MCP server.
```

## Task pack

```text
# z-data context

> z-data AI Ontology v0.2.0 for z-data 4.0.1

z-data is a ~9 KB, zero-dependency, VDOM-less front-end framework. Add `z-data="{...}"` to an element to create a scope. Bind with `:attr`, `::attr`, `.class`, `..style`, `#style`, `!style` and `@event`. Use `<template for>` and `<template if>`, with `@` events and atomic CSS attributes such as `p1`, `hover=p2`.

## Task

general z-data development

## Concepts

### Quick start (`task.quickstart`)

Load z-data, put a data object in `z-data`, and bind with `:text` or `<template for>`. There is no build step and no virtual DOM.

```html
<div z-data="{name:'Ada'}"><b :text=name></b></div>
```

Transfer: vue `<div id=app>{{ name }}</div> + new Vue({data})`; alpine `<div x-data="{name:'Ada'}" x-text="name"></div>`;


### Scope root (`syntax.scope`)

`z-data="{...}"` starts a scope. The object literal, function result or component data becomes reactive, and descendants can bind to its properties by name.

```html
<div z-data="{n:1}">...</div>
```

Syntax:

```html
z-data="{...}"
```

Transfer: vue `new Vue({ data })`; alpine `x-data`; angular `component controller`;


### Two-way binding (`syntax.binding-twoway`)

`::` binds in both directions. User changes write back to the data property. For text inputs z-data listens to `input`; other controls use `change`.

```html
<input ::value=v>
```

Syntax:

```html
::name=expr
```

Transfer: vue `v-model`; alpine `x-model`; angular `[(ngModel)]`;


### Atomic CSS attributes (`syntax.atomic-css`)

An attribute such as `p1` is compiled to CSS and injected into `<style id="z-data-ss">`. `hover=p2` adds a state selector, `s:p0` a media query, and `bd="..."` a group of declarations.

```html
<div p1 hover=p2 c#f00></div>
```

Syntax:

```html
p1 / hover=p2 / s:p0 / bd="style:solid; color:red"
```

Transfer: tailwind `p-1 hover:p-2 md:p-0`; inline style `style="padding:..."`;


### Scope boundary (`syntax.z-none`)

`z-none` stops z-data from processing an element and everything inside it. Use it to embed another framework, raw markup, or a template definition.

```html
<div z-none>...</div>
```

Transfer: vue `v-pre`; alpine `x-ignore`;


- `<template for='v in items' key=v.id>...</template>` (template.for-key)

- `<div z-data="{n:0}" init="n=5">` (scope.init)

- `z-data\n<div>...</div>\n<script>return {...}</script>` (scope.data-file)

- `key=v.id` (pit.key-nil)

## Pitfalls

```