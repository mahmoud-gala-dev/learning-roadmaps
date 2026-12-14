# -*- coding: utf-8 -*-
import re,json,sys
sys.path.insert(0,'/tmp/lr/build/dg')
import translate as T
p='/tmp/lr/index.html'
s=open(p,encoding='utf-8').read()
d=json.load(open('/tmp/diag.json',encoding='utf-8'))
new={}
for ek,v in d.items():
    v2=dict(v)
    if 'n' in v: v2['n']=[T.translate(x) for x in v['n']]
    if 'cap' in v: v2['cap']=T.translate(v['cap'])
    new[ek]=v2
json.dump(new,open('/tmp/diag_ar.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
js=json.dumps(new,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
i=s.index('const DIAG=')
depth=0
for k in range(i+len('const DIAG='),len(s)):
    if s[k]=='{':depth+=1
    elif s[k]=='}':
        depth-=1
        if depth==0: end=k+2;break
s=s[:i]+'const DIAG='+js+';'+s[end:]
open(p,'w',encoding='utf-8').write(s)
chip=mixed=pure=0
for ek,v in new.items():
    for lab in v.get('n',[]):
        hc='`' in lab; ha=bool(re.search(r'[\u0600-\u06FF]',lab))
        if hc and not ha: chip+=1
        elif hc and ha: mixed+=1
        elif ha: pure+=1
print('pure arabic',pure,'mixed',mixed,'pure chip',chip,'size',len(s))
