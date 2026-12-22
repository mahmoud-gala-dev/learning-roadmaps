/* ---------- V3 lesson renderer (content version 3.0) ---------- */
const V3LV={beginner:'مبتدئ',intermediate:'متوسط',advanced:'متقدم',easy:'سهل',medium:'متوسط',hard:'صعب',real:'تطبيق واقعي'};
const V3LEVELS={0:'المستوى 0 — مبتدئ تمامًا',1:'المستوى 1 — الأساسيات',2:'المستوى 2 — تطبيقات المبتدئ',3:'المستوى 3 — المستوى المتوسط',4:'المستوى 4 — المتقدم',5:'المستوى 5 — الاحتراف',6:'المستوى 6 — مشاريع واقعية'};
const V3T={intro:'مقدمة الدرس',prereq:'المتطلبات السابقة',obj:'أهداف التعلم',what:'ما هو المفهوم؟',why:'لماذا نحتاج إليه؟',ana:'تشبيهات من الحياة',terms:'مصطلحات الدرس',syn:'الصيغة (Syntax)',ex:'أمثلة الكود وشرحها سطر بسطر',mis:'الأخطاء الشائعة',dbg:'تصحيح الأخطاء',best:'أفضل الممارسات',cmp:'مقارنات',exc:'تمارين عملية',quiz:'اختبر فهمك',proj:'مشروع صغير',sum:'الملخص والمراجعة',ref:'قاموس المصطلحات والمراجع'};
function v3arr(v){if(v==null)return[];if(Array.isArray(v))return v;if(typeof v==='string')return v.trim()?[v]:[];return [v]}
function v3t(t){return icWrap(esc(t||''))}
function v3ps(t){return String(t||'').split(/\n{2,}/).map(function(p){return '<p>'+v3t(p).replace(/\n/g,'<br>')+'</p>'}).join('')}
function v3code(c,l,label){return '<div class="snip v3snip"><header><span>'+esc(label||'كود')+'</span><span><em>'+esc(l||'js')+'</em> <button class="btn" onclick="cp(this)">نسخ</button></span></header><pre dir="ltr"><code>'+hl(c||'',l||'js')+'</code></pre></div>'}
function v3find(ek){for(var i=0;i<DATA.length;i++){var L=lessons(DATA[i]);for(var j=0;j<L.length;j++)if(L[j].ek===ek)return [DATA[i],j,L[j]]}return null}
function v3link(ek){var f=v3find(ek);return f?'<a class="v3lk" href="#'+f[0].id+'/L'+f[1]+'" onclick="event.preventDefault();jump(\''+f[0].id+'\','+f[1]+')">'+v3t(f[2].title)+'</a>':'<span class="v3lk">'+v3t(ek)+'</span>'}
function v3ex(ex,i){
 var h='<div class="v3ex"><div class="v3exh"><b>'+v3t(ex.title)+'</b><span class="v3badge b-'+esc(ex.difficulty||'easy')+'">'+esc(V3LV[ex.difficulty]||ex.difficulty||'')+'</span></div>';
 if(ex.objective)h+='<p class="v3obj"><b>🎯 الهدف:</b> '+v3t(ex.objective)+'</p>';
 if(ex.setup)h+='<p class="v3obj"><b>⚙️ قبل التشغيل:</b> '+v3t(ex.setup)+'</p>';
 h+=v3code(ex.code,ex.lang||'js','الكود');
 if(ex.lines&&ex.lines.length)h+='<div class="v3lh"><b>سطر بسطر:</b></div><ol class="wlines v3lines">'+ex.lines.map(function(p){return '<li><code dir="ltr">'+arIso(begEsc(p[0]))+'</code><span>'+v3t(p[1])+'</span></li>'}).join('')+'</ol>';
 if(ex.output)h+='<div class="v3out"><b>نتيجة التنفيذ</b><pre dir="ltr">'+esc(ex.output)+'</pre></div>';
 if(ex.experiments&&ex.experiments.length)h+='<div class="v3exp"><b>🔄 جرّب تغيّر:</b><ul>'+ex.experiments.map(function(e){var ch=Array.isArray(e)?e[0]:e.change,rs=Array.isArray(e)?e[1]:e.result;return '<li><span class="v3ch">غيّر:</span> <code dir="ltr">'+esc(ch)+'</code><span class="v3rs">النتيجة: '+v3t(rs)+'</span></li>'}).join('')+'</ul></div>';
 if(ex.related&&ex.related.length)h+='<p class="v3rel"><b>مرتبط بـ:</b> '+ex.related.map(v3link).join(' · ')+'</p>';
 return h+'</div>'}
function v3mis(m){
 return '<div class="v3mis"><div class="v3mish">'+v3t(m.title||'')+'</div>'
 +v3code(m.wrong,m.lang||'js','❌ كود غلط')+'<p><b>ليه غلط:</b> '+v3t(m.whyWrong)+'</p><p><b>اللي بيحصل:</b> '+v3t(m.error)+'</p>'
 +v3code(m.right,m.lang||'js','✅ الكود الصح')+'<p><b>إزاي تمنعه:</b> '+v3t(m.prevent)+'</p></div>'}
function v3tbl(head,rows){return '<table class="v3tbl"><thead><tr>'+head.map(function(h){return '<th>'+v3t(h)+'</th>'}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+v3t(c)+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table>'}
function v3q(qs,ek){
 var out='';
 qs.forEach(function(q,i){
  var opts='';
  if(['mcq','predict','truefalse'].indexOf(q.type)>=0){
   opts=(q.options||[]).map(function(o,j){return '<button class="v3o" data-i="'+j+'" onclick="v3Pick(this)">'+v3t(o)+'</button>'}).join('');
  }else{
   opts='<details class="v3det"><summary>✍️ اكتب إجابتك الأول، وبعدين اعرض النموذج</summary><p>'+v3t(q.modelAnswer||q.whyRight)+'</p></details>';
  }
  var _p=null;try{var _q=JSON.parse(localStorage.getItem('rm_quiz')||'{}');_p=(_q[ek+'#'+i]!==undefined)?_q[ek+'#'+i]:(i===0&&_q[ek]!==undefined?_q[ek]:null)}catch(e){}
 out+='<div class="v3q" data-ek="'+esc(ek)+'" data-qi="'+i+'"'+(_p===null?'':' data-prev="'+_p+'"')+' data-a="'+(q.answer||0)+'" data-why="'+encodeURIComponent(q.whyRight||'')+'" data-w="'+encodeURIComponent(JSON.stringify(q.whyWrong||[]))+'"><p class="v3qq"><span class="v3qn">'+(i+1)+'</span> '+v3t(q.q)+' <small class="v3qt">'+esc(q.type)+'</small></p>'
   +opts+'<div class="v3why" hidden></div></div>';
 });
 return out}
window.v3restore=function(){
 document.querySelectorAll('.v3q[data-prev]').forEach(function(box){
  if(box.dataset.done)return;box.dataset.done='1';
  var a=+box.dataset.a,pick=+box.dataset.prev,ok=pick===a,why=[];
  try{why=JSON.parse(decodeURIComponent(box.dataset.w||'%5B%5D'))}catch(e){}
  box.querySelectorAll('.v3o').forEach(function(o){o.disabled=true;if(+o.dataset.i===a)o.classList.add('ok');if(+o.dataset.i===pick&&!ok)o.classList.add('no')});
  var w=box.querySelector('.v3why');if(!w)return;w.hidden=false;
  var right=decodeURIComponent(box.dataset.why||'');
  w.innerHTML='<b class="v3prev">🔁 جاوبت السؤال ده قبل كده'+(ok?' (صح)':' (غلط)')+'.</b> '+(ok?'<b class="v3ok">✅ صح.</b> '+v3t(right):'<b class="v3no">❌ مش صح.</b> '+v3t(why[pick]||'')+'<span class="v3wr"><b>ليه الإجابة الصح:</b> '+v3t(right)+'</span>');
 });
};
window.v3Pick=function(b){
 var box=b.closest('.v3q');if(box.dataset.done)return;box.dataset.done='1';
 var a=+box.dataset.a,ok=+b.dataset.i===a,why=[];
 try{var QS=JSON.parse(localStorage.getItem('rm_quiz')||'{}');QS[box.dataset.ek+'#'+box.dataset.qi]=ok?1:0;if(box.dataset.qi==='0')QS[box.dataset.ek]=ok?1:0;localStorage.setItem('rm_quiz',JSON.stringify(QS))}catch(e){}
 try{why=JSON.parse(decodeURIComponent(box.dataset.w||'%5B%5D'))}catch(e){}
 box.querySelectorAll('.v3o').forEach(function(o){o.disabled=true;if(+o.dataset.i===a)o.classList.add('ok')});
 if(!ok)b.classList.add('no');
 var w=box.querySelector('.v3why');w.hidden=false;
 var right=decodeURIComponent(box.dataset.why||'');
 w.innerHTML=(ok?'<b class="v3ok">✅ صح. </b>'+v3t(right):'<b class="v3no">❌ مش صح.</b> '+v3t(why[+b.dataset.i]||'')+'<span class="v3wr"><b>ليه الإجابة الصح:</b> '+v3t(right)+'</span>');
};
/* The last lesson of the path has no next lesson, and before this it had no closing line either:
   the card's .v3next rendered only when the lesson carried a nextLessonId or a nextNote, so a
   reader who reached the end got a card that just stopped. v3pathEnd() answers "is there anything
   after this lesson anywhere in the site order?" and v3endNote() always returns a true sentence. */
function v3pathEnd(ek){var f=v3find(ek);if(!f)return true;var rm=f[0],i=f[1];if(i+1<lessons(rm).length)return false;return !nextRoadmapStart(rm)}
function v3endNote(ek){return v3pathEnd(ek)
 ?'<b>وصلت لآخر درس في المسار كله.</b><br><span class="v3nextn">راجع اللي فات، وابدأ أي مسار تاني من الصفحة الرئيسية.</span>'
 :'<b>مفيش درس تالي متسجل للدرس ده.</b><br><span class="v3nextn">السلسلة بتكمّل بالترتيب من الفهرس.</span>'}
/* Exercise and project solutions are not always code. The 4th exercise in most Node lessons is a
   project-level task — "قِس الزمن قبل وبعد نقل الحساب لخيط", "أنشئ sum.test.js وشغل npx jest" — and
   printing that inside a code frame makes a correct answer look broken. v3sol() splits a solution
   into runs of code lines and runs of prose, so a mixed solution keeps both parts.
   The classifier is deliberately conservative: anything it cannot read as code stays prose, because
   a sentence in a paragraph never looks broken while a sentence in a code box always does. */
function v3lineCode(l){
 var s=String(l||'').trim();
 if(!s)return null;
 var ar=/[\u0600-\u06FF]/.test(s);
 /* Order matters. Strong code punctuation and a command shape settle it as code first, then a line
    that carries Arabic and none of that is prose — an Arabic sentence is never a code line just
    because it starts with an English word or has a colon in it. */
 if(/[;{}]|=>|->|\/\/|#!|\$\(/.test(s))return true;
 if(/^(\/\/|\/\*)/.test(s))return true;
 if(/^(npm|npx|pnpm|yarn|git|cd|node|curl|wget|docker|php|composer|pip|pip3|python|python3|sudo|mkdir|rm|cp|mv|ls|cat|echo|export|brew|apt|apt-get|systemctl|pm2|redis-cli|psql|mysql|ssh|scp|make|wc|grep|find|sed|awk|tail|head|chmod|chown|tar|unzip|kill|ps|netstat|dig|ping|openssl|env|which|pwd|touch|ln|sort|uniq)\b/.test(s))return true;
 if(ar)return false;
 if(/^(const|let|var|function|class|import|export|return|if|for|while|switch|try|catch|await|async|new |throw|module\.|require\(|console\.|app\.|router\.|server\.|db\.|client\.)/.test(s))return true;
 if(/[=<>()]/.test(s))return true;
 if(/^[\w$.\-\[\]'"]+\s*:\s*\S/.test(s))return true;
 if(/^[\[{].*[\]}]\s*;?$/.test(s))return true;
 if(/[<>]=?|===|!==|&&|\|\|/.test(s))return true;
 return false;
}
function v3sol(t){
 var lines=String(t||'').split('\n'),out='',run=[],kind=null;
 function flush(){
  if(!run.length){kind=null;return}
  var body=run.join('\n').replace(/\s+$/,'');
  if(body.trim()) out+=(kind?v3code(body,'','الحل'):'<div class="v3solp">'+v3ps(body)+'</div>');
  run=[];kind=null;
 }
 for(var i=0;i<lines.length;i++){
  var l=lines[i],k=v3lineCode(l);
  if(k===null){ if(kind===true){run.push(l);continue} flush(); continue }
  if(kind===null)kind=k;
  else if(k!==kind){flush();kind=k}
  run.push(l);
 }
 flush();
 return out||v3ps(t);
}
/* ---------- per-lesson prompt: Claude Code / ChatGPT ----------
   One click puts a self-contained prompt on the clipboard: the roadmap and the lesson, the whole
   explanation, every code example with its line-by-line reading, the mistakes, the exercises and
   the summary, plus what the model is asked to do with it. The small arrow beside each button opens
   the platform in a new tab, so the reader pastes into a page that is already there.
   Clipboard: navigator.clipboard on https, with the hidden-textarea + execCommand fallback the
   phone browsers need when the async clipboard API is unavailable or refused. */
function v3promptFor(ek){
 var f=v3find(ek);if(!f)return '';
 var rm=f[0],L=V3[ek];if(!L)return '';
 var name=(typeof META!=='undefined'&&META[rm.id])?META[rm.id][1]:rm.id;
 var P=[];
 function add(h,t){t=String(t==null?'':t).trim();if(t)P.push(h+'\n'+t+'\n')}
 P.push('أنت مدرّس برمجة خصوصي. هديك درس كامل من مسار تعليمي، وعايزك تشرحه لي من الأول بأسلوب مبسط جدًا خطوة بخطوة، بالعربي، وتشرح كل سطر كود.');
 P.push('');
 P.push('## المسار: '+name);
 P.push('## الدرس: '+(L.titleAr||'')+(L.titleEn?' — '+L.titleEn:''));
 if(L.difficulty)P.push('## المستوى: '+(V3LV[L.difficulty]||L.difficulty)+(L.level!==undefined?' · '+(V3LEVELS[L.level]||('المستوى '+L.level)):''));
 if(L.estimatedMinutes)P.push('## الوقت المتوقع: '+L.estimatedMinutes+' دقيقة');
 P.push('');
 add('## مقدمة الدرس',L.introduction);
 add('## الفكرة الأساسية (ما هو المفهوم؟)',L.what+(L.termEn?'\nالمصطلح بالإنجليزي: '+L.termEn:''));
 add('## ليه محتاجينه؟',L.why);
 if(L.analogy){
  var an=L.analogy;
  if(an.text)add('## تشبيه من الحياة',an.text);
  if(an.examples&&an.examples.length)add('## تشبيهات إضافية',an.examples.map(function(e){return '- '+e.scene+' ⇒ '+e.maps}).join('\n'));
  if(an.limits)add('## حدود التشبيه',an.limits);
 }
 if(L.terms&&L.terms.length)add('## مصطلحات الدرس',L.terms.map(function(t){return '- '+t.ar+' ('+t.en+'): '+(t.meaning||'')}).join('\n'));
 if(L.syntax){
  var sy='```'+(L.syntax.lang||'')+'\n'+(L.syntax.code||'')+'\n```';
  if(L.syntax.notes&&L.syntax.notes.length)sy+='\n'+L.syntax.notes.map(function(n){return '- '+n}).join('\n');
  add('## الصيغة (Syntax)',sy);
 }
 var exs=v3arr(L.examples);
 if(exs.length){
  var exb=[];
  exs.forEach(function(e,i2){
   var b='### مثال '+(i2+1)+': '+(e.title||'');
   if(e.objective)b+='\nالهدف: '+e.objective;
   if(e.code)b+='\n```'+(e.lang||'')+'\n'+e.code+'\n```';
   if(e.lines&&e.lines.length)b+='\nشرح سطر بسطر:\n'+e.lines.map(function(p2){return '- '+p2[0]+' ⇒ '+p2[1]}).join('\n');
   if(e.output)b+='\nالناتج:\n'+e.output;
   if(e.experiments&&e.experiments.length)b+='\nجرّب تغيّر:\n'+e.experiments.map(function(x){var ch=Array.isArray(x)?x[0]:x.change,rs=Array.isArray(x)?x[1]:x.result;return '- '+ch+' ⇒ '+rs}).join('\n');
   exb.push(b);
  });
  add('## أمثلة الكود وشرحها',exb.join('\n\n'));
 }
 var mis=v3arr(L.mistakes);
 if(mis.length)add('## الأخطاء الشائعة',mis.map(function(m){
  var b='### '+(m.title||'');
  if(m.wrong)b+='\nكود غلط:\n```'+(m.lang||'')+'\n'+m.wrong+'\n```';
  if(m.whyWrong)b+='\nليه غلط: '+m.whyWrong;
  if(m.error)b+='\nاللي بيحصل: '+m.error;
  if(m.right)b+='\nالكود الصح:\n```'+(m.lang||'')+'\n'+m.right+'\n```';
  if(m.prevent)b+='\nإزاي تمنعه: '+m.prevent;
  return b;
 }).join('\n\n'));
 if(L.bestPractices)add('## أفضل الممارسات','لازم:\n'+v3arr(L.bestPractices.must).map(function(t){return '- '+t}).join('\n')+'\nيفضل:\n'+v3arr(L.bestPractices.should).map(function(t){return '- '+t}).join('\n'));
 var exc=v3arr(L.exercises);
 if(exc.length)add('## تمارين عملية',exc.map(function(e,i2){return (i2+1)+') '+e.task+(e.hint?'\n   تلميح: '+e.hint:'')}).join('\n'));
 var pr=L.miniProject||{};
 if(pr.title)add('## مشروع صغير',pr.title+(pr.goal?' — '+pr.goal:'')+(v3arr(pr.requirements).length?'\nالمتطلبات:\n'+v3arr(pr.requirements).map(function(t){return '- '+t}).join('\n'):''));
 add('## الملخص',v3arr(L.summary).map(function(t){return '- '+t}).join('\n'));
 P.push('## المطلوب منك');
 P.push('1. اشرح الدرس كله من الأول بأسلوب مبسط جدًا، كأنك بتشرح لحد أول مرة يسمع عن الموضوع، وبالعربي.');
 P.push('2. اربط كل مفهوم بمثال من الحياة اليومية قبل ما تدخل في الكود.');
 P.push('3. اشرح كل سطر كود في الأمثلة، ووضّح إيه اللي بيحصل وإيه اللي هيطلع.');
 P.push('4. لو فيه جزء ناقص أو مختصر في المحتوى اللي فوق، كمّله من عندك وقول إنه إضافة.');
 P.push('5. في الآخر: لخّص الدرس في 5 نقط، واعمل جدول مصطلحات عربي/إنجليزي، وادّيني 3 تمارين متدرجة واسألني أحلّهم واحد واحد.');
 P.push('6. اسألني سؤال تأكيد بعد كل جزء كبير قبل ما تكمّل.');
 return P.join('\n');
}
function v3toast(m){
 var t=document.getElementById('v3toast');
 if(!t){t=document.createElement('div');t.id='v3toast';t.setAttribute('role','status');t.setAttribute('aria-live','polite');document.body.appendChild(t)}
 t.textContent=m;t.classList.add('on');
 clearTimeout(window.__v3tt);window.__v3tt=setTimeout(function(){t.classList.remove('on')},3600);
}
function v3copy(text){
 return new Promise(function(res){
  var done=false;
  function finish(ok){if(done)return;done=true;res(ok)}
  function fallback(){
   var ok=false;
   try{
    var ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');
    ta.style.cssText='position:fixed;top:0;inset-inline-start:0;width:1px;height:1px;padding:0;border:0;opacity:0';
    document.body.appendChild(ta);
    var sel=window.getSelection?window.getSelection():null,prev=(sel&&sel.rangeCount)?sel.getRangeAt(0):null;
    ta.select();ta.setSelectionRange(0,ta.value.length);
    ok=document.execCommand('copy');
    ta.remove();
    if(prev&&sel){sel.removeAllRanges();sel.addRange(prev)}
   }catch(e){ok=false}
   return ok;
  }
  if(navigator.clipboard&&navigator.clipboard.writeText){
   navigator.clipboard.writeText(text).then(function(){finish(true)},function(){finish(fallback())});
  }else finish(fallback());
 });
}
function v3pboxFor(ek){
 var box=document.querySelector('.v3pbox[data-ek="'+ek+'"]');
 if(box&&!box.dataset.filled){box.innerHTML='<pre dir="rtl"></pre>';box.querySelector('pre').textContent=v3promptFor(ek);box.dataset.filled='1'}
 return box;
}
function v3showLabel(ek,open){
 document.querySelectorAll('.v3show[data-ek="'+ek+'"]').forEach(function(b){b.textContent=open?'اخفي البرومبت':'اعرض البرومبت'});
}
window.v3ShowPrompt=function(ek,btn){
 var box=v3pboxFor(ek);if(!box)return;
 box.hidden=!box.hidden;
 v3showLabel(ek,!box.hidden);
};
window.v3Prompt=function(which,ek,btn){
 var txt=v3promptFor(ek);
 if(!txt){v3toast('مش قادر أجهّز البرومبت للدرس ده');return}
 v3copy(txt).then(function(ok){
  if(!ok){var box=v3pboxFor(ek);if(box){box.hidden=false;v3showLabel(ek,true)}
   v3toast('المتصفح رفض النسخ التلقائي — البرومبت تحت، حدده وانسخه');return}
  v3toast(which==='claude'?'✅ البرومبت اتنسخ — الصقه في Claude Code':'✅ البرومبت اتنسخ — الصقه في ChatGPT');
  var bar=(btn&&btn.closest)?btn.closest('.v3askbar'):null;
  if(bar){var a=bar.querySelector('.v3open[data-p="'+which+'"]');if(a)a.classList.add('hot')}
 });
};
function v3askbar(ek){
 var e=esc(ek);
 return '<div class="v3askbar"><span class="v3askbl">🧠 اشرح الدرس على منصتك:</span>'
  +'<button type="button" class="btn v3cp" onclick="v3Prompt(\'claude\',\''+e+'\',this)">📋 Claude Code</button>'
  +'<a class="v3open" data-p="claude" href="https://claude.ai/new" target="_blank" rel="noopener" aria-label="افتح Claude Code في تاب جديد" title="افتح Claude Code">↗</a>'
  +'<button type="button" class="btn v3cp" onclick="v3Prompt(\'chatgpt\',\''+e+'\',this)">📋 ChatGPT</button>'
  +'<a class="v3open" data-p="chatgpt" href="https://chatgpt.com/" target="_blank" rel="noopener" aria-label="افتح ChatGPT في تاب جديد" title="افتح ChatGPT">↗</a>'
  +'<button type="button" class="btn v3show" data-ek="'+e+'" onclick="v3ShowPrompt(\''+e+'\',this)">اعرض البرومبت</button>'
  +'</div><div class="v3pbox" data-ek="'+e+'" hidden></div>';
}
/* the header bar and the lesson-card bar were two font systems; the header's px variables never
   reached the V3 card. Route the header's A-/A+ into the same --fx/--fc state so both controls do
   one thing. Line spacing keeps the v1 handler, whose --rm-lh these rules already read. */
(function(){
 if(window.__v3fsHook)return;window.__v3fsHook=1;
 document.addEventListener('click',function(e){
  var b=(e.target&&e.target.closest)?e.target.closest('#rmBar button[data-k]'):null;
  if(!b||typeof window.__fs!=='function')return;
  var k=b.getAttribute('data-k'),d=parseFloat(b.getAttribute('data-d'))||0;
  if(k!=='text'&&k!=='code')return;
  e.preventDefault();e.stopPropagation();
  window.__fs(k==='text'?'x':'c',d>0?0.1:-0.1);
 },true);
})();

function v3Card(x){
 var L=V3[x.ek];if(!L)return '';
 var S=[];
 S.push(['intro',V3T.intro,v3ps(L.introduction)]);
 S.push(['prereq',V3T.prereq,(L.prerequisites&&L.prerequisites.length)?'<div class="v3prereq">'+L.prerequisites.map(v3link).join('')+'</div>':'<p>مفيش متطلبات سابقة. الدرس ده أول خطوة في المسار.</p>']);
 S.push(['obj',V3T.obj,'<ul class="v3ul">'+v3arr(L.objectives).map(function(o){return '<li>'+v3t(o)+'</li>'}).join('')+'</ul>']);
 S.push(['what',V3T.what,v3ps(L.what)+(L.termEn?'<p class="v3term">المصطلح بالإنجليزي: <b dir="ltr">'+esc(L.termEn)+'</b></p>':'')]);
 S.push(['why',V3T.why,v3ps(L.why)]);
 var an=L.analogy||{},ab=v3ps(an.text);
 if(an.examples&&an.examples.length)ab+='<div class="v3anx">'+an.examples.map(function(e){return '<div class="v3anr"><div class="v3ans">'+v3t(e.scene)+'</div><div class="v3anm">'+v3t(e.maps)+'</div></div>'}).join('')+'</div>';
 if(an.limits)ab+='<p class="v3lim"><b>حدود التشبيه:</b> '+v3t(an.limits)+'</p>';
 if(an.diagram)ab+='<p class="v3diag">'+v3t(an.diagram)+'</p>';
 S.push(['ana',V3T.ana,ab]);
 S.push(['terms',V3T.terms,'<div class="v3gl">'+v3arr(L.terms).map(function(t){return '<div class="r"><dt>'+esc(t.ar)+'</dt><dd dir="ltr">'+esc(t.en)+'</dd><dd>'+v3t(t.meaning)+'</dd></div>'}).join('')+'</div>']);
 S.push(['syn',V3T.syn,v3code(L.syntax.code,L.syntax.lang||'js','الصيغة')+((L.syntax.notes||[]).length?'<ul class="v3ul">'+L.syntax.notes.map(function(n){return '<li>'+v3t(n)+'</li>'}).join('')+'</ul>':'')]);
 S.push(['ex',V3T.ex,v3arr(L.examples).map(v3ex).join('')]);
 S.push(['mis',V3T.mis,v3arr(L.mistakes).map(v3mis).join('')]);
 S.push(['dbg',V3T.dbg,v3tbl(['رسالة الخطأ','معناها','إزاي تصلحها'],v3arr(L.debugging).map(function(d){return [d.error,d.meaning,d.fix]}))]);
 S.push(['best',V3T.best,'<div class="v3best"><div><h5>لازم (Must)</h5><ul class="v3ul">'+(L.bestPractices.must||[]).map(function(t){return '<li>'+v3t(t)+'</li>'}).join('')+'</ul></div><div><h5>يفضل (Should)</h5><ul class="v3ul">'+((L.bestPractices.should||[]).map(function(t){return '<li>'+v3t(t)+'</li>'}).join('')||'<li>لا يوجد</li>')+'</ul></div></div>']);
 S.push(['cmp',V3T.cmp,v3tbl(['الأول','التاني','إمتى تستخدم كل واحد'],v3arr(L.comparisons).map(function(c){return [c.a,c.b,c.when]}))]);
 S.push(['exc',V3T.exc,v3arr(L.exercises).map(function(e,i){return '<div class="v3ex"><div class="v3exh"><b>تمرين '+(i+1)+'</b><span class="v3badge b-'+esc(e.level)+'">'+esc(V3LV[e.level]||e.level)+'</span></div><p>'+v3t(e.task)+'</p><details class="v3det"><summary>💡 تلميح</summary><p>'+v3t(e.hint)+'</p></details><details class="v3det"><summary>✅ الحل</summary>'+v3sol(e.solution)+'</details></div>'}).join('')]);
 S.push(['quiz',V3T.quiz,'<p class="v3qlead">اختبر نفسك في الدرس ده:</p>'+v3q(L.quiz||[],x.ek)]);
 var p=L.miniProject||{};
 var pb='<div class="v3proj"><h5>'+v3t(p.title)+'</h5><p>'+v3t(p.goal)+'</p>';
 if(p.requirements&&p.requirements.length)pb+='<b>المتطلبات:</b><ul class="v3ul">'+p.requirements.map(function(t){return '<li>'+v3t(t)+'</li>'}).join('')+'</ul>';
 pb+='<b>خطوات التنفيذ:</b><ol class="v3ul">'+(p.steps||[]).map(function(t){return '<li>'+v3t(t)+'</li>'}).join('')+'</ol>';
 if(p.starter)pb+='<details class="v3det"><summary>🧩 نقطة البداية</summary>'+v3code(p.starter,p.lang||'js','البداية')+'</details>';
 if(p.solution)pb+='<details class="v3det"><summary>✅ الحل المرجعي الكامل</summary>'+v3sol(p.solution)+(p.solutionNotes?'<p>'+v3t(p.solutionNotes)+'</p>':'')+'</details>';
 if(v3arr(p.improvements).length)pb+='<b>تحسينات اختيارية:</b><ul class="v3ul">'+v3arr(p.improvements).map(function(t){return '<li>'+v3t(t)+'</li>'}).join('')+'</ul>';
 pb+='<p><b>الناتج المطلوب:</b> '+v3t(p.deliverable)+'</p></div>';
 S.push(['proj',V3T.proj,pb]);
 var sb='<ul class="v3ul v3sum">'+v3arr(L.summary).map(function(t){return '<li>'+v3t(t)+'</li>'}).join('')+'</ul>';
 if(L.checklist&&L.checklist.length)sb+='<div class="v3chk"><b>✅ قائمة المراجعة قبل ما تكمل:</b><ul class="v3ul">'+L.checklist.map(function(t){return '<li>'+v3t(t)+'</li>'}).join('')+'</ul></div>';
 S.push(['sum',V3T.sum,sb]);
 var rb='<div class="v3gl">'+(L.glossary||[]).map(function(g){return '<div class="r"><dt>'+esc(g.ar)+'</dt><dd dir="ltr">'+esc(g.en)+'</dd><dd>'+v3t(g.meaning)+'</dd></div>'}).join('')+'</div>'
  +'<p class="v3refs"><b>مصادر:</b> '+v3arr(L.references).map(function(r){return '<a href="'+esc(r.url)+'" target="_blank" rel="noopener">'+esc(r.title)+'</a>'}).join(' · ')+'</p>';
 /* The path end outranks the lesson's own note. A nextNote can promise an exit to a roadmap that
    does not exist, and the app knows better than the note: when nextRoadmapStart() is null this is
    the last lesson of the whole path, so the closing line wins and the note is not shown. */
 if(!v3pathEnd(x.ek)&&(L.nextLessonId||L.nextNote))rb+='<p class="v3next">'+(L.nextLessonId?'<b>الدرس التالي:</b> '+v3link(L.nextLessonId):'<b>آخر درس في المسار.</b>')+(L.nextNote?'<br><span class="v3nextn">'+v3t(L.nextNote)+'</span>':'')+'</p>';
 else rb+='<p class="v3next">'+v3endNote(x.ek)+'</p>';
 S.push(['ref',V3T.ref,rb]);
 var base='v3s-'+x.ek.replace(/[^a-z0-9]/gi,'-')+'-';
 var toc=S.map(function(s2){return '<a class="ltoc" href="#'+base+s2[0]+'" onclick="event.preventDefault();var e=document.getElementById(\''+base+s2[0]+'\');if(e)e.scrollIntoView({behavior:\'smooth\',block:\'start\'})">'+s2[1]+'</a>'}).join('');
 var body=S.map(function(s2){return '<section class="lsec v3sec'+(s2[0]==='quiz'?' c-quiz':'')+'" id="'+base+s2[0]+'"><h4>'+s2[1]+'</h4><div class="lp">'+s2[2]+'</div></section>'}).join('');
 var meta='<div class="v3meta"><span class="v3chip lv-'+esc(L.difficulty)+'">'+esc(V3LV[L.difficulty]||L.difficulty)+'</span>'
  +(L.level!==undefined?'<span class="v3chip">'+esc(V3LEVELS[L.level]||('المستوى '+L.level))+'</span>':'')
  +'<span class="v3chip">⏱ ~'+esc(String(L.estimatedMinutes))+' دقيقة</span><span class="v3chip">نسخة المحتوى '+esc(L.contentVersion)+'</span></div>';
 return '<div class="lcard c-long v3card"><div class="lh">📚 درس كامل (محتوى 3.0)'+meta+'</div><div class="lb"><div class="ltocbar">'+toc+'</div>'+body+'</div></div>'}
function v3index(v){
 var t=[v.titleAr,v.titleEn,v.introduction,v.what,v.why,(v.objectives||[]).join(' '),(v.summary||[]).join(' '),(v.terms||[]).map(function(x){return x.ar+' '+x.en+' '+(x.meaning||'')}).join(' ')];
 if(v.syntax){t.push(v.syntax.code||'',(v.syntax.notes||[]).join(' '));}
 (v.examples||[]).forEach(function(e){t.push(e.title||'',e.code||'',e.output||'',(e.lines||[]).map(function(l){return (l[1]||'')}).join(' '))});
 (v.mistakes||[]).forEach(function(m){t.push(m.title||'',m.wrong||'',m.right||'',m.error||'')});
 (v.exercises||[]).forEach(function(e){t.push(e.task||'')});
 (v.quiz||[]).forEach(function(q){t.push(q.q||'',(q.options||[]).join(' '))});
 return t.join(' ').toLowerCase();
}
const V3TXT={};for(const _k in V3){V3TXT[_k]=v3index(V3[_k])}
/* ---------- search over V3 content ----------
   The app ships two search functions: a legacy topic search bound to the top box, and a lesson
   search that also reads V3 text. The box only ever saw the legacy one, so a word that exists
   only in the new lessons returned nothing. This publishes the V3-aware search on the same name
   the input handler resolves, so the box searches what the reader is actually reading. */
window.search=function(q){
 q=(q||'').trim().toLowerCase();
 if(!q){if(typeof go==='function'&&typeof cur!=='undefined')go(cur);return}
 var main=document.querySelector('#main');if(!main)return;
 var hits=[],seen={};
 DATA.forEach(function(r){lessons(r).forEach(function(l,i){
  var hay=[l.title,(l.topic||''),(l.sec||''),(EXPL[l.ek]||''),(V3TXT[l.ek]||'')].join(' ').toLowerCase();
  if(hay.indexOf(q)>=0&&!seen[l.ek]){seen[l.ek]=1;hits.push([r,l,i])}
 })});
 /* the production build ships one JSON per roadmap, so a lesson that has not been opened yet
    has no V3 text in memory. Its entry in the compact search index still matches. */
 function fromIndex(){
  (window.__v3Search||[]).forEach(function(e){
   if(seen[e[0]]||e[1].indexOf(q)<0)return;
   var f=v3find(e[0]);if(!f)return;
   seen[e[0]]=1;hits.push([f[0],f[2],f[1]])
  });
 }
 if(window.__v3Search)fromIndex();
 else if(window.__v3Manifest&&window.__v3Manifest.length){
  main.innerHTML='<p>بيبحث…</p>';
  fetch('v3-data/search.json').then(function(r){return r.json()}).then(function(j){
   window.__v3Search=j;window.search(q)
  }).catch(function(){window.__v3Search=[];window.search(q)});
  return;
 }
 main.innerHTML='<h2>نتائج البحث ('+hits.length+')</h2>'+(hits.length?hits.slice(0,120).map(function(h){
  var r=h[0],l=h[1],i=h[2];
  return '<div class="hit" onclick="jump(\''+r.id+'\','+i+')">'+META[r.id][0]+' <b>'+esc(l.title)+'</b><br><small>'+META[r.id][1]+' · '+esc(l.sec||'')+(l.topic?' › '+esc(l.topic):'')+'</small></div>';
 }).join(''):'<p>مفيش نتائج. جرّب كلمة تانية أو كلمة إنجليزي زي map.</p>');
};
try{window.__v3dbg={v3Card:v3Card,v3ps:v3ps,v3t:v3t}}catch(e){}
const _ltV3=lessonTab;
lessonTab=function(r,dir){
 _ltV3(r,dir);
 var lc=document.querySelector('#lc');if(!lc)return;
 var x=lessons(r)[POS[r.id]||0];if(!V3[x.ek])return;
 var cardHtml;try{cardHtml=v3Card(x)}catch(e){if(window.console)console.error('v3Card failed',x.ek,e&&e.stack||e);return}
 var dead=lc.querySelectorAll('.c-walk,.c-ex,.c-life,.c-long,.c-quiz');
 dead.forEach(function(n){n.remove()});
 var dl=lc.querySelector('.c-doc .lb');
 if(dl){var a=dl.querySelector('a.docbtn');dl.innerHTML='';if(a)dl.appendChild(a)}
 var holder=document.createElement('div');holder.innerHTML=cardHtml;
 var first=holder.firstElementChild;
 var anchor=lc.querySelector('.c-beg')||lc.querySelector('.ltitle');
 if(anchor&&first)anchor.insertAdjacentElement('afterend',first);
 /* The prompt buttons belong at the top of the lesson, next to the font controls. Inside the V3
    card they sat about 1700px down the page, under the beginner block, where nobody scrolls. */
 var _pi=lc.querySelector('.pinfo');
 if(_pi){
  var _old=lc.querySelector('.v3askwrap');if(_old)_old.remove();
  var _wrap=document.createElement('div');_wrap.className='v3askwrap';
  try{_wrap.innerHTML=v3askbar(x.ek);_pi.insertAdjacentElement('afterend',_wrap)}catch(e){}
 }
 /* the legacy lesson view sometimes adds its own quiz/walkthrough cards after we insert the V3
    card, which left a quiz whose questions did not belong to the lesson. Watch the container and
    drop any legacy card that appears later. */
 try{window.v3restore()}catch(e){}
 if(window.__v3obs){window.__v3obs.disconnect()}
 window.__v3obs=new MutationObserver(function(muts){
  muts.forEach(function(m){Array.prototype.forEach.call(m.addedNodes,function(n){
   if(!n||n.nodeType!==1||!n.classList)return;
   if(n.classList.contains('v3card'))return;
   if(n.classList.contains('c-quiz')||n.classList.contains('c-walk')||n.classList.contains('c-ex')||n.classList.contains('c-life'))n.remove();
  })});
 });
 window.__v3obs.observe(lc,{childList:true});
};
