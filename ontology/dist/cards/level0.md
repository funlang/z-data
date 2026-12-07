# z-data card

z-data 4.0.1, ontology v0.2.0.

## Quick start

Load z-data, put a data object in `z-data`, and bind with `:text` or `<template for>`. There is no build step and no virtual DOM.

```html
<div z-data="{name:'Ada',items:['a','b']}"><b :text=name></b><template for='v in items'><i :text=v></i></template></div>
```

## Syntax

- `<div z-data="{n:1}">...</div>` (syntax.scope): `z-data="{...}"` starts a scope. The object literal, function result or component data becomes reactive, and descendants can bind to its properties by name.
- `count = ${n}` (syntax.interpolation): A `${expr}` inside a text node or a non-bound attribute value is compiled as a template literal. Bound attributes (`:`, `@`, `.`, `..`, `#`, `!`) are already expressions and do not need `${}`.
- `<div z-none>...</div>` (syntax.z-none): `z-none` stops z-data from processing an element and everything inside it. Use it to embed another framework, raw markup, or a template definition.
- `<div z-cloak :z-cloak.attr=false>...</div>` (syntax.z-cloak): `z-cloak` marks unprocessed markup. Pair it with CSS `[z-cloak]{display:none}` and remove it with `:z-cloak.attr=false` once the scope renders.

## Directives

- `<b :text=expr></b>` (syntax.binding-oneway): `:` binds a DOM property to a JavaScript expression. `:text` maps to `textContent`, `:html` to `innerHTML`, and other names set properties.
- `<input ::value=v>` (syntax.binding-twoway): `::` binds in both directions. User changes write back to the data property. For text inputs z-data listens to `input`; other controls use `change`.
- `<div .active=on .p-=n></div>` (syntax.class-shorthand): `.name=expr` is `:class.name=expr`. A truthy value adds the class. A class name ending in `-` appends a non-boolean value, so `.p-=2` adds `p-2`.
- `<div ..width=`10px` #color=color></div>` (syntax.style-shorthand): `..name=expr` and `#name=expr` set a style property from a JavaScript expression. `!name=text` sets a string value. Use `..font-size` for hyphenated properties.
- `<button @click="n++">...</button>` (syntax.event): `@event=expr` attaches a DOM event listener. Data names are in scope; `this` is the element. `$el` is the scope root.

## Templates

- `<template for='v in items'>...</template>` (syntax.template-for): `<template for='v in items'>` repeats its child nodes. `k:v,i` destructures key, value and index. The loop variable is available to nested bindings.
- `<template if=expr>...</template><template else>...</template>` (syntax.template-if): `<template if=expr>` renders its children when the expression is truthy. A following `<template else>` or `<template else if=expr>` handles the other branch.

## Atomic CSS

- `<div p1 hover=p2 c#f00></div>` (syntax.atomic-css): An attribute such as `p1` is compiled to CSS and injected into `<style id="z-data-ss">`. `hover=p2` adds a state selector, `s:p0` a media query, and `bd="..."` a group of declarations.

## Semantics

- `<b :text=a+b></b>` (syntax.expression): Every binding value is a JavaScript expression evaluated with the scope data in scope. Use quotes for a literal string, and data names directly for values.

