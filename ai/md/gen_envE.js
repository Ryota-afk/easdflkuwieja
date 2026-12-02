// 番号5：環境エの1,000構築。Showdown のチャンピオンズ用ランダム対戦の作り方（同じ弱点・同じタイプの重なりを避ける等）で6体を選ぶ
// 新ポケモン24体と新メガ4体は、番号1の型（技・特性）を作り方の候補に足す。
// レベルは50にそろえ、能力ポイントと性格は段階1と同じ決まり（役割から決める）に置き換える
const S=require('../sim'); const PS=require(S.PSROOT); const Dex=PS.Dex.mod('champions'); const fs=require('fs');
const V=require(S.PSROOT+'/dist/sim/team-validator').TeamValidator.get(S.FORMAT);
const MD=JSON.parse(fs.readFileSync(__dirname+'/md_sets.json'));
const g=PS.Teams.getGenerator('gen9championsrandombattle',[20261202,1,2,3]);
for(const e of MD){ const id=Dex.species.get(e.name).id; const sets=e.sets.map(s=>({role:(s.src.match(/「(.+?)」/)||[,'Fast Attacker'])[1],movepool:s.set.moves,abilities:[s.set.ability]}));
  g.randomSets[id]={level:50,sets}; }
function evsFor(moves,role){
  const ms=moves.map(x=>Dex.moves.get(x)); const phys=ms.filter(m=>m.category==='Physical').length, spec=ms.filter(m=>m.category==='Special').length;
  const main=phys>=spec?'atk':'spa';
  if(phys+spec===0) return {evs:{hp:32,atk:0,def:17,spa:0,spd:17,spe:0},nature:'Bold'};
  const bulky=/Bulky|Support|Wall|Setup/.test(role||'')&&!/Sweeper|Fast/.test(role||'');
  const evs=bulky?{hp:32,atk:0,def:0,spa:0,spd:0,spe:2}:{hp:2,atk:0,def:0,spa:0,spd:0,spe:32}; evs[main]=32;
  return {evs,nature:bulky?(main==='atk'?'Adamant':'Modest'):(main==='atk'?'Jolly':'Timid')};
}
const cat=mv=>{ const ms=mv.map(x=>Dex.moves.get(x)); return {phys:ms.filter(m=>m.category==='Physical').length,spec:ms.filter(m=>m.category==='Special').length,stat:ms.filter(m=>m.category==='Status').length}; };
const legalItem=(x,i)=>!V.validateSet({species:x.species,item:i,ability:x.ability,nature:x.nature,evs:x.evs,moves:x.moves,level:50},{});
// 役割ごとの持ち物の候補（上から順に使う）。こだわり系は変化技が無いときだけ
const PHYS=['Life Orb','Choice Band','Choice Scarf','Focus Sash','Expert Belt','Sitrus Berry','Lum Berry','Leftovers','Assault Vest','Shell Bell'];
const PHYS_S=['Life Orb','Focus Sash','Expert Belt','Sitrus Berry','Lum Berry','Leftovers','White Herb','Shell Bell'];
const SPEC=['Life Orb','Choice Specs','Choice Scarf','Focus Sash','Expert Belt','Sitrus Berry','Lum Berry','Leftovers','Assault Vest','Shell Bell'];
const SPEC_S=['Life Orb','Focus Sash','Expert Belt','Sitrus Berry','Lum Berry','Leftovers','White Herb','Shell Bell'];
const BULKY=['Leftovers','Sitrus Berry','Rocky Helmet','Lum Berry','Mental Herb','Weakness Policy','Chesto Berry','Shell Bell','Quick Claw','Assault Vest'];
const teams=[]; let tries=0, bad=0; const why={};
while(teams.length<1000&&tries<5000){ tries++;
  const t=g.getTeam().map(s=>{ const {evs,nature}=evsFor(s.moves,s.role); const sp=Dex.species.get(s.species);
    // メガの姿で出てきたら、元の姿＋メガストーンに戻す（対戦中にメガシンカする）
    const base=sp.isMega?sp.baseSpecies==='Tatsugiri'?'Tatsugiri':Dex.species.get(sp.baseSpecies).name:s.species;
    return {species:base,item:s.item,ability:s.ability,nature,evs,moves:s.moves.map(m=>Dex.moves.get(m).name),level:50,role:s.role}; });
  // 同じ持ち物は1つまで：2体目以降は、役割に合う持ち物の候補から、構築でまだ使っていない最初のものに替える
  const used=new Set();
  for(const x of t){ if(!used.has(x.item)){ used.add(x.item); continue; }
    const c=cat(x.moves); const bulky=/Bulky|Support|Wall/.test(x.role||'')&&!/Fast|Sweeper/.test(x.role||'');
    const pref=bulky?BULKY:(c.phys>=c.spec?(c.stat?PHYS_S:PHYS):(c.stat?SPEC_S:SPEC));
    const nx=pref.find(i=>!used.has(i)&&legalItem(x,i)); if(nx){ x.item=nx; used.add(nx); } }
  const r=V.validateTeam(t.map(x=>({...x,name:x.species})),{});
  if(r){ bad++; const k=r[0].replace(/[^ぁ-んァ-ン一-龥A-Za-z ]/g,'').slice(0,40); why[k]=(why[k]||0)+1; continue; }
  teams.push({id:teams.length,mons:t}); }
fs.writeFileSync(__dirname+'/envE_teams.json',JSON.stringify(teams));
const cnt={}, mega={}, newc={}; const NEWN=new Set(MD.map(e=>Dex.species.get(e.name).baseSpecies));
for(const t of teams) for(const m of t.mons){ cnt[m.species]=(cnt[m.species]||0)+1; if(Dex.items.get(m.item).megaStone) mega[m.species]=(mega[m.species]||0)+1; if(NEWN.has(Dex.species.get(m.species).baseSpecies)) newc[m.species]=(newc[m.species]||0)+1; }
console.log('作れた構築',teams.length,'試した数',tries,'反則で捨てた数',bad,JSON.stringify(why).slice(0,300));
console.log('種族の数',Object.keys(cnt).length,'メガを持つ構築',teams.filter(t=>t.mons.some(m=>Dex.items.get(m.item).megaStone)).length);
console.log('新ポケモンの出現',JSON.stringify(newc));
