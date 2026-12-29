const rom=require('fs').readFileSync('rom.bin'),cpu=require('./cpu')
for(const style of process.argv.length>2?process.argv.slice(2):['idle','hold A','tap every 2s','drift left','dodge','watch both arrows']){
let m=cpu(rom),r=m.ram;m.step();m.step(1);for(let j=0;j<894;j++)m.step()
let lives=3,times=[],target=null,moves=0,last=0,i=0,hit=0
for(;i<10800;i++){
 let key=0
 if(style=='hold A')key=1
 if(style=='tap every 2s'&&i%120==0)key=1
 if(style=='drift left'&&i>=90&&i<120)key=32
 if(style=='dodge'){
 if(r[1293]!==last){
 last=r[1293]
 if(last===101||last===102){let dx=r[1292]-r[8];if(dx>=0&&dx<=38)target=[i+30,(r[8]>=20?32:64)]}
 }
 if(target&&i>=target[0]&&i<target[0]+27){key=target[1];moves++}
 }
 if(style==='watch both arrows'){
  // React after 1/3 second. Choose the nearest open lane, no fire.
  const danger=[1291,1314].filter(a=>r[a+2]===101||r[a+2]===102)
  if(danger.some(a=>r[a]===39)){
   const choices=Array.from({length:97},(_,x)=>x).filter(x=>danger.every(a=>Math.abs(x+19-r[a+1])>=22))
   choices.sort((a,b)=>Math.abs(a-r[8])-Math.abs(b-r[8]))
   target=choices[0]
  }
  if(target!=null&&r[8]!==target){key=target>r[8]?64:32;moves++}
 }
 let prev=r[12]
 if(!m.step(key)){times.push((i/60).toFixed(1));break}
 if(!prev&&r[12])hit++
 if(lives!==r[1299]){lives=r[1299];times.push((i/60).toFixed(1))}
}
console.log(style,i/60,times,hit,moves)
}
