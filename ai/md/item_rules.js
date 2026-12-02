// 番号1（後半）：新しい持ち物8個を、M-Cの206構築のどのポケモンに持たせられるかの決まり
// 持ち物だけを替え、技・性格・能力ポイントは変えない。メガストーンを持つポケモンは対象外
const S=require('../sim'); const Dex=require(S.PSROOT).Dex.mod('champions'); const fs=require('fs');
const T=JSON.parse(fs.readFileSync(__dirname+'/../data/teams_m7.json'));
const cat=s=>{ const ms=s.moves.map(m=>Dex.moves.get(m)); return {phys:ms.filter(m=>m.category==='Physical').length,spec:ms.filter(m=>m.category==='Special').length,stat:ms.filter(m=>m.category==='Status').length}; };
const types=s=>Dex.species.get(s.species).types; const ab=s=>Dex.abilities.get(s.ability||Dex.species.get(s.species).abilities[0]).name;
const hasFacade=s=>s.moves.some(m=>Dex.moves.get(m).id==='facade');
const RULES={
  'Choice Band':  {jp:'こだわりハチマキ',ok:s=>{const c=cat(s);return c.stat===0&&c.phys>=3;},why:'変化技が無く、物理技が3つ以上'},
  'Choice Specs': {jp:'こだわりメガネ',ok:s=>{const c=cat(s);return c.stat===0&&c.spec>=3;},why:'変化技が無く、特殊技が3つ以上'},
  'Assault Vest': {jp:'とつげきチョッキ',ok:s=>cat(s).stat===0,why:'変化技が無い'},
  'Weakness Policy':{jp:'じゃくてんほけん',ok:s=>(s.evs.hp||0)>=16&&cat(s).phys+cat(s).spec>=2,why:'HPに16以上振っていて、攻撃技が2つ以上'},
  'Flame Orb':    {jp:'かえんだま',ok:s=>!types(s).includes('Fire')&&(['Guts','Flare Boost','Quick Feet','Marvel Scale'].includes(ab(s))||hasFacade(s)),why:'こんじょう等の特性か、からげんきを持つ（ほのおタイプを除く）'},
  'Toxic Orb':    {jp:'どくどくだま',ok:s=>!types(s).includes('Poison')&&!types(s).includes('Steel')&&(['Poison Heal','Toxic Boost','Guts','Quick Feet','Marvel Scale'].includes(ab(s))||hasFacade(s)),why:'ポイズンヒール等の特性か、からげんきを持つ（どく・はがねタイプを除く）'},
  'Mirror Herb':  {jp:'ものまねハーブ',ok:s=>cat(s).phys+cat(s).spec>=2,why:'攻撃技が2つ以上'},
  'Adrenaline Orb':{jp:'アドレナリンオーブ',ok:s=>cat(s).phys+cat(s).spec>=2,why:'攻撃技が2つ以上'},
};
// 同じ型（種族・持ち物以外すべて同じ）はまとめて、出てくる回数を数える
const pool=new Map();
for(const t of T) t.mons.forEach((m,i)=>{ if(Dex.items.get(m.item).megaStone) return;
  for(const [it,r] of Object.entries(RULES)){ if(!r.ok(m)) continue; const key=JSON.stringify([m.species,m.ability,m.nature,m.evs,[...m.moves].sort(),it]);
    const x=pool.get(key)||{item:it,jp:m.jp,from:m.item,set:{species:m.species,item:it,ability:m.ability,nature:m.nature,evs:m.evs,moves:m.moves,level:50},count:0,where:[]}; x.count++; x.where.push([t.rank,i]); pool.set(key,x); } });
const out=[...pool.values()].sort((a,b)=>b.count-a.count);
fs.writeFileSync(__dirname+'/item_variants.json',JSON.stringify({rules:Object.fromEntries(Object.entries(RULES).map(([k,v])=>[k,{jp:v.jp,why:v.why}])),variants:out},null,1));
for(const [it,r] of Object.entries(RULES)){ const v=out.filter(x=>x.item===it); console.log(`${r.jp}：${r.why}｜持てる型 ${v.length}・構築の枠 ${v.reduce((a,x)=>a+x.count,0)}｜多い順 ${v.slice(0,5).map(x=>x.jp+'('+x.from+')×'+x.count).join(' ')}`); }
