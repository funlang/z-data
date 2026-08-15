// Copyright (c) 2021-2026 Zhang Weidong <zwd@funlang.org>
// SPDX-License-Identifier: MIT

use 'lib-yaml.fun';
use 'lib-regex.fun';

var f = 1.arg().replace(/[^\\]++$/, 'atomic-css-rules.txt');
var s = f.load(); //?. s;
var rules = Yaml.Parse(s); //?. rules.@toJson(1);

var env = '';
var pattern = '';
var p2 = '';
var targets = new [];
var set = new [];
for k: rule, i in rules do
  //k = k.replace(/^"|"$/g, '');
  case k is
    when /^[A-Z]++$/ do
      env &= k & ': ' & rule & ',\n'.escape();
    when /^[a-z]++$/ do
    else
      var types = new [];
      k = k.replace(/\(([^)]++)\)|\[([^]]++)\]|\s++/g, (m){
        var s = m.@(1) + m.@(2);
        result = '';
        if s then
          var ss = split(/[:,\s]+/, s); //?. ss.@toJson();
          var name = ss[0];
          var type = ss[1];
          types[name] = type;
          var re = type;
          if type =~ /^[A-Z]++$/ then
            if rules[type] then
              if rules[type] =~ /^\{/ then
                set[type] = set[type] or rules[type].getJson();
                var er = '';
                for a: b in set[type] do
                  er &= '|' + a;
                end do;
                re = er.substr(1);
              else
                re = rules[type];
              end if;
            end if;
          elsif type = nil or type = name then
            re = '\S*';
          end if;
          result = '(?<%s%s>%s)'.format(name, i, re);
          if m.@(2) then
            result &= '?';
          end  if;
        end if;
      });
      rule = rule.replace(/\{([^}]++)\}|\[([^]]++)\]/g, (m){
        var s = m.@(1) + m.@(2);
        var name = s.replace(/^-|-$/g, '');
        var type = types[name];
        if m.@(2) then
          var b = s =~ /^-/ and '-' or '';
          var a = s =~ /-$/ and '-' or '';
          if not set[type] then
            type = '{}';
          end if;
          s = "IF(%s,%s,'%s','%s')".format(name, type, b, a);
        elsif set[type] then
          s = '%s[%s]'.format(types[name], name);
        end if;
        result = '${$s}'.eval();
      });
      pattern &= '|(?<rule%s>%s)'.format(i, k);
      p2 &= '|%s'.format(k.replace(/\?<\w++>/g, ''));
      targets['rule$i'.eval()] = rule;
  end case;
end do;

var ret = '';
env = 'env: {
$env},'.eval();
?. env;
ret += env;

var media = rules.media;
var state = rules.state;
var group = rules.group;

pattern = pattern.substr(1);
pattern = 'pattern: /^$media($pattern)$/,'.eval();
pattern = namedGroup(pattern);
?. pattern;
ret += pattern;

p2 = '\b%s(%s)'.format(media, p2.substr(1));
p2 = `\b%s%s=|\b%s=(?:'[^']+'|"[^"]+"|\S+)?|`.format(media, state, group)
   & p2 & '|' & '[!#][\w\-]+';
p2 = 'monaco: /' & p2.replace(/\?<\w++>/g, '').replace(/\\S/g, '[^\s>]') & '/,';
p2 = namedGroup(p2);
?. p2;
ret += p2;

media = 'media: /^%s%s$|^%s$/,'.format(media, state, group);
media = namedGroup(media);
?. media;
ret += media;

targets = targets.@toJson(json: true, format: 1);
targets = 'targets: $targets,'.eval();
?. targets;
ret += targets;

var zcss = 1.arg().replace(/[^\\]++$/g, 'z-css.js');
replaceRules(zcss); ?. zcss;

fun replaceRules(f)
  f.save(f.load().replace(%\/\/\s++Rules-begin.+End-of-Rules%s,
   '// Rules-begin
    $ret
    // End-of-Rules').eval());
end fun;

fun namedGroup(s)
  var name = s.match(/^\w++/).@@();
  var names = new [];
  result = s.replace(/\((?!\?)/g, '(?:').replace(/(?<=\()\?<(\w++)>/g, (m){
    result = '';
    names.@add(m.@(1));
  });
  result &= '
%ss: %s,'.format(name, names.@toJson());
end fun;
