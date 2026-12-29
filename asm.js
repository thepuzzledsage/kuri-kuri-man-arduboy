// Two-pass assembler for the instructions in this program. Labels use byte addresses.
module.exports=function(source,data){
 const labels={},out=[],lines=source.trim().split(/\n/).map(s=>s.split(';')[0].trim()).filter(Boolean)
 const word=w=>out.push(w&255,w>>8&255)
 const check=(v,n)=>{if(!(v>=0&&v<n))throw Error(line+' '+v);return v}
 let line
 for(let pass=0;pass<2;pass++){
 out.length=0
 for(line of lines){
 if(line.endsWith(':')){labels[line.slice(0,-1)]=out.length;continue}
 let [op,a,b]=line.split(/ +/)
 if(!pass){word(0);if(['jmp','lds','sts'].includes(op))word(0);continue}
 const num=s=>s?.startsWith('<')?labels[s.slice(1)]&255:s?.startsWith('>')?labels[s.slice(1)]>>8:Number(s)
 let d=num(a),r=num(b),p=out.length>>1
 let two={add:0xc00,adc:0x1c00,sub:0x1800,sbc:0x800,cp:0x1400,cpc:0x400,mov:0x2c00,eor:0x2400,and:0x2000,or:0x2800}
 let imm={ldi:0xe000,cpi:0x3000,subi:0x5000,sbci:0x4000,andi:0x7000,ori:0x6000}
 let one={inc:0x9403,dec:0x940a,com:0x9400,lsr:0x9406,swap:0x9402,ror:0x9407,lpm:0x9005,ldx:0x900c,ldxi:0x900d,stxi:0x920d,stx:0x920c,styi:0x9209,lds:0x9000,sts:0x9200}
 let zero={cli:0x94f8,wdr:0x95a8,ret:0x9508,nop:0}
 let branch={eq:0xf001,ne:0xf401,lo:0xf000,sh:0xf400}
 let rel=labels[a]/2-p-1
 if(op in two)word(two[op]|check(d,32)<<4|check(r,32)&15|(r&16)<<5)
 else if(op in imm)word(imm[op]|check(d-16,16)<<4|check(r,256)&15|(r&240)<<4)
 else if(op in one){word(one[op]|check(d,32)<<4);if(op==='lds'||op==='sts')word(check(r,2816))}
 else if(op in zero)word(zero[op])
 else if(op in branch)word(branch[op]|(check(rel+64,128)-64&127)<<3)
 else if(op==='jmp'){word(0x940c);word(labels[a]/2)}
 else if(op==='rjmp'||op==='call')word((op==='call'?0xd000:0xc000)|(check(rel+2048,4096)-2048&4095))
 else if(op==='in'||op==='out')word((op==='in'?0xb000:0xb800)|check(d,32)<<4|check(r,64)&15|(r&48)<<5)
 else if(op==='movw')word(256|d/2<<4|r/2)
 else if(op==='sbrc'||op==='sbrs')word((op==='sbrc'?0xfc00:0xfe00)|d<<4|r)
 else if(op==='sbiw'||op==='adiw')word((op==='sbiw'?0x9700:0x9600)|(d-24)<<3|r&15|(r&48)<<2)
 else throw Error(line)
 }
 for(let [name,bytes] of Object.entries(data)){labels[name]=out.length;out.push(...bytes)}
 }
 if(out.length%2)out.push(255)
 if(out.length>28672)throw Error(out.length)
 let hex=''
 for(let i=0;i<out.length;i+=16){
 let chunk=out.slice(i,i+16),record=[chunk.length,i>>8,i&255,0,...chunk]
 hex+=':'+Buffer.from([...record,-record.reduce((a,b)=>a+b)]).toString('hex').toUpperCase()+'\r\n'
 }
 return {hex:hex+':00000001FF\r\n',rom:Buffer.from(out),labels}
}
