// 番号2・3で打つ試合の行を作る
//   node gen_md.js P2 <範囲k> <範囲の数K> <試合数n> <種>        … 要素ごとに、共通の5体の組2つ（段階1と同じ）に入れて、M-Cの206構築と打つ。要素は必ず選出
//   node gen_md.js P3 <範囲k> <範囲の数K> <試合数n> <種> <計画>  … 計画 [{rank,fid,slots}] の各候補で入れ替えた構築を、M-Cの206構築と打つ。入れた枠は必ず選出
//   node gen_md.js P4 <中心の番号> <組の分け数> <試合数n> <種> <組の範囲>  … 番号4（中心＋単位2つ）
//   node gen_md.js P6 <範囲k> <範囲の数K> <試合数n> <種> <構築ファイル>  … 番号6（3体の組20通り）
// 出力：1行目にJSON（各試合の key・swap）、2行目以降に pegame の入力行
const C=require('./common'); const {Dex,T,toSet,base,makeRng,gameLine}=C; const fs=require('fs');
const [mode,kS,KS,nS,seedS,planF]=process.argv.slice(2); const k=+kS,K=+KS,n=+nS; const R=makeRng(+seedS);
const EL=JSON.parse(fs.readFileSync(__dirname+'/elements.json')); const FQ=JSON.parse(fs.readFileSync(__dirname+'/freq_elems.json'));
const SH=JSON.parse(fs.readFileSync(__dirname+'/../megascr/shells.json'));
const meta=[], lines=[]; let g=0;
const conflict=(a,b)=>base(a)===base(b)||Dex.items.get(a.item).id===Dex.items.get(b.item).id;
if(mode==='P2'){
  for(const e of EL){ if(e.id%K!==k) continue;
    for(const sh of ['shell1','shell2']){
      const mem=SH[sh].map(toSet); const alt=toSet(SH[sh+'_alt']);
      const team=[e.set]; for(const m of mem){ if(conflict(m,e.set)){ if(!conflict(alt,e.set)&&!team.some(x=>conflict(x,alt))) team.push(alt); } else team.push(m); }
      for(let i=0;i<n;i++){ const x=gameLine(team,0,g++,R); lines.push(x.line); meta.push({key:`${e.id}|${sh}`,swap:x.swap,rank:x.rank,kind:x.kind}); } } }
} else if(mode==='P4'){
  // 番号4：中心（新ポケモン24体＋新メガ4体、各1型目）＋M-Cの構築の単位2つの3体で、M-Cの206構築と打つ。中心の番号 c は引数の範囲kで、組は kk/KK で分ける
  const UN=JSON.parse(fs.readFileSync(__dirname+'/../megascr/units.json')); const CE=JSON.parse(fs.readFileSync(__dirname+'/centers.json'));
  // 使い方: P4 <中心の番号> <組の分け数> <試合数> <種> <組の範囲>
  const c=k, KK=K, kk=+(planF||0); const ctr=CE[c].set; const U=UN.map(u=>toSet(u.set));
  const ok=U.map((u,i)=>i).filter(i=>!conflict(U[i],ctr));
  const pairs=[]; for(let a=0;a<ok.length;a++) for(let b=a+1;b<ok.length;b++){ if(UN[ok[a]].jp===UN[ok[b]].jp||conflict(U[ok[a]],U[ok[b]])) continue; pairs.push([ok[a],ok[b]]); }
  pairs.forEach(([a,b],pi)=>{ if(pi%KK!==kk) return; const trio=[ctr,U[a],U[b]];
    for(let i=0;i<n;i++){ const x=gameLine(trio,0,g++,R); lines.push(x.line); meta.push({key:`${c}|${a}|${b}`,swap:x.swap,rank:x.rank,kind:x.kind}); } });
} else if(mode==='P6'){
  // 番号6：記事がない構築ごとに、3体の組20通りを n 試合ずつ、M-Cの206構築と打つ（基本選出を決めるため）。先発はランダム
  const TM=JSON.parse(fs.readFileSync(planF)); const TRIOS=[]; for(let a=0;a<6;a++) for(let b=a+1;b<6;b++) for(let c=b+1;c<6;c++) TRIOS.push([a,b,c]);
  TM.forEach((tm,ti)=>{ if(ti%K!==k) return; const mons=tm.mons.map(toSet);
    TRIOS.forEach((tr,j)=>{ if(tr.some(i=>i>=mons.length)) return; const sub=tr.map(i=>mons[i]);
      for(let i=0;i<n;i++){ const x=gameLine(sub,0,g++,R,undefined,mons); lines.push(x.line); meta.push({key:`${tm.tid}|${j}`,swap:x.swap,rank:x.rank,kind:x.kind}); } }); });
} else if(mode==='P3'){
  const plan=JSON.parse(fs.readFileSync(planF));
  plan.forEach((p,pi)=>{ if(pi%K!==k) return; const t=T.find(x=>x.rank===p.rank); const f=FQ[p.fid];
    for(const slot of p.slots){ const mons=t.mons.map(toSet);
      mons[slot]=f.kind==='poke'?{...f.set}:{...mons[slot],item:f.name};
      for(let i=0;i<n;i++){ const x=gameLine(mons,slot,g++,R); lines.push(x.line); meta.push({key:`${p.rank}|${p.fid}|${slot}`,swap:x.swap,rank:x.rank,kind:x.kind}); } } });
}
console.log(JSON.stringify(meta)); console.log(lines.join('\n'));
