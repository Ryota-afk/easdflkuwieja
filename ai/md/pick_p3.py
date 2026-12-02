# 番号3の結果から、構築ごとに一番勝った入れ替えを選び、アで作る構築を書き出す
# 使い方: python3 pick_p3.py <番号3の結果フォルダ> <計画> <出力>
import json,os,sys,glob
here=os.path.dirname(os.path.abspath(__file__)); src,planF,outp=sys.argv[1:4]
FQ=json.load(open(os.path.join(here,'freq_elems.json'))); T=json.load(open(os.path.join(here,'..','data','teams_m7.json')))
plan=json.load(open(planF)); R={}
for f in glob.glob(os.path.join(src,'*.jsonl')):
    for l in open(f):
        d=json.loads(l)
        if d['phase']!='P3': continue
        R[d['key']]=(d['wins'],d['games'])
out=[]
for p in plan:
    t=next(x for x in T if x['rank']==p['rank']); f=FQ[p['fid']]
    best=max(p['slots'],key=lambda s:(R.get(f"{p['rank']}|{p['fid']}|{s}",(0,1))[0]/max(1,R.get(f"{p['rank']}|{p['fid']}|{s}",(0,1))[1]),-s))
    mons=[dict(m) for m in t['mons']]
    if f['kind']=='poke': mons[best]={**f['set'],'jp':None}
    else: mons[best]={**mons[best],'item':f['name']}
    out.append({'rank':p['rank'],'from_rank':p['rank'],'fid':p['fid'],'element':f['name'],'slot':best,
                'tried':{s:R.get(f"{p['rank']}|{p['fid']}|{s}") for s in p['slots']},'mons':mons})
json.dump(out,open(outp,'w'),ensure_ascii=False,indent=1); print('アで作る構築',len(out))
