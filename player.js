const fs=require('fs')
const page=`<!DOCTYPE html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kuri-Kuri Man • Arduboy FX</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#121415;color:#f6f3e9;font:16px system-ui;display:grid;place-items:center;min-height:100svh}main{width:min(94vw, 140vh, 816px);padding:18px 0}
header,footer,section{display:flex;align-items:center;justify-content:space-between;gap:12px}header{margin-bottom:15px}b,footer{font:600 12px monospace;text-transform:uppercase;letter-spacing:.12em;color:#94cbb2}h1{font-size:clamp(21px,4vw,32px);margin:0;letter-spacing:-.05em}canvas{display:block;width:100%;image-rendering:pixelated;background:black;touch-action:none}
article{background:black;padding:clamp(8px,1.8vw,24px);border-radius:14px;outline:1px solid #373a39}
section{padding:20px 2% 18px}div{display:grid;grid-template-columns:repeat(3,clamp(40px,6vw,52px));gap:3px}
button{touch-action:none;user-select:none;aspect-ratio:1;background:#303737;border:1px solid #414747;color:white;border-radius:9px;font:bold 18px system-ui;box-shadow:0 3px #060708}
button:first-child,button:last-child{grid-column:2}div button:nth-child(2){grid-column:1}
section>button{width:clamp(46px,10vw,92px);background:#ef714e;color:#1b1110;font-size:28px;border-radius:50%;border-color:#fa967b}
button.on{transform:translateY(3px);box-shadow:none;background:#f4eee2;color:#121415}
footer{border-top:1px solid #353a3a;padding-top:14px;letter-spacing:.07em;font-size:11px}span{color:#c6c8c6}
</style>
<main><header><h1>Kuri-Kuri Man</h1><b>Arduboy FX</b></header><article><canvas width="128" height="64" aria-label="Game screen"></canvas></article>
<section><div><button data-k="128" aria-label="Up">↑</button><button data-k="32" aria-label="Left">←</button><button data-k="64" aria-label="Right">→</button><button data-k="16" aria-label="Down">↓</button></div><button data-k="4">B</button><button data-k="1">A</button></section>
<footer><span>Arrow keys · Move</span>A · Start / Fire &nbsp; B · Pause</footer></main>
<script>
${fs.readFileSync('cpu.js','utf8')}
const game=machine(Uint8Array.from(atob('${fs.readFileSync('rom.bin').toString('base64')}'),s=>s.charCodeAt(0)))
const ctx=document.querySelector('canvas').getContext('2d'),frame=ctx.createImageData(128,64)
const codes={ArrowUp:128,ArrowDown:16,ArrowLeft:32,ArrowRight:64,KeyA:1,KeyB:4},held=new Map(),buttons=[...document.querySelectorAll('button')]
let mask=0,tap=0
function key(id,k){if(k)held.set(id,k);else held.delete(id)
 mask=0;for(let v of held.values())mask|=v
 tap|=mask
 for(let b of buttons)b.classList.toggle('on',!!(mask&b.dataset.k))}
onkeydown=e=>{if(codes[e.code]){e.preventDefault();key(e.code,codes[e.code])}}
onkeyup=e=>key(e.code,0)
onblur=()=>{held.clear();tap=0;key('',0)}
for(let b of buttons){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);key(e.pointerId,+b.dataset.k)}
 b.onlostpointercapture=e=>key(e.pointerId,0)
}
let last=0,acc=0
function paint(now){
 acc+=Math.min(100,now-last);last=now
 let changed=false
 while(acc>=1000/60){changed=game.step(mask|tap)||changed;tap=0;acc-=1000/60}
 if(changed){
 for(let i=0;i<8192;i++){let y=((i>>7)+game.origin)&63,p=i*4
 let color=(game.display[(i&127)+(y>>3)*128]>>(y&7)&1)*255
 frame.data[p]=frame.data[p+1]=frame.data[p+2]=color;frame.data[p+3]=255}
 ctx.putImageData(frame,0,0)}
 requestAnimationFrame(paint)
}
requestAnimationFrame(paint)
</script></html>`
fs.writeFileSync('Kuri-Kuri-Man.html',page)
