# z-data card

z-data 4.0.2, ontology v0.2.0.

## Syntax

- `<div z-data="{n:1}">...</div>` (syntax.scope): `z-data="{...}"` starts a scope. The object literal, function result or component data becomes reactive, and descendants can bind to its properties by name.

```html
<div z-data="{n:1}"><b :text=n></b></div>
```
- `count = ${n}` (syntax.interpolation): A `${expr}` inside a text node or a non-bound attribute value is compiled as a template literal. Bound attributes (`:`, `@`, `.`, `..`, `#`, `!`) are already expressions and do not need `${}`.

```html
<div z-data="{n:2}">x=${n}</div>
```
- `<div z-none>...</div>` (syntax.z-none): `z-none` stops z-data from processing an element and everything inside it. Use it to embed another framework, raw markup, or a template definition.

```html
<div z-data="{n:1}"><span z-none :text="'x'">raw</span><b :text=n></b></div>
```
- `<div z-cloak :z-cloak.attr=false>...</div>` (syntax.z-cloak): `z-cloak` marks unprocessed markup. Pair it with CSS `[z-cloak]{display:none}` and remove it with `:z-cloak.attr=false` once the scope renders.

```html
<div z-data="{}" z-cloak :z-cloak.attr=false>x</div>
```
- `<div z-data="{n:0}" init="n=5">` (scope.init): `init=expr` runs once after the data is created and before the first render. Data names are in scope; assign to them to initialize derived state.

```html
<div z-data="{n:0}" init="n=5"><b :text=n></b></div>
```
- `z-data\n<div>...</div>\n<script>return {...}</script>` (scope.data-file): A file starting with `z-data` is treated as an HTML data module. The first `<script>` may `return` the data object; `ZData.loadHTML` handles the script.

```js
document.body.innerHTML = '<div id=host></div>';
ZData.start();
ZData.loadHTML('z-data\n<div :text=name></div>\n<script>return {name:"Ada"}</script>', document.body);
```
- `z-data="args=>({...})"` (scope.function-data): The `z-data` expression may be a function. It is called with the `args` object when present, and its return value becomes the scope data.

```html
<div z-data="(args=>({n:2}))()"><b :text=n></b></div>
```
- `ZData.loadHTML(html, p, before, {x:7})` (scope.args): `ZData.loadHTML(html, parent, before, args)` puts the fourth argument on the root as `args` data. Components can read `args.x` directly.

```js
document.body.innerHTML = '<div id=host></div>';
ZData.start();
ZData.loadHTML('<div z-data="args=>({v:args.x})" :text=v></div>', document.body, null, {x:7});
```

## Directives

- `<b :text=expr></b>` (syntax.binding-oneway): `:` binds a DOM property to a JavaScript expression. `:text` maps to `textContent`, `:html` to `innerHTML`, and other names set properties.

```html
<div z-data="{n:2}"><b :text=n></b></div>
```
- `<input ::value=v>` (syntax.binding-twoway): `::` binds in both directions. User changes write back to the data property. For text inputs z-data listens to `input`; other controls use `change`.

```html
<div z-data="{v:'a'}"><input ::value=v><b :text=v></b></div>
```
- `<div .active=on .p-=n></div>` (syntax.class-shorthand): `.name=expr` is `:class.name=expr`. A truthy value adds the class. A class name ending in `-` appends a non-boolean value, so `.p-=2` adds `p-2`.

```html
<div z-data="{on:true}" .active=on></div>
```
- `<div ..width=`10px` #color=color></div>` (syntax.style-shorthand): `..name=expr` and `#name=expr` set a style property from a JavaScript expression. `!name=text` sets a string value. Use `..font-size` for hyphenated properties.

```html
<div z-data="{w:'10px'}" #width=w ..height=`20px`></div>
```
- `<button @click="n++">...</button>` (syntax.event): `@event=expr` attaches a DOM event listener. Data names are in scope; `this` is the element. `$el` is the scope root.

```html
<button z-data="{n:0}" @click="n++"><b :text=n></b></button>
```
- `@click.prevent.stop="..."` (event.modifiers): Modifiers after `@event` alter the listener: `.prevent`, `.stop`, `.once`, `.capture`, `.passive`, `.self`, `.out`, `.window`, `.document`,`.debounce`, and key or mouse filters.

```html
<a z-data="{n:0}" href="#x" @click.prevent="n++"><b :text=n></b></a>
```
- `@input.debounce.300ms="search()"` (event.debounce): `.debounce` waits before running an event handler. Add a time suffix such as `.debounce.300ms` or `.debounce.2s`; the default is 250 ms.

```html
<button z-data="{n:0}" @click.debounce.50ms="n++"><b :text=n></b></button>
```
- `@keydown.enter="submit()"` (event.keyboard-mouse): Add a key name to a keyboard event (`@keydown.enter`) or a button name to a mouse event (`@click.left`). Aliases include `space`, `slash`, `gt` and `eq`.

```html
<button z-data="{n:0}" @keydown.enter="n++"><b :text=n></b></button>
```
- `@input="..." / ::value.input=v` (event.change-input): Two-way bindings on text inputs listen to `input`; other controls listen to `change`. Force one with `.input` or `.change`.

```html
<div z-data="{v:'a'}"><input ::value=v><b :text=v></b></div>
```

## Data binding

- `<b :text=msg></b>` (binding.text): `:text=expr` sets `textContent`. It escapes markup, so it is the safe way to display user data.

```html
<div z-data="{msg:'hi'}"><b :text=msg></b></div>
```
- `<div :html=markup></div>` (binding.html): `:html=expr` sets `innerHTML`. Use it only with trusted strings; it does not escape markup.

```html
<div z-data="{h:'<b>hi</b>'}"><div :html=h></div></div>
```
- `<i :class={active:on}></i>` (binding.class): `:class` accepts an object of `{name: condition}` or a string. Arrays are treated as a list of class names, not as nested objects; use an object when several conditional classes are involved.

```html
<div z-data="{on:true,names:'a b'}"><i :class={active:on}></i><b :class=names></b></div>
```
- `<b :style={color:c}></b>` (binding.style): `:style` and its alias `:css` accept an object of CSS properties, or a string such as `'color:red'`. Object keys are camelCase or `--custom-properties`.

```html
<div z-data="{c:'red'}"><b :style={color:c}></b><i :style="'font-size:12px'"></i></div>
```
- `<a :href=u :title=t>go</a>` (binding.reflected-props): Some DOM properties are reflected: assigning the property also writes the attribute. Reflection uses the IDL name and belongs to the element interface: `title`, `id`, `lang`, `dir`, `hidden` everywhere; `href` on `<a>`; `src`/`alt` on `<img>`; `disabled`/`required`/`readOnly` on form controls. HTML lowercases attribute names, so the four camelCase IDL names need hyphenated `.camel`: `:tab-index.camel`, `:content-editable.camel`, `:access-key.camel`, `:read-only.camel`. Without it, the lowercase name is an expando; use `.attr` if you cannot write the hyphenated form.

```html
<div z-data="{t:'hi'}"><b :title=t></b></div>
```
- `<input :value.attr=v>` (binding.attr): State properties are not reflected: `value`, `checked` and `selected` change the live control but not the attribute. Add `.attr` (or write `:!name`) when the attribute itself matters for CSS, serialization or the initial state. `.attr=false` removes the attribute. Matrix: reflected -> property sets attribute; state -> property only, `.attr` needed.

```html
<div z-data="{v:'x'}"><input :value=v><input :value.attr=v></div>
```
- `:*={min:'1',max:'10'}` (binding.dynamic-props): `:*={...}` sets several properties from an object. `:*.attr={...}` sets several attributes. The object keys become property or attribute names.

```html
<div z-data="{}" :*.attr="{title:'a','aria-label':'b'}"></div>
```
- `@*={click:'n++',input:'onInput()'}` (binding.dynamic-events): `@*={...}` attaches several event handlers from an object whose keys are event names and whose values are expressions.

```html
<div z-data="{n:0}" @*="{click:'n++'}"><b :text=n></b></div>
```
- `z-d-validate="..."` (binding.custom-directive): `z-d-name=value` compiles to a call to the global function `name({e, v, m})`. `v` is the attribute value, `e` the element and `m` the modifiers.

```js
globalThis.validate = ({v}) => console.log('value=' + v);
document.body.innerHTML = '<div z-data="{}" z-d-validate="42"></div>';
ZData.start();
```
- `::value.number=v` (binding.two-way): Two-way binding writes `el.value` back to the data property. `.trim` trims strings, `.number` parses numbers, and radio groups use expressions such as `opt==this.value`.

```html
<div z-data="{v:'a'}"><input ::value.trim=v><b :text=v></b></div>
```

## Templates

- `<template for='v in items'>...</template>` (syntax.template-for): `<template for='v in items'>` repeats its child nodes. `k:v,i` destructures key, value and index. The loop variable is available to nested bindings.

```html
<div z-data="{items:['a','b']}"><template for='v in items'><i :text=v></i></template></div>
```
- `<template if=expr>...</template><template else>...</template>` (syntax.template-if): `<template if=expr>` renders its children when the expression is truthy. A following `<template else>` or `<template else if=expr>` handles the other branch.

```html
<div z-data="{ok:true}"><template if=ok><b>yes</b></template><template else><b>no</b></template></div>
```
- `<template for='k:v,i in items'>...</template>` (template.for-destructuring): `for='k:v,i in items'` exposes key, value and index. Each part is optional: `v in items`, `k: in items`, `,i in items` and `k:v in items` all parse.

```html
<div z-data="{items:{a:1,b:2}}"><template for='k:v,i in items'><b :text=k></b><i :text=v></i><u :text=i></u></template></div>
```
- `<template for='v in items' key=v.id>...</template>` (template.for-key): `key=expr` identifies each row for diffing. Without a key, z-data uses the object key, otherwise the value. A stable id is the best choice.

```html
<div z-data="{items:[{id:1,n:'a'},{id:2,n:'b'}]}"><template for='v in items' key=v.id><b :text=v.n></b></template></div>
```
- `<template for='g in groups'><template for='x in g.xs'>...</template></template>` (template.for-nested): Loop templates nest. Inner loops can read outer loop variables and the scope data. Cloned nodes are compiled lazily on first use.

```html
<div z-data="{groups:[{n:'a',xs:[1,2]}]}"><template for='g in groups'><b :text=g.n></b><template for='x in g.xs'><i :text=x></i></template></template></div>
```
- `<template else if=expr>...</template>` (template.else-if): `<template else if=expr>` continues a conditional chain. The first truthy branch renders; `<template else>` is the fallback.

```html
<div z-data="{n:2}"><template if="n==1"><b>one</b></template><template else if="n==2"><b>two</b></template><template else><b>many</b></template></div>
```
- `<template use=#t1></template>` (template.use): `use=#id` renders the contents of a template with that id. The template definition is usually inside a `z-none` block so it is not rendered where it is declared.

```html
<div z-data="{}"><z z-none><template id=t1><b>t1</b></template></z><template use=#t1></template></div>
```
- `<template for='x in xs'><b :text=x></b><i>-</i></template>` (template.multiple-roots): A template may contain several root nodes. On each loop or conditional expansion every root is cloned and inserted in order.

```html
<div z-data="{xs:[1,2]}"><template for='x in xs'><b :text=x></b><i>-</i></template></div>
```

## API

- `ZData.proxy({ ... })` (api.proxy): `ZData.proxy(value)` wraps a value in the same reactive proxy the scope uses. Call it on data you create outside a `z-data` literal.

```js
document.body.innerHTML = '<div z-data="{}"></div>';
ZData.start();
const p = ZData.proxy({a:1});
console.log(p.a);
```
- `ZData.loadHTML(html, parent, before, args)` (api.load-html): `ZData.loadHTML(html, parent, before, args)` parses and inserts markup, runs its scripts, and initializes any new scopes. Use it for HTML that contains `<script>`.

```js
document.body.innerHTML = '<div id=host></div>';
ZData.start();
ZData.loadHTML('<b z-data="{n:3}" :text=n></b>', document.body);
```
- `ZData.start()` (api.start): `ZData.start()` scans the document and initializes every `[z-data]` root that is not inside a `z-none` boundary. It runs automatically on `DOMContentLoaded`.

```js
document.body.innerHTML = '<div z-data="{n:1}"><b :text=n></b></div>';
ZData.start();
console.log(document.body.textContent);
```
- `ZData.on(name, fn); ZData.call(name, args)` (api.on-call): `ZData.on(name, fn)` registers a hook and `ZData.call(name, args)` invokes it. Use it to connect independent parts without global state.

```js
ZData.on('hello', (x) => console.log('hi ' + x));
ZData.call('hello', 7);
```
- `ZData.deb(fn, 250)` (api.deb): `ZData.deb(fn, ms)` returns a debounced function. Repeated calls within the delay collapse into one call with the latest arguments.

```js
let n = 0;
const d = ZData.deb(() => console.log('n=' + n), 10);
d(); d(); n = 2; d();
```
- `ZData.ss('brad') -> 'border-radius'` (api.ss): `ZData.ss(name)` returns the full CSS property for an atomic abbreviation. `ZData.ss(name, '')` compiles the rule and returns its CSS.

```js
console.log(ZData.ss('brad'));
console.log(ZData.ss('p1', ''));
```
- `ZData.nobserve = true` (api.nobserve): Set `ZData.nobserve=true` to stop observing the DOM for new nodes. Data reactivity still works; call `ZData.loadHTML` for dynamic markup instead of relying on the observer.

```js
ZData.nobserve = true;
console.log(ZData.nobserve);
```
- `$el.$data.n = 5` (api.el-data): Inside an event expression `$el` is the scope root. `$el.$data` is the reactive data object. `this` is the element that owns the listener.

```html
<div z-data="{n:1}" @click="$el.$data.n=5"><b :text=n></b></div>
```
- `el.fireChange()` (api.fire-change): When you change a two-way bound value outside z-data, call `el.fireChange()` to emit the `change` event and write the value back to the data.

```html
<div z-data="{v:'a'}"><input ::value=v><b :text=v></b></div>
```
- `$emit(this, 'saved', {id:1})` (api.emit): The scope environment exposes `$emit(el, name, detail)`, which dispatches a bubbling `CustomEvent`. Use it to notify parents and other listeners.

```js
document.body.innerHTML = '<div z-data="{}" @click="$emit(this,\'x\',{a:1})"></div>';
ZData.start();
const el = document.body.querySelector('div');
el.addEventListener('x', (e) => console.log('detail=' + e.detail.a));
el.dispatchEvent(new Event('click', {bubbles:true}));
```

## Utilities

- `qs2json('a=1&b=2')` (json.qs2json): `qs2json(str, dot, defValue, regex)` parses a query string or key-value text into nested JSON. The optional dot argument changes the key separator.

```js
console.log(JSON.stringify(qs2json('a=1&b=2')));
```
- `json2qs({a:1,b:2})` (json.json2qs): `json2qs(obj, and, eq, dot, cb)` serializes an object into a query string. Nested objects become dotted keys; arrays and objects become `[]` and `{}`.

```js
console.log(json2qs({a:1,b:'x y'}));
```
- `css2json('color:red')` (json.css2json): `css2json(str)` parses a CSS declaration string. With the default hyphen separator a property such as `font-size` becomes a nested `font.size` key.

```js
console.log(JSON.stringify(css2json('color:red')));
```
- `json2css({color:'red'})` (json.json2css): `json2css(obj, level)` serializes nested objects to CSS. With `level` it emits selector blocks; `transform` and `filter` objects become function arguments.

```js
console.log(json2css({color:'red','font-size':'12px'}));
```

## Components

- `<div z-comp=./card.html></div>` (component.z-comp): `z-comp=url` fetches a component at runtime. A `z-` tag or a `del` attribute removes the placeholder; other tags keep it. A relative path or an `http(s)` URL is fetched.
- `<z-card z-comp=./card.html></z-card>` (component.placeholder): A custom element such as `<z-card>` or an element with `del` is removed after the component loads. Use a normal element to keep the wrapper.
- `ZData.get = url => fetch(url).then(r=>r.text())` (component.get): Set `ZData.get = url => Promise<string>` to provide component and script text, including the `z://` protocol. `z-comp=z://name` uses it without a normal URL.

## Atomic CSS

- `<div p1 hover=p2 c#f00></div>` (syntax.atomic-css): An attribute such as `p1` is compiled to CSS and injected into `<style id="z-data-ss">`. `hover=p2` adds a state selector, `s:p0` a media query, and `bd="..."` a group of declarations.

```html
<div z-data="{}" p1 hover=p2 c#f00></div>
```
- `<div p1 hover=p2 a-hover=p3></div>` (style.inline): Write atomic markers as plain attributes on any element inside a scope. No class names and no build step are involved; the engine injects a stylesheet.

```html
<div z-data="{}" p1 m2></div>
```
- `ZDataStyle.add({'.foo': {color: 'red'}})` (style.engine): `ZDataStyle.add({selector: {property: value}})` injects CSS at runtime. The engine merges rules and writes `<style id="z-data-ss">`.

```js
ZDataStyle.add({'.foo': {color: 'red'}});
```
- `s:p0 m:p2` (style.media): Prefix an atomic marker with `s:`, `m:`, `l:`, `xl:`, `2xl:` or `print:`. The engine wraps the rule in an `@media` block.

```html
<div z-data="{}" s:p0></div>
```
- `hover=p2 focus=c#f00 after=p1` (style.state): `hover=p2`, `focus=c#f00` and `after=p1` attach a state or pseudo-element selector. The declaration value uses the same atomic grammar.

```html
<div z-data="{}" hover=p2 focus=c#f00 after=p1></div>
```
- `bd="style:solid; width:1px; color:red"` (style.groups): A group attribute expands a semicolon-separated declaration list under a property family. `bd="style:solid; width:1px; color:red"` produces border-style, border-width and border-color.

```html
<div z-data="{}" bd="style:solid; width:1px; color:red"></div>
```
- `p1 p2px p50% m--sm` (style.units): A bare number is scaled to rem (`p1` = 0.25rem, `p2` = 0.5rem). Add a unit (`p2px`), a percent (`p50%`) or a CSS variable (`m--sm`).

```html
<div z-data="{}" p1 p2px p.5 p50%></div>
```
- `m--sm py--lg` (style.vars): A `--name` token is emitted as `var(--name)`. Use it for spacing tokens: `m--sm` becomes `margin:var(--sm)`.

```html
<div z-data="{}" m--sm></div>
```
- `pos-absolute l0 t1` (style.position): `pos-absolute` sets position. `l0`, `t1`, `r2`, `b3` set left, top, right and bottom on the same numeric scale; add a unit suffix for exact values.

```html
<div z-data="{}" pos-absolute l0 t1></div>
```
- `d-flex cs-pointer` (style.display): `d-flex`, `d-block`, `cs-pointer` and other members of the `POS` family set display, cursor, visibility, white-space, user-select and pointer-events.

```html
<div z-data="{}" d-flex cs-pointer></div>
```
- `o-scroll ox-hidden` (style.overflow): `o-scroll` sets overflow. `ox-hidden` and `oy-visible` set a single axis.

```html
<div z-data="{}" o-scroll ox-hidden></div>
```
- `c#f00 b#fff` (style.color): `c#f00` sets color and `b#fff` sets background. A `--name` value is wrapped in `var()`. The atomic color rule accepts hex values and variables; use `:style` for other CSS color syntax.

```html
<div z-data="{}" c#f00 b#fff></div>
```
- `brad2` (style.brad): `brad2` sets border-radius on the same numeric scale. The runtime also accepts percentage and variable suffixes.

```html
<div z-data="{}" brad2></div>
```

## Semantics

- `<b :text=a+b></b>` (syntax.expression): Every binding value is a JavaScript expression evaluated with the scope data in scope. Use quotes for a literal string, and data names directly for values.

```html
<div z-data="{a:2,b:3}"><b :text=a+b></b></div>
```
- `$data.a = 5` (semantic.reactivity): The scope data is wrapped in a Proxy. Assigning to an existing property schedules a re-render. Arrays support `push`, `splice` and direct index writes.

```html
<div z-data="{a:1}"><b :text=a></b></div>
```
- `key=v.id` (semantic.key-diff): A keyed loop reuses row nodes by key when the list order changes. The DOM text follows the new data order while node identity is preserved.

```html
<div z-data="{items:[{id:1,n:'a'},{id:2,n:'b'}]}"><template for='v in items' key=v.id><b :text=v.n></b></template></div>
```
- `prefix + v` (semantic.expression-scope): Expressions see the scope data, loop variables, event locals such as `event`, and the helpers `$el` and `$emit`. Names resolve through nested scopes.

```html
<div z-data="{prefix:'p',items:[1,2]}"><template for='v in items'><b :text=prefix+v></b></template></div>
```

## Pitfalls

- `:text=Ada` (pit.expression-not-string): `:text=name` reads the data property `name`. To display a literal, quote it: `:text="'Ada'"`. Writing `:text=Ada` looks for a variable named Ada.

```html
<div z-data="{}"><b :text=Ada></b></div>
```
- `:title=t (attr) vs :value=v (no attr)` (pit.attr-vs-property): `:name=expr` writes the DOM property named exactly as written. Reflect only where the element interface defines that IDL name: `title`/`id`/`lang`/`dir`/`hidden` everywhere, `href` on `<a>`, `src`/`alt` on `<img>`, `disabled`/`required` on form controls. Lowercase `tabindex`/`contenteditable`/`accesskey`/`readonly` are expandos: write `:tab-index.camel` or `.attr`. State names (`value`, `checked`, `selected`) never reflect. Add `.attr` when the attribute itself must exist.

```html
<div z-data="{t:'hi',v:'x'}"><b :title=t></b><input :value=v></div>
```
- `:class="['a',{b:true}]"` (pit.class-array-object): An array passed to `:class` is treated as a list of class names, not merged. A nested object becomes `[object Object]`; use an object of conditions instead. In Chromium the invalid token throws `InvalidCharacterError` and aborts the render, so the failure is louder than this shim shows.

```html
<div z-data="{}" :class="['a',{b:true},'c']"></div>
```
- `key=id` (pit.key-not-literal): `key=id` evaluates the variable `id`; it does not read a property named `id`. Write `key=v.id` or `` key=`id` ``.

```html
<div z-data="{items:[{id:1,n:'a'}]}"><template for='v in items' key=id><b :text=v.n></b></template></div>
```
- `key=v.id` (pit.key-nil): If the key expression is `undefined`, z-data skips that item. Ensure every row has a key, or fall back to the index with `key=i`.

```html
<div z-data="{items:[{id:1,n:'a'},{n:'b'}]}"><template for='v in items' key=v.id><b :text=v.n></b></template></div>
```
- `@click="this.n=5"` (pit.this-is-element): In an event expression `this` is the DOM element, not the data object. Use a data property name directly, or `$el.$data` for the root data.

```html
<div z-data="{n:1}" @click="this.n=5"><b :text=n></b></div>
```
- `<span z-none :text="'x'">` (pit.z-none-scope): Bindings inside a `z-none` subtree are not compiled, even if an outer scope exists. Use it only for foreign markup or template definitions.

```html
<div z-data="{n:1}"><span z-none :text="'x'">raw</span></div>
```
- `<div for='x in xs'>` (pit.template-root): `for=...` and `if=...` are only read from `<template>` elements. A plain `<div for=...>` is treated as an ordinary element and the attribute is ignored.

```html
<div z-data="{xs:[1,2]}" for='x in xs'><b :text=x></b></div>
```
- `:*={value:'a'}` (pit.dynamic-props-attr): `:*={...}` sets properties. Reflected names such as `title` also land as attributes, but state names such as `value` do not. Use `:*.attr={...}` when every value must appear as an HTML attribute.

```html
<div z-data="{}"><input :*="{value:'a'}"></div>
```
- `<b :text="'x'"></b>` (pit.data-root-required): A binding outside any `z-data` root is ignored. Add a scope root or call `ZData.start()` after inserting new markup.

```html
<div><b :text="'x'"></b></div>
```
- `z-d-validate=...` (pit.custom-directive-global): `z-d-name` calls a function named `name` in the global scope. Define it before `ZData.start()` or the binding logs a warning and does nothing.

```html
<div z-data="{}" z-d-does-not-exist="1"></div>
```

## Errors

- `E z-data: ReferenceError ...` (error.expression-warning): A failing expression is caught and reported as `E z-data: ... [expr]`, with the element as the second console argument. The rest of the page keeps rendering.

```html
<div z-data="{}"><b :text=missing></b></div>
```

## Tooling

- `https://funlang.org/z-data/` (tool.z-pen): The online studio at funlang.org/z-data creates, runs and previews z-data apps and components. The `z-pen/` directory contains its build scripts.
- `css/rule-compiler.fun` (tool.rule-compiler): The atomic CSS rule definitions live in `css/atomic-css-rules.txt` and the compiler in `css/rule-compiler.fun`. The generated runtime is `css/z-css.js`.

## Platforms

- `dist/z-data.min.js` (platform.build-files): `dist/z-data.min.js` is the core for modern browsers. `z-data.min.es2015.js` targets older engines, and `z-data.min.all.js` adds z-json utilities and the full atomic CSS runtime.
- `Chrome 61 / Firefox 55 / Safari 11` (platform.browser-compat): The core build targets Chrome 61, Firefox 55, Safari 11 and Android 8. The ES2015 and all-in-one builds target Chrome 49, Firefox 44, Safari 10 and Android 7.

## Capabilities

- `<div z-data="..." x-ignore>...</div>` (scope.coexist): z-data is designed to sit next to another framework. Put z-data on a root, add the other framework's ignore attribute (for example `x-ignore`), and mark foreign roots with `z-none`.

```html
<div z-data="{n:1}" x-ignore><b :text=n></b></div>
```

## Tasks

- `<div z-data="{name:'Ada'}"><b :text=name></b></div>` (task.quickstart): Load z-data, put a data object in `z-data`, and bind with `:text` or `<template for>`. There is no build step and no virtual DOM.

```html
<div z-data="{name:'Ada',items:['a','b']}"><b :text=name></b><template for='v in items'><i :text=v></i></template></div>
```

