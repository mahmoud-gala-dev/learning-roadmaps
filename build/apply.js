const fs=require('fs');
const P='/tmp/lr/index.html';
let s=fs.readFileSync(P,'utf8');
function find(name){
  const key='const '+name+'=';
  const i=s.indexOf(key)+key.length;
  let j=i,depth=0,instr=null;
  for(;j<s.length;j++){const c=s[j];
    if(instr){if(c==='\\'){j++;continue;} if(c===instr)instr=null; continue;}
    if(c==='"'||c==="'"||c==='`'){instr=c;continue;}
    if(c==='{'||c==='[')depth++;
    else if(c==='}'||c===']'){depth--; if(depth===0){j++;break;}}}
  return {start:i,end:j,raw:s.slice(i,j)};
}
// ---------- renderer patches ----------
if(!s.includes('/*DEEP1*/')){
  const oldLong=s.match(/function longCard\(x\)\{[\s\S]*?\n/);
  const newLong=`/*DEEP1*/
function longCard(x){const L=LONG[x.ek];if(!L)return null;if(Object.values(L).join('').length<110)return null;const d=document.createElement('div');d.className='lcard c-long';
 const sec=[['beg','🧸 لو أول مرة تسمع عنه'],['what','🧩 إيه هو بالظبط؟'],['why','🎯 ليه بنستخدمه؟'],['how','🛠 إزاي بيشتغل؟'],['ex','🌍 مثال من الواقع'],['bad','⚠️ أخطاء شائعة']];
 d.innerHTML='<div class="lh">📖 شرح مفصل<\/div><div class="lb">'+sec.filter(s2=>L[s2[0]]).map(s2=>\`<h4>\${s2[1]}<\/h4><div class="lp">\${rich(L[s2[0]])}<\/div>\`).join('')+'<\/div>';return d}
`;
  s=s.replace(oldLong[0],newLong);
  s=s.replace("function exm(k){const x=EXMP[k];if(!x)return'';return cb(x.c,x.l,'💡 مثال عملي',x.n,'exm')}",
              "function exm(k){const x=EXMP[k];if(!x)return'';return cb(x.c,x.l,'💡 مثال عملي',x.n,'exm',x.out)}");
  s=s.replace("function cb(code,l,title,note,cls){\n return `<div class=\"snip cbk ${cls||''}\"",
              "function cb(code,l,title,note,cls,out){\n return `<div class=\"snip cbk ${cls||''}\"");
  s=s.replace("${note?`<div class=\"exn\">${esc(note)}</div>`:''}<pre dir=\"ltr\"><code>${hl(code,l)}</code></pre></div>`}",
              "${note?`<div class=\"exn\">${esc(note)}</div>`:''}<pre dir=\"ltr\"><code>${hl(code,l)}</code></pre>${out?`<div class=\"exout\"><b>الناتج المتوقع</b><pre dir=\"ltr\">${esc(out)}</pre></div>`:''}</div>`}");
  // prompt card + css + insertion
  const promptFn=`/*DEEP1*/
function askTxt(x,r){const tech=(META[r.id]&&META[r.id][1])||r.id;const doc=DOCS[x.ek]||DOCS[x.tk]||'';
 const L=['أنت مدرّس برمجة صبور، وبتشرح لمبتدئ تمامًا بالعربي المصري البسيط.','عندي درس من مرجع تعليمي وعايز أفهمه من الأول، مش عايز ملخص.','','== بيانات الدرس ==','التقنية: '+tech,'القسم: '+x.sec,'الموضوع: '+(x.topic||x.title),'عنوان الدرس: '+x.title,'مستوى الشرح المطلوب: مبتدئ، حتى لو عنوان الدرس متقدم.'];
 const short=(EXPL[x.ek]||'').slice(0,300); if(short)L.push('اللي مكتوب عندي عن الدرس: '+short);
 if(doc)L.push('الرابط الرسمي: '+doc);
 L.push('','== المطلوب منك ==','1. اشرح الفكرة من الصفر بجمل قصيرة، كأني أول مرة أسمع عنها.','2. اشرح أي مصطلح إنجليزي قبل ما تستخدمه، بجملة واحدة.','3. اضرب تشبيه واحد من الحياة اليومية.','4. مثال كود صغير مناسب للتقنية، واشرحه سطر سطر واكتب الناتج المتوقع. متقولش إنك شغّلت المثال إلا لو شغلته فعلًا.','5. اذكر 3 أخطاء شائعة للمبتدئين في الجزء ده وإزاي يتجنبوها.','6. اسألني 3 أسئلة قصيرة تتأكد إني فهمت، واستنى إجابتي قبل الحل.');
 return L.join('\\n')}
function promptCard(x,r){const txt=askTxt(x,r);const k='rm_ask_'+x.ek;
 return '<div class="lcard c-ask"><div class="lh">🤖 برومبت جاهز لـ ChatGPT أو Claude<\/div><div class="lb"><p class="askp">لو الشرح مش كفاية، انسخ البرومبت ده وحطه في الموديل، وبعدين الصق رده هنا يفضل مع الدرس على جهازك.<\/p><pre class="askpre" dir="rtl" id="ask-'+x.ek.replace(/[^a-z0-9]/gi,'-')+'">'+esc(txt)+'<\/pre><div class="askrow"><button class="btn" onclick="cpAsk(this)">📋 انسخ البرومبت<\/button><a class="btn" href="https://chatgpt.com/" target="_blank" rel="noopener">افتح ChatGPT<\/a><a class="btn" href="https://claude.ai/new" target="_blank" rel="noopener">افتح Claude<\/a><button class="btn" onclick="cpCode(this)">📋 انسخ الكود<\/button><\/div><textarea class="askpaste" rows="3" placeholder="الصق رد الموديل هنا (يتحفظ على جهازك)" oninput="saveAsk(this)" data-k="'+k+'"><\/textarea><\/div><\/div>'}
function cpAsk(b){const pre=b.closest('.c-ask').querySelector('.askpre');const t=pre.innerText;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('اتنسخ البرومبت، الصقه في ChatGPT أو Claude')).catch(()=>{const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();toast('اتنسخ البرومبت')})}
function saveAsk(ta){localStorage.setItem(ta.dataset.k,ta.value)}
`;
  s=s.replace('function longCard(x){',promptFn+'function longCard(x){');
  s=s.replace('${ex?`<div class="lcard c-ex"><div class="lh">🧑‍🏫 الشرح المبسط</div><div class="lb">${esc(ex)}</div></div>`:\'\'}',
              '${ex?`<div class="lcard c-ex"><div class="lh">🧑‍🏫 الشرح المبسط</div><div class="lb">${esc(ex)}</div></div>`:\'\'}${promptCard(x,r)}');
  const css=`/*DEEP1*/ .c-ask .askpre{background:var(--code);border:1px solid var(--bd);border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.8;white-space:pre-wrap;max-height:240px;overflow:auto;color:var(--tx)}
.c-ask .askrow{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
.c-ask .askp{margin:0 0 10px;color:var(--mu);font-size:14px}
.c-ask .askpaste{width:100%;background:var(--bg2);border:1px solid var(--bd);border-radius:10px;color:var(--tx);padding:10px;font:inherit;font-size:14px}
.c-long .lb h4{margin:14px 0 6px;font-size:15px;color:var(--ac2)}
.c-long .lb h4:first-child{margin-top:0}
.c-long .lp{font-size:16px;line-height:1.95;margin:0 0 4px;white-space:normal}
.c-long .lp code.ic{font-family:Fira Code,monospace;font-size:.92em;background:var(--code);padding:1px 5px;border-radius:5px;color:var(--ac2);direction:ltr;display:inline-block}
.exout{border-top:1px dashed var(--bd);padding:8px 12px;font-size:13px}
.exout b{color:var(--ok);font-size:12px;display:block;margin-bottom:4px}
.exout pre{margin:0;font-family:Fira Code,monospace;font-size:12.5px;color:var(--mu);white-space:pre-wrap}
`;
  s=s.replace('</style>',css+'</style>');
  fs.writeFileSync(P,s);
  console.log('renderer patched');
}
// ---------- merge content ----------
const LONG=eval('('+find('LONG').raw+')');
const EXMP=eval('('+find('EXMP').raw+')');
const items=JSON.parse(fs.readFileSync('/tmp/base.json','utf8')).items;
const ekSet=new Set(items.map(i=>i.ek));
let files=fs.readdirSync('/tmp/lr/build/content').filter(f=>f.endsWith('.json'));
let applied=0,unknown=[];
for(const f of files){
  const data=JSON.parse(fs.readFileSync('/tmp/lr/build/content/'+f,'utf8'));
  for(const [ek,v] of Object.entries(data)){
    if(!ekSet.has(ek)){unknown.push(ek);continue;}
    const o={};
    if(v.b)o.beg=v.b; if(v.w)o.what=v.w; if(v.y)o.why=v.y; if(v.h)o.how=v.h; if(v.e)o.ex=v.e; if(v.m)o.bad=v.m;
    LONG[ek]=o;
    if(v.o!==undefined&&EXMP[ek])EXMP[ek].out=v.o;
    applied++;
  }
}
for(const [ek,v] of Object.entries(LONG)) if(!v.beg&&!v.ex&&v.what&&!v.what.startsWith('~~')) {} // noop
const L1=find('LONG'), E1=find('EXMP');
s=s.slice(0,L1.start)+JSON.stringify(LONG)+s.slice(L1.end);
const E2=find('EXMP');
s=s.slice(0,E2.start)+JSON.stringify(EXMP)+s.slice(E2.end);
fs.writeFileSync(P,s);
console.log('applied',applied,'from',files.length,'files; unknown keys',unknown.length,unknown.slice(0,5));
const done=Object.values(LONG).filter(v=>v.beg||v.ex).length;
console.log('lessons with deep content:',done,'/',items.length);
