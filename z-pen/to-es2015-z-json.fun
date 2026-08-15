var path = 1.arg().replace(/[^\\]++$/, '..\src\'); ?. path;
var f1 = path & 'css\z-css.js';
var f2 = path & 'z-json.es2015.js';

var s = f1.load();
?. s.length();

var re = /(\{)[\s\r\n]*\.\.\.([^,}]+),?\s*(([^{}]+|\{[^{}]+\})*\})/g;
s = s.replace(re, 'Object.assign({},$2,$1$3)')
     .replace(re, 'Object.assign({},$2,$1$3)');
f2.save(s);
?. s.length();