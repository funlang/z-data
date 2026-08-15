var path = 1.arg().replace(/[^\\]++$/, '..\src\'); //?. path;
var min = '.min'; //?. 3.arg();
if 3.arg() = '-src' then
  min = '';
end if;
var f1 = path & 'z-data$min.js'.eval();
var f2 = path & 'z-data$min.es2015.js'.eval();

var s = f1.load() # *
      .replace(/\.?deleteProperty/g, '[dP]')
      .replace(/(?<=\.keys\b)/, ',dP="deleteProperty"');
if min = '.min' then
  f1.save(s); # ;
  //?. f1;
  ?. s.length();
end if;

// null==Element.prototype.getAttributeNames&&(Element.prototype.getAttributeNames=function(){for(var t=this.attributes,e=t.length,r=new Array(e),n=0;n<e;n++)r[n]=t[n].name;return r});NodeList.prototype.forEach||(NodeList.prototype.forEach=Array.prototype.forEach);
if f2.size() then
  s &= f2.load().match(/null==.++$/).@@();
end if;
var re = /(\{)[\s\r\n]*\.\.\.([^,}]+),?\s*(([^{}]+|\{[^{}]+\})*\})/g;
s = s.replace(re, 'Oa({},$2,$1$3)')
     .replace(re, 'Oa({},$2,$1$3)')
     .replace(/\w++\s*+=\s*+Object\.keys\b/s, '$0,Oa=Object.assign')
     .replace(/(\w++)\s*+=\s*+Object\.keys\b.*?=\s*+Object\.values\b/s, '$0||(o=>$1(o).map(k=>o[k]))')
     ;
f2.save(s);
//?. f2;
?. s.length();