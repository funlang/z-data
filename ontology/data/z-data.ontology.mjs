// Copyright (c) 2021-2026 Zhang Weidong <zwd@funlang.org>
// SPDX-License-Identifier: MIT
//
// The z-data AI ontology. This module is the authored source of truth.
// `tools/build.mjs` validates it, executes every runnable example against the
// real src/z-data.js plus css/z-css.js, and writes the dist/ projections.
//
//   node ontology/tools/build.mjs --check

import { ZDATA_VERSION } from "../meta.mjs";

const t = (s) => s.replace(/^\n/, "").replace(/\n[ \t]*$/, "");

export default {
  meta: {
    name: "z-data AI Ontology",
    version: "0.2.0",
    zdataVersion: ZDATA_VERSION,
    license: "MIT",
    updated: "2026-12-07",
    repository: "https://github.com/Funlang/z-data",
    description:
      "A versioned, executable knowledge graph for building interfaces with z-data, aimed at AI agents. Each concept is a stable id, a short card, cross-framework anchors, and runnable evidence.",
  },

  concepts: [
    // -----------------------------------------------------------------------
    // Level 0: the irreducible surface
    // -----------------------------------------------------------------------
    {
      id: "task.quickstart",
      type: "task",
      name: "Quick start",
      summary:
        "Load z-data, put a data object in `z-data`, and bind with `:text` or `<template for>`. There is no build step and no virtual DOM.",
      level: 0,
      tags: ["core", "task"],
      card: `<div z-data="{name:'Ada'}"><b :text=name></b></div>`,
      intent: ["hello world", "get started", "quick start", "开始", "快速入门", "示例"],
      from: {
        vue: `<div id=app>{{ name }}</div> + new Vue({data})`,
        alpine: `<div x-data="{name:'Ada'}" x-text="name"></div>`,
      },
      relations: { seeAlso: ["syntax.scope", "syntax.binding-oneway"] },
      examples: [
        {
          code: `<div z-data="{name:'Ada',items:['a','b']}"><b :text=name></b><template for='v in items'><i :text=v></i></template></div>`,
          expect: "Adaab",
        },
      ],
    },
    {
      id: "syntax.scope",
      type: "construct",
      name: "Scope root",
      summary:
        "`z-data=\"{...}\"` starts a scope. The object literal, function result or component data becomes reactive, and descendants can bind to its properties by name.",
      level: 0,
      tags: ["core", "syntax"],
      card: `<div z-data="{n:1}">...</div>`,
      syntax: `z-data="{...}"`,
      intent: ["initialize", "scope", "reactive data", "初始化", "作用域", "数据"],
      from: {
        vue: "new Vue({ data })",
        alpine: "x-data",
        angular: "component controller",
      },
      relations: { requires: ["syntax.binding-oneway"], seeAlso: ["scope.init", "pit.data-root-required"] },
      examples: [
        {
          code: `<div z-data="{n:1}"><b :text=n></b></div>`,
          expect: "1",
        },
        {
          code: `<div z-data="{n:1}"><b :text=n></b></div>`,
          setup: `console.log(document.body.querySelector('b').textContent);`,
          expectLog: "1",
        },
      ],
    },
    {
      id: "syntax.binding-oneway",
      type: "directive",
      name: "One-way binding",
      summary:
        "`:` binds a DOM property to a JavaScript expression. `:text` maps to `textContent`, `:html` to `innerHTML`, and other names set properties.",
      level: 0,
      tags: ["core", "binding"],
      card: `<b :text=expr></b>`,
      syntax: `:name=expr`,
      intent: ["bind data", "display text", "one way", "绑定", "显示"],
      from: {
        vue: "v-text / v-bind",
        alpine: "x-text / x-bind",
        svelte: "{expr}",
      },
      relations: { partOf: ["syntax.scope"], seeAlso: ["binding.text", "binding.attr"] },
      examples: [
        {
          code: `<div z-data="{n:2}"><b :text=n></b></div>`,
          expect: "2",
        },
      ],
    },
    {
      id: "syntax.binding-twoway",
      type: "directive",
      name: "Two-way binding",
      summary:
        "`::` binds in both directions. User changes write back to the data property. For text inputs z-data listens to `input`; other controls use `change`.",
      level: 0,
      tags: ["core", "binding"],
      card: `<input ::value=v>`,
      syntax: `::name=expr`,
      intent: ["two way", "form", "input", "双向绑定", "表单"],
      from: {
        vue: "v-model",
        alpine: "x-model",
        angular: "[(ngModel)]",
      },
      relations: { partOf: ["syntax.scope"], requires: ["binding.two-way"] },
      examples: [
        {
          code: `<div z-data="{v:'a'}"><input ::value=v><b :text=v></b></div>`,
          setup: `const i=document.body.querySelector('input'); i.value='z'; i.dispatchEvent(new Event('input',{bubbles:true}));`,
          expect: "z",
        },
      ],
    },
    {
      id: "syntax.template-for",
      type: "template",
      name: "Loop",
      summary:
        "`<template for='v in items'>` repeats its child nodes. `k:v,i` destructures key, value and index. The loop variable is available to nested bindings.",
      level: 0,
      tags: ["core", "template"],
      card: `<template for='v in items'>...</template>`,
      syntax: `<template for='k:v,i in expr'>...</template>`,
      intent: ["loop", "repeat", "list", "循环", "列表"],
      from: {
        vue: "v-for",
        alpine: "x-for",
        react: "items.map(...)",
      },
      relations: { partOf: ["syntax.scope"], seeAlso: ["template.for-key", "template.for-destructuring"] },
      examples: [
        {
          code: `<div z-data="{items:['a','b']}"><template for='v in items'><i :text=v></i></template></div>`,
          expect: "ab",
        },
      ],
    },
    {
      id: "syntax.template-if",
      type: "template",
      name: "Conditional",
      summary:
        "`<template if=expr>` renders its children when the expression is truthy. A following `<template else>` or `<template else if=expr>` handles the other branch.",
      level: 0,
      tags: ["core", "template"],
      card: `<template if=expr>...</template><template else>...</template>`,
      syntax: `<template if=expr>...</template>`,
      intent: ["condition", "if else", "conditional", "条件", "判断"],
      from: {
        vue: "v-if / v-else",
        alpine: "x-if",
      },
      relations: { partOf: ["syntax.scope"], seeAlso: ["template.else-if"] },
      examples: [
        {
          code: `<div z-data="{ok:true}"><template if=ok><b>yes</b></template><template else><b>no</b></template></div>`,
          expect: "yes",
        },
      ],
    },
    {
      id: "syntax.class-shorthand",
      type: "directive",
      name: "Class shorthand",
      summary:
        "`.name=expr` is `:class.name=expr`. A truthy value adds the class. A class name ending in `-` appends a non-boolean value, so `.p-=2` adds `p-2`.",
      level: 0,
      tags: ["core", "class", "syntax"],
      card: `<div .active=on .p-=n></div>`,
      syntax: `.name=expr`,
      intent: ["toggle class", "class", "样式类", "类名"],
      from: {
        vue: ":class",
        alpine: ":class",
      },
      relations: { seeAlso: ["binding.class"] },
      examples: [
        {
          code: `<div z-data="{on:true}" .active=on></div>`,
          expectHtml: [`class="active"`],
        },
        {
          code: `<div z-data="{n:2}" .p-=n></div>`,
          expectHtml: [`class="p-2"`],
        },
      ],
    },
    {
      id: "syntax.style-shorthand",
      type: "directive",
      name: "Style shorthand",
      summary:
        "`..name=expr` and `#name=expr` set a style property from a JavaScript expression. `!name=text` sets a string value. Use `..font-size` for hyphenated properties.",
      level: 0,
      tags: ["core", "style", "syntax"],
      card: `<div ..width=\`10px\` #color=color></div>`,
      syntax: `..name=expr / #name=expr / !name=text`,
      intent: ["inline style", "style property", "行内样式", "样式"],
      from: {
        vue: ":style",
        alpine: ":style",
        tailwind: "arbitrary values",
      },
      relations: { seeAlso: ["binding.style", "style.inline"] },
      examples: [
        {
          code: `<div z-data="{w:'10px'}" #width=w ..height=\`20px\`></div>`,
          setup: `const el=document.body.querySelector('div'); console.log(el.style.width, el.style.height);`,
          expectLog: "10px 20px",
        },
        {
          code: `<div z-data="{}" !width=10px></div>`,
          setup: `console.log(document.body.querySelector('div').style.width);`,
          expectLog: "10px",
        },
      ],
    },
    {
      id: "syntax.event",
      type: "directive",
      name: "Event binding",
      summary:
        "`@event=expr` attaches a DOM event listener. Data names are in scope; `this` is the element. `$el` is the scope root.",
      level: 0,
      tags: ["core", "event"],
      card: `<button @click="n++">...</button>`,
      syntax: `@event=expr`,
      intent: ["click", "event handler", "事件", "点击"],
      from: {
        vue: "@click / v-on:click",
        alpine: "@click / x-on:click",
        react: "onClick={...}",
      },
      relations: { seeAlso: ["event.modifiers", "pit.this-is-element"] },
      examples: [
        {
          code: `<button z-data="{n:0}" @click="n++"><b :text=n></b></button>`,
          setup: `document.body.querySelector('button').dispatchEvent(new Event('click',{bubbles:true}));`,
          expect: "1",
        },
      ],
    },
    {
      id: "syntax.interpolation",
      type: "construct",
      name: "Text interpolation",
      summary:
        "A `${expr}` inside a text node or a non-bound attribute value is compiled as a template literal. Bound attributes (`:`, `@`, `.`, `..`, `#`, `!`) are already expressions and do not need `${}`.",
      level: 0,
      tags: ["core", "syntax"],
      card: `count = \${n}`,
      syntax: `text \${expr}`,
      intent: ["interpolate", "template string", "插值", "模板"],
      from: {
        vue: "{{ expr }}",
        alpine: "x-text",
        svelte: "{expr}",
      },
      relations: { seeAlso: ["syntax.expression"] },
      examples: [
        {
          code: `<div z-data="{n:2}">x=\${n}</div>`,
          expect: "x=2",
        },
      ],
    },
    {
      id: "syntax.atomic-css",
      type: "style",
      name: "Atomic CSS attributes",
      summary:
        "An attribute such as `p1` is compiled to CSS and injected into `<style id=\"z-data-ss\">`. `hover=p2` adds a state selector, `s:p0` a media query, and `bd=\"...\"` a group of declarations.",
      level: 0,
      tags: ["core", "style"],
      card: `<div p1 hover=p2 c#f00></div>`,
      syntax: `p1 / hover=p2 / s:p0 / bd="style:solid; color:red"`,
      intent: ["atomic css", "inline css", "utility css", "原子CSS", "样式"],
      from: {
        tailwind: "p-1 hover:p-2 md:p-0",
        "inline style": "style=\"padding:...\"",
      },
      relations: { seeAlso: ["style.inline", "style.engine", "style.media"] },
      examples: [
        {
          code: `<div z-data="{}" p1 hover=p2 c#f00></div>`,
          expectCss: [`padding:0.25rem`, `:hover`, `color:#f00`],
        },
      ],
    },
    {
      id: "syntax.z-none",
      type: "construct",
      name: "Scope boundary",
      summary:
        "`z-none` stops z-data from processing an element and everything inside it. Use it to embed another framework, raw markup, or a template definition.",
      level: 0,
      tags: ["core", "boundary"],
      card: `<div z-none>...</div>`,
      intent: ["ignore", "skip", "coexist", "忽略", "跳过", "共存"],
      from: {
        vue: "v-pre",
        alpine: "x-ignore",
      },
      relations: { seeAlso: ["scope.coexist"] },
      examples: [
        {
          code: `<div z-data="{n:1}"><span z-none :text="'x'">raw</span><b :text=n></b></div>`,
          expect: "raw1",
        },
      ],
    },
    {
      id: "syntax.z-cloak",
      type: "construct",
      name: "Cloak",
      summary:
        "`z-cloak` marks unprocessed markup. Pair it with CSS `[z-cloak]{display:none}` and remove it with `:z-cloak.attr=false` once the scope renders.",
      level: 0,
      tags: ["core", "css"],
      card: `<div z-cloak :z-cloak.attr=false>...</div>`,
      intent: ["avoid flash", "cloak", "fouc", "闪烁", "初始化"],
      from: {
        vue: "v-cloak",
        alpine: "x-cloak",
      },
      relations: { seeAlso: ["binding.attr"] },
      examples: [
        {
          code: `<div z-data="{}" z-cloak :z-cloak.attr=false>x</div>`,
          expect: "x",
          setup: `console.log(document.body.querySelector('div').hasAttribute('z-cloak'));`,
          expectLog: "false",
        },
      ],
    },
    {
      id: "syntax.expression",
      type: "semantic",
      name: "Expressions",
      summary:
        "Every binding value is a JavaScript expression evaluated with the scope data in scope. Use quotes for a literal string, and data names directly for values.",
      level: 0,
      tags: ["core", "semantic"],
      card: `<b :text=a+b></b>`,
      intent: ["expression", "javascript", "表达式", "运算"],
      from: {
        vue: "template expressions",
        alpine: "JavaScript expressions",
      },
      relations: { conflictsWith: ["pit.expression-not-string"], seeAlso: ["semantic.expression-scope"] },
      examples: [
        {
          code: `<div z-data="{a:2,b:3}"><b :text=a+b></b></div>`,
          expect: "5",
        },
        {
          code: `<div z-data="{n:2}"><b :text="n>1?'many':'one'"></b></div>`,
          expect: "many",
        },
      ],
    },

    // -----------------------------------------------------------------------
    // Level 1: common directives, APIs and styles
    // -----------------------------------------------------------------------
    {
      id: "binding.text",
      type: "binding",
      name: ":text",
      summary: "`:text=expr` sets `textContent`. It escapes markup, so it is the safe way to display user data.",
      level: 1,
      tags: ["binding"],
      card: `<b :text=msg></b>`,
      intent: ["text", "escape html", "文本", "转义"],
      from: { vue: "v-text", alpine: "x-text" },
      relations: { partOf: ["syntax.binding-oneway"], seeAlso: ["binding.html"] },
      examples: [
        {
          code: `<div z-data="{msg:'hi'}"><b :text=msg></b></div>`,
          expect: "hi",
        },
      ],
    },
    {
      id: "binding.html",
      type: "binding",
      name: ":html",
      summary: "`:html=expr` sets `innerHTML`. Use it only with trusted strings; it does not escape markup.",
      level: 1,
      tags: ["binding"],
      card: `<div :html=markup></div>`,
      intent: ["html", "innerhtml", "富文本", "HTML"],
      from: { vue: "v-html", alpine: "x-html" },
      relations: { partOf: ["syntax.binding-oneway"], seeAlso: ["binding.text"] },
      examples: [
        {
          code: `<div z-data="{h:'<b>hi</b>'}"><div :html=h></div></div>`,
          expect: "hi",
          expectHtml: [`<b>hi</b>`],
        },
      ],
    },
    {
      id: "binding.class",
      type: "binding",
      name: ":class",
      summary:
        "`:class` accepts an object of `{name: condition}` or a string. Arrays are treated as a list of class names, not as nested objects; use an object when several conditional classes are involved.",
      level: 1,
      tags: ["binding", "class"],
      card: `<i :class={active:on}></i>`,
      intent: ["class", "toggle", "conditional class", "类名", "样式类"],
      from: { vue: "v-bind:class", alpine: ":class" },
      relations: { partOf: ["syntax.binding-oneway"], conflictsWith: ["pit.class-array-object"] },
      examples: [
        {
          code: `<div z-data="{on:true,names:'a b'}"><i :class={active:on}></i><b :class=names></b></div>`,
          expectHtml: [`class="active"`, `class="a b"`],
        },
      ],
    },
    {
      id: "binding.style",
      type: "binding",
      name: ":style and :css",
      summary:
        "`:style` and its alias `:css` accept an object of CSS properties, or a string such as `'color:red'`. Object keys are camelCase or `--custom-properties`.",
      level: 1,
      tags: ["binding", "style"],
      card: `<b :style={color:c}></b>`,
      intent: ["style", "css", "inline style", "样式", "CSS"],
      from: { vue: ":style", alpine: ":style" },
      relations: { partOf: ["syntax.binding-oneway"], seeAlso: ["syntax.style-shorthand"] },
      examples: [
        {
          code: `<div z-data="{c:'red'}"><b :style={color:c}></b><i :style="'font-size:12px'"></i></div>`,
          setup: `const b=document.body.querySelector('b'), i=document.body.querySelector('i'); console.log(b.style.color, i.style.fontSize);`,
          expectLog: "red 12px",
        },
      ],
    },
    {
      id: "binding.reflected-props",
      type: "binding",
      name: "Reflected properties",
      summary:
        "Some DOM properties are reflected: assigning the property also writes the attribute. Reflection uses the IDL name and belongs to the element interface: `title`, `id`, `lang`, `dir`, `hidden` everywhere; `href` on `<a>`; `src`/`alt` on `<img>`; `disabled`/`required`/`readOnly` on form controls. HTML lowercases attribute names, so the four camelCase IDL names need hyphenated `.camel`: `:tab-index.camel`, `:content-editable.camel`, `:access-key.camel`, `:read-only.camel`. Without it, the lowercase name is an expando; use `.attr` if you cannot write the hyphenated form.",
      level: 1,
      tags: ["binding", "attribute"],
      card: `<a :href=u :title=t>go</a>`,
      syntax: `:name=expr    // reflected: property and attribute both change`,
      intent: ["attribute updated", "reflected attribute", "title attribute", "href attribute", "反射属性"],
      from: { vue: "v-bind:title", alpine: ":title" },
      relations: {
        partOf: ["syntax.binding-oneway"],
        seeAlso: ["binding.attr"],
        conflictsWith: ["pit.attr-vs-property"],
      },
      examples: [
        {
          code: `<div z-data="{t:'hi'}"><b :title=t></b></div>`,
          setup: `console.log(document.body.querySelector('b').getAttribute('title'));`,
          expectLog: "hi",
        },
        {
          code: `<div z-data="{u:'/x'}"><a :href=u>go</a></div>`,
          setup: `console.log(document.body.querySelector('a').getAttribute('href'));`,
          expectLog: "/x",
        },
        {
          code: `<div z-data="{off:true}"><b :hidden=off>x</b></div>`,
          setup: `console.log(document.body.querySelector('b').hasAttribute('hidden'));`,
          expectLog: "true",
        },
        {
          code: `<div z-data="{off:true}"><button :disabled=off>go</button></div>`,
          setup: `console.log(document.body.querySelector('button').hasAttribute('disabled'));`,
          expectLog: "true",
        },
        {
          code: `<div z-data="{v:5}"><b :tabindex=v>x</b></div>`,
          setup: `console.log(document.body.querySelector('b').hasAttribute('tabindex'));`,
          expectLog: "false",
        },
        {
          code: `<div z-data="{v:5}"><b :tab-index.camel=v>x</b></div>`,
          setup: `const b=document.body.querySelector('b'); console.log(b.hasAttribute('tabindex'), b.tabIndex);`,
          expectLog: "true 5",
        },
      ],
    },
    {
      id: "binding.attr",
      type: "binding",
      name: ".attr for state properties",
      summary:
        "State properties are not reflected: `value`, `checked` and `selected` change the live control but not the attribute. Add `.attr` (or write `:!name`) when the attribute itself matters for CSS, serialization or the initial state. `.attr=false` removes the attribute. Matrix: reflected -> property sets attribute; state -> property only, `.attr` needed.",
      level: 1,
      tags: ["binding", "attribute"],
      card: `<input :value.attr=v>`,
      syntax: `:name.attr=expr   /  :!name=expr`,
      intent: ["attribute not updated", "value attribute", "checked attribute", "property vs attribute", "属性", "特性"],
      from: { vue: "v-bind:value vs .prop" },
      relations: {
        partOf: ["syntax.binding-oneway"],
        seeAlso: ["binding.reflected-props"],
        conflictsWith: ["pit.attr-vs-property"],
      },
      examples: [
        {
          code: `<div z-data="{v:'x'}"><input :value=v><input :value.attr=v></div>`,
          setup: `const i=document.body.querySelectorAll('input'); console.log(i[0].hasAttribute('value'), i[0].value, i[1].getAttribute('value'));`,
          expectLog: "false x x",
        },
        {
          code: `<div z-data="{on:true}"><input type=checkbox :checked=on><input type=checkbox :checked.attr=on></div>`,
          setup: `const i=document.body.querySelectorAll('input'); console.log(i[0].hasAttribute('checked'), i[1].hasAttribute('checked'));`,
          expectLog: "false true",
        },
        {
          code: `<div z-data="{on:false}"><b :title.attr=on></b></div>`,
          setup: `console.log(document.body.querySelector('b').hasAttribute('title'));`,
          expectLog: "false",
        },
      ],
    },
    {
      id: "binding.dynamic-props",
      type: "binding",
      name: "Dynamic props",
      summary:
        "`:*={...}` sets several properties from an object. `:*.attr={...}` sets several attributes. The object keys become property or attribute names.",
      level: 1,
      tags: ["binding"],
      card: `:*={min:'1',max:'10'}`,
      intent: ["dynamic attributes", "spread props", "动态属性"],
      from: { vue: "v-bind=\"object\"", alpine: "x-bind" },
      relations: { partOf: ["syntax.binding-oneway"], conflictsWith: ["pit.dynamic-props-attr"] },
      examples: [
        {
          code: `<div z-data="{}" :*.attr="{title:'a','aria-label':'b'}"></div>`,
          expectHtml: [`title="a"`, `aria-label="b"`],
        },
      ],
    },
    {
      id: "binding.dynamic-events",
      type: "binding",
      name: "Dynamic events",
      summary: "`@*={...}` attaches several event handlers from an object whose keys are event names and whose values are expressions.",
      level: 1,
      tags: ["binding", "event"],
      card: `@*={click:'n++',input:'onInput()'}`,
      intent: ["dynamic events", "multiple events", "动态事件"],
      from: { vue: "v-on=\"object\"", alpine: "@*" },
      relations: { partOf: ["syntax.event"], seeAlso: ["syntax.event"] },
      examples: [
        {
          code: `<div z-data="{n:0}" @*="{click:'n++'}"><b :text=n></b></div>`,
          setup: `document.body.querySelector('div').dispatchEvent(new Event('click',{bubbles:true}));`,
          expect: "1",
        },
      ],
    },
    {
      id: "binding.custom-directive",
      type: "binding",
      name: "Custom directive",
      summary:
        "`z-d-name=value` compiles to a call to the global function `name({e, v, m})`. `v` is the attribute value, `e` the element and `m` the modifiers.",
      level: 1,
      tags: ["binding", "directive"],
      card: `z-d-validate="..."`,
      intent: ["custom directive", "plugin", "自定义指令"],
      from: { vue: "v-custom", alpine: "x-custom" },
      relations: { conflictsWith: ["pit.custom-directive-global"], seeAlso: ["error.expression-warning"] },
      examples: [
        {
          code: t(`
globalThis.validate = ({v}) => console.log('value=' + v);
document.body.innerHTML = '<div z-data="{}" z-d-validate="42"></div>';
ZData.start();
`),
          runner: "js",
          expect: "value=42",
        },
      ],
    },
    {
      id: "template.for-destructuring",
      type: "template",
      name: "Loop destructuring",
      summary:
        "`for='k:v,i in items'` exposes key, value and index. Each part is optional: `v in items`, `k: in items`, `,i in items` and `k:v in items` all parse.",
      level: 1,
      tags: ["template", "loop"],
      card: `<template for='k:v,i in items'>...</template>`,
      intent: ["key value loop", "index", "对象遍历", "索引"],
      from: { vue: "(v,k,i) in items", alpine: "(v,k) in items" },
      relations: { partOf: ["syntax.template-for"] },
      examples: [
        {
          code: `<div z-data="{items:{a:1,b:2}}"><template for='k:v,i in items'><b :text=k></b><i :text=v></i><u :text=i></u></template></div>`,
          expect: "a10b21",
        },
      ],
    },
    {
      id: "template.for-key",
      type: "template",
      name: "Loop key",
      summary:
        "`key=expr` identifies each row for diffing. Without a key, z-data uses the object key, otherwise the value. A stable id is the best choice.",
      level: 1,
      tags: ["template", "loop", "performance"],
      card: `<template for='v in items' key=v.id>...</template>`,
      intent: ["key", "diff", "list identity", "列表复用"],
      from: { vue: ":key", react: "key", svelte: "keyed each" },
      relations: { partOf: ["syntax.template-for"], conflictsWith: ["pit.key-not-literal", "pit.key-nil"], seeAlso: ["semantic.key-diff"] },
      examples: [
        {
          code: `<div z-data="{items:[{id:1,n:'a'},{id:2,n:'b'}]}"><template for='v in items' key=v.id><b :text=v.n></b></template></div>`,
          expect: "ab",
        },
      ],
    },
    {
      id: "template.for-nested",
      type: "template",
      name: "Nested loops",
      summary:
        "Loop templates nest. Inner loops can read outer loop variables and the scope data. Cloned nodes are compiled lazily on first use.",
      level: 1,
      tags: ["template", "loop"],
      card: `<template for='g in groups'><template for='x in g.xs'>...</template></template>`,
      intent: ["nested loop", "table", "嵌套循环"],
      from: { vue: "nested v-for", alpine: "nested x-for" },
      relations: { partOf: ["syntax.template-for"], seeAlso: ["semantic.expression-scope"] },
      examples: [
        {
          code: `<div z-data="{groups:[{n:'a',xs:[1,2]}]}"><template for='g in groups'><b :text=g.n></b><template for='x in g.xs'><i :text=x></i></template></template></div>`,
          expect: "a12",
        },
      ],
    },
    {
      id: "template.else-if",
      type: "template",
      name: "Else if",
      summary:
        "`<template else if=expr>` continues a conditional chain. The first truthy branch renders; `<template else>` is the fallback.",
      level: 1,
      tags: ["template"],
      card: `<template else if=expr>...</template>`,
      intent: ["else if", "conditional chain", "多条件"],
      from: { vue: "v-else-if", alpine: "x-if" },
      relations: { partOf: ["syntax.template-if"] },
      examples: [
        {
          code: `<div z-data="{n:2}"><template if="n==1"><b>one</b></template><template else if="n==2"><b>two</b></template><template else><b>many</b></template></div>`,
          expect: "two",
        },
      ],
    },
    {
      id: "template.use",
      type: "template",
      name: "Reuse a fragment",
      summary:
        "`use=#id` renders the contents of a template with that id. The template definition is usually inside a `z-none` block so it is not rendered where it is declared.",
      level: 1,
      tags: ["template", "reuse"],
      card: `<template use=#t1></template>`,
      intent: ["reuse template", "fragment", "复用模板"],
      from: { vue: "component / slot", alpine: "x-template" },
      relations: { requires: ["syntax.z-none"], partOf: ["syntax.template-if"] },
      examples: [
        {
          code: `<div z-data="{}"><z z-none><template id=t1><b>t1</b></template></z><template use=#t1></template></div>`,
          expect: "t1",
        },
      ],
    },
    {
      id: "template.multiple-roots",
      type: "template",
      name: "Multiple roots",
      summary:
        "A template may contain several root nodes. On each loop or conditional expansion every root is cloned and inserted in order.",
      level: 1,
      tags: ["template"],
      card: `<template for='x in xs'><b :text=x></b><i>-</i></template>`,
      intent: ["multiple root", "fragment", "多根节点"],
      from: { vue: "template fragment", svelte: "multiple roots" },
      relations: { partOf: ["syntax.template-for"] },
      examples: [
        {
          code: `<div z-data="{xs:[1,2]}"><template for='x in xs'><b :text=x></b><i>-</i></template></div>`,
          expect: "1-2-",
        },
      ],
    },
    {
      id: "scope.init",
      type: "construct",
      name: "init hook",
      summary:
        "`init=expr` runs once after the data is created and before the first render. Data names are in scope; assign to them to initialize derived state.",
      level: 1,
      tags: ["lifecycle"],
      card: `<div z-data="{n:0}" init="n=5">`,
      intent: ["init", "setup", "初始化", "启动"],
      from: { vue: "created()", alpine: "x-init" },
      relations: { partOf: ["syntax.scope"], seeAlso: ["scope.function-data"] },
      examples: [
        {
          code: `<div z-data="{n:0}" init="n=5"><b :text=n></b></div>`,
          expect: "5",
        },
      ],
    },
    {
      id: "scope.data-file",
      type: "construct",
      name: "HTML data module",
      summary:
        "A file starting with `z-data` is treated as an HTML data module. The first `<script>` may `return` the data object; `ZData.loadHTML` handles the script.",
      level: 1,
      tags: ["module"],
      card: `z-data\\n<div>...</div>\\n<script>return {...}</script>`,
      intent: ["html file", "data module", "HTML模块"],
      from: { vue: "single file component", alpine: "x-data" },
      relations: { requires: ["api.load-html"], partOf: ["syntax.scope"] },
      examples: [
        {
          code: t(`
document.body.innerHTML = '<div id=host></div>';
ZData.start();
ZData.loadHTML('z-data\\n<div :text=name></div>\\n<script>return {name:"Ada"}</script>', document.body);
`),
          runner: "js",
          expectText: "Ada",
        },
      ],
    },
    {
      id: "scope.function-data",
      type: "construct",
      name: "Function data",
      summary:
        "The `z-data` expression may be a function. It is called with the `args` object when present, and its return value becomes the scope data.",
      level: 1,
      tags: ["scope"],
      card: `z-data="args=>({...})"`,
      intent: ["function data", "factory", "数据函数"],
      from: { vue: "data() { return ... }" },
      relations: { partOf: ["syntax.scope"], seeAlso: ["scope.args"] },
      examples: [
        {
          code: `<div z-data="(args=>({n:2}))()"><b :text=n></b></div>`,
          expect: "2",
        },
      ],
    },
    {
      id: "scope.args",
      type: "construct",
      name: "Component arguments",
      summary:
        "`ZData.loadHTML(html, parent, before, args)` puts the fourth argument on the root as `args` data. Components can read `args.x` directly.",
      level: 1,
      tags: ["scope", "component"],
      card: `ZData.loadHTML(html, p, before, {x:7})`,
      intent: ["pass arguments", "component props", "传参", "组件参数"],
      from: { vue: "props", alpine: "x-data arguments" },
      relations: { requires: ["api.load-html"], partOf: ["component.z-comp"] },
      examples: [
        {
          code: t(`
document.body.innerHTML = '<div id=host></div>';
ZData.start();
ZData.loadHTML('<div z-data="args=>({v:args.x})" :text=v></div>', document.body, null, {x:7});
`),
          runner: "js",
          expectText: "7",
        },
      ],
    },
    {
      id: "scope.coexist",
      type: "capability",
      name: "Coexistence",
      summary:
        "z-data is designed to sit next to another framework. Put z-data on a root, add the other framework's ignore attribute (for example `x-ignore`), and mark foreign roots with `z-none`.",
      level: 1,
      tags: ["integration"],
      card: `<div z-data="..." x-ignore>...</div>`,
      intent: ["coexist", "embed", "alongside vue", "共存", "嵌入"],
      from: { vue: "v-pre", alpine: "x-ignore" },
      relations: { seeAlso: ["syntax.z-none"] },
      examples: [
        {
          code: `<div z-data="{n:1}" x-ignore><b :text=n></b></div>`,
          expect: "1",
          expectHtml: [`x-ignore`],
        },
      ],
    },
    {
      id: "event.modifiers",
      type: "directive",
      name: "Event modifiers",
      summary:
        "Modifiers after `@event` alter the listener: `.prevent`, `.stop`, `.once`, `.capture`, `.passive`, `.self`, `.out`, `.window`, `.document`,`.debounce`, and key or mouse filters.",
      level: 1,
      tags: ["event"],
      card: `@click.prevent.stop="..."`,
      intent: ["prevent default", "stop propagation", "once", "事件修饰符"],
      from: { vue: "@click.prevent", alpine: "@click.prevent" },
      relations: { partOf: ["syntax.event"], seeAlso: ["event.debounce", "event.keyboard-mouse"] },
      examples: [
        {
          code: `<a z-data="{n:0}" href="#x" @click.prevent="n++"><b :text=n></b></a>`,
          setup: `const a=document.body.querySelector('a'); const e=new Event('click',{bubbles:true,cancelable:true}); a.dispatchEvent(e); if(!e.defaultPrevented) throw new Error('not prevented');`,
          expect: "1",
        },
      ],
    },
    {
      id: "event.debounce",
      type: "directive",
      name: "Debounce",
      summary:
        "`.debounce` waits before running an event handler. Add a time suffix such as `.debounce.300ms` or `.debounce.2s`; the default is 250 ms.",
      level: 1,
      tags: ["event", "performance"],
      card: `@input.debounce.300ms="search()"`,
      intent: ["debounce", "throttle", "防抖", "延迟"],
      from: { vue: "debounce plugin", alpine: ".debounce" },
      relations: { partOf: ["syntax.event"], seeAlso: ["api.deb"] },
      examples: [
        {
          code: `<button z-data="{n:0}" @click.debounce.50ms="n++"><b :text=n></b></button>`,
          setup: `const b=document.body.querySelector('button'); b.dispatchEvent(new Event('click',{bubbles:true})); b.dispatchEvent(new Event('click',{bubbles:true})); b.dispatchEvent(new Event('click',{bubbles:true}));`,
          expect: "1",
        },
      ],
    },
    {
      id: "event.keyboard-mouse",
      type: "directive",
      name: "Keyboard and mouse filters",
      summary:
        "Add a key name to a keyboard event (`@keydown.enter`) or a button name to a mouse event (`@click.left`). Aliases include `space`, `slash`, `gt` and `eq`.",
      level: 1,
      tags: ["event"],
      card: `@keydown.enter="submit()"`,
      intent: ["keyboard", "enter key", "mouse button", "键盘", "鼠标"],
      from: { vue: "@keyup.enter", alpine: "@keydown.enter" },
      relations: { partOf: ["event.modifiers"] },
      examples: [
        {
          code: `<button z-data="{n:0}" @keydown.enter="n++"><b :text=n></b></button>`,
          setup: `const b=document.body.querySelector('button'); const e=new Event('keydown',{bubbles:true}); e.key='Enter'; b.dispatchEvent(e);`,
          expect: "1",
        },
      ],
    },
    {
      id: "event.change-input",
      type: "directive",
      name: "Change and input",
      summary:
        "Two-way bindings on text inputs listen to `input`; other controls listen to `change`. Force one with `.input` or `.change`.",
      level: 1,
      tags: ["event", "form"],
      card: `@input="..." / ::value.input=v`,
      intent: ["input event", "change event", "表单事件"],
      from: { vue: "v-model.lazy", alpine: "x-model" },
      relations: { partOf: ["syntax.binding-twoway"], seeAlso: ["binding.two-way"] },
      examples: [
        {
          code: `<div z-data="{v:'a'}"><input ::value=v><b :text=v></b></div>`,
          setup: `const i=document.body.querySelector('input'); i.value='z'; i.dispatchEvent(new Event('input',{bubbles:true}));`,
          expect: "z",
        },
      ],
    },
    {
      id: "binding.two-way",
      type: "binding",
      name: "Two-way details",
      summary:
        "Two-way binding writes `el.value` back to the data property. `.trim` trims strings, `.number` parses numbers, and radio groups use expressions such as `opt==this.value`.",
      level: 1,
      tags: ["binding", "form"],
      card: `::value.number=v`,
      intent: ["number input", "trim", "radio", "双向绑定细节"],
      from: { vue: "v-model.number", alpine: "x-model.number" },
      relations: { partOf: ["syntax.binding-twoway"], seeAlso: ["api.fire-change"] },
      examples: [
        {
          code: `<div z-data="{v:'a'}"><input ::value.trim=v><b :text=v></b></div>`,
          setup: `const i=document.body.querySelector('input'); i.value=' z '; i.dispatchEvent(new Event('input',{bubbles:true}));`,
          expect: "z",
        },
      ],
    },
    {
      id: "api.proxy",
      type: "api",
      name: "ZData.proxy",
      summary:
        "`ZData.proxy(value)` wraps a value in the same reactive proxy the scope uses. Call it on data you create outside a `z-data` literal.",
      level: 1,
      tags: ["api", "reactivity"],
      card: `ZData.proxy({ ... })`,
      syntax: `ZData.proxy(value) -> proxy`,
      intent: ["reactive data", "proxy", "响应式", "代理"],
      from: { vue: "reactive()" },
      relations: { partOf: ["semantic.reactivity"] },
      examples: [
        {
          code: t(`
document.body.innerHTML = '<div z-data="{}"></div>';
ZData.start();
const p = ZData.proxy({a:1});
console.log(p.a);
`),
          runner: "js",
          expect: "1",
        },
      ],
    },
    {
      id: "api.load-html",
      type: "api",
      name: "ZData.loadHTML",
      summary:
        "`ZData.loadHTML(html, parent, before, args)` parses and inserts markup, runs its scripts, and initializes any new scopes. Use it for HTML that contains `<script>`.",
      level: 1,
      tags: ["api"],
      card: `ZData.loadHTML(html, parent, before, args)`,
      syntax: `ZData.loadHTML(html, p?, before?, args?) -> void`,
      intent: ["load html", "dynamic html", "动态加载"],
      from: { jquery: "$.append(html)" },
      relations: { partOf: ["syntax.scope"], seeAlso: ["scope.args", "scope.data-file"] },
      examples: [
        {
          code: t(`
document.body.innerHTML = '<div id=host></div>';
ZData.start();
ZData.loadHTML('<b z-data="{n:3}" :text=n></b>', document.body);
`),
          runner: "js",
          expectText: "3",
        },
      ],
    },
    {
      id: "api.start",
      type: "api",
      name: "ZData.start",
      summary:
        "`ZData.start()` scans the document and initializes every `[z-data]` root that is not inside a `z-none` boundary. It runs automatically on `DOMContentLoaded`.",
      level: 1,
      tags: ["api", "lifecycle"],
      card: `ZData.start()`,
      syntax: `ZData.start() -> void`,
      intent: ["manual start", "initialize", "手动启动"],
      from: { vue: "$mount()", alpine: "Alpine.start()" },
      relations: { partOf: ["syntax.scope"] },
      examples: [
        {
          code: t(`
document.body.innerHTML = '<div z-data="{n:1}"><b :text=n></b></div>';
ZData.start();
console.log(document.body.textContent);
`),
          runner: "js",
          expect: "1",
        },
      ],
    },
    {
      id: "api.on-call",
      type: "api",
      name: "ZData.on / call",
      summary:
        "`ZData.on(name, fn)` registers a hook and `ZData.call(name, args)` invokes it. Use it to connect independent parts without global state.",
      level: 1,
      tags: ["api", "hook"],
      card: `ZData.on(name, fn); ZData.call(name, args)`,
      syntax: `ZData.on(name, fn) / ZData.call(name, args)`,
      intent: ["hook", "event bus", "插件", "钩子"],
      from: { jquery: "$.Callbacks" },
      relations: { partOf: ["api.el-data"] },
      examples: [
        {
          code: t(`
ZData.on('hello', (x) => console.log('hi ' + x));
ZData.call('hello', 7);
`),
          runner: "js",
          expect: "hi 7",
        },
      ],
    },
    {
      id: "api.deb",
      type: "api",
      name: "ZData.deb",
      summary:
        "`ZData.deb(fn, ms)` returns a debounced function. Repeated calls within the delay collapse into one call with the latest arguments.",
      level: 1,
      tags: ["api", "utility"],
      card: `ZData.deb(fn, 250)`,
      syntax: `ZData.deb(fn, ms) -> function`,
      intent: ["debounce", "delay", "防抖"],
      from: { lodash: "_.debounce(fn, ms)" },
      relations: { seeAlso: ["event.debounce"] },
      examples: [
        {
          code: t(`
let n = 0;
const d = ZData.deb(() => console.log('n=' + n), 10);
d(); d(); n = 2; d();
`),
          runner: "js",
          expect: "n=2",
        },
      ],
    },
    {
      id: "api.ss",
      type: "api",
      name: "ZData.ss",
      summary:
        "`ZData.ss(name)` returns the full CSS property for an atomic abbreviation. `ZData.ss(name, '')` compiles the rule and returns its CSS.",
      level: 1,
      tags: ["api", "style"],
      card: `ZData.ss('brad') -> 'border-radius'`,
      syntax: `ZData.ss(name, value?) -> string`,
      intent: ["css property", "shorthand lookup", "缩写", "CSS属性"],
      from: { tailwind: "theme lookup" },
      relations: { partOf: ["style.engine"], seeAlso: ["syntax.atomic-css"] },
      examples: [
        {
          code: t(`
console.log(ZData.ss('brad'));
console.log(ZData.ss('p1', ''));
`),
          runner: "js",
          expect: 'border-radius\n[p1=""]{padding:0.25rem}',
        },
      ],
    },
    {
      id: "api.nobserve",
      type: "api",
      name: "ZData.nobserve",
      summary:
        "Set `ZData.nobserve=true` to stop observing the DOM for new nodes. Data reactivity still works; call `ZData.loadHTML` for dynamic markup instead of relying on the observer.",
      level: 1,
      tags: ["api", "performance"],
      card: `ZData.nobserve = true`,
      intent: ["disable observer", "performance", "关闭观察"],
      from: { alpine: "MutationObserver mode" },
      relations: { seeAlso: ["api.load-html", "semantic.reactivity"] },
      examples: [
        {
          code: t(`
ZData.nobserve = true;
console.log(ZData.nobserve);
`),
          runner: "js",
          expect: "true",
        },
      ],
    },
    {
      id: "api.el-data",
      type: "api",
      name: "$el and $data",
      summary:
        "Inside an event expression `$el` is the scope root. `$el.$data` is the reactive data object. `this` is the element that owns the listener.",
      level: 1,
      tags: ["api", "scope"],
      card: `$el.$data.n = 5`,
      intent: ["root element", "data object", "根元素", "数据对象"],
      from: { vue: "this.$data" },
      relations: { requires: ["syntax.event"], seeAlso: ["pit.this-is-element"] },
      examples: [
        {
          code: `<div z-data="{n:1}" @click="$el.$data.n=5"><b :text=n></b></div>`,
          setup: `document.body.querySelector('div').dispatchEvent(new Event('click',{bubbles:true}));`,
          expect: "5",
        },
      ],
    },
    {
      id: "api.fire-change",
      type: "api",
      name: "el.fireChange",
      summary:
        "When you change a two-way bound value outside z-data, call `el.fireChange()` to emit the `change` event and write the value back to the data.",
      level: 1,
      tags: ["api", "form"],
      card: `el.fireChange()`,
      syntax: `el.fireChange() -> void`,
      intent: ["sync value", "fire change", "同步值"],
      from: { vue: "$emit('change')" },
      relations: { partOf: ["binding.two-way"] },
      examples: [
        {
          code: `<div z-data="{v:'a'}"><input ::value=v><b :text=v></b></div>`,
          setup: `const i=document.body.querySelector('input'); i.value='z'; i.fireChange();`,
          expect: "z",
        },
      ],
    },
    {
      id: "api.emit",
      type: "api",
      name: "$emit and CustomEvent",
      summary:
        "The scope environment exposes `$emit(el, name, detail)`, which dispatches a bubbling `CustomEvent`. Use it to notify parents and other listeners.",
      level: 1,
      tags: ["api", "event"],
      card: `$emit(this, 'saved', {id:1})`,
      intent: ["custom event", "emit", "自定义事件"],
      from: { vue: "$emit('saved', payload)" },
      relations: { seeAlso: ["syntax.event"] },
      examples: [
        {
          code: t(`
document.body.innerHTML = '<div z-data="{}" @click="$emit(this,\\'x\\',{a:1})"></div>';
ZData.start();
const el = document.body.querySelector('div');
el.addEventListener('x', (e) => console.log('detail=' + e.detail.a));
el.dispatchEvent(new Event('click', {bubbles:true}));
`),
          runner: "js",
          expect: "detail=1",
        },
      ],
    },
    {
      id: "component.z-comp",
      type: "component",
      name: "z-comp",
      summary:
        "`z-comp=url` fetches a component at runtime. A `z-` tag or a `del` attribute removes the placeholder; other tags keep it. A relative path or an `http(s)` URL is fetched.",
      level: 1,
      tags: ["component"],
      card: `<div z-comp=./card.html></div>`,
      intent: ["component", "include html", "组件", "加载"],
      from: { vue: "async component", alpine: "x-html + fetch" },
      relations: { requires: ["component.get"], seeAlso: ["component.placeholder", "scope.args"] },
      examples: [
        {
          code: `<div z-comp=./card.html></div>`,
          runnable: false,
          note: "Requires a browser fetch or a configured ZData.get.",
        },
      ],
    },
    {
      id: "component.placeholder",
      type: "component",
      name: "Component placeholder",
      summary:
        "A custom element such as `<z-card>` or an element with `del` is removed after the component loads. Use a normal element to keep the wrapper.",
      level: 1,
      tags: ["component"],
      card: `<z-card z-comp=./card.html></z-card>`,
      intent: ["remove placeholder", "keep wrapper", "占位元素"],
      from: { vue: "<component>", "web components": "<slot>" },
      relations: { partOf: ["component.z-comp"] },
      examples: [
        {
          code: `<z-card z-comp=./card.html></z-card>`,
          runnable: false,
          note: "Requires a component URL.",
        },
      ],
    },
    {
      id: "component.get",
      type: "component",
      name: "ZData.get",
      summary:
        "Set `ZData.get = url => Promise<string>` to provide component and script text, including the `z://` protocol. `z-comp=z://name` uses it without a normal URL.",
      level: 1,
      tags: ["component", "plugin"],
      card: `ZData.get = url => fetch(url).then(r=>r.text())`,
      intent: ["load component", "z protocol", "组件协议"],
      from: { requirejs: "loader plugin" },
      relations: { partOf: ["component.z-comp"] },
      examples: [
        {
          code: `ZData.get = url => fetch(url).then(r => r.text());`,
          runnable: false,
          note: "Requires a network or a custom loader.",
        },
      ],
    },
    {
      id: "style.inline",
      type: "style",
      name: "Inline atomic usage",
      summary:
        "Write atomic markers as plain attributes on any element inside a scope. No class names and no build step are involved; the engine injects a stylesheet.",
      level: 1,
      tags: ["style"],
      card: `<div p1 hover=p2 a-hover=p3></div>`,
      intent: ["atomic inline", "utility attributes", "内联原子样式"],
      from: { tailwind: "class=\"p-1 hover:p-2\"" },
      relations: { partOf: ["syntax.atomic-css"], seeAlso: ["style.engine"] },
      examples: [
        {
          code: `<div z-data="{}" p1 m2></div>`,
          expectCss: [`padding:0.25rem`, `margin:0.5rem`],
        },
      ],
    },
    {
      id: "style.engine",
      type: "style",
      name: "ZDataStyle.add",
      summary:
        "`ZDataStyle.add({selector: {property: value}})` injects CSS at runtime. The engine merges rules and writes `<style id=\"z-data-ss\">`.",
      level: 1,
      tags: ["style", "api"],
      card: `ZDataStyle.add({'.foo': {color: 'red'}})`,
      syntax: `ZDataStyle.add(cssObject) -> void`,
      intent: ["inject css", "runtime css", "动态样式"],
      from: { "styled-components": "createGlobalStyle" },
      relations: { partOf: ["syntax.atomic-css"], seeAlso: ["api.ss"] },
      examples: [
        {
          code: `ZDataStyle.add({'.foo': {color: 'red'}});`,
          runner: "js",
          expectCss: [`.foo{color:red}`],
        },
      ],
    },
    {
      id: "style.media",
      type: "style",
      name: "Media queries",
      summary:
        "Prefix an atomic marker with `s:`, `m:`, `l:`, `xl:`, `2xl:` or `print:`. The engine wraps the rule in an `@media` block.",
      level: 1,
      tags: ["style"],
      card: `s:p0 m:p2`,
      intent: ["responsive", "media query", "响应式", "媒体查询"],
      from: { tailwind: "sm:p-0 md:p-2" },
      relations: { partOf: ["syntax.atomic-css"] },
      examples: [
        {
          code: `<div z-data="{}" s:p0></div>`,
          expectCss: [`@media (min-width: 640px)`],
        },
      ],
    },
    {
      id: "style.state",
      type: "style",
      name: "State selectors",
      summary:
        "`hover=p2`, `focus=c#f00` and `after=p1` attach a state or pseudo-element selector. The declaration value uses the same atomic grammar.",
      level: 1,
      tags: ["style"],
      card: `hover=p2 focus=c#f00 after=p1`,
      intent: ["hover", "focus", "pseudo", "悬停", "伪类"],
      from: { tailwind: "hover:p-2 focus:text-red-500" },
      relations: { partOf: ["syntax.atomic-css"] },
      examples: [
        {
          code: `<div z-data="{}" hover=p2 focus=c#f00 after=p1></div>`,
          expectCss: [`[hover="p2"]:hover{padding:0.5rem}`, `[focus="c#f00"]:focus{color:#f00}`],
        },
      ],
    },
    {
      id: "style.groups",
      type: "style",
      name: "Property groups",
      summary:
        "A group attribute expands a semicolon-separated declaration list under a property family. `bd=\"style:solid; width:1px; color:red\"` produces border-style, border-width and border-color.",
      level: 1,
      tags: ["style"],
      card: `bd="style:solid; width:1px; color:red"`,
      intent: ["group", "border", "shorthand group", "属性组"],
      from: { tailwind: "border-solid border" },
      relations: { partOf: ["syntax.atomic-css"] },
      examples: [
        {
          code: `<div z-data="{}" bd="style:solid; width:1px; color:red"></div>`,
          expectCss: [`border-style:solid`, `border-width:1px`, `border-color:red`],
        },
      ],
    },
    {
      id: "style.units",
      type: "style",
      name: "Units and scales",
      summary:
        "A bare number is scaled to rem (`p1` = 0.25rem, `p2` = 0.5rem). Add a unit (`p2px`), a percent (`p50%`) or a CSS variable (`m--sm`).",
      level: 1,
      tags: ["style"],
      card: `p1 p2px p50% m--sm`,
      intent: ["spacing scale", "rem", "percent", "单位"],
      from: { tailwind: "spacing scale" },
      relations: { partOf: ["syntax.atomic-css"], seeAlso: ["style.vars"] },
      examples: [
        {
          code: `<div z-data="{}" p1 p2px p.5 p50%></div>`,
          expectCss: [`padding:0.25rem`, `padding:2px`, `padding:0.125rem`, `padding:50%`],
        },
      ],
    },
    {
      id: "style.vars",
      type: "style",
      name: "CSS variables",
      summary:
        "A `--name` token is emitted as `var(--name)`. Use it for spacing tokens: `m--sm` becomes `margin:var(--sm)`.",
      level: 1,
      tags: ["style"],
      card: `m--sm py--lg`,
      intent: ["css variable", "design token", "CSS变量"],
      from: { tailwind: "theme('spacing.sm')" },
      relations: { partOf: ["syntax.atomic-css"], seeAlso: ["style.units"] },
      examples: [
        {
          code: `<div z-data="{}" m--sm></div>`,
          expectCss: [`margin:var(--sm)`],
        },
      ],
    },
    {
      id: "json.qs2json",
      type: "utility",
      name: "qs2json",
      summary:
        "`qs2json(str, dot, defValue, regex)` parses a query string or key-value text into nested JSON. The optional dot argument changes the key separator.",
      level: 2,
      tags: ["utility", "json"],
      card: `qs2json('a=1&b=2')`,
      syntax: `qs2json(str, dot='.', defValue='', regex=false) -> object`,
      intent: ["parse query", "key value", "解析参数"],
      from: { urlsearchparams: "Object.fromEntries(new URLSearchParams(...))" },
      relations: { seeAlso: ["json.json2qs"] },
      examples: [
        {
          code: `console.log(JSON.stringify(qs2json('a=1&b=2')));`,
          runner: "js",
          expect: '{"a":1,"b":2}',
        },
      ],
    },
    {
      id: "json.json2qs",
      type: "utility",
      name: "json2qs",
      summary:
        "`json2qs(obj, and, eq, dot, cb)` serializes an object into a query string. Nested objects become dotted keys; arrays and objects become `[]` and `{}`.",
      level: 2,
      tags: ["utility", "json"],
      card: `json2qs({a:1,b:2})`,
      syntax: `json2qs(obj, and='&', eq='=', dot='.', cb?) -> string`,
      intent: ["stringify query", "serialize", "序列化参数"],
      from: { urlsearchparams: "new URLSearchParams(obj).toString()" },
      relations: { seeAlso: ["json.qs2json"] },
      examples: [
        {
          code: `console.log(json2qs({a:1,b:'x y'}));`,
          runner: "js",
          expect: "a=1&b=x y",
        },
      ],
    },
    {
      id: "json.css2json",
      type: "utility",
      name: "css2json",
      summary:
        "`css2json(str)` parses a CSS declaration string. With the default hyphen separator a property such as `font-size` becomes a nested `font.size` key.",
      level: 2,
      tags: ["utility", "style"],
      card: `css2json('color:red')`,
      syntax: `css2json(str) -> object`,
      intent: ["parse css", "css to json", "CSS转JSON"],
      from: { cssom: "style.cssText parsing" },
      relations: { seeAlso: ["json.json2css"] },
      examples: [
        {
          code: `console.log(JSON.stringify(css2json('color:red')));`,
          runner: "js",
          expect: '{"color":"red"}',
        },
      ],
    },
    {
      id: "json.json2css",
      type: "utility",
      name: "json2css",
      summary:
        "`json2css(obj, level)` serializes nested objects to CSS. With `level` it emits selector blocks; `transform` and `filter` objects become function arguments.",
      level: 2,
      tags: ["utility", "style"],
      card: `json2css({color:'red'})`,
      syntax: `json2css(obj, level?) -> string`,
      intent: ["css from json", "generate css", "JSON转CSS"],
      from: { cssom: "CSSStyleDeclaration" },
      relations: { seeAlso: ["json.css2json"] },
      examples: [
        {
          code: `console.log(json2css({color:'red','font-size':'12px'}));`,
          runner: "js",
          expect: "color:red;font-size:12px",
        },
      ],
    },
    {
      id: "platform.build-files",
      type: "platform",
      name: "Build artifacts",
      summary:
        "`dist/z-data.min.js` is the core for modern browsers. `z-data.min.es2015.js` targets older engines, and `z-data.min.all.js` adds z-json utilities and the full atomic CSS runtime.",
      level: 1,
      tags: ["platform", "build"],
      card: `dist/z-data.min.js`,
      intent: ["build file", "which file", "构建产物"],
      from: { vue: "vue.global.js / vue.esm-browser.js" },
      relations: { seeAlso: ["platform.browser-compat", "tool.z-pen"] },
      examples: [
        {
          code: t(`
dist/z-data.min.js
dist/z-data.min.es2015.js
dist/z-data.min.all.js
`),
          runnable: false,
          note: "Informational; the example runner loads src/z-data.js.",
        },
      ],
    },
    {
      id: "platform.browser-compat",
      type: "platform",
      name: "Browser compatibility",
      summary:
        "The core build targets Chrome 61, Firefox 55, Safari 11 and Android 8. The ES2015 and all-in-one builds target Chrome 49, Firefox 44, Safari 10 and Android 7.",
      level: 1,
      tags: ["platform"],
      card: `Chrome 61 / Firefox 55 / Safari 11`,
      intent: ["browser support", "compatibility", "浏览器兼容"],
      from: { vue: "browser targets" },
      relations: { seeAlso: ["platform.build-files"] },
      examples: [
        {
          code: `Modern: Chrome 61, Firefox 55, Safari 11, iOS 11, Android 8\nES2015: Chrome 49, Firefox 44, Safari 10, iOS 10, Android 7`,
          runnable: false,
          note: "Informational.",
        },
      ],
    },
    {
      id: "tool.z-pen",
      type: "tool",
      name: "z-pen studio",
      summary:
        "The online studio at funlang.org/z-data creates, runs and previews z-data apps and components. The `z-pen/` directory contains its build scripts.",
      level: 2,
      tags: ["tool"],
      card: `https://funlang.org/z-data/`,
      intent: ["playground", "studio", "在线编辑器"],
      from: { vue: "SFC playground", svelte: "REPL" },
      relations: { seeAlso: ["platform.build-files"] },
      examples: [
        {
          code: `https://funlang.org/z-data/`,
          runnable: false,
          note: "External tool.",
        },
      ],
    },
    {
      id: "tool.rule-compiler",
      type: "tool",
      name: "Atomic rule compiler",
      summary:
        "The atomic CSS rule definitions live in `css/atomic-css-rules.txt` and the compiler in `css/rule-compiler.fun`. The generated runtime is `css/z-css.js`.",
      level: 2,
      tags: ["tool", "style"],
      card: `css/rule-compiler.fun`,
      intent: ["compile rules", "atomic rules", "规则编译"],
      from: { tailwind: "JIT compiler" },
      relations: { seeAlso: ["style.engine", "syntax.atomic-css"] },
      examples: [
        {
          code: `css/atomic-css-rules.txt -> css/rule-compiler.fun -> css/z-css.js`,
          runnable: false,
          note: "Build-time tooling.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    // Level 2: semantics and less common styles
    // -----------------------------------------------------------------------
    {
      id: "style.position",
      type: "style",
      name: "Position and offsets",
      summary:
        "`pos-absolute` sets position. `l0`, `t1`, `r2`, `b3` set left, top, right and bottom on the same numeric scale; add a unit suffix for exact values.",
      level: 2,
      tags: ["style"],
      card: `pos-absolute l0 t1`,
      intent: ["position", "absolute", "定位"],
      from: { tailwind: "absolute left-0 top-1" },
      relations: { partOf: ["syntax.atomic-css"] },
      examples: [
        {
          code: `<div z-data="{}" pos-absolute l0 t1></div>`,
          expectCss: [`position:absolute`, `left:0rem`, `top:0.25rem`],
        },
      ],
    },
    {
      id: "style.display",
      type: "style",
      name: "Display and cursor",
      summary:
        "`d-flex`, `d-block`, `cs-pointer` and other members of the `POS` family set display, cursor, visibility, white-space, user-select and pointer-events.",
      level: 2,
      tags: ["style"],
      card: `d-flex cs-pointer`,
      intent: ["display flex", "cursor", "显示", "光标"],
      from: { tailwind: "flex cursor-pointer" },
      relations: { partOf: ["syntax.atomic-css"] },
      examples: [
        {
          code: `<div z-data="{}" d-flex cs-pointer></div>`,
          expectCss: [`display:flex`, `cursor:pointer`],
        },
      ],
    },
    {
      id: "style.overflow",
      type: "style",
      name: "Overflow",
      summary: "`o-scroll` sets overflow. `ox-hidden` and `oy-visible` set a single axis.",
      level: 2,
      tags: ["style"],
      card: `o-scroll ox-hidden`,
      intent: ["overflow", "scroll", "滚动"],
      from: { tailwind: "overflow-scroll overflow-x-hidden" },
      relations: { partOf: ["syntax.atomic-css"] },
      examples: [
        {
          code: `<div z-data="{}" o-scroll ox-hidden></div>`,
          expectCss: [`overflow:scroll`, `overflow-x:hidden`],
        },
      ],
    },
    {
      id: "style.color",
      type: "style",
      name: "Color and background",
      summary:
        "`c#f00` sets color and `b#fff` sets background. A `--name` value is wrapped in `var()`. The atomic color rule accepts hex values and variables; use `:style` for other CSS color syntax.",
      level: 2,
      tags: ["style"],
      card: `c#f00 b#fff`,
      intent: ["color", "background", "颜色", "背景"],
      from: { tailwind: "text-red-500 bg-white" },
      relations: { partOf: ["syntax.atomic-css"], seeAlso: ["style.vars"] },
      examples: [
        {
          code: `<div z-data="{}" c#f00 b#fff></div>`,
          expectCss: [`color:#f00`, `background:#fff`],
        },
      ],
    },
    {
      id: "style.brad",
      type: "style",
      name: "Border radius",
      summary:
        "`brad2` sets border-radius on the same numeric scale. The runtime also accepts percentage and variable suffixes.",
      level: 2,
      tags: ["style"],
      card: `brad2`,
      intent: ["border radius", "rounded", "圆角"],
      from: { tailwind: "rounded" },
      relations: { partOf: ["syntax.atomic-css"] },
      examples: [
        {
          code: `<div z-data="{}" brad2></div>`,
          expectCss: [`border-radius:0.5rem`],
        },
      ],
    },
    {
      id: "semantic.reactivity",
      type: "semantic",
      name: "Reactivity",
      summary:
        "The scope data is wrapped in a Proxy. Assigning to an existing property schedules a re-render. Arrays support `push`, `splice` and direct index writes.",
      level: 1,
      tags: ["semantic", "reactivity"],
      card: `$data.a = 5`,
      intent: ["reactive", "update", "响应式", "更新"],
      from: { vue: "ref / reactive" },
      relations: { requires: ["api.proxy"], seeAlso: ["semantic.key-diff"] },
      examples: [
        {
          code: `<div z-data="{a:1}"><b :text=a></b></div>`,
          setup: `document.body.querySelector('[z-data]').$data.a=5;`,
          expect: "5",
        },
        {
          code: `<div z-data="{items:[1,2]}"><template for='v in items'><b :text=v></b></template></div>`,
          setup: `document.body.querySelector('[z-data]').$data.items.push(3);`,
          expect: "123",
        },
      ],
    },
    {
      id: "semantic.key-diff",
      type: "semantic",
      name: "Keyed diff",
      summary:
        "A keyed loop reuses row nodes by key when the list order changes. The DOM text follows the new data order while node identity is preserved.",
      level: 2,
      tags: ["semantic", "performance"],
      card: `key=v.id`,
      intent: ["reorder", "diff", "列表排序"],
      from: { vue: "keyed v-for" },
      relations: { partOf: ["template.for-key"], seeAlso: ["semantic.reactivity"] },
      examples: [
        {
          code: `<div z-data="{items:[{id:1,n:'a'},{id:2,n:'b'}]}"><template for='v in items' key=v.id><b :text=v.n></b></template></div>`,
          setup: `document.body.querySelector('[z-data]').$data.items.reverse();`,
          expect: "ba",
        },
      ],
    },
    {
      id: "semantic.expression-scope",
      type: "semantic",
      name: "Expression scope",
      summary:
        "Expressions see the scope data, loop variables, event locals such as `event`, and the helpers `$el` and `$emit`. Names resolve through nested scopes.",
      level: 2,
      tags: ["semantic"],
      card: `prefix + v`,
      intent: ["scope lookup", "loop variable", "作用域查找"],
      from: { vue: "render scope" },
      relations: { seeAlso: ["template.for-nested", "syntax.event"] },
      examples: [
        {
          code: `<div z-data="{prefix:'p',items:[1,2]}"><template for='v in items'><b :text=prefix+v></b></template></div>`,
          expect: "p1p2",
        },
      ],
    },
    {
      id: "error.expression-warning",
      type: "error",
      name: "Expression warning",
      summary:
        "A failing expression is caught and reported as `E z-data: ... [expr]`, with the element as the second console argument. The rest of the page keeps rendering.",
      level: 2,
      tags: ["error"],
      card: `E z-data: ReferenceError ...`,
      intent: ["debug", "warning", "报错", "调试"],
      from: { vue: "render warning" },
      relations: { seeAlso: ["pit.expression-not-string", "pit.custom-directive-global"] },
      examples: [
        {
          code: `<div z-data="{}"><b :text=missing></b></div>`,
          expectError: true,
          kind: "bad",
        },
      ],
    },

    // -----------------------------------------------------------------------
    // Pitfalls
    // -----------------------------------------------------------------------
    {
      id: "pit.expression-not-string",
      type: "pitfall",
      name: "Binding values are expressions",
      summary:
        "`:text=name` reads the data property `name`. To display a literal, quote it: `:text=\"'Ada'\"`. Writing `:text=Ada` looks for a variable named Ada.",
      level: 1,
      tags: ["pitfall", "syntax"],
      card: `:text=Ada`,
      intent: ["string literal", "quote", "字符串", "字面量"],
      from: { vue: "v-text=\"'Ada'\"" },
      relations: { conflictsWith: ["syntax.expression"], fixedBy: ["binding.text"] },
      examples: [
        {
          code: `<div z-data="{}"><b :text=Ada></b></div>`,
          expectError: true,
          kind: "bad",
        },
      ],
    },
    {
      id: "pit.attr-vs-property",
      type: "pitfall",
      name: "Property is not always attribute",
      summary:
        "`:name=expr` writes the DOM property named exactly as written. Reflect only where the element interface defines that IDL name: `title`/`id`/`lang`/`dir`/`hidden` everywhere, `href` on `<a>`, `src`/`alt` on `<img>`, `disabled`/`required` on form controls. Lowercase `tabindex`/`contenteditable`/`accesskey`/`readonly` are expandos: write `:tab-index.camel` or `.attr`. State names (`value`, `checked`, `selected`) never reflect. Add `.attr` when the attribute itself must exist.",
      level: 1,
      tags: ["pitfall", "binding"],
      card: `:title=t (attr) vs :value=v (no attr)`,
      intent: ["attribute missing", "visible attribute", "value attribute", "属性不生效"],
      from: { vue: "v-bind vs .prop" },
      relations: {
        conflictsWith: ["binding.attr", "binding.reflected-props"],
        fixedBy: ["binding.attr"],
      },
      examples: [
        {
          code: `<div z-data="{t:'hi',v:'x'}"><b :title=t></b><input :value=v></div>`,
          setup: `const b=document.body.querySelector('b'), i=document.body.querySelector('input'); console.log(b.hasAttribute('title'), i.hasAttribute('value'));`,
          expectLog: "true false",
          kind: "bad",
        },
      ],
    },
    {
      id: "pit.class-array-object",
      type: "pitfall",
      name: "Class arrays do not merge objects",
      summary:
        "An array passed to `:class` is treated as a list of class names, not merged. A nested object becomes `[object Object]`; use an object of conditions instead. In Chromium the invalid token throws `InvalidCharacterError` and aborts the render, so the failure is louder than this shim shows.",
      level: 1,
      tags: ["pitfall", "class"],
      card: `:class="['a',{b:true}]"`,
      intent: ["class object", "array class", "类名数组"],
      from: { vue: ":class arrays" },
      relations: { conflictsWith: ["binding.class"], fixedBy: ["binding.class"] },
      examples: [
        {
          code: `<div z-data="{}" :class="['a',{b:true},'c']"></div>`,
          expectError: true,
          kind: "bad",
          note: "Chromium and the shim both throw InvalidCharacterError for the `[object Object]` token.",
        },
      ],
    },
    {
      id: "pit.key-not-literal",
      type: "pitfall",
      name: "key is an expression",
      summary:
        "`key=id` evaluates the variable `id`; it does not read a property named `id`. Write `key=v.id` or `` key=`id` ``.",
      level: 1,
      tags: ["pitfall", "template"],
      card: `key=id`,
      intent: ["key expression", "list key", "key不生效"],
      from: { vue: ":key" },
      relations: { conflictsWith: ["template.for-key"], fixedBy: ["template.for-key"] },
      examples: [
        {
          code: `<div z-data="{items:[{id:1,n:'a'}]}"><template for='v in items' key=id><b :text=v.n></b></template></div>`,
          expectError: true,
          kind: "bad",
        },
      ],
    },
    {
      id: "pit.key-nil",
      type: "pitfall",
      name: "A nil key skips the row",
      summary:
        "If the key expression is `undefined`, z-data skips that item. Ensure every row has a key, or fall back to the index with `key=i`.",
      level: 1,
      tags: ["pitfall", "template"],
      card: `key=v.id`,
      intent: ["missing key", "undefined key", "key为空"],
      from: { react: "key={undefined}" },
      relations: { conflictsWith: ["template.for-key"], fixedBy: ["template.for-key"] },
      examples: [
        {
          code: `<div z-data="{items:[{id:1,n:'a'},{n:'b'}]}"><template for='v in items' key=v.id><b :text=v.n></b></template></div>`,
          expect: "a",
          kind: "bad",
        },
      ],
    },
    {
      id: "pit.this-is-element",
      type: "pitfall",
      name: "this is the element",
      summary:
        "In an event expression `this` is the DOM element, not the data object. Use a data property name directly, or `$el.$data` for the root data.",
      level: 1,
      tags: ["pitfall", "event"],
      card: `@click="this.n=5"`,
      intent: ["this", "data access", "this指向"],
      from: { vue: "this is the component" },
      relations: { conflictsWith: ["api.el-data"], fixedBy: ["api.el-data"] },
      examples: [
        {
          code: `<div z-data="{n:1}" @click="this.n=5"><b :text=n></b></div>`,
          setup: `document.body.querySelector('div').dispatchEvent(new Event('click',{bubbles:true}));`,
          expect: "1",
          kind: "bad",
        },
      ],
    },
    {
      id: "pit.z-none-scope",
      type: "pitfall",
      name: "z-none is a hard boundary",
      summary:
        "Bindings inside a `z-none` subtree are not compiled, even if an outer scope exists. Use it only for foreign markup or template definitions.",
      level: 1,
      tags: ["pitfall", "boundary"],
      card: `<span z-none :text="'x'">`,
      intent: ["z-none", "not rendered", "忽略范围"],
      from: { vue: "v-pre" },
      relations: { conflictsWith: ["syntax.z-none"], fixedBy: ["syntax.z-none"] },
      examples: [
        {
          code: `<div z-data="{n:1}"><span z-none :text="'x'">raw</span></div>`,
          expect: "raw",
          kind: "bad",
        },
      ],
    },
    {
      id: "pit.template-root",
      type: "pitfall",
      name: "for and if belong on template",
      summary:
        "`for=...` and `if=...` are only read from `<template>` elements. A plain `<div for=...>` is treated as an ordinary element and the attribute is ignored.",
      level: 1,
      tags: ["pitfall", "template"],
      card: `<div for='x in xs'>`,
      intent: ["for on div", "if on div", "模板标签"],
      from: { vue: "<template v-for>" },
      relations: { conflictsWith: ["syntax.template-for"], fixedBy: ["syntax.template-for"] },
      examples: [
        {
          code: `<div z-data="{xs:[1,2]}" for='x in xs'><b :text=x></b></div>`,
          expect: "",
          allowWarnings: true,
          kind: "bad",
        },
      ],
    },
    {
      id: "pit.dynamic-props-attr",
      type: "pitfall",
      name: ":* sets properties",
      summary:
        "`:*={...}` sets properties. Reflected names such as `title` also land as attributes, but state names such as `value` do not. Use `:*.attr={...}` when every value must appear as an HTML attribute.",
      level: 1,
      tags: ["pitfall", "binding"],
      card: `:*={value:'a'}`,
      intent: ["dynamic attr", "dynamic props", "动态属性"],
      from: { vue: "v-bind object" },
      relations: { conflictsWith: ["binding.dynamic-props"], fixedBy: ["binding.dynamic-props"] },
      examples: [
        {
          code: `<div z-data="{}"><input :*="{value:'a'}"></div>`,
          setup: `console.log(document.body.querySelector('input').hasAttribute('value'));`,
          expectLog: "false",
          kind: "bad",
        },
      ],
    },
    {
      id: "pit.data-root-required",
      type: "pitfall",
      name: "Bindings need a scope",
      summary:
        "A binding outside any `z-data` root is ignored. Add a scope root or call `ZData.start()` after inserting new markup.",
      level: 1,
      tags: ["pitfall", "scope"],
      card: `<b :text="'x'"></b>`,
      intent: ["no scope", "binding ignored", "没有作用域"],
      from: { vue: "missing app mount" },
      relations: { conflictsWith: ["syntax.scope"], fixedBy: ["syntax.scope"] },
      examples: [
        {
          code: `<div><b :text="'x'"></b></div>`,
          expect: "",
          kind: "bad",
        },
      ],
    },
    {
      id: "pit.custom-directive-global",
      type: "pitfall",
      name: "Custom directives need globals",
      summary:
        "`z-d-name` calls a function named `name` in the global scope. Define it before `ZData.start()` or the binding logs a warning and does nothing.",
      level: 1,
      tags: ["pitfall", "directive"],
      card: `z-d-validate=...`,
      intent: ["custom directive missing", "global function", "自定义指令报错"],
      from: { vue: "app.directive" },
      relations: { conflictsWith: ["binding.custom-directive"], fixedBy: ["binding.custom-directive"] },
      examples: [
        {
          code: `<div z-data="{}" z-d-does-not-exist="1"></div>`,
          expectError: true,
          kind: "bad",
        },
      ],
    },
  ],
};
