// Merges beginner-layer + diagram batches into index.html.
// Each build/beg/*.json file: { "<ek>": { "s":..,"a":..,"steps":[[do,see]..],"terms":[[t,m]..],"try":{"t":..,"want":..}, "d": { "t":"flow|seq|tree|stack|state|cmp|mem|time", "n":[labels], "cap":"caption" } } }
const fs=require('fs');
const P='/tmp/lr/index.html';
let s=fs.readFileSync(P,'utf8');
const dir='/tmp/lr/build/beg';
const files=fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort():[];
let added=0,skipped=0,lines=[];
for(const f of files){
  const d=JSON.parse(fs.readFileSync(dir+'/'+f,'utf8'));
  for(const [ek,v] of Object.entries(d)){
    if(s.includes('BEG["'+ek+'"]=')){skipped++;continue}
    const beg={s:v.s,a:v.a,steps:v.steps,terms:v.terms,try:v.try};
    lines.push('BEG["'+ek+'"]='+JSON.stringify(beg)+';');
    if(v.d)lines.push('DIAG["'+ek+'"]='+JSON.stringify(v.d)+';');
    added++;
  }
}
const anchor='try{window.begCard=begCard}catch(e){}';
if(!s.includes(anchor))throw new Error('anchor missing');
if(lines.length)s=s.replace(anchor, lines.join('\n')+'\n'+anchor);
fs.writeFileSync(P,s);
const n=(s.match(/BEG\["/g)||[]).length;
console.log('beg: added',added,'skipped',skipped,'files',files.length,'total BEG keys',n);
