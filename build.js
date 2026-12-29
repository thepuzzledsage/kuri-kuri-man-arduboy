const fs=require('fs'),{title,intro,cliff,codebook,pack}=require('./assets'),art=require('./art')
let data={title,intro,cliff,codebook}
// Five-by-seven glyphs, least significant bit at the top. The blank
// columns at either end form the margins of a 16-pixel-high black plaque.
const glyphs={
 '-':[8,8,8,8,8], ' ':[0,0],
 P:[127,9,9,9,6], A:[126,9,9,9,126], U:[63,64,64,64,63],
 S:[38,73,73,73,50], E:[127,73,73,73,65], D:[127,65,65,34,28]
}
// HUD and final score use the same 5x7 face as the pause panel.
data.digits=[
 [62,81,73,69,62],[0,66,127,64,0],[98,81,73,73,70],[34,65,73,73,54],
 [24,20,18,127,16],[39,69,69,69,57],[62,73,73,73,50],[1,113,9,5,3],
 [54,73,73,73,54],[38,73,73,73,62]
].flatMap(cols=>[...cols,0,0,0])
data.life=[0,14,31,63,126,63,31,14,0,34,20,8,20,34,0]
data.pause=[0,0,0,...[...'- PAUSED -'].flatMap(c=>[...glyphs[c],0]),0,0]
// Sprite rows are runs of transparent, filled or cleared pixels.
// Intern rows across all poses. Each reference is a 16-bit byte offset.
// The 0xff high byte terminates a sprite.
const rowData=data.rows=[]
const rowOffsets=new Map()
function shape(name,list,halo=true){
 const rows=[]
 function dot(x,y,color){
  if(x < -4||y < -4)throw Error('Sprite origin: '+name)
  const row=rows[y+4]??=[]
  row[x+4]=color
 }
 if(halo)for(const [x,y] of list)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)dot(x+i,y+j,128)
 for(const [x,y] of list)dot(x,y,0)
 const first=rows.findIndex(Boolean),out=[first]
 for(let y=first;y<rows.length;y++){
  const row=rows[y]||[32],runs=[]
  for(let x=0;x<row.length;){
   const start=x,color=row[x]??32
   while(x<row.length && (row[x]??32)===color && x-start<31)x++
   runs.push(color|(x-start))
  }
  runs[runs.length-1]|=64
  const key=runs.join(',')
  if(!rowOffsets.has(key)){
   rowOffsets.set(key,rowData.length)
   rowData.push(...runs)
  }
  const off=rowOffsets.get(key)
  if(off>=0xff00)throw Error('Row offset overflow')
  out.push(off>>8,off&255)
 }
 data[name]=out.concat(255)
}
let poses=[...new Set(Array.from({length:116},(_,i)=>JSON.stringify(art.flightPose(i))))]
poses.forEach((s,i)=>shape('wing'+i,JSON.parse(s)))
shape('stone',art.stone)
shape('rise',art.arrow)
shape('fall',art.arrow.map(([x,y])=>[x,6-y]))
let raw=fs.readFileSync('opening.raw'),cloud=[]
for(let y=0;y<6;y++)for(let x=0;x<25;x++)if(raw[232*8192+(13+y)*128+97+x])cloud.push([x,y])
shape('cloud',cloud,false)
for(let k=0;k<2;k++){
 let fire=[]
 for(let x=0;x<29;x++){
 let h=x<5?1:x<11?2:x<22?3:2
 let c=Math.round(Math.sin(x*.5+k*3))
 for(let y=-h;y<=h;y++)if((Math.abs(y)==h||y==0||x<8||(x+y+k)%4===0)&&x+Math.abs(y)*2+(y%2?2:0)<29)fire.push([x,4+c+y])
 }
 shape('fire'+k,fire)
}
shape('pop',[[0,0],[3,3],[-3,3],[3,-3],[-3,-3],[0,-5],[0,5],[6,0],[-6,0]].map(([x,y])=>[x+6,y+5]),false)
const peaks=[52,46,54,49,56,45,52,43,54,50,56,48,55,51,44,56]
const far=Array.from({length:256},(_,q)=>{let a=q>>4,b=q%16,h=Math.round(peaks[a]+(peaks[(a+1)%16]-peaks[a])*b/16);return h+(b<8&&h<50?128:0)})
const near=Array.from({length:120},(_,z)=>58+Math.round(2*Math.sin(z*Math.PI/20)+1.5*Math.cos(z*Math.PI/12)))
// Delay records use F0..F3, FE starts a pass at an absolute (x,y), FF loops.
// The direction of y is fixed during each pass. Every later tick fits in a
// nibble: 3 horizontal steps times 4 vertical speeds. Zero is padding.
// Two independent flight paths. Each tuple gives rise x, return x,
// parabola duration, playback speed and ticks until the NEXT rising warning.
const approach=[
 [72,38,236,1.25,162],[48,96,258,1.32,150],
 [106,62,236,1.42,142],[18,74,258,1.5,132],
 [85,116,236,1.58,126],[59,27,258,1.65,120]]
const cruise=[
 [114,69,258,1.82,112],[45,94,236,1.93,104],
 [81,23,236,1.8,120],[16,60,258,1.95,109],
 [97,40,236,1.9,100],[64,114,258,1.89,115],
 [51,12,236,1.82,105],[108,76,258,1.98,107],
 [74,32,236,1.94,116],[29,98,258,1.87,109],
 [91,53,236,1.93,102],[58,119,258,1.96,124]]
const shots=[...approach,...cruise]
for(let lane=0;lane<2;lane++){
 const paths=[]
 let repeatOffset
 // Both lanes start immediately. The first bottom arrow appears at 3s.
 for(let n=179+(lane?shots[0][4]:0);n>0;n-=255)paths.push(240,0,Math.min(n,255))
 for(let index=lane;index<shots.length;index+=2){
 const [up,down,T,speed,gap]=shots[index]
 const interval=gap+(shots[index+1]||cruise[0])[4]
 if(index===approach.length+lane)repeatOffset=paths.length
 const cross=Math.ceil((T+Math.sqrt(T*T-4*69.5/.0075))/2)
 const returnTick=Math.ceil(cross/speed)
 let count=0
 function delay(x,code,n){
  if(n<1||n>255)throw Error('invalid path delay '+n)
  paths.push(240+code-100,x,n);count+=n
 }
 function pass(start){
  let prevX,prevY,second=false
  for(let tick=start;tick*speed<=T;tick++){
   const t=tick*speed,y=Math.round(66-.0075*t*(T-t))
   if(y< -3)break
   const x=Math.round(up+(down-up)*t/cross)
   if(tick===start)paths.push(254,x,y&255)
   else{
    const dx=x-prevX,dy=(y-prevY)*(start===0?-1:1)
    if(Math.abs(dx)>1||dy<1||dy>4)throw Error('Unrepresentable path delta')
    const step=(dx+1)*4+dy
    if(second)paths[paths.length-1]|=step
    else paths.push(step<<4)
    second=!second
   }
   prevX=x;prevY=y;count++
  }
 }
 delay(0,103,1);delay(up,101,60);pass(0)
 delay(0,100,returnTick-count+1);delay(down,102,60);pass(returnTick)
 while(interval-count>255)delay(0,100,255)
 delay(0,100,interval-count)
}
paths.push(255)
data['paths'+lane]=paths.slice(0,repeatOffset)
data['repeat'+lane]=paths.slice(repeatOffset)
}
const ptr=(name,r=30)=>'ldi '+r+' <'+name+'\nldi '+(r+1)+' >'+name
const port=(io,v)=>'ldi 16 '+v+'\nout 16 '+io
const store=(addr,v)=>'ldi 16 '+v+'\nsts 16 '+addr
let code=`
${'jmp reset\n'.repeat(43)}
reset:
cli
wdr
eor 2 2
out 2 52
ldi 16 24
sts 16 96
sts 2 96
ldi 16 128
sts 16 97
sts 2 97
${port(62,10)}
${port(61,255)}
${store(224,1)}
${store(216,32)}
mov 3 2
out 2 16
${port(17,240)}
out 2 13
${port(14,64)}
${port(5,17)}
${port(4,7)}
${port(11,68)}
${port(10,208)}
${port(44,80)}
${port(45,1)}
call settle
${port(11,196)}
call settle
${port(11,132)}
${[174,213,240,141,20,161,200,129,207,217,241,32,0,33,0,127,34,0,7,64,175].map(v=>'ldi 16 '+v+'\ncall spi').join('\n')}
${port(11,148)}
sts 2 129
sts 2 128
sts 2 133
sts 2 132
${store(137,16)}
${store(136,70)}
${store(129,11)}
rjmp titleLoop
settle:
ldi 24 0
ldi 25 100
settling:
sbiw 24 1
ne settling
ret
spi:
out 16 46
busy:
in 17 45
sbrs 17 7
rjmp busy
ret
tick:
in 16 22
sbrs 16 1
rjmp tick
${port(22,2)}
in 16 15
andi 16 144
ne released
inc 3
ldi 16 180
cp 3 16
lo tickDone
ldi 16 119
sts 16 2048
sts 16 2049
ldi 16 24
ldi 17 8
wdr
sts 16 96
sts 17 96
reboot:
rjmp reboot
released:
mov 3 2
tickDone:
ret
clear:
ldi 26 0
ldi 27 1
erase:
stxi 2
cpi 27 5
ne erase
ret
show:
movw 0 26
ldi 26 0
ldi 27 1
send:
ldxi 16
call spi
cpi 27 5
ne send
movw 26 0
ret
titleLoop:
ldi 23 0
${ptr('title')}
call startStream
ldi 24 44
ldi 25 0
titleFrame:
call frame
ldi 22 3
titleWait:
call tick
in 16 12
sbrs 16 6
rjmp movie
dec 22
ne titleWait
dec 24
ne titleFrame
rjmp titleLoop
movie:
${ptr('intro')}
call keepTitle
ldi 24 42
ldi 25 1
; Playtest 03 OLED start-line shake, including edge wrap.
movieFrame:
ldi 16 64
cpi 25 1
ne later
cpi 24 42
eq above
cpi 24 41
eq below
cpi 24 39
eq above
rjmp line
later:
cpi 24 63
eq cliffStart
cpi 24 229
eq above
cpi 24 228
eq below
cpi 24 226
eq above
cpi 24 142
eq above
cpi 24 141
eq below
cpi 24 139
ne line
above:
ldi 16 65
rjmp line
below:
ldi 16 127
line:
ldi 17 132
out 17 11
call spi
${port(11,148)}
call frame
call tick
call tick
call tick
sbiw 24 1
ne movieFrame
rjmp flight
; The final delta supplies the unoccupied cliff. At this point the
; 1 KiB LZ window can be reused as a pristine background.
cliffStart:
ldi 23 4
call frame
ldi 26 0
ldi 27 1
ldi 28 0
ldi 29 5
saveCliff:
ldxi 16
styi 16
cpi 27 5
ne saveCliff
${ptr('cliff')}
cliffFrame:
ldi 26 0
ldi 27 5
ldi 28 0
ldi 29 1
restoreCliff:
ldxi 16
styi 16
cpi 27 9
ne restoreCliff
cpi 24 10
lo cliffShow
lpm 22
lpm 23
movw 10 30
${ptr('wing0')}
call shape
movw 30 10
ldi 27 3
cliffEdge:
lpm 26
cpi 26 255
eq cliffShow
lpm 16
stx 16
rjmp cliffEdge
cliffShow:
call show
call tick
call tick
call tick
dec 24
ne cliffFrame
; The LZ history is no longer needed. Expand the terrain and beat
; tables once here. Retry skips this step and keeps the tables intact.
${ptr('landscape')}
call keepTitle
loadTables:
call unpack
cpi 29 7
ne loadTables
cpi 28 116
ne loadTables
rjmp flight
startStream:
call clear
keepTitle:
mov 6 2
mov 14 2
ldi 28 0
ldi 29 5
ldi 18 0
ret
frame:
ldi 16 1
mov 11 16
mov 10 2
command:
call unpack
cpi 16 0
eq finished
; 1..63 literals, 64..127 skip, 128..255 skip then one/two literals.
cpi 16 64
lo run
mov 20 16
andi 16 63
inc 16
add 10 16
adc 11 2
sbrs 20 7
rjmp command
ldi 16 1
sbrc 20 6
inc 16
run:
mov 21 16
literal:
call unpack
movw 12 26
movw 26 10
; Cave frames 45..151 have 297..191 movie frames remaining.
cpi 25 1
ne lowCount
cpi 24 42
eq overwriteByte
rjmp xorByte
lowCount:
cpi 24 191
lo overwriteByte
xorByte:
ldx 17
eor 16 17
overwriteByte:
stxi 16
movw 10 26
movw 26 12
dec 21
ne literal
rjmp command
finished:
cpi 23 4
eq frameReturn
rjmp show
frameReturn:
ret
; Persistent bit and nibble cursors survive frame boundaries. The
; flags are read low bit first. Carry is the next flag on return.
readFlag:
cp 6 2
ne haveFlags
lpm 7
ldi 16 8
mov 6 16
haveFlags:
dec 6
lsr 7
ret
symbol:
call readFlag
lo lookup
lpm 16
ret
lookup:
cpi 17 0
eq nibble
call readFlag
sh nibble
ldi 17 32
nibble:
cp 14 2
ne highHalf
lpm 15
inc 14
mov 16 15
rjmp indexByte
highHalf:
mov 14 2
mov 16 15
swap 16
indexByte:
andi 16 15
add 16 17
movw 8 30
${ptr('codebook')}
add 30 16
adc 31 2
lpm 16
movw 30 8
ret
unpack:
cpi 18 0
ne available
ldi 17 0
call symbol
mov 19 16
mov 18 19
cpi 19 128
sh match
inc 18
rjmp available
match:
andi 18 127
lsr 18
lsr 18
subi 18 253
mov 17 19
andi 17 3
lpm 16
movw 26 28
sub 26 16
sbc 27 17
cpi 27 5
sh available
subi 27 252
available:
sbrc 19 7
rjmp copy
ldi 17 16
call symbol
rjmp save
copy:
ldxi 16
cpi 27 9
ne save
ldi 27 5
save:
styi 16
cpi 29 9
ne saved
ldi 29 5
saved:
dec 18
ret
`
const load=(r,v)=>'ldi 16 '+v+'\nmov '+r+' 16'
const scroll=(a,speed,period)=>`
lds 16 ${a}
subi 16 ${256-speed}
sts 16 ${a}
sh skip${a}
lds 16 ${a+1}
inc 16
${period===256?'':'cpi 16 '+period+'\nlo keep'+a+'\nldi 16 0\nkeep'+a+':'}
sts 16 ${a+1}
skip${a}:`
const move=(r,positive,negative,limit)=>`
sbrs 23 ${positive}
rjmp minus${r}
sbrc 23 ${negative}
rjmp moved${r}
add ${r} 22
adc ${r+1} 2
ldi 16 ${limit>>8}
ldi 17 ${limit&255}
cp 17 ${r}
cpc 16 ${r+1}
sh moved${r}
mov ${r} 17
mov ${r+1} 16
rjmp moved${r}
minus${r}:
sbrs 23 ${negative}
rjmp moved${r}
sub ${r} 22
sbc ${r+1} 2
sh moved${r}
mov ${r} 2
mov ${r+1} 2
moved${r}:`
const rounded=(r,d)=>`
mov 16 ${r}
mov 17 ${r+1}
subi 16 248
sbci 17 255
swap 16
andi 16 15
swap 17
andi 17 240
or 16 17
mov ${d} 16`
const draw=(s,x,y)=>`
${ptr(s)}
mov 22 8
subi 22 ${-x&255}
mov 23 9
subi 23 ${-y&255}
call shape`
code+=`
flight:
 ; Clear flight state including lives, subsecond timer and eight digits.
ldi 26 0
ldi 27 5
zeroFlight:
stxi 2
cpi 26 43
ne zeroFlight
${store(1299,3)}
${ptr('paths1')}
sts 30 1310
sts 31 1311
${ptr('paths0')}
movw 10 30
mov 12 2
mov 13 2
mov 14 2
mov 15 2
mov 4 2
${load(5,254)}
${load(6,16)}
${load(7,1)}
ldi 24 0
ldi 25 0
${store(1290,72)}

main:
call tick
; PB4 is active low. Require release before accepting another toggle.
in 16 3
sbrc 16 4
rjmp bReleased
lds 16 1297
cpi 16 0
ne checkPause
ldi 16 1
sts 16 1297
lds 17 1298
eor 17 16
sts 17 1298
eq playing
; Overwrite only the center of the last complete flight frame.
${ptr('pause')}
ldi 26 ${128+(128-data.pause.length>>1)}
ldi 27 2
ldi 28 ${(128-data.pause.length)>>1}
ldi 29 3
ldi 20 ${data.pause.length}
pauseColumn:
lpm 16
swap 16
mov 17 16
andi 16 240
andi 17 15
stxi 16
styi 17
dec 20
ne pauseColumn
call show
rjmp main
bReleased:
sts 2 1297
checkPause:
lds 16 1298
cpi 16 0
ne main
playing:
; One unit per 60 active flight ticks. Store decimal digits in display order.
lds 16 1300
inc 16
cpi 16 60
lo saveClock
ldi 16 0
ldi 26 28
ldi 27 5
carryDigit:
ldx 17
inc 17
cpi 17 10
lo storeDigit
stx 2
dec 26
cpi 26 21
sh carryDigit
rjmp saveClock
storeDigit:
stx 17
saveClock:
sts 16 1300
call clear
in 23 15
com 23
ldi 22 12
mov 16 23
andi 16 96
eq cardinal
mov 16 23
andi 16 144
eq cardinal
ldi 22 9
cardinal:
lds 16 1290
cpi 16 0
eq steer
dec 16
sts 16 1290
sbrc 5 7
rjmp enter
mov 16 23
andi 16 96
eq enter
sts 2 1290
rjmp steer
enter:
ldi 16 12
add 4 16
adc 5 2
rjmp vertical
steer:
${move(4,6,5,1536)}
vertical:
${move(6,4,7,720)}
${rounded(4,8)}
${rounded(6,9)}
${scroll(1280,29,256)}
${scroll(1282,67,120)}
${scroll(1284,47,240)}
${scroll(1286,77,240)}
ldi 20 0
lds 22 1281
lds 23 1283
mountains:
mov 26 22
ldi 27 6
ldx 21
mov 18 21
mov 19 2
andi 21 127
sbrc 18 7
inc 19
call pixel
inc 21
sbrc 19 0
call pixel
mov 26 23
subi 26 128
ldi 27 5
ldx 21
call pixel
inc 22
inc 23
cpi 23 120
lo more
ldi 23 0
more:
inc 20
cpi 20 128
ne mountains
${[[10,10,1285],[78,20,1287],[147,11,1285],[196,27,1287]].map(([a,b,s])=>`
ldi 22 ${a}
lds 16 ${s}
sub 22 16
sh cloud${a}
subi 22 16
cloud${a}:
subi 22 24
ldi 23 ${b}
${ptr('cloud')}
call shape`).join('\n')}
cp 15 2
eq visible
dec 15
sbrc 15 2
rjmp hidden
visible:
mov 26 24
ldi 27 7
ldx 16
${poses.map((_,i)=>ptr('wing'+i)+'\ncpi 16 '+i+'\neq selected').join('\n')}
selected:
mov 22 8
mov 23 9
call shape
hidden:
inc 25
cpi 25 3
ne fire
ldi 25 0
inc 24
cpi 24 116
ne fire
ldi 24 0
fire:
cp 13 2
eq ready
dec 13
rjmp burning
ready:
in 16 12
sbrc 16 6
rjmp hazard
${load(13,35)}
burning:
ldi 16 16
cp 13 16
lo hazard
sbrc 13 2
rjmp flicker
${draw('fire0',31,7)}
rjmp hazard
flicker:
${draw('fire1',31,7)}
hazard:
lds 16 1291
cpi 16 0
eq readPath
dec 16
sts 16 1291
lds 22 1292
lds 23 1293
rjmp delayed
readPath:
; Three bytes per lane: pending second nibble, x, y.
ldi 26 37
ldi 27 5
lds 17 1309
sbrc 17 0
subi 26 253
ldx 16
cpi 16 0
eq fetchPair
stxi 2
rjmp applyStep
fetchPair:
movw 30 10
lpm 16
movw 10 30
cpi 16 240
sh pathCommand
mov 17 16
andi 17 15
stxi 17
swap 16
andi 16 15
applyStep:
dec 16
mov 17 16
lsr 17
lsr 17
dec 17
ldx 22
add 22 17
stxi 22
andi 16 3
inc 16
lds 17 1293
ldx 23
cpi 17 101
ne descending
sub 23 16
rjmp stepReady
descending:
add 23 16
stepReady:
stx 23
rjmp stoneTest
pathCommand:
cpi 16 255
ne notLoop
cpi 17 0
ne loopSecond
${ptr('repeat0')}
rjmp loopReady
loopSecond:
${ptr('repeat1')}
loopReady:
movw 10 30
rjmp readPath
notLoop:
lpm 22
cpi 16 254
ne delayRecord
lpm 23
movw 10 30
stxi 2
stxi 22
stx 23
rjmp stoneTest
delayRecord:
mov 23 16
subi 23 140
lpm 16
movw 10 30
dec 16
sts 16 1291
sts 22 1292
sts 23 1293
delayed:
cpi 23 103
ne warn
mov 12 2
mov 14 2
rjmp done
warn:
cp 12 2
ne endWarn
cpi 23 100
eq endWarn
andi 16 15
cpi 16 5
lo endWarn
subi 22 3
cpi 23 101
ne down
ldi 23 56
${ptr('rise')}
rjmp indicator
down:
; Leave the score readable even when a warning enters on the right.
ldi 23 1
cpi 22 76
lo fallArrow
ldi 23 10
fallArrow:
${ptr('fall')}
indicator:
call shape
endWarn:
rjmp done
stoneTest:
cp 12 2
ne done
mov 16 22
sub 16 8
mov 17 23
sub 17 9
ldi 18 16
cp 13 18
lo contact
cpi 16 29
lo contact
cpi 16 62
sh contact
cpi 17 6
lo contact
cpi 17 17
sh contact
inc 12
${store(1294,9)}
sts 22 1295
sts 23 1296
rjmp done
contact:
cp 15 2
ne rock
cp 14 2
ne rock
cpi 16 7
lo rock
cpi 16 33
sh rock
cpi 17 6
lo rock
cpi 17 18
sh rock
inc 14
lds 18 1299
cpi 18 0
ne spendLife
rjmp gameOver
spendLife:
dec 18
sts 18 1299
${load(15,24)}
rock:
subi 22 3
subi 23 3
${ptr('stone')}
call shape
done:
; Exchange the path pointer, destruction flag, hit latch and timed record.
; Restore lane zero after lane one so pause and frame boundaries are stable.
${[10,11,12,14].map((r,i)=>'lds 16 '+(1310+i)+'\nsts '+r+' '+(1310+i)+'\nmov '+r+' 16').join('\n')}
${[1291,1292,1293].map((a,i)=>'lds 16 '+a+'\nlds 17 '+(1314+i)+'\nsts 17 '+a+'\nsts 16 '+(1314+i)+'').join('\n')}
lds 16 1309
ldi 17 1
eor 16 17
sts 16 1309
eq bothDone
rjmp hazard
bothDone:
lds 16 1294
cpi 16 0
eq paint
dec 16
sts 16 1294
lds 22 1295
lds 23 1296
subi 22 6
subi 23 5
${ptr('pop')}
call shape
paint:
ldi 28 0
ldi 29 1
${ptr('life')}
ldi 18 ${data.life.length}
call columns
lds 16 1299
call digit
call score
; Inset both HUD readouts one pixel. Keep the score panel vertically centered.
ldi 26 0
ldi 27 1
inset:
ldx 16
add 16 16
stxi 16
cpi 26 21
ne insetRight
mov 26 22
insetRight:
cpi 26 128
ne inset
call show
rjmp main

; Draw from the first significant digit to the right margin. Keep at least 0.
score:
ldi 26 21
ldi 27 5
ldi 28 79
ldi 29 1
leading:
ldx 16
cpi 16 0
ne scoreDigits
cpi 26 28
eq scoreDigits
inc 26
subi 28 250
rjmp leading
scoreDigits:
mov 22 28
styi 2
nextDigit:
ldxi 16
call digit
cpi 26 29
ne nextDigit
ret
digit:
${ptr('digits')}
add 16 16
add 16 16
add 16 16
add 30 16
adc 31 2
ldi 18 6
columns:
lpm 17
styi 17
dec 18
ne columns
ret

; Use the top page as scratch, split its glyphs across the center two
; pages, and erase the scratch before sending anything to the OLED.
gameOver:
call clear
call score
ldi 20 127
sub 20 22
ldi 27 1
ldi 28 128
sub 28 20
lsr 28
mov 23 28
subi 28 128
ldi 29 2
ldi 21 2
halfScore:
mov 26 22
inc 26
ldi 27 1
scoreCopy:
ldx 16
swap 16
cpi 21 2
ne bottomHalf
andi 16 240
rjmp scoreWrite
bottomHalf:
andi 16 15
stx 2
scoreWrite:
styi 16
inc 26
cpi 26 128
ne scoreCopy
dec 21
eq scoreDashes
mov 28 23
ldi 29 3
rjmp halfScore
scoreDashes:
ldi 27 2
mov 26 23
subi 26 136
call dash
mov 26 28
subi 26 126
call dash
call show
; Release fire before accepting a fresh A press to retry.
releaseFire:
call tick
in 16 12
sbrs 16 6
rjmp releaseFire
waitRetry:
call tick
in 16 12
sbrc 16 6
rjmp waitRetry
rjmp flight
dash:
ldi 16 128
ldi 17 5
dashColumn:
stxi 16
dec 17
ne dashColumn
ret
; A row token has flags for clear, end-of-row and transparent, then
; a five-bit length. Y keeps the next row reference while Z reads runs.
shape:
subi 22 4
subi 23 4
lpm 21
add 21 23
spriteRow:
lpm 17
cpi 17 255
ne rowPresent
ret
rowPresent:
lpm 16
movw 28 30
${ptr('rows')}
add 30 16
adc 31 17
mov 20 22
spriteRun:
lpm 19
mov 23 19
andi 23 31
sbrs 19 5
rjmp drawRun
add 20 23
rjmp afterRun
drawRun:
call pixel
inc 20
dec 23
ne drawRun
afterRun:
sbrs 19 6
rjmp spriteRun
inc 21
movw 30 28
rjmp spriteRow

pixel:
cpi 20 128
sh return
cpi 21 64
sh return
mov 26 20
sbrc 21 3
ori 26 128
mov 27 21
swap 27
andi 27 3
inc 27
mov 17 21
andi 17 7
ldi 16 1
mask:
dec 17
sbrc 17 7
rjmp blend
add 16 16
rjmp mask
blend:
ldx 18
; Mountains always set. Shape points use bit 7 for the outline.
sbrc 19 7
rjmp black
or 18 16
stx 18
ret
black:
com 16
and 18 16
stx 18
return:
ret
`
const cycle=Array.from({length:116},(_,i)=>poses.indexOf(JSON.stringify(art.flightPose(i))))
// SRAM 0x500..52a = game state, 580..5f7 = near ridge,
// 600..6ff = far ridge, 700..773 = wing timing.
data.landscape=pack([...Array(128).fill(0),...near,...Array(8).fill(0),...far,...cycle])
const result=require('./asm')(code,data)
console.log(result.rom.length,result.labels)
fs.writeFileSync('Kuri-Kuri-Man.hex',result.hex)
fs.writeFileSync('rom.bin',result.rom)
fs.writeFileSync('labels.json',JSON.stringify(result.labels))
