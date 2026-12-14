// Rebuild the WALK block in index.html from build/walk/*.json batches.
const fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'walk');
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort();
const all={};
for(const f of files){
  const o=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
  for(const k of Object.keys(o)) all[k]=o[k];
}
const keys=Object.keys(all);
let body='const WALK={};\n';
for(const k of keys){
  const v=all[k];
  const s=JSON.stringify(v).replace(/<\//g,'<\\/');
  body+='WALK['+JSON.stringify(k)+']='+s+';\n';
}
let html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const a=html.indexOf('const WALK={};');
if(a<0) throw new Error('WALK block not found');
const b=html.indexOf('const DIAG=',a);
if(b<0) throw new Error('DIAG marker not found');
html=html.slice(0,a)+body+html.slice(b);
fs.writeFileSync(path.join(__dirname,'..','index.html'),html);
console.log('walk lessons:',keys.length,'from',files.length,'batches; html',html.length);
