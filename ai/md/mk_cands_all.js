// 番号6以降で使う型の候補：cands_md.txt＋環境エの構築の型（同じ型は回数を数える）
const C=require('./common'); const {toSet,T}=C; const fs=require('fs'); const {pkmn,U}=require('../pe_conv');
const E=JSON.parse(fs.readFileSync(__dirname+'/envE_teams.json')); const M=new Map(); const dummy=toSet(T[0].mons[0]);
for(const t of E) for(const m of t.mons){ const k=JSON.stringify([m.species,m.item,m.ability,m.nature,m.evs,[...m.moves].sort()]);
  if(M.has(k)){ M.get(k).n++; continue; } const b=C.S.newBattle([toSet(m)],[dummy],[1,1,1,1]); const p=b.p1.pokemon[0]; M.set(k,{n:1,line:[U(p.species.id),null,pkmn(p)]}); }
const extra=[...M.values()].map(x=>`${x.line[0]}\t${x.n}\t${x.line[2]}`);
fs.writeFileSync(__dirname+'/cands_md_all.txt',fs.readFileSync(__dirname+'/cands_md.txt','utf8').trimEnd()+'\n'+extra.join('\n')+'\n'); console.log('環境エの型',extra.length);
