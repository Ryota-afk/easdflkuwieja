// 番号2・3の材料を作る（手元で1回だけ）
//  elements.json  … 番号2で強さを測る要素：新ポケモン・新メガの型（42）と、新しい持ち物を持たせた型（持ち物ごとに、M-Cの構築で多い順に最大10）
//  freq_elems.json … 番号3で頻度を決める単位：新ポケモン・新メガの型（42）と、新しい持ち物（6）。持ち物の勝率は、測った持ち主の平均
//  swap_cands.json … 206構築×頻度の単位ごとに、入れ替え先の候補（最大3）。決まり：
//     新ポケモン：メガストーンを持たない枠のうち、入れ替えても同じ種族・同じ持ち物が重ならない枠。攻撃の種類（物理・特殊・変化中心）が同じ枠、次に素早さの振り方（16以上か）が同じ枠を優先
//     新しい持ち物：番号1の決まりで持てる枠（メガストーンを持たない枠）から、種で決まる順に最大3
//  cands_md.txt … 相手から見た型の候補：M-Cの候補＋新ポケモンの型＋新しい持ち物を持たせた型（それぞれ1回分）
const C=require('./common'); const {Dex,T,toSet,base,isMega,makeRng}=C; const fs=require('fs'); const {pkmn,U}=require('../pe_conv');
const MD=JSON.parse(fs.readFileSync(__dirname+'/md_sets.json')); const IV=JSON.parse(fs.readFileSync(__dirname+'/item_variants.json'));
const cat=s=>{ const ms=s.moves.map(m=>Dex.moves.get(m)); const p=ms.filter(m=>m.category==='Physical').length, q=ms.filter(m=>m.category==='Special').length; return p+q<=1?'変化':(p>=q?'物理':'特殊'); };
const fast=s=>(s.evs.spe||0)>=16;
const elements=[]; const freq=[];
for(const e of MD) for(const s of e.sets){ const id=elements.length; elements.push({id,kind:'poke',name:e.name,src:s.src,set:s.set}); freq.push({fid:freq.length,kind:'poke',name:e.name,elements:[id],set:s.set}); }
const items=[...new Set(IV.variants.map(v=>v.item))];
for(const it of items){ const vs=IV.variants.filter(v=>v.item===it).slice(0,10); const ids=[];
  for(const v of vs){ const id=elements.length; elements.push({id,kind:'item',name:`${v.jp}（${it}）`,item:it,from:v.from,set:v.set}); ids.push(id); }
  freq.push({fid:freq.length,kind:'item',name:it,elements:ids}); }
// 番号1の持ち物の決まり（item_rules.js と同じ）
const cat2=s=>{ const ms=s.moves.map(m=>Dex.moves.get(m)); return {phys:ms.filter(m=>m.category==='Physical').length,spec:ms.filter(m=>m.category==='Special').length,stat:ms.filter(m=>m.category==='Status').length}; };
const types=s=>Dex.species.get(s.species).types; const ab=s=>Dex.abilities.get(s.ability||Dex.species.get(s.species).abilities[0]).name; const hasFacade=s=>s.moves.some(m=>Dex.moves.get(m).id==='facade');
const R2=(()=>{ const cat=cat2; return {
  'Choice Band':s=>{const c=cat(s);return c.stat===0&&c.phys>=3;}, 'Choice Specs':s=>{const c=cat(s);return c.stat===0&&c.spec>=3;},
  'Assault Vest':s=>cat(s).stat===0, 'Weakness Policy':s=>(s.evs.hp||0)>=16&&cat(s).phys+cat(s).spec>=2,
  'Flame Orb':s=>!types(s).includes('Fire')&&(['Guts','Flare Boost','Quick Feet','Marvel Scale'].includes(ab(s))||hasFacade(s)),
  'Toxic Orb':s=>!types(s).includes('Poison')&&!types(s).includes('Steel')&&(['Poison Heal','Toxic Boost','Guts','Quick Feet','Marvel Scale'].includes(ab(s))||hasFacade(s)),
  'Mirror Herb':s=>cat(s).phys+cat(s).spec>=2, 'Adrenaline Orb':s=>cat(s).phys+cat(s).spec>=2 }; })();
const legalAfter=(mons,slot,ns)=>{ const t=mons.map((m,i)=>i===slot?ns:m); return new Set(t.map(base)).size===t.length&&new Set(t.map(m=>Dex.items.get(m.item).id)).size===t.length; };
const swap={};
for(const t of T){ const mons=t.mons.map(toSet); const R=makeRng(t.rank*7919+13); const row={};
  for(const f of freq){
    if(f.kind==='poke'){ const e=f.set; const ok=mons.map((m,i)=>i).filter(i=>!isMega(mons[i])&&legalAfter(mons,i,e));
      const sc=i=>(cat(mons[i])===cat(e)?2:0)+(fast(mons[i])===fast(e)?1:0);
      row[f.fid]=ok.map(i=>[sc(i),R.r(),i]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]).slice(0,3).map(x=>x[2]); }
    else { const ok=mons.map((m,i)=>i).filter(i=>!isMega(mons[i])&&R2[f.name](mons[i])&&legalAfter(mons,i,{...mons[i],item:f.name}));
      row[f.fid]=R.shuffle(ok).slice(0,3); } }
  swap[t.rank]=row; }
fs.writeFileSync(__dirname+'/elements.json',JSON.stringify(elements,null,1));
fs.writeFileSync(__dirname+'/freq_elems.json',JSON.stringify(freq,null,1));
fs.writeFileSync(__dirname+'/swap_cands.json',JSON.stringify(swap));
// 型の候補
const dummy=toSet(T[0].mons[0]); const extra=[];
for(const e of elements){ const b=C.S.newBattle([e.set],[dummy],[1,1,1,1]); const p=b.p1.pokemon[0]; extra.push(`${U(p.species.id)}\t1\t${pkmn(p)}`); }
fs.writeFileSync(__dirname+'/cands_md.txt',fs.readFileSync(__dirname+'/../megascr/cands_mega.txt','utf8').trimEnd()+'\n'+extra.join('\n')+'\n');
const empty=Object.values(swap).flatMap(r=>Object.values(r)).filter(x=>!x.length).length;
console.log('要素',elements.length,'（新ポケモン',elements.filter(e=>e.kind==='poke').length,'・持ち物',elements.filter(e=>e.kind==='item').length,'）頻度の単位',freq.length,'入れ替え候補が無い組',empty,'/',206*freq.length);
for(const f of freq.filter(f=>f.kind==='item')) console.log(f.name,'候補がある構築',Object.values(swap).filter(r=>r[f.fid].length).length);
