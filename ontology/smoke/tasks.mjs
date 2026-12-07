// Copyright (c) 2021-2026 Zhang Weidong <zwd@funlang.org>
// SPDX-License-Identifier: MIT
//
// A small task-level smoke suite for z-data. Each task is a prompt, a reference
// solution, and one or more checks. The checks run against the real sources.
// A model can be asked to produce `html`; the reference here is the baseline.

export default [
  {
    name: "counter",
    prompt: "A button with a count that increments on click and displays the count.",
    html: `<button z-data="{n:0}" @click="n++"><b :text=n></b></button>`,
    setup: `const b=document.body.querySelector('button'); b.dispatchEvent(new Event('click',{bubbles:true})); b.dispatchEvent(new Event('click',{bubbles:true}));`,
    expect: "2",
  },
  {
    name: "list",
    prompt: "Render the items a, b, c as separate inline elements.",
    html: `<div z-data="{items:['a','b','c']}"><template for='v in items'><i :text=v></i></template></div>`,
    expect: "abc",
  },
  {
    name: "conditional",
    prompt: "Show many when n is greater than 1, otherwise show one.",
    html: `<div z-data="{n:2}"><template if="n>1"><b>many</b></template><template else><b>one</b></template></div>`,
    expect: "many",
  },
  {
    name: "two-way",
    prompt: "A text input bound to v and a label that mirrors v.",
    html: `<div z-data="{v:'a'}"><input ::value=v><b :text=v></b></div>`,
    setup: `const i=document.body.querySelector('input'); i.value='hello'; i.dispatchEvent(new Event('input',{bubbles:true}));`,
    expect: "hello",
  },
  {
    name: "keyed-reverse",
    prompt: "Render a keyed list of items and reverse it in place.",
    html: `<div z-data="{items:[{id:1,n:'a'},{id:2,n:'b'}]}"><template for='v in items' key=v.id><b :text=v.n></b></template></div>`,
    setup: `document.body.querySelector('[z-data]').$data.items.reverse();`,
    expect: "ba",
  },
  {
    name: "class-toggle",
    prompt: "Add the class active when on becomes true.",
    html: `<div z-data="{on:false}" .active=on></div>`,
    setup: `document.body.querySelector('[z-data]').$data.on=true;`,
    expectHtml: [`class="active"`],
  },
  {
    name: "atomic-css",
    prompt: "Use atomic CSS for padding, red text and a hover padding.",
    html: `<div z-data="{}" p1 c#f00 hover=p2></div>`,
    expectCss: [`padding:0.25rem`, `color:#f00`, `:hover`],
  },
];
