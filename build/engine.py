import json,re,glob,math,collections,os
ROOT='/tmp/lr'
lessons=json.load(open('/tmp/lessons2.json',encoding='utf-8'))
old=json.load(open('/tmp/data.json',encoding='utf-8'))
EXPL0,EXMP0,DOCS0,QUIZ0=old['EXPL'],old['EXMP'],old['DOCS'],old['QUIZ']
tmap={'django_roadmap':'django','git_roadmap':'git','javascript_roadmap':'js','laravel_roadmap':'laravel','nextjs_roadmap':'next','nodejs_roadmap':'node','php_roadmap':'php','react_roadmap':'react','wordpress_plugins_roadmap':'wp'}
# ---- v2 index ----
V2={}
for f in glob.glob(ROOT+'/v2/data/*.json'):
    d=json.load(open(f,encoding='utf-8'))
    if 'sections' not in d: continue
    for s in d['sections']:
        for L in s['lessons']:
            V2[L['id']]=L
def txt(L):
    parts=[L.get('summary',''),L.get('why',''),L.get('theory','')]
    parts+= [json.dumps(e,ensure_ascii=False) for e in (L.get('examples') or [])]
    parts+= [' '.join(L.get('mistakes') or []),' '.join(L.get('bestPractices') or []),json.dumps(L.get('quiz') or [],ensure_ascii=False)]
    return '\n'.join(parts).lower()
VTXT={k:txt(v) for k,v in V2.items()}
STOP=set('''and the for with from into using use your you that this what when how why not all any can has have was were are is be it its of to in on at by or vs best practices practice guide basics basic introduction intro overview advanced فهم شرح اساسيات أساسيات مقدمة نظرة عامة متقدم المتقدم و في مع من إلى على عن بين داخل باستخدام دليل استخدام كيفية انواع أنواع'''.split())
def kws(t):
    t=t.lower(); out=set()
    for raw in re.findall(r'[a-z0-9_\.\+\=\!\<\>\&\|\{\}\(\)\-\*/:%#@]+',t):
        if re.fullmatch(r'[\W_]+',raw):
            if len(raw)>1: out.add(raw)
            continue
        for part in raw.split('_'):
            if not part: continue
            for w in re.findall(r'[a-z]+|\d+',part):
                if len(w)>=2: out.add(w)
            if len(part)>=2: out.add(part)
    return {w for w in out if w not in STOP}
legacy=json.load(open(ROOT+'/v2/data/legacy-map.json',encoding='utf-8'))['map']
old2new={}
for new,olds in legacy.items():
    for o in olds: old2new.setdefault(o,[]).append(new)
# idf per tech over v2 lessons
idf={}
for t in set(tmap.values()):
    n=sum(1 for k in VTXT if k.startswith(t+'/'))
    df=collections.Counter()
    for k,v in VTXT.items():
        if not k.startswith(t+'/'): continue
        for w in set(re.findall(r'[a-z0-9]+',v)): df[w]+=1
    idf[t]={w:math.log(1+n/max(1,c)) for w,c in df.items()}
def pick(L):
    t=tmap[L['rm']]
    pk=kws(L['title']); tk=kws(L['topTitle'])
    cands=[k for k in V2 if k.startswith(t+'/')]
    best=None;bs=-1
    for c in cands:
        v=V2[c]; title=(v['title']['en']+' '+v['title']['ar']).lower()
        tmatch=sum(1 for w in pk if w in title)
        body=VTXT[c]
        cov=sum(1 for w in pk if w in body)
        s=tmatch*3+cov+ (0.5*sum(1 for w in tk if w in body)/max(1,len(tk)))
        if L['oldkey'] in old2new and c in old2new[L['oldkey']]: s+=6
        if s>bs: bs=s;best=c
    ok=False
    if best:
        v=V2[best]; title=(v['title']['en']+' '+v['title']['ar']).lower()
        tmatch=sum(1 for w in pk if w in title)
        cov=sum(1 for w in pk if w in VTXT[best])
        ok = tmatch>0 or (pk and cov/max(1,len(pk))>=0.6) or (L['oldkey'] in old2new and best in old2new[L['oldkey']])
    return (best if ok else None), (bs if ok else None), sorted(pk)
def slice_for(L):
    best,sc,pk=pick(L)
    if not best: return None
    v=V2[best]; t=tmap[L['rm']]
    def s(p): 
        pl=p.lower(); return sum(idf[t].get(w,1.0) for w in pk if w in pl)
    paras=[p.strip() for p in (v.get('theory') or '').split('\n\n') if len(p.strip())>60]
    scored=sorted(((s(p),i,p) for i,p in enumerate(paras)),reverse=True)
    chosen=[p for sc2,i,p in scored if sc2>0][:4]
    if len(chosen)<2:
        for p in paras:
            if p not in chosen: chosen.append(p)
            if len(chosen)>=2: break
    exs=v.get('examples') or []
    ex=None
    for e in exs:
        if any(w in e['code'].lower() for w in pk): ex=e;break
    if not ex and exs: ex=exs[0]
    qs=v.get('quiz') or []
    q=None
    for qq in qs:
        if any(w in (qq['q']+qq.get('explain','')).lower() for w in pk): q=qq;break
    if not q and qs: q=qs[0]
    mists=v.get('mistakes') or []
    return {'v2':best,'score':sc,'paras':chosen,'ex':ex,'quiz':q,'mistakes':mists[:4],
            'doc':(v.get('source') or {}).get('url'),'title':v['title']}
if __name__=='__main__':
    report={}
    for L in lessons:
        r=slice_for(L)
        report[L['oldkey']]={'title':L['title'],'topic':L['topTitle'],'rm':L['rm'],
            'v2':(r or {}).get('v2'),'nparas':len((r or {}).get('paras') or []),'paras':(r or {}).get('paras'),
            'ex':(r or {}).get('ex'),'quiz':(r or {}).get('quiz'),'mistakes':(r or {}).get('mistakes'),'doc':(r or {}).get('doc')}
    json.dump(report,open('/tmp/lr/build/slices.json','w'),ensure_ascii=False)
    covered=[k for k,v in report.items() if v['v2']]
    print('covered',len(covered),'uncovered',len(report)-len(covered))
    print(collections.Counter(v['rm'] for v in report.values() if not v['v2']))
