# 番号4の結果から、中心ごとに味方5体を選び、イで作る構築を書き出す（段階2の team.py と同じ方法）
# 組の勝率 ≈ 全体 + 単位ごとの上乗せ（最小二乗）。実測と8試合分ずつ混ぜた見積もりで、上乗せ上位30単位から、
# 中心と持ち物・種族が重ならない5体の組のうち、10組の平均が最大のものを選ぶ
# 使い方: python3 team_p4.py <番号4の結果フォルダ> <出力>
import json,os,sys,glob,itertools,collections
here=os.path.dirname(os.path.abspath(__file__)); src,outp=sys.argv[1:3]
UN=json.load(open(os.path.join(here,'..','megascr','units.json'))); CE=json.load(open(os.path.join(here,'centers.json')))
R=collections.defaultdict(list)
for f in glob.glob(os.path.join(src,'*.jsonl')):
    for l in open(f):
        d=json.loads(l)
        if d['phase']!='P4': continue
        c,a,b=map(int,d['key'].split('|')); R[c].append((a,b,d['wins'],d['games']))
sp=lambda i:UN[i]['set']['species']
def norm(x): return x.lower().replace(' ','').replace('-','')
out=[]
for c,ce in enumerate(CE):
    rows=R.get(c,[])
    if not rows: continue
    W=sum(r[2] for r in rows); G=sum(r[3] for r in rows); mu=W/G; u=collections.defaultdict(float)
    for _ in range(50):
        acc=collections.defaultdict(lambda:[0.0,0])
        for a,b,w,g in rows:
            for x,y in ((a,b),(b,a)): acc[x][0]+=w-g*(mu+u[y]); acc[x][1]+=g
        for x,(s,n) in acc.items(): u[x]=s/n
    est={}
    for a,b,w,g in rows: pr=mu+u[a]+u[b]; est[(a,b)]=est[(b,a)]=(w+8*pr)/(g+8)
    pool=sorted(u,key=lambda x:-u[x])[:30]; cit=norm(ce['set']['item'])
    best=None
    for team in itertools.combinations(pool,5):
        if len({norm(UN[i]['item']) for i in team}|{cit})!=6 or len({sp(i) for i in team})!=5: continue
        if not all((a,b) in est for a,b in itertools.combinations(team,2)): continue
        v=sum(est[(a,b)] for a,b in itertools.combinations(team,2))/10
        if best is None or v>best[0]: best=(v,team)
    if not best: continue
    v,team=best
    mons=[{**ce['set'],'jp':None}]+[{**UN[i]['set'],'jp':UN[i]['jp']} for i in team]
    out.append({'tid':f'I:{c}','center':ce['name'],'mu':mu,'team_val':v,'units':list(team),'mons':mons})
    print(ce['name'],f'全組平均{mu*100:.1f}',' / '.join(f"{UN[i]['jp']}({UN[i]['item']}) {u[i]*100:+.1f}" for i in team),flush=True)
json.dump(out,open(outp,'w'),ensure_ascii=False,indent=1); print('イで作る構築',len(out))
