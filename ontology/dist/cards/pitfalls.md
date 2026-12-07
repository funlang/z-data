# z-data pitfalls

Habits imported from other frameworks that break z-data. Each item is executable evidence.

## Binding values are expressions (pit.expression-not-string)

`:text=name` reads the data property `name`. To display a literal, quote it: `:text="'Ada'"`. Writing `:text=Ada` looks for a variable named Ada.

- Do not: `:text=Ada`

```html
<div z-data="{}"><b :text=Ada></b></div>
```

## Property is not always attribute (pit.attr-vs-property)

`:name=expr` writes the DOM property named exactly as written. Reflect only where the element interface defines that IDL name: `title`/`id`/`lang`/`dir`/`hidden` everywhere, `href` on `<a>`, `src`/`alt` on `<img>`, `disabled`/`required` on form controls. Lowercase `tabindex`/`contenteditable`/`accesskey`/`readonly` are expandos: write `:tab-index.camel` or `.attr`. State names (`value`, `checked`, `selected`) never reflect. Add `.attr` when the attribute itself must exist.

- Do not: `:title=t (attr) vs :value=v (no attr)`

```html
<div z-data="{t:'hi',v:'x'}"><b :title=t></b><input :value=v></div>
```

## Class arrays do not merge objects (pit.class-array-object)

An array passed to `:class` is treated as a list of class names, not merged. A nested object becomes `[object Object]`; use an object of conditions instead. In Chromium the invalid token throws `InvalidCharacterError` and aborts the render, so the failure is louder than this shim shows.

- Do not: `:class="['a',{b:true}]"`

```html
<div z-data="{}" :class="['a',{b:true},'c']"></div>
```

## key is an expression (pit.key-not-literal)

`key=id` evaluates the variable `id`; it does not read a property named `id`. Write `key=v.id` or `` key=`id` ``.

- Do not: `key=id`

```html
<div z-data="{items:[{id:1,n:'a'}]}"><template for='v in items' key=id><b :text=v.n></b></template></div>
```

## A nil key skips the row (pit.key-nil)

If the key expression is `undefined`, z-data skips that item. Ensure every row has a key, or fall back to the index with `key=i`.

- Do not: `key=v.id`

```html
<div z-data="{items:[{id:1,n:'a'},{n:'b'}]}"><template for='v in items' key=v.id><b :text=v.n></b></template></div>
```
Output:

```text
a
```

## this is the element (pit.this-is-element)

In an event expression `this` is the DOM element, not the data object. Use a data property name directly, or `$el.$data` for the root data.

- Do not: `@click="this.n=5"`

```html
<div z-data="{n:1}" @click="this.n=5"><b :text=n></b></div>
```
Output:

```text
1
```

## z-none is a hard boundary (pit.z-none-scope)

Bindings inside a `z-none` subtree are not compiled, even if an outer scope exists. Use it only for foreign markup or template definitions.

- Do not: `<span z-none :text="'x'">`

```html
<div z-data="{n:1}"><span z-none :text="'x'">raw</span></div>
```
Output:

```text
raw
```

## for and if belong on template (pit.template-root)

`for=...` and `if=...` are only read from `<template>` elements. A plain `<div for=...>` is treated as an ordinary element and the attribute is ignored.

- Do not: `<div for='x in xs'>`

```html
<div z-data="{xs:[1,2]}" for='x in xs'><b :text=x></b></div>
```
Output:

```text
```

## :* sets properties (pit.dynamic-props-attr)

`:*={...}` sets properties. Reflected names such as `title` also land as attributes, but state names such as `value` do not. Use `:*.attr={...}` when every value must appear as an HTML attribute.

- Do not: `:*={value:'a'}`

```html
<div z-data="{}"><input :*="{value:'a'}"></div>
```

## Bindings need a scope (pit.data-root-required)

A binding outside any `z-data` root is ignored. Add a scope root or call `ZData.start()` after inserting new markup.

- Do not: `<b :text="'x'"></b>`

```html
<div><b :text="'x'"></b></div>
```
Output:

```text
```

## Custom directives need globals (pit.custom-directive-global)

`z-d-name` calls a function named `name` in the global scope. Define it before `ZData.start()` or the binding logs a warning and does nothing.

- Do not: `z-d-validate=...`

```html
<div z-data="{}" z-d-does-not-exist="1"></div>
```

