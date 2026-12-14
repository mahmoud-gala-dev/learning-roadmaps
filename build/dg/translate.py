# -*- coding: utf-8 -*-
import sys,json,re,collections
sys.path.insert(0,'/tmp/lr/build/dg')
import terms

CONCEPT = set("""page scroll request response render query result app client build route handler view
user state input merge cache server store props action event output form model class controller
session feature test token browser file files data error queue worker job task hook effect reducer
dispatch migration schema seed factory params status header headers body method endpoint resource auth
permission role policy gate guard cookie cookies hash validation exception loop array object string
number boolean function promise module modules import export column row rows database package provider
container binding mock coverage deploy deployment proxy image volume branch branches remote origin
upstream rebase squash conflict conflicts release review approve fork clone revert restore plugin plugins
theme themes shortcode widget option options nonce capability capabilities admin settings menu block blocks
pattern template cron locale translation debug performance monitoring analytics optimization compression
stream buffer cluster resolver router path directory directories upload download dependencies dependency
context slice thunk preview production development bundle chunk interface namespace composer closure
injection aggregate aliases listener listeners middleware controller reducer selector atom mutation
endpoint header payload request response session cookie cache queue worker process thread socket channel
reducer state props effect""".split())

AMBIG_SINGLE = set("""on off or and the of to in at by with from a an is are was were be""".split())

TOKEN = re.compile(r'[A-Za-z][A-Za-z0-9_.\-\/]*')
CODE_CHARS = re.compile(r'[{};$=<>]|::')
AR = re.compile(r'[\u0600-\u06FF]')

def phrases_for(words):
    """greedy longest phrase match over list of (word) tokens"""
    out=[];i=0
    while i < len(words):
        matched=False
        for n in (4,3,2):
            if i+n<=len(words):
                key=' '.join(w.lower() for w in words[i:i+n])
                if key in terms.PHRASES:
                    out.append(terms.PHRASES[key]); i+=n; matched=True; break
        if matched: continue
        w=words[i]; lw=w.lower()
        if lw in terms.PHRASES and len(w.split())>1:
            out.append(terms.PHRASES[lw])
        elif lw in AMBIG_SINGLE:
            out.append('`%s`'%w)
        elif lw in terms.WORDS and (lw in CONCEPT or len(words)>1):
            out.append(terms.WORDS[lw])
        elif lw in terms.WORDS and lw in CONCEPT:
            out.append(terms.WORDS[lw])
        else:
            out.append('`%s`'%w)
        i+=1
    return out

def translate(label):
    lab=str(label).strip()
    if not re.search(r'[A-Za-z]',lab): return lab
    if (CODE_CHARS.search(lab) or lab.startswith('/')) and not AR.search(lab):
        return '`%s`'%lab
    # split keeping separators; process latin runs
    parts=re.split(r'([A-Za-z][A-Za-z0-9_.\-\/]*(?:\s+[A-Za-z][A-Za-z0-9_.\-\/]*)*)',lab)
    out=[]
    for p in parts:
        if not p: continue
        if re.fullmatch(r'[A-Za-z][A-Za-z0-9_.\-\/]*(?:\s+[A-Za-z][A-Za-z0-9_.\-\/]*)*',p):
            words=p.split()
            if len(words)==1:
                lw=words[0].lower()
                if lw in AMBIG_SINGLE:
                    out.append('`%s`'%words[0])
                elif lw in terms.PHRASES:
                    out.append(terms.PHRASES[lw])
                elif lw in terms.WORDS:
                    out.append(terms.WORDS[lw])
                else:
                    out.append('`%s`'%words[0])
            else:
                outs=phrases_for(words)
                if len(outs)>1 and all(x and not x.startswith('`') for x in outs):
                    outs=list(reversed(outs))
                    if outs and outs[0].startswith('ال'): outs[0]=outs[0][2:]
                out.extend(outs)
        else:
            out.append(p)
    res=' '.join(x.strip() for x in out if x and x.strip())
    res=re.sub(r'\s{2,}',' ',res)
    res=re.sub(r'\s+([،.)(])',r'\1',res)
    return res.strip()

if __name__=='__main__':
    d=json.load(open('/tmp/diag.json',encoding='utf-8'))
    new={}
    for ek,v in d.items():
        v2=dict(v)
        if 'n' in v: v2['n']=[translate(x) for x in v['n']]
        if 'cap' in v: v2['cap']=translate(v['cap'])
        new[ek]=v2
    json.dump(new,open('/tmp/diag_ar.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
    chip=mixed=pure=0
    for ek,v in new.items():
        for lab in v.get('n',[]):
            hc='`' in lab; ha=bool(AR.search(lab))
            if hc and not ha: chip+=1
            elif hc and ha: mixed+=1
            elif ha: pure+=1
    print('pure arabic',pure,'mixed',mixed,'pure chip',chip)
