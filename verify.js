const fs=require('fs'),assert=require('assert')
const bytes=[]
for(let row of fs.readFileSync('Kuri-Kuri-Man.hex','utf8').trim().split(/\s+/)){
 let r=Buffer.from(row.slice(1),'hex')
 assert.equal(r.reduce((a,b)=>a+b)&255,0)
 if(r[3]===1)break
 assert.equal(r.readUInt16BE(1),bytes.length)
 bytes.push(...r.subarray(4,-1))
}
assert(Buffer.from(bytes).equals(fs.readFileSync('rom.bin')))
let raw=fs.readFileSync('opening.raw'),m=require('./cpu')(bytes)
function check(f){
 const origin=[44,47,113,116,200,203].includes(f)?1:[45,114,201].includes(f)?63:0
 assert.equal(m.origin,origin,'OLED start line at frame '+f)
 for(let i=0;i<8192;i++){
 let y=((i>>7)+m.origin)&63
 if((m.display[(i&127)+(y>>3)*128]>>(y&7)&1)!==+!!raw[f*8192+i])throw Error('frame '+f+' pixel '+i+' shift '+m.origin)
 }
}
for(let i=0;i<133;i++)if(m.step())check(i/3%44)
for(let i=0;i<894;i++)if(m.step(i===0?1:0))check(44+i/3)
console.log('opening OK',m.frames,m.peak)
for(let i=0;i<73;i++)m.step()
assert.equal(m.ram[8],22)
let r=m.ram
function run(n,k=0){while(n--)m.step(k)}
run(60,64);assert.equal(r[8],67)
run(5);assert.equal(r[8],67)
run(60,32);assert.equal(r[8],22)
run(100,128);assert.equal(r[9],0)
run(100,16);assert.equal(r[9],45)
run(160,64);assert.equal(r[8],96)
run(160,32);assert.equal(r[8],0)
run(60,192);assert.equal(r[8],34);assert.equal(r[9],11)
console.log('D-pad OK')
function start(){
 m=require('./cpu')(bytes);r=m.ram
 m.step();m.step(1);run(894)
}
start()
// Give the long path timing fixture extra reserves to reach the second loop.
const events=[[],[]],last=[0,0]
const opening=[72,48,106,18,85,59],loop=[114,45,81,16,97,64,51,108,74,29,91,58]
const gaps=[112,104,120,109,100,115,105,107,116,109,102,124]
const loopTicks=gaps.reduce((a,b)=>a+b)
let overlap=0
for(let i=0;i<180+832+loopTicks*2;i++){
 r[1299]=9
 m.step()
 for(const [lane,base] of [1291,1314].entries()){
  const code=r[base+2]
  if(code!==last[lane]){
   last[lane]=code
   if(code===101||code===102){
    assert.equal(r[base],59)
    events[lane].push([i,code,r[base+1]])
   }
  }
 }
 if(r[1291]&&r[1314]&&r[1293]===102&&r[1316]===101)overlap++
}
assert(overlap>0)
for(const lane of events)lane.forEach((e,i)=>assert.equal(e[1],101+i%2))
const rises=events.flat().filter(e=>e[1]===101).sort((a,b)=>a[0]-b[0])
assert.equal(rises[0][0],180)
assert.deepEqual(rises.map(e=>e[2]),[...opening,...loop,...loop])
assert.deepEqual(rises.slice(1).map((e,i)=>e[0]-rises[i][0]),[162,150,142,132,126,120,...gaps,...gaps.slice(0,-1)])
assert.equal(loop.filter(x=>x<43).length,2)
console.log('Two overlapping paths, intro and two complete loops OK',m.peak)
start()
run(250)
run(1,1);assert.equal(r[13],35)
run(18);assert.equal(r[12],1)
for(let i=0;i<65;i++){m.step();assert.equal(r[12],1)}
console.log('rising flame hit and suppression OK',m.peak)
run(180,144);assert.equal(m.pc,0)
console.log('watchdog requested')

// Pause mid-flight. Compare every resumed frame to a machine that never paused.
start()
const control=require('./cpu')(bytes)
control.step();control.step(1)
for(let i=0;i<894+153;i++)control.step(i===894+150?1:0)
run(150);run(1,1);run(2)
assert.deepEqual(m.display,control.display)
const state=()=>[...r.slice(4,16),r[24],r[25],...r.slice(1280,1297),...r.slice(1299,1323)]
const before=state()
run(1,4)
assert.equal(r[1298],1)
const paused=m.display.slice()
assert.notDeepEqual(paused,control.display)
for(let y=24;y<40;y++){
 let line=''
 for(let x=34;x<94;x++)line+=paused[x+128*(y>>3)]&(1<<(y&7))?'#':' '
 console.log(line)
}
run(45,4);run(120,65)
assert.deepEqual(state(),before)
assert.deepEqual(m.display,paused)
for(let i=0;i<360;i++){
 m.step(i<25?4:0);control.step()
 assert.equal(r[1298],0)
 assert.deepEqual(m.display,control.display)
}
run(1,4);run(1);assert.equal(r[1298],1)
run(180,144);assert.equal(m.pc,0)
console.log('Pause, held B, resume, second pause and paused FX exit OK')

// No input: ride the complete four-hit sequence with the real starting lives.
start()
const scoreValue=()=>Number([...r.slice(1301,1309)].join(''))
assert.equal(r[1299],3)
let lives=3,losses=[],ended=0
for(let i=1;i<=10800;i++){
 const updated=m.step()
 if(!updated){ended=i-1;break}
 if(r[1299]!==lives)losses.push([i,lives=r[1299]])
 assert.equal(scoreValue(),Math.floor(i/60))
}
assert.deepEqual(losses.map(x=>x[1]),[2,1,0])
assert(ended>losses[2][0]);assert(losses[0][0]>4*60 && ended<60*60)
assert.equal(scoreValue(),Math.floor(ended/60))
const result=m.display.slice()
const font=require('./labels.json').digits
const digitCols=n=>bytes.slice(font+n*8,font+n*8+5)
const expectedScore=n=>{
 const cols=[8,8,8,8,8,0,0,0,...[...String(n)].flatMap(x=>[...digitCols(+x),0]),0,0,8,8,8,8,8]
 const screen=new Uint8Array(1024)
 const left=Math.floor((128-cols.length)/2)
 cols.forEach((v,i)=>{screen[384+left+i]=v<<4;screen[512+left+i]=v>>4})
 return screen
}
assert.deepEqual(result,expectedScore(scoreValue()))
run(120,4)
assert.deepEqual(m.display,result)
run(1,1)
assert.equal(r[1299],3);assert.equal(scoreValue(),0)
run(1)
assert.equal(r[1300],1)
r.fill(9,1305,1309);r[1300]=59
run(1)
assert.equal(scoreValue(),10000)
console.log('Four hits, score-only screen, retry, decimal carry OK',losses,ended)
// Trigger the known first collision with no reserves and A held.
start();run(losses[0][0]-1);r[1299]=0
run(1,1)
assert.deepEqual(m.display,expectedScore(scoreValue()))
const frozen=m.display.slice()
run(120,1)
assert.deepEqual(m.display,frozen)
run(1);run(1,1);assert.equal(r[1299],3)
console.log('Held fire cannot skip the final score')

// Force both lanes onto the same impact to test their shared cooldown.
start();run(losses[0][0]-1)
r[1310]=r[10];r[1311]=r[11];r[1312]=r[12];r[1313]=r[14]
r.set(r.slice(1291,1294),1314)
r.set(r.slice(1317,1320),1320)
run(1)
assert.equal(r[1299],2)
assert.equal(r[15],24)
console.log('Overlapping impacts cost only one life')
