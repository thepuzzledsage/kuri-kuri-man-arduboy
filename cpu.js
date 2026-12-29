// Small instruction interpreter for this ROM. Advances at Timer1 boundaries.
// Models only peripherals, instructions and status bits used by this game.
function machine(bytes){
 const ram=new Uint8Array(2816),display=new Uint8Array(1024)
 const w=new Uint16Array(bytes.length/2)
 for(let i=0;i<w.length;i++)w[i]=bytes[2*i]+256*bytes[i*2+1]
 let pc=0,c=0,z=0,index=0,origin=0,updates=0,cycles=0,peak=0
 const pair=d=>ram[d]+256*ram[d+1],set=(d,x)=>{ram[d]=x;ram[d+1]=x>>8}
 const flags=(n,chain=false)=>{c=+(n<0||n>255);z=+(!(n&255)&&(!chain||z));return n}
 const logic=n=>{z=+!(n&255);return n}
 function step(keys=0){
 let start=updates
 for(let guard=0;guard<400000;guard++){
 let i=w[pc++],d=i>>4&31,r=(i&15)|(i>>5&16),h=d|16,k=(i>>4&240)|(i&15),v=ram[d],b=ram[r],a=ram[h],io=(i>>5&48)|(i&15)
 cycles++
 switch(i>>12){
 case 3:flags(a-k);continue
 case 4:ram[h]=flags(a-k-c,true);continue
 case 5:ram[h]=flags(a-k);continue
 case 6:ram[h]=logic(a|k);continue
 case 7:ram[h]=logic(a&k);continue
 case 11:
 if(i&2048){
 ram[32+io]=v
 if(io===46){
 if(ram[43]&16){
 display[index++]=v
 if(index===1024){updates++;index=0}
 }else if((v&192)===64)origin=v&63
 cycles+=16
 }
 if(io===22){if(updates>1)peak=Math.max(peak,cycles);cycles=0;return updates!==start}
 }else ram[d]=io===45?128:io===22?2:io===15?~(keys&240):io===12?keys&1?191:255:io===3?keys&4?239:255:ram[32+io]
 continue
 case 12:cycles++;pc+=(i<<20)>>20;continue
 case 13:{let sp=pair(93);ram[sp]=pc;ram[sp-1]=pc>>8;set(93,sp-2);pc+=(i<<20)>>20;cycles+=2;continue}
 case 14:ram[h]=k;continue
 case 15:
 if(i&2048){
 if(((v>>(i&7))&1)===((i>>9)&1)){pc++;cycles++}
 }else if((i&7?z:c)!==((i>>10)&1)){pc+=(i<<22)>>25;cycles++}
 continue
 }
 switch(i&0xfc00){
 case 0x0400:flags(v-b-c,true);continue
 case 0x0800:ram[d]=flags(v-b-c,true);continue
 case 0x0c00:ram[d]=flags(v+b);continue
 case 0x1400:flags(v-b);continue
 case 0x1800:ram[d]=flags(v-b);continue
 case 0x1c00:ram[d]=flags(v+b+c);continue
 case 0x2000:ram[d]=logic(v&b);continue
 case 0x2400:ram[d]=logic(v^b);continue
 case 0x2800:ram[d]=logic(v|b);continue
 case 0x2c00:ram[d]=b;continue
 }
 if(i===0x94f8||i===0x95a8||i===0)continue
 if(i===0x940c){pc=w[pc];cycles+=2;continue}
 if(i===0x9508){let sp=pair(93)+2;pc=ram[sp]+256*ram[sp-1];set(93,sp);cycles+=3;continue}
 if((i>>8)===1){set((i>>4&15)*2,pair((i&15)*2));continue}
 if((i&0xfe00)===0x9600){let p=24+2*(i>>4&3),n=pair(p)+(i&256?-1:1)*((i&15)+(i>>2&48));set(p,n);z=+!pair(p);c=+(n<0||n>65535);cycles++;continue}
 switch(i&0xfe0f){
 case 0x9400:ram[d]=logic(~v);c=1;break
 case 0x9403:ram[d]=logic(v+1);break
 case 0x940a:ram[d]=logic(v-1);break
 case 0x9406:c=v&1;ram[d]=logic(v>>1);break
 case 0x9402:ram[d]=(v<<4)|(v>>4);break
 case 0x9005:ram[d]=bytes[pair(30)];set(30,pair(30)+1);cycles+=2;break
 case 0x9000:ram[d]=ram[w[pc++]];cycles++;break
 case 0x9200:{let addr=w[pc++];ram[addr]=v;cycles++;if(addr===96&&v===8){pc=0;return false}break}
 case 0x900c:ram[d]=ram[pair(26)];cycles++;break
 case 0x900d:ram[d]=ram[pair(26)];set(26,pair(26)+1);cycles++;break
 case 0x920c:ram[pair(26)]=v;cycles++;break
 case 0x920d:ram[pair(26)]=v;set(26,pair(26)+1);cycles++;break
 case 0x9209:ram[pair(28)]=v;set(28,pair(28)+1);cycles++;break
 default:throw Error(pc+' '+i.toString(16))
 }
 }
 throw Error('timeout '+pc)
 }
 return {ram,display,step,pair,get frames(){return updates},get origin(){return origin},get peak(){return peak},get pc(){return pc}}
}
if(typeof module!='undefined')module.exports=machine
