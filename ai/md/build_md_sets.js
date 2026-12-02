// 番号1：M-Dの新ポケモン24体と新メガ4体の型を作る
// 決まり：記事（GameWith の M-D 育成論）にある部分は記事どおり。無い部分は、段階1と同じく Showdown のランダム対戦の作り方で役割ごとに作り、
//        M-D で使えない技・持ち物は、同じ役割の技の候補・決まった持ち物（攻め＝いのちのたま、受け＝たべのこし）に置き換える。能力ポイントと性格も段階1と同じ決まり
const S=require('../sim'); const PS=require(S.PSROOT); const Dex=PS.Dex.mod('champions'); const fs=require('fs');
const V=require(S.PSROOT+'/dist/sim/team-validator').TeamValidator.get(S.FORMAT);
const NEW=['Grumpig','Flygon','Zangoose','Seviper','Kecleon','Regirock','Regice','Registeel','Latias','Latios','Porygon-Z','Heatran','Regigigas','Cryogonal','Cobalion','Terrakion','Virizion','Greninja-Bond','Regieleki','Regidrago','Grafaiai','Flamigo','Dondozo','Tatsugiri'];
const MEGA={Latias:'Latiasite',Latios:'Latiosite',Heatran:'Heatranite',Tatsugiri:'Tatsugirinite'};
// 記事にある部分（GameWith、2026-12-02 に確認。性格・能力ポイント・4つ目の技は記事に無い）
const ARTICLE={
  'Latios-Mega':{url:'https://gamewith.jp/pokemon-champions/591926',type:'サイクル特殊アタッカー型',moves:['Luster Purge','Draco Meteor','Future Sight'],item:'Latiosite',ability:'Levitate'},
  'Latias-Mega':{url:'https://gamewith.jp/pokemon-champions/591924',type:'めいそう要塞型',moves:['Recover','Calm Mind','Mist Ball'],item:'Latiasite',ability:'Levitate',bulkDef:true},
};
const gen9=PS.Teams.getGenerator('gen9randombattle',[7,7,7,7]); const gen7=PS.Teams.getGenerator('gen7randombattle',[7,7,7,7]);
const legalMove=(sp,mv)=>!V.validateSet({species:sp,item:'',ability:Dex.species.get(sp).abilities[0],moves:[mv],nature:'Hardy',evs:{hp:2,atk:0,def:0,spa:0,spd:0,spe:0},level:50},{});
const legalItem=(sp,it)=>!!it&&!V.validateSet({species:sp,item:it,ability:Dex.species.get(sp).abilities[0],moves:[Object.keys(Dex.data.Learnsets[Dex.species.get(sp).id]?.learnset||Dex.data.Learnsets[Dex.species.get(Dex.species.get(sp).baseSpecies).id].learnset)[0]],nature:'Hardy',evs:{hp:2,atk:0,def:0,spa:0,spd:0,spe:0},level:50},{});
const roleList=sp=>{ const id=Dex.species.get(sp).id; const g=gen9.randomSets[id]?gen9:gen7; return {g,id,roles:(g.randomSets[id]?.sets||[]).filter(r=>!/Tera/.test(r.role))}; };
function evsFor(moves,role,bulkDef){
  const ms=moves.map(x=>Dex.moves.get(x)); const phys=ms.filter(m=>m.category==='Physical').length, spec=ms.filter(m=>m.category==='Special').length;
  const main=phys>=spec?'atk':'spa';
  if(bulkDef) return {evs:{hp:32,atk:0,def:32,spa:0,spd:0,spe:2},nature:'Bold'};
  if(phys+spec===0) return {evs:{hp:32,atk:0,def:17,spa:0,spd:17,spe:0},nature:'Bold'};
  const bulky=/Bulky|Support|Wall|Setup/.test(role)&&!/Sweeper|Fast/.test(role);
  const evs=bulky?{hp:32,atk:0,def:0,spa:0,spd:0,spe:2}:{hp:2,atk:0,def:0,spa:0,spd:0,spe:32}; evs[main]=32;
  return {evs,nature:bulky?(main==='atk'?'Adamant':'Modest'):(main==='atk'?'Jolly':'Timid')};
}
function build(sp,roleIdx,stone){
  const {g,id,roles}=roleList(sp); const role=roles[roleIdx]; if(!role) return null;
  const keep=g.randomSets[id].sets; g.randomSets[id].sets=[role]; let s;
  try{ s=g.randomSet(Dex.species.get(sp),{},false,false); } finally { g.randomSets[id].sets=keep; }
  let moves=s.moves.map(x=>Dex.moves.get(x).name).filter(m=>legalMove(sp,m));
  const pool=[...role.movepool,...roles.flatMap(r=>r.movepool)].map(x=>Dex.moves.get(x).name);
  for(const m of pool){ if(moves.length>=4) break; if(!moves.includes(m)&&legalMove(sp,m)) moves.push(m); }
  if(moves.length<4&&legalMove(sp,'Protect')&&!moves.includes('Protect')) moves.push('Protect');
  const {evs,nature}=evsFor(moves,role.role,false);
  let item=stone||s.item; let itemNote='';
  if(!stone&&!legalItem(sp,item)){ itemNote=`${item}はM-Dで使えないので置き換え`; item=/Bulky|Support|Wall/.test(role.role)&&!/Fast/.test(role.role)?'Leftovers':'Life Orb'; }
  let ability=s.ability; if(!Object.values(Dex.species.get(sp).abilities).includes(ability)) ability=Dex.species.get(sp).abilities[0];
  return {src:`決まり（${g===gen9?'gen9':'gen7'}ランダム対戦「${role.role}」）`+(itemNote?`・${itemNote}`:''),set:{species:sp,item,ability,nature,evs,moves,level:50}};
}
const out=[];
for(const sp of NEW){
  const {roles}=roleList(sp); const sets=[];
  for(let i=0;i<Math.min(2,roles.length);i++){ const x=build(sp,i,null); if(x) sets.push(x); }
  out.push({kind:'新ポケモン',name:sp,sets});
}
for(const [sp,stone] of Object.entries(MEGA)){
  const mname=Dex.items.get(stone).megaStone[sp]; const a=ARTICLE[mname]; const sets=[];
  if(a){
    // 記事の3技＋同じポケモンのランダム対戦の技の候補から1つ（記事の技と重ならない、M-Dで使える最初のもの）
    const {roles}=roleList(sp); const pool=roles.flatMap(r=>r.movepool).map(x=>Dex.moves.get(x).name);
    const moves=[...a.moves]; for(const m of pool){ if(moves.length>=4) break; if(!moves.includes(m)&&legalMove(sp,m)) moves.push(m); }
    const {evs,nature}=evsFor(moves,a.bulkDef?'Bulky Setup':'Fast Attacker',!!a.bulkDef);
    sets.push({src:`記事（${a.url} ${a.type}。4つ目の技・性格・能力ポイントは決まり）`,set:{species:sp,item:stone,ability:a.ability,nature,evs,moves,level:50}});
  } else { const {roles}=roleList(sp); for(let i=0;i<Math.min(2,roles.length);i++){ const x=build(sp,i,stone); if(x) sets.push(x); } }
  out.push({kind:'新メガ',name:mname,sets});
}
let bad=0; for(const e of out) for(const s of e.sets){ const r=V.validateSet(JSON.parse(JSON.stringify(s.set)),{}); if(r){ s.invalid=r; bad++; } }
fs.writeFileSync(__dirname+'/md_sets.json',JSON.stringify(out,null,1));
for(const e of out) for(const s of e.sets) console.log(`${e.kind} ${e.name}｜${s.set.item}｜${s.set.ability}｜${s.set.nature}｜${Object.values(s.set.evs).join('-')}｜${s.set.moves.join('/')}｜${s.src}${s.invalid?'｜反則:'+s.invalid:''}`);
console.log('型',out.reduce((a,e)=>a+e.sets.length,0),'反則',bad);
