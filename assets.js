const fs = require('fs')
const raw = fs.readFileSync('opening.raw')
if (raw.length !== 342*8192) throw Error('Expected 342 frames')

// Hot token headers use four bits. The most common pixel/command
// bytes use five. The other bytes are escaped without loss.
const tags=[128,1,132,0,2,136,129,3,140,130,4,5,144,131,133,6]
const common=[0,1,127,128,3,4,32,2,129,7,192,8,6,224,48,16,
              240,5,56,131,248,96,63,65,112,255,64,15,12,160,193,130]

// Parse backward using token cost in bits (including the flag). The
// window and maximum match mirror the AVR unpacker.
function pack(d) {
 const cost=new Uint32Array(d.length+1), tokens=[]
 const header=t=>tags.includes(t)?5:9
 for(let i=d.length-1;i>=0;i--){
  let price=Infinity, length=0, distance=0, bits=0
  for(let n=1;n<=128 && i+n<=d.length;n++){
   bits+=common.includes(d[i+n-1])?6:9
   const p=header(n-1)+bits+cost[i+n]
   if(p<price){price=p; length=n}
  }
  const seen=[2,2,2,2]
  for(let j=i-1;j>=0 && j>=i-1023;j--){
   if(d[j]!==d[i]) continue
   const k=i-j,hi=k>>8
   let n=1
   while(n<34 && i+n<d.length && d[j+n]===d[i+n])n++
   while(seen[hi]<n){
    const len=++seen[hi]
    const p=header(128+(len-3)*4+hi)+8+cost[i+len]
    if(p<price){price=p; length=len; distance=k}
   }
  }
  tokens[i]={length,distance}
  cost[i]=price
 }
 // Interleave flag bytes and pairs of nibbles at the point of first
 // consumption so the device needs only one forward flash pointer.
 const out=[]
 let flags,bit=0,half=-1
 function flag(v){
  if(!bit){flags=out.length;out.push(0)}
  if(v)out[flags]|=1<<bit
  bit=(bit+1)&7
 }
 function emit(v,table){
  const k=table.indexOf(v)
  flag(k>=0)
  if(k<0){out.push(v);return}
  if(table===common)flag(k>=16)
  if(half<0){half=out.length;out.push(k&15)}
  else{out[half]|=(k&15)<<4;half=-1}
 }
 for(let i=0;i<d.length;){
  const {length:n,distance:k}=tokens[i]
  if(k){
   emit(128+(n-3)*4+(k>>8),tags)
   out.push(k&255)
  }else{
   emit(n-1,tags)
   for(let j=i;j<i+n;j++)emit(d[j],common)
  }
  i+=n
 }
 return out
}

// The OLED start line restores the vertical offset, including the wrapped row.
function frame(f){
 const phase=[44,113,200].map(start=>f-start).find(t=>t>=0 && t<4)
 const sy=[-1,1,0,-1][phase]||0
 const now=Buffer.alloc(1024)
 for(let i=0;i<8192;i++){
  const index=(i&127)+128*(i>>10)
  if(raw[f*8192+(((i>>7)+sy)&63)*128+(i&127)])now[index]|=1<<((i>>7)&7)
 }
 return now
}

function encode(frames,prev=Buffer.alloc(1024),first=0){
 const d=[]
 for(const [index,now] of frames.entries()){
  // Sparse cave debris compresses better as XOR. Frame 44 must use
  // replacements because the player may start from any sleeping frame.
  const f=first+index, xor=f>44 && f<152
  let last=0
  for(let i=0;i<1024;){
   if(now[i]===prev[i]){i++;continue}
   let start=i,skip=i-last
   while(i<1024 && i-start<63 && (now[i]!==prev[i]||!xor && i<1023 && now[i+1]!==prev[i+1]))i++
   if(skip>0 && skip<=64 && i-start<=2) d.push(128+(i-start-1)*64+skip-1)
   else{
    while(skip>64){d.push(127);skip-=64}
    if(skip)d.push(63+skip)
    d.push(i-start)
   }
   for(let j=start;j<i;j++)d.push(xor?now[j]^prev[j]:now[j])
   last=i
  }
  d.push(0)
  prev=now
 }
 return pack(d)
}
const bg=frame(341)
const streams=[Array.from({length:44},(_,i)=>frame(i)),[...Array.from({length:235},(_,i)=>frame(i+44)),bg]]
// In the cliff exit, reuse the exact gameplay pose. The extra edge
// details over the cliff are encoded as replacements on OLED page 4.
const dragon=require('./art').flightPose(0)
const exit=[]
for(let f=279;f<=332;f++){
 const y=28-[283,291,299,309,312,315,318,322,325,328,331].filter(k=>k<=f).length
 const target=frame(f), image=Buffer.from(bg)
 // Use the drawn position that matches the original, including rounding.
 const px=[4,6,9,11,13,16,18,20,23,25,27,30,32,34,36,39,41,43,46,48,50,53,55,57,60,62,64,67,69,71,74,76,78,81,83,85,88,90,92,94,97,99,101,104,106,108,111,113,115,118,120,122,125,127][f-279]
 for(const radius of [1,0])for(const [u,v] of dragon)
  for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
   const col=px+u+i,row=y+v+j
   if(col<0 || col>=128)continue
   const a=(row>>3)*128+col,bit=1<<(row&7)
   if(radius)image[a]&=~bit
   else image[a]|=bit
  }
 exit.push(px,y)
 for(let i=0;i<1024;i++)if(target[i]!==image[i]){
  if((i>>7)!==4)throw Error('Unexpected cliff pixel in frame '+f+' @ '+i)
  exit.push(i&127,target[i])
 }
 exit.push(255)
}
for(let f=333;f<=341;f++)if(!frame(f).equals(bg))throw Error('Unexpected final frame '+f)
// The title is still in the framebuffer on A. Keep only bytes common
// to every possible title phase, and force all others to be overwritten.
const [title,intro]=streams
const base=Buffer.from(intro[0])
for(let i=0;i<base.length;i++){
 if(title.some(f=>f[i]!==intro[0][i]))base[i]^=255
}
module.exports={title:encode(title),intro:encode(intro,base,44),cliff:exit,codebook:[...tags,...common],pack}
