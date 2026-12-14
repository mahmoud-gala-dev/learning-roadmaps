const fs=require('fs');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const base=JSON.parse(fs.readFileSync('/tmp/base.json','utf8'));
const items=Array.isArray(base)?base:base.items;
const tot={},done={};
for(const it of items){tot[it.rm]=(tot[it.rm]||0)+1}
const re=/WALK\["([^"]+)"\]=/g;let m,all=0;
while((m=re.exec(html))){const rm=m[1].split('/')[0];done[rm]=(done[rm]||0)+1;all++}
let out='# WALK pass status\n\n| roadmap | done | total |\n|---|---|---|\n';
for(const rm of Object.keys(tot).sort()) out+=`| ${rm} | ${done[rm]||0} | ${tot[rm]} |\n`;
out+=`\n**total ${all} / ${items.length}**\n`;
fs.writeFileSync(__dirname+'/walk-status.md',out);
console.log(out);
