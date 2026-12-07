// Copyright (c) 2021-2026 Zhang Weidong <zwd@funlang.org>
// SPDX-License-Identifier: MIT
//
// dom.mjs: a tiny, dependency-free DOM used to execute z-data examples.
//
// It implements only the surface z-data and z-css touch: an HTML parser,
// element/text/fragment nodes, attributes, classList, style, events,
// querySelector(All), closest, innerHTML/textContent and MutationObserver.
// It is deliberately small. It is evidence machinery, not a browser.

const VOID = new Set(
  "area base br col embed hr img input link meta param source track wbr".split(" ")
);

const RAW = new Set(["script", "style", "textarea", "title"]);

const ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
};

// IDL attributes that the browser reflects to a content attribute. Reflection
// belongs to the element interface, not to every tag: `title` and `hidden` are
// on HTMLElement, `href` on HTMLAnchorElement, `disabled` on form controls.
// `<b :disabled=x>` therefore creates an expando, while `<button :disabled=x>`
// writes the attribute. State properties such as `value`, `checked` and
// `selected` are deliberately absent: they never reflect, which is why `.attr`
// exists. See ontology/data/z-data.ontology.mjs: binding.reflected-props.
const REFLECTED_STRINGS = [
  "title", "lang", "dir", "accessKey", "contentEditable", "spellcheck",
  "tabIndex", "draggable",
];

const REFLECTED_BOOLEANS = ["hidden"];

const FORM_ATTRS = {
  input: ["disabled", "required", "readOnly", "multiple", "autofocus"],
  button: ["disabled", "autofocus"],
  select: ["disabled", "required", "multiple", "autofocus"],
  textarea: ["disabled", "required", "readOnly", "autofocus"],
  fieldset: ["disabled"],
  optgroup: ["disabled"],
  option: ["disabled"],
};

const TAG_STRINGS = {
  a: ["href", "target", "rel", "hreflang", "download", "type"],
  area: ["href", "target", "rel", "alt", "download"],
  link: ["href", "rel", "type", "media", "sizes", "as"],
  img: ["src", "alt", "srcset", "sizes", "width", "height", "loading"],
  source: ["src", "srcset", "sizes", "type", "media"],
  script: ["src", "type", "crossOrigin"],
  iframe: ["src", "name", "width", "height"],
  form: ["action", "method", "target", "name", "autocomplete", "enctype"],
  input: ["name", "placeholder", "min", "max", "step", "pattern", "accept"],
  button: ["name"],
  select: ["name"],
  option: ["value", "label"],
  textarea: ["name", "placeholder", "wrap"],
  audio: ["src", "preload"],
  video: ["src", "poster", "preload", "width", "height"],
  blockquote: ["cite"],
  q: ["cite"],
  del: ["cite", "dateTime"],
  ins: ["cite", "dateTime"],
  time: ["dateTime"],
};

const TAG_BOOLEANS = {
  details: ["open"],
  dialog: ["open"],
  script: ["async", "defer"],
  audio: ["controls", "loop", "autoplay"],
  video: ["controls", "loop", "autoplay"],
};

function reflect(el, name, boolean) {
  Object.defineProperty(el, name, {
    configurable: true,
    enumerable: true,
    get() {
      return boolean ? this.hasAttribute(name) : this.getAttribute(name) || "";
    },
    set(value) {
      if (boolean) {
        if (value) this.setAttribute(name, "");
        else this.removeAttribute(name);
      } else if (value == null) {
        this.removeAttribute(name);
      } else {
        this.setAttribute(name, value);
      }
    },
  });
}

const decode = (s) =>
  s.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, e) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e] == null ? m : ENTITIES[e];
  });

const escapeText = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escapeAttr = (s) =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

class Node {
  constructor(doc) {
    this.ownerDocument = doc;
    this.parentNode = null;
    this.childNodes = [];
  }
  get parentElement() {
    return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null;
  }
  get firstChild() {
    return this.childNodes[0] || null;
  }
  get lastChild() {
    return this.childNodes[this.childNodes.length - 1] || null;
  }
  get children() {
    return this.childNodes.filter((n) => n.nodeType === 1);
  }
  get firstElementChild() {
    return this.children[0] || null;
  }
  get lastElementChild() {
    const c = this.children;
    return c[c.length - 1] || null;
  }
  get nextSibling() {
    if (!this.parentNode) return null;
    const c = this.parentNode.childNodes;
    return c[c.indexOf(this) + 1] || null;
  }
  get previousSibling() {
    if (!this.parentNode) return null;
    const c = this.parentNode.childNodes;
    return c[c.indexOf(this) - 1] || null;
  }
  get nextElementSibling() {
    let n = this.nextSibling;
    while (n && n.nodeType !== 1) n = n.nextSibling;
    return n;
  }
  get previousElementSibling() {
    let n = this.previousSibling;
    while (n && n.nodeType !== 1) n = n.previousSibling;
    return n;
  }
  appendChild(node) {
    return this.insertBefore(node, null);
  }
  insertBefore(node, ref) {
    if (!node) return node;
    if (node.nodeType === 11) {
      for (const child of [...node.childNodes]) this.insertBefore(child, ref);
      return node;
    }
    if (node.parentNode) node.parentNode.removeChild(node);
    let index = ref ? this.childNodes.indexOf(ref) : -1;
    if (index < 0) index = this.childNodes.length;
    this.childNodes.splice(index, 0, node);
    node.parentNode = this;
    return node;
  }
  removeChild(node) {
    const i = this.childNodes.indexOf(node);
    if (i >= 0) {
      this.childNodes.splice(i, 1);
      node.parentNode = null;
    }
    return node;
  }
  replaceChildren(...nodes) {
    for (const c of [...this.childNodes]) this.removeChild(c);
    for (const n of nodes) this.appendChild(n);
  }
  remove() {
    if (this.parentNode) this.parentNode.removeChild(this);
  }
  contains(node) {
    for (let n = node; n; n = n.parentNode) if (n === this) return true;
    return false;
  }
  get textContent() {
    return this.childNodes.map((n) => n.textContent).join("");
  }
  set textContent(value) {
    this.replaceChildren();
    if (value !== "" && value != null) this.appendChild(new Text(this.ownerDocument, String(value)));
  }
  cloneNode(deep = false) {
    const copy = this.cloneSelf();
    if (deep) for (const child of this.childNodes) copy.appendChild(child.cloneNode(true));
    return copy;
  }
  cloneSelf() {
    return new Node(this.ownerDocument);
  }
  querySelectorAll(selector) {
    return queryAll(this, selector);
  }
  querySelector(selector) {
    return queryAll(this, selector)[0] || null;
  }
  addEventListener() {}
  removeEventListener() {}
  dispatchEvent() {
    return true;
  }
}

class Text extends Node {
  constructor(doc, value) {
    super(doc);
    this.nodeType = 3;
    this.nodeValue = value;
  }
  get nodeName() {
    return "#text";
  }
  get textContent() {
    return this.nodeValue;
  }
  set textContent(value) {
    this.nodeValue = String(value);
  }
  cloneSelf() {
    return new Text(this.ownerDocument, this.nodeValue);
  }
  get outerHTML() {
    return escapeText(this.nodeValue);
  }
}

class Comment extends Node {
  constructor(doc, value) {
    super(doc);
    this.nodeType = 8;
    this.nodeValue = value;
  }
  get nodeName() {
    return "#comment";
  }
  get textContent() {
    return "";
  }
  cloneSelf() {
    return new Comment(this.ownerDocument, this.nodeValue);
  }
  get outerHTML() {
    return `<!--${this.nodeValue}-->`;
  }
}

class DocumentFragment extends Node {
  constructor(doc) {
    super(doc);
    this.nodeType = 11;
  }
  get nodeName() {
    return "#document-fragment";
  }
  cloneSelf() {
    return new DocumentFragment(this.ownerDocument);
  }
  get innerHTML() {
    return this.childNodes.map((n) => n.outerHTML || "").join("");
  }
}

class ClassList {
  constructor(el) {
    this.el = el;
  }
  _assert(name) {
    name = String(name);
    if (name === "" || /[\t\n\f\r ]/.test(name)) {
      const err = new Error(`InvalidCharacterError: ${JSON.stringify(name)} is not a valid token`);
      err.name = "InvalidCharacterError";
      throw err;
    }
  }
  _set() {
    const v = this.el.getAttribute("class") || "";
    return new Set(v.split(/\s+/).filter(Boolean));
  }
  _write(set) {
    this.el.setAttribute("class", [...set].join(" "));
  }
  add(...names) {
    const set = this._set();
    for (const n of names) this._assert(n);
    for (const n of names) set.add(String(n));
    this._write(set);
  }
  remove(...names) {
    const set = this._set();
    for (const n of names) this._assert(n);
    for (const n of names) set.delete(String(n));
    this._write(set);
  }
  contains(name) {
    return this._set().has(String(name));
  }
  toggle(name, force) {
    const has = this.contains(name);
    const next = force == null ? !has : !!force;
    if (next) this.add(name);
    else this.remove(name);
    return next;
  }
  get value() {
    return [...this._set()].join(" ");
  }
}

class Style {
  constructor(el) {
    this.el = el;
    this.props = new Map();
    return new Proxy(this, {
      get(target, key) {
        if (key in target) return typeof target[key] === "function" ? target[key].bind(target) : target[key];
        return target.props.get(target._key(key)) || "";
      },
      set(target, key, value) {
        if (key === "cssText") return target._setCssText(value);
        target.props.set(target._key(key), value == null ? "" : String(value));
        target._sync();
        return true;
      },
    });
  }
  // CSSStyleDeclaration exposes both `fontSize` and `font-size`; store one
  // canonical hyphenated key so reads and writes agree in either spelling.
  _key(name) {
    name = String(name);
    return name.startsWith("--") ? name : name.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
  }
  setProperty(name, value) {
    this.props.set(this._key(name), value == null ? "" : String(value));
    this._sync();
  }
  removeProperty(name) {
    this.props.delete(this._key(name));
    this._sync();
  }
  _setCssText(value) {
    this.props.clear();
    for (const part of String(value).split(";")) {
      const i = part.indexOf(":");
      if (i > 0) this.props.set(part.slice(0, i).trim(), part.slice(i + 1).trim());
    }
    this._sync();
    return true;
  }
  _sync() {
    if (this.el && !this.el._syncingStyle) {
      this.el._syncingStyle = true;
      this.el.setAttribute("style", this.cssText);
      this.el._syncingStyle = false;
    }
  }
  getPropertyValue(name) {
    return this.props.get(this._key(name)) || "";
  }
  get cssText() {
    return [...this.props]
      .filter(([, v]) => v !== "")
      .map(([k, v]) => `${k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())}:${v}`)
      .join(";");
  }
  set cssText(value) {
    this._setCssText(value);
  }
}

class Element extends Node {
  constructor(doc, tagName, attrs = []) {
    super(doc);
    this.nodeType = 1;
    this.tagName = tagName.toUpperCase();
    this.localName = tagName.toLowerCase();
    this.attrList = [];
    this.attrMap = new Map();
    for (const [name, value] of attrs) this.setAttribute(name, value);
    for (const name of REFLECTED_STRINGS) reflect(this, name, false);
    for (const name of REFLECTED_BOOLEANS) reflect(this, name, true);
    for (const name of TAG_STRINGS[this.localName] || []) reflect(this, name, false);
    for (const name of TAG_BOOLEANS[this.localName] || []) reflect(this, name, true);
    for (const name of FORM_ATTRS[this.localName] || []) {
      reflect(this, name, true);
    }
    this._events = new Map();
    this.classList = new ClassList(this);
    this.style = new Style(this);
    if (this.hasAttribute("style")) this.style.cssText = this.getAttribute("style");
  }
  get nodeName() {
    return this.tagName;
  }
  get id() {
    return this.getAttribute("id") || "";
  }
  get type() {
    if (this.localName === "input") return this.getAttribute("type") || "text";
    return this._type || "";
  }
  set type(value) {
    if (this.localName === "input") this.setAttribute("type", value);
    else this._type = value;
  }
  set id(v) {
    this.setAttribute("id", v);
  }
  get className() {
    return this.getAttribute("class") || "";
  }
  set className(v) {
    this.setAttribute("class", v);
  }
  get style() {
    return this._style;
  }
  set style(value) {
    if (value && typeof value === "object" && typeof value.setProperty === "function") this._style = value;
    else {
      if (!this._style) this._style = new Style(this);
      this._style.cssText = value == null ? "" : String(value);
    }
  }
  getAttributeNames() {
    return this.attrList.map(([name]) => name);
  }
  getAttribute(name) {
    const v = this.attrMap.get(String(name).toLowerCase());
    return v === undefined ? null : v;
  }
  hasAttribute(name) {
    return this.attrMap.has(String(name).toLowerCase());
  }
  setAttribute(name, value) {
    name = String(name).toLowerCase();
    value = value == null ? "" : String(value);
    if (!this.attrMap.has(name)) this.attrList.push([name, value]);
    else this.attrList = this.attrList.map(([n, v]) => (n === name ? [n, value] : [n, v]));
    this.attrMap.set(name, value);
  }
  removeAttribute(name) {
    name = String(name).toLowerCase();
    if (this.attrMap.delete(name)) this.attrList = this.attrList.filter(([n]) => n !== name);
  }
  get innerHTML() {
    return this.childNodes.map((n) => n.outerHTML || "").join("");
  }
  set innerHTML(html) {
    const frag = parseHTML(this.ownerDocument, String(html));
    this.replaceChildren(...frag.childNodes);
  }
  get outerHTML() {
    if (this.tagName === "TEMPLATE") {
      return `<template${this._attrString()}>${this.content.innerHTML}</template>`;
    }
    const open = `<${this.localName}${this._attrString()}>`;
    if (VOID.has(this.localName)) return open;
    return open + this.innerHTML + `</${this.localName}>`;
  }
  _attrString() {
    return this.attrList.map(([k, v]) => ` ${k}="${escapeAttr(v)}"`).join("");
  }
  cloneSelf() {
    const copy = new Element(this.ownerDocument, this.localName, this.attrList);
    if (this.tagName === "TEMPLATE") {
      copy.content = this.content.cloneNode(true);
    }
    return copy;
  }
  closest(selector) {
    let el = this;
    while (el && el.nodeType === 1) {
      if (matches(el, selector)) return el;
      el = el.parentNode;
    }
    return null;
  }
  matches(selector) {
    return matches(this, selector);
  }
  addEventListener(name, fn) {
    const list = this._events.get(name) || [];
    list.push(fn);
    this._events.set(name, list);
  }
  removeEventListener(name, fn) {
    const list = this._events.get(name) || [];
    this._events.set(
      name,
      list.filter((f) => f !== fn)
    );
  }
  dispatchEvent(event) {
    event.target = event.target || this;
    let node = this;
    while (node) {
      const list = node._events && node._events.get(event.type);
      if (list) {
        event.currentTarget = node;
        for (const fn of [...list]) {
          fn.call(node, event);
          if (event._stop) break;
        }
      }
      if (event._stop || !event.bubbles) break;
      node = node.parentNode;
    }
    return !event.defaultPrevented;
  }
}

class Document extends Node {
  constructor() {
    super(null);
    this.ownerDocument = this;
    this.nodeType = 9;
    this.nodeName = "#document";
    this._events = new Map();
    this.documentElement = new Element(this, "html");
    this.head = new Element(this, "head");
    this.body = new Element(this, "body");
    this.documentElement.appendChild(this.head);
    this.documentElement.appendChild(this.body);
    this.appendChild(this.documentElement);
  }
  createElement(tag) {
    return new Element(this, tag);
  }
  createDocumentFragment() {
    return new DocumentFragment(this);
  }
  createTextNode(text) {
    return new Text(this, String(text));
  }
  addEventListener(name, fn) {
    const list = this._events.get(name) || [];
    list.push(fn);
    this._events.set(name, list);
  }
  removeEventListener(name, fn) {
    const list = this._events.get(name) || [];
    this._events.set(
      name,
      list.filter((f) => f !== fn)
    );
  }
  dispatchEvent(event) {
    const list = this._events.get(event.type);
    if (list) {
      event.target = event.target || this;
      event.currentTarget = this;
      for (const fn of [...list]) fn.call(this, event);
    }
    return !event.defaultPrevented;
  }
}

// --- selectors -------------------------------------------------------------

function parseSelector(selector) {
  return String(selector)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const m = /^([a-zA-Z][\w-]*)?((?:[#.][\w-]+)*)((?:\[[^\]]+\])*)$/.exec(s);
      if (!m) return { bad: true };
      const classes = [];
      const ids = [];
      for (const part of m[2].match(/[#.][\w-]+/g) || []) {
        if (part[0] === "#") ids.push(part.slice(1));
        else classes.push(part.slice(1));
      }
      const attrs = [];
      for (const part of m[3].match(/\[[^\]]+\]/g) || []) {
        const am = /^\[\s*([\w:-]+)\s*(?:([~|^$*]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\]]+)))?\s*\]$/.exec(part);
        if (am) attrs.push({ name: am[1].toLowerCase(), op: am[2] || "", value: am[3] ?? am[4] ?? am[5] ?? "" });
      }
      return { tag: m[1] ? m[1].toUpperCase() : null, ids, classes, attrs };
    });
}

function matches(el, selector) {
  if (!el || el.nodeType !== 1) return false;
  const parts = parseSelector(selector);
  return parts.some((p) => {
    if (p.bad) return false;
    if (p.tag && el.tagName !== p.tag) return false;
    if (p.ids.some((id) => el.getAttribute("id") !== id)) return false;
    if (p.classes.some((c) => !el.classList.contains(c))) return false;
    for (const a of p.attrs) {
      if (!el.hasAttribute(a.name)) return false;
      if (!a.op) continue;
      const v = el.getAttribute(a.name);
      if (a.op === "=" && v !== a.value) return false;
      if (a.op === "~=" && !v.split(/\s+/).includes(a.value)) return false;
      if (a.op === "^=" && !v.startsWith(a.value)) return false;
      if (a.op === "$=" && !v.endsWith(a.value)) return false;
      if (a.op === "*=" && !v.includes(a.value)) return false;
    }
    return true;
  });
}

function queryAll(root, selector) {
  const out = [];
  const walk = (node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 1) {
        if (matches(child, selector)) out.push(child);
        walk(child);
      }
    }
  };
  walk(root);
  return out;
}

// --- parser ----------------------------------------------------------------

const VOID_HTML = VOID;

function parseHTML(doc, html) {
  const frag = new DocumentFragment(doc);
  const stack = [frag];
  let i = 0;
  const s = String(html);
  const top = () => stack[stack.length - 1];
  const pushText = (text) => {
    if (!text) return;
    const parent = top();
    if (parent.nodeType === 1 && parent.tagName === "TEMPLATE" && parent._tplContent) {
      const t = new Text(doc, decode(text));
      parent._tplContent.appendChild(t);
      return;
    }
    const last = parent.lastChild;
    if (last && last.nodeType === 3) last.nodeValue += decode(text);
    else parent.appendChild(new Text(doc, decode(text)));
  };
  const appendNode = (node) => {
    const parent = top();
    if (parent.nodeType === 1 && parent.tagName === "TEMPLATE" && parent._tplContent) {
      parent._tplContent.appendChild(node);
    } else {
      parent.appendChild(node);
    }
  };

  while (i < s.length) {
    const lt = s.indexOf("<", i);
    if (lt < 0) {
      pushText(s.slice(i));
      break;
    }
    if (lt > i) pushText(s.slice(i, lt));
    if (s.startsWith("<!--", lt)) {
      const end = s.indexOf("-->", lt + 4);
      const value = s.slice(lt + 4, end < 0 ? s.length : end);
      appendNode(new Comment(doc, value));
      i = end < 0 ? s.length : end + 3;
      continue;
    }
    if (s.startsWith("<!", lt) || s.startsWith("<?", lt)) {
      const end = s.indexOf(">", lt + 2);
      i = end < 0 ? s.length : end + 1;
      continue;
    }
    if (s[lt + 1] === "/") {
      const end = s.indexOf(">", lt + 2);
      const name = s.slice(lt + 2, end < 0 ? s.length : end).trim().toLowerCase();
      i = end < 0 ? s.length : end + 1;
      for (let k = stack.length - 1; k > 0; k--) {
        const node = stack[k];
        if (node.nodeType === 1 && node.localName === name) {
          stack.length = k;
          break;
        }
      }
      continue;
    }
    // start tag: scan to '>' outside quotes
    let j = lt + 1;
    let quote = null;
    while (j < s.length) {
      const c = s[j];
      if (quote) {
        if (c === quote) quote = null;
      } else if (c === '"' || c === "'") quote = c;
      else if (c === ">") break;
      j++;
    }
    const raw = s.slice(lt + 1, j);
    i = j + 1;
    const selfClosing = /\/\s*$/.test(raw);
    const tagRaw = raw.replace(/\/\s*$/, "").trim();
    const nameMatch = /^([^\s/>]+)/.exec(tagRaw);
    if (!nameMatch) continue;
    const localName = nameMatch[1].toLowerCase();
    const attrText = tagRaw.slice(nameMatch[0].length);
    const attrs = parseAttrs(attrText);
    const el = new Element(doc, localName, attrs);
    if (localName === "template") {
      el._tplContent = new DocumentFragment(doc);
      el.content = el._tplContent;
    }
    appendNode(el);
    if (localName === "template") {
      stack.push(el);
      // children get routed to _tplContent by pushText/appendNode
    } else if (!selfClosing && !VOID_HTML.has(localName)) {
      stack.push(el);
      if (RAW.has(localName)) {
        const close = s.toLowerCase().indexOf(`</${localName}`, i);
        const text = s.slice(i, close < 0 ? s.length : close);
        if (text) el.appendChild(new Text(doc, text));
        i = close < 0 ? s.length : close;
        if (i < s.length) {
          const end = s.indexOf(">", i);
          i = end < 0 ? s.length : end + 1;
        }
        stack.pop();
      }
    }
  }
  return frag;
}

function parseAttrs(text) {
  const attrs = [];
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let m;
  while ((m = re.exec(text))) {
    attrs.push([m[1].toLowerCase(), decode(m[2] ?? m[3] ?? m[4] ?? "")]);
  }
  return attrs;
}

// --- document and browser stubs -------------------------------------------

class Event {
  constructor(type, init = {}) {
    this.type = type;
    this.bubbles = !!init.bubbles;
    this.cancelable = !!init.cancelable;
    this.defaultPrevented = false;
    this.target = null;
    Object.assign(this, init);
  }
  preventDefault() {
    this.defaultPrevented = true;
  }
  stopPropagation() {
    this._stop = true;
  }
}

class CustomEvent extends Event {
  constructor(type, init = {}) {
    super(type, init);
    this.detail = init.detail;
  }
}

class MutationObserver {
  constructor(cb) {
    this.cb = cb;
  }
  observe() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

class FakeTimers {
  constructor() {
    this.next = 1;
    this.timers = new Map();
  }
  setTimeout(fn, ms = 0) {
    const id = this.next++;
    this.timers.set(id, { fn, at: Number(ms) || 0 });
    return id;
  }
  clearTimeout(id) {
    this.timers.delete(id);
  }
  flush(limit = 1000) {
    let n = 0;
    while (this.timers.size && n++ < limit) {
      const [id, timer] = this.timers.entries().next().value;
      this.timers.delete(id);
      timer.fn();
    }
    return n;
  }
}

function createDocument() {
  return new Document();
}

export {
  Node,
  Text,
  Comment,
  Element,
  Document,
  DocumentFragment,
  Event,
  CustomEvent,
  MutationObserver,
  FakeTimers,
  createDocument,
  parseHTML,
  matches,
  queryAll,
  decode,
  escapeText,
};
