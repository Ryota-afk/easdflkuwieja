# 番号2の結果から、頻度の単位ごとの勝率を出し、勝率に比例した頻度で、206構築それぞれに入れる新要素を1つ選ぶ（種で決まる）
# 使い方: python3 plan_p3.py <番号2の結果フォルダ> <計画の出力>
import json,os,sys,glob,random
here=os.path.dirname(os.path.abspath(__file__)); src,outp=sys.argv[1:3]
FQ=json.load(open(os.path.join(here,'freq_elems.json'))); SW=json.load(open(os.path.join(here,'swap_cands.json')))
W={}
for f in glob.glob(os.path.join(src,'*.jsonl')):
    for l in open(f):
        d=json.loads(l)
        if d['phase']!='P2': continue
        e=int(d['key'].split('|')[0]); x=W.setdefault(e,[0.0,0]); x[0]+=d['wins']; x[1]+=d['games']
wr={e:w/g for e,(w,g) in W.items() if g}
fw={}
for f in FQ:
    v=[wr[e] for e in f['elements'] if e in wr]
    if v: fw[f['fid']]=sum(v)/len(v)
rng=random.Random(20261202); plan=[]
for rank,row in SW.items():
    ok=[fid for fid in fw if row.get(str(fid))]
    fid=rng.choices(ok,weights=[fw[x] for x in ok])[0]
    plan.append({'rank':int(rank),'fid':fid,'slots':row[str(fid)]})
json.dump(plan,open(outp,'w'))
json.dump({'element_wr':wr,'freq_wr':fw},open(os.path.splitext(outp)[0]+'_wr.json','w'),ensure_ascii=False,indent=1)
print('構築',len(plan),'候補の数',sum(len(p['slots']) for p in plan))
