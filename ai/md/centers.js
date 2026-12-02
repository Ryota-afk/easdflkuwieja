// 番号4の中心：新ポケモン24体と新メガ4体。それぞれ番号1の1つ目の型
const fs=require('fs'); const MD=JSON.parse(fs.readFileSync(__dirname+'/md_sets.json'));
const CE=MD.map(e=>({name:e.name,kind:e.kind,set:e.sets[0].set,src:e.sets[0].src}));
fs.writeFileSync(__dirname+'/centers.json',JSON.stringify(CE,null,1)); console.log('中心',CE.length);
