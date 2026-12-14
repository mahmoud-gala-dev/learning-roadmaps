const fs=require('fs');
const P='/tmp/lr/index.html';
let s=fs.readFileSync(P,'utf8');
function region(name){
  const key='const '+name+'=';
  const i=s.indexOf(key)+key.length;
  let j=i,depth=0,instr=null;
  for(;j<s.length;j++){const c=s[j];
    if(instr){if(c==='\\'){j++;continue;} if(c===instr)instr=null; continue;}
    if(c==='"'||c==="'"||c==='`'){instr=c;continue;}
    if(c==='{'||c==='[')depth++;
    else if(c==='}'||c===']'){depth--; if(depth===0){j++;break;}}}
  return [i,j];
}
function entrySpan(a,b,ek){
  const needle='"'+ek+'":';
  const k=s.indexOf(needle,a);
  if(k<0||k>b)return null;
  let j=k+needle.length;
  while(s[j]!=='{')j++;
  let depth=0,instr=null;
  for(;j<b;j++){const c=s[j];
    if(instr){if(c==='\\'){j++;continue;} if(c===instr)instr=null; continue;}
    if(c==='"'){instr=c;continue;}
    if(c==='{')depth++;
    else if(c==='}'){depth--; if(depth===0){return [k,j+1];}}}
  return null;
}
const files=fs.readdirSync('/tmp/lr/build/content').filter(f=>f.endsWith('.json')).sort((a,b)=>{const da=a.includes('-deep-')?1:0, db=b.includes('-deep-')?1:0; return da-db || (a<b?-1:a>b?1:0);});
const all={};
for(const f of files) Object.assign(all,JSON.parse(fs.readFileSync('/tmp/lr/build/content/'+f,'utf8')));
let applied=0,missing=[];
for(const [ek,v] of Object.entries(all)){
  const [a,b]=region('LONG');
  const sp=entrySpan(a,b,ek);
  if(!sp){missing.push(ek);continue;}
  const o={};
  if(v.b)o.beg=v.b; if(v.w)o.what=v.w; if(v.y)o.why=v.y; if(v.h)o.how=v.h; if(v.e)o.ex=v.e; if(v.m)o.bad=v.m;
  s=s.slice(0,sp[0])+'"'+ek+'":'+JSON.stringify(o).replace(/<\//g,'<\\/')+s.slice(sp[1]);
  applied++;
}
for(const [ek,v] of Object.entries(all)){
  if(v.o===undefined)continue;
  const [a,b]=region('EXMP');
  const sp=entrySpan(a,b,ek);
  if(!sp)continue;
  const raw=s.slice(sp[0],sp[1]);
  const obj=JSON.parse(raw.slice(raw.indexOf('{')));
  obj.out=v.o;
  s=s.slice(0,sp[0])+'"'+ek+'":'+JSON.stringify(obj).replace(/<\//g,'<\\/')+s.slice(sp[1]);
}
fs.writeFileSync(P,s);
const [la,lb]=region('LONG');
const LONG=eval('('+s.slice(la,lb)+')');
const done=Object.values(LONG).filter(v=>v.beg||v.ex).length;
console.log('applied',applied,'files',files.length,'missing',missing.length,missing.slice(0,3),'deep',done,'/',Object.keys(LONG).length);
