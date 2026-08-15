// Copyright (c) 2021-2026 Zhang Weidong <zwd@funlang.org>
// SPDX-License-Identifier: MIT
function qs2json(s, dot = ".", defValue = "", regex = false) {
    let fixK = (r, k) => typeof r == "object" && /^[->]$/.test(k) ? r.length - (k != '-' ? 1 : 0) : k;
    let ret = /^\s*[-0]\s/.test(s) ? [] : {};
    s.replace(/^[#? ]+| +$/, "")
        .split(/\s*[&;]\s*/)
        .forEach((kv) => {
            let [ks, v] = kv.split(/\s*[=:]\s*/, 2);
            if (!ks) return;
            v = kv.slice(ks.length).replace(/^\s*[=:]\s*/, '') || defValue;
            v = /^-?(\d*\.)?\d+$/.test(v) ? +v : v.replace(/^"([^"]+)"$|^'([^']+)'$/, (_,$1,$2) => $1||$2||'');
            regex && /^\/.+\/$/.test(v) && (v = {$regex: v.slice(1, -1)});
            ks = ks.replace(/"([^"]+)"|'([^']+)'/g, (_,$1,$2) => ($1||$2||'').replace(/ +/g, dot).replace(new RegExp(`[${dot}]`, 'g'), '"'));
            ks = ks.replace(/ +/g, dot).split(dot);
            let kk = ks.slice(-1)[0].replace(/"/g, dot);
            let r = ret;
            for (let i = 0; i < ks.length-1; i++) {
                let k = ks[i].replace(/"/g, dot);
                k = fixK(r, k);
                r = r[k] ? (typeof r[k] == "object" ? r[k] : (r[k] = { "": r[k] })) : (r[k] = /^[-0]$/.test(ks[i+1]) ? [] : {});
            }
            kk = fixK(r, kk);
            r[kk] = { true: true, false: false, undefined: "", "{}": {}, "[]": [] }[v];
            r[kk] !== undefined ? 0 : (r[kk] = v);
        });
    return ret;
}

function json2qs(obj, and = "&", eq = "=", dot = ".", cb) {
    const quote = (s, n) => dot == " " && typeof s == "string" && (n ? / / : / |^-?(\d*\.)?\d+$/).test(s) ? '"' + s + '"' : s;
    let fn = (a, p = "") =>
        (obj &&
            Object.keys(a)
                .map((o) =>
                    typeof a[o] == "object" && (!cb || !cb(o,a[o],1)) && (Object.keys(a[o]).length || cb)
                        ? fn(a[o], p + quote(o,1) + dot)
                        : (o ? p + quote(o,1).replace(/[A-Z]/g, A=>cb?'-'+A.toLowerCase():A) : p.slice(0, -1)) + eq + (cb && cb(o,a[o]) || (
                            a[o] === undefined ? ""
                              : Array.isArray(a[o]) ? "[]"
                                : typeof a[o] == "object" ? "{}"
                                  : quote(a[o])
                          ))
                )
                .join(and)) ||
        "";
    return fn(obj);
}

function css2json(s) {
    return qs2json(s, "-");
}

// json2css({transform:{skewX:'7deg',scale:2},filter:{blur:'1px',sepia:1},zIndex:1,border:{}})
function json2css(obj, level) {
    if (level) {
        let ret = "";
        for (let k in obj) {
            ret += k + "{";
            ret += json2css(obj[k], k[0] == "@");
            ret += "}";
        }
        return ret;
    } else return json2qs(obj, ";", ":", "-", (k,v,r) => /(^transform|\bfilter)$/.test(k) && v && Object.keys(v).length && (r || json2qs(v, ") ", "(") + ")"));
}

const ZDataStyle = {
    csss: {},
    cache: {},
    add(css) {
        function update(me) {
            let styles = json2css(me.csss, 1);
            if (styles != me.old) {
                me.old = styles;
                let el = document.querySelector("style#z-data-ss");
                if (!el) {
                    el = document.createElement("style");
                    el.id = "z-data-ss";
                    el.setAttribute("keep", "");
                    document.head.insertBefore(el, null);
                }
                el.textContent = styles;
            }
        }
        function add2(src, target) {
            for (let k in src) {
                if (target[k] && "object" == typeof target[k]) add2(src[k], target[k]);
                else target[k] = src[k];
            }
        }
        add2(css, this.csss);
        (this.updateLater || (this.updateLater = ZData.deb(update)))(this);
    },

    namedGroup(args, names) {
        let vs = {};
        for (let i = 0; i < names.length; i++) {
            vs[names[i]] = args[i+1];
        }
        return vs;
    },

    // Rules-begin
    env: {
        PM: { p: "padding", m: "margin" },
        HW: { h: "height", w: "width" },
        XN: { x: "max", n: "min" },
        LTRB: { l: "left", t: "top", r: "right", b: "bottom" },
        FSLH: { font: "font-size", lh: "line-height", gap: "gap", gapr: "row-gap", gapc: "column-gap", brad: "border-radius" },
        OOZ: { op: "opacity", ord: "order", z: "z-index" },
        POS: {
            pos: "position",
            d: "display",
            cs: "cursor",
            v: "visibility",
            ws: "white-space",
            us: "user-select",
            pe: "pointer-events",
        },
        OF: { o: "overflow" },
        COLOR: { b: "background", c: "color" },
        IF: (s, set, b = "-", a = "") => (s ? b + (set[s] || s) + a : ""),
        NUMS: (num, unit) => (/^--/.test(num) ? `var(${num})` : `${unit ? num : num / 4}${unit || "rem"}`),
        MINW: { sm: 640, s: 640, md: 768, m: 768, lg: 1024, l: 1024, xl: 1280, "2xl": 1536, xxl: 1536 },
    },
    pattern:
        /^(?:(sm?|md?|lg?|xl|[2x]xl|print):)?(?:((p|m)(l|t|r|b)?(-?(?:\d*\.)?\d+|--\w+)(\w+|%)?)|(([pm])x(\S*))|(([pm])y(\S*))|((x|n)?(h|w)(-?(?:\d*\.)?\d+|--\w+)(\w+|%)?)|((font|lh|gap|gapr|gapc|brad)(-?(?:\d*\.)?\d+|--\w+)(\w+|%)?)|((l|t|r|b)(-?(?:\d*\.)?\d+|--\w+)(\w+|%)?)|((op|ord|z)(-?(?:\d*\.)?\d+|--\w+))|((pos|d|cs|v|ws|us|pe)-([\w\-]+))|((o)(x|y)?-(\w+))|((content)(-\S+)?)|((b|c)(#[0-9a-fA-F]+|--\w+))|((brad)(l|t|r|b)(l|t|r|b)(-?(?:\d*\.)?\d+|--\w+)(\w+|%)?)|((brad)([tb])(\S*)))$/,
    patterns: [
        "media",
        "rule16",
        "pm16",
        "side16",
        "num16",
        "unit16",
        "rule17",
        "pm17",
        "any17",
        "rule18",
        "pm18",
        "any18",
        "rule19",
        "xn19",
        "hw19",
        "num19",
        "unit19",
        "rule20",
        "fslh20",
        "num20",
        "unit20",
        "rule21",
        "side21",
        "num21",
        "unit21",
        "rule22",
        "ooz22",
        "num22",
        "rule23",
        "pos23",
        "value23",
        "rule24",
        "of24",
        "xy24",
        "value24",
        "rule25",
        "name25",
        "value25",
        "rule26",
        "name26",
        "color26",
        "rule27",
        "a27",
        "side27",
        "sidE27",
        "num27",
        "unit27",
        "rule28",
        "a28",
        "side28",
        "any28",
    ],
    monaco: /\b(?:(?:sm?|md?|lg?|xl|[2x]xl|print):)?(?:(?:(?!not)\w+)(?:[-+~\^]))?(?:not-)?(?:hover|focus(?:-\w+)?|active|after|before|(?:first|last)(?:-\w+)*)=|\b(?:bd|bl|bt|br|bb|bg|a|al|font|flex|grid|mask)=(?:'[^']+'|"[^"]+"|[^\s>]+)?|\b(?:(?:sm?|md?|lg?|xl|[2x]xl|print):)?(?:(?:p|m)(?:l|t|r|b)?(?:-?(?:\d*\.)?\d+|--\w+)(?:\w+|%)?|(?:[pm])x(?:[^\s>]*)|(?:[pm])y(?:[^\s>]*)|(?:x|n)?(?:h|w)(?:-?(?:\d*\.)?\d+|--\w+)(?:\w+|%)?|(?:font|lh|gap|gapr|gapc|brad)(?:-?(?:\d*\.)?\d+|--\w+)(?:\w+|%)?|(?:l|t|r|b)(?:-?(?:\d*\.)?\d+|--\w+)(?:\w+|%)?|(?:op|ord|z)(?:-?(?:\d*\.)?\d+|--\w+)|(?:pos|d|cs|v|ws|us|pe)-(?:[\w\-]+)|(?:o)(?:x|y)?-(?:\w+)|(?:content)(?:-[^\s>]+)?|(?:b|c)(?:#[0-9a-fA-F]+|--\w+)|(?:brad)(?:l|t|r|b)(?:l|t|r|b)(?:-?(?:\d*\.)?\d+|--\w+)(?:\w+|%)?|(?:brad)(?:[tb])(?:[^\s>]*))|[!#][\w\-]+/,
    monacos: [],
    media: /^(?:(sm?|md?|lg?|xl|[2x]xl|print):)?(?:((?!not)\w+)([-+~\^]))?(not-)?(hover|focus(?:-\w+)?|active|after|before|(?:first|last)(?:-\w+)*)$|^(bd|bl|bt|br|bb|bg|a|al|font|flex|grid|mask)$/,
    medias: ["media", "before", "to", "not", "after", "group"],
    targets: {
        rule16: "${PM[pm]}${IF(side,LTRB,'-','')}:${NUMS(num,unit)}",
        rule17: "> ${pm}l${any} ${pm}r${any}",
        rule18: "> ${pm}t${any} ${pm}b${any}",
        rule19: "${IF(xn,XN,'','-')}${HW[hw]}:${NUMS(num,unit)}",
        rule20: "${FSLH[fslh]}:${NUMS(num,unit)}",
        rule21: "${LTRB[side]}:${NUMS(num,unit)}",
        rule22: "${OOZ[ooz]}:${/^--/.test(num) ? `var(${num})` : num > 1 && ooz == 'op' ? num / 100 : num}",
        rule23: "${POS[pos]}:${value}",
        rule24: "${OF[of]}${IF(xy,{},'-','')}:${value}",
        rule25: "${name}:'${value ? value.slice(1) : ''}'",
        rule26: "${COLOR[name]}:${/^--/.test(color) ? `var(${color})` : color}",
        rule27: "border-${LTRB[side]}-${LTRB[sidE]}-radius:${NUMS(num,unit)}",
        rule28: "> brad${side}l${any} brad${side}r${any}",
    },
    // End-of-Rules
};

ZData.ss = (s, v, args = {}) => {
    let { after, before, attr, media, preview, ret } = args;
    after = after || '', before = before || '', attr = attr || '';
    if (v !== undefined) {
        const key = [s, v, after, before, attr, media].join(',');
        if (ZDataStyle.cache[key]) return ZDataStyle.cache[key];
        if (v === "") {
            const { env, pattern, patterns, namedGroup, targets } = ZDataStyle;

            s.split(/\s+/).forEach((s) =>
                s.replace(pattern, (...args) => {
                    const names = namedGroup(args, patterns); //args[args.length - 1];
                    const name = Object.keys(names).find((n) => names[n] && /^rule\d+$/.test(n));
                    const target = targets[name];
                    if (target) {
                        let vars = {};
                        for (let k in names) {
                            let nk = k.replace(/\d+$/, "");
                            (names[k] === undefined && nk in vars) || (vars[nk] = names[k]);
                        }
                        vars = { ...vars, ...env };
                        let css = eval("with(vars)`" + target + "`");
                        if (ret) return ret.push(css);
                        if (css[0] == '>') css = ZData.ss(css.replace(/^> */, ''), v, {ret: []});
                        attr = attr || `[${CSS.escape(s)}=""]`;
                        css = css.split(":");
                        css = { [`${before}${attr}${after}`]: { [css[0]]: css.slice(1).join(':') } };
                        if (names.media) media = names.media;
                        if (media) {
                            if (env.MINW[media]) {
                                media = `@media (min-width: ${env.MINW[media]}px)`;
                            } else {
                                media = `@media ` + media;
                            }
                            css = { [media]: css };
                        }
                        !preview && ZDataStyle.add(css);
                        ZDataStyle.cache[key] = json2css(css, 1);
                    }
                })
            );
            return ret ? ret.join(';') : ZDataStyle.cache[key];
        } else {
            const { media: pattern, medias, namedGroup } = ZDataStyle;

            let after, before, media, group;
            s.replace(pattern, (...args) => {
                const names = namedGroup(args, medias); //args[args.length - 1];
                if (names.group) {
                    group = {[`[${s}="${v}"]`]: {[ZData.ss(s)]: css2json(v)}};
                    !preview && ZDataStyle.add(group);
                    return;
                }
                if (names.after) {
                    after = ":" + names.after;
                    if (names.not) after = ":not(" + after + ")";
                }
                if (names.before) {
                    before = "[" + names.before + '=""]';
                    if (after) {
                        before += after;
                        after = "";
                    }
                    before += { "-": " ", "^": ">" }[names.to] || names.to;
                }
                if (names.media) {
                    media = names.media;
                }
            });
            return group ? json2css(group, 1) :
                after || before || media
                ? ZData.ss(v, "", { after, before, attr: `[${CSS.escape(s)}="${v}"]`, media, preview })
                : "";
        }
    } else
        return (
            {
                pos: "position",
                z: "z-index",
                d: "display",
                o: "overflow",
                ox: "overflow-x",
                oy: "overflow-y",

                l: "left",
                t: "top",
                r: "right",
                b: "bottom",
                w: "width",
                h: "height",
                nw: "min-width",
                nh: "min-height",
                xh: "max-height",
                xw: "max-width",
                lh: "line-height",

                p: "padding",
                pl: "padding-left",
                pt: "padding-top",
                pr: "padding-right",
                pb: "padding-bottom",

                m: "margin",
                ml: "margin-left",
                mt: "margin-top",
                mr: "margin-right",
                mb: "margin-bottom",

                v: "visibility",
                c: "color",
                bg: "background",
                bv: "backface-visibility",
                op: "opacity",

                bd: "border",
                bl: "border-left",
                bt: "border-top",
                br: "border-right",
                bb: "border-bottom",
                bc: "border-color",
                bs: "border-style",
                bw: "border-width",
                blc: "border-left-color",
                bls: "border-left-style",
                blw: "border-left-width",
                btc: "border-top-color",
                bts: "border-top-style",
                brc: "border-right-color",
                brs: "border-right-style",
                brw: "border-right-width",
                btw: "border-top-width",
                bbc: "border-bottom-color",
                bbs: "border-bottom-style",
                bbw: "border-bottom-width",
                brad: "border-radius",
                btlr: "border-top-left-radius",
                btrr: "border-top-right-radius",
                bblr: "border-bottom-left-radius",
                bbrr: "border-bottom-right-radius",

                shadow: "box-shadow",

                g: "grid",
                f: "flex",
                fb: "flex-basis",
                fd: "flex-direction",
                fg: "flex-grow",
                fs: "flex-shrink",
                fw: "flex-wrap",
                ord: "order",

                ac: "align-content",
                ai: "align-items",
                as: "align-self",
                al: "align", // only for css attr group

                jc: "justify-content",
                ta: "text-align",
                va: "vertical-align",
                ws: "white-space",
                td: "text-decoration",

                a: "animation",
                tf: "transform",

                pe: "pointer-events",
                us: "user-select",
            }[s] || s
        );
};
