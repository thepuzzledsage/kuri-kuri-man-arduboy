const vm=require('vm'),fs=require('fs'),assert=require('assert')
let next,count=0,ctx={createImageData:()=>({data:new Uint8Array(32768)}),putImageData:()=>count++}
let env=vm.createContext({document:{querySelector:()=>({getContext:()=>ctx}),querySelectorAll:()=>[]},atob,requestAnimationFrame:f=>next=f})
vm.runInContext(fs.readFileSync('Kuri-Kuri-Man.html','utf8').split('<script>')[1].split('</script>')[0],env)
for(let i=1;i<=1000;i++){
 if(i===5)env.onkeydown({code:'KeyA',preventDefault(){}})
 if(i===7)env.onkeyup({code:'KeyA'})
 next(i*1000/60)
}
assert.equal(vm.runInContext('game.ram[8]',env),22)
console.log(count,'updates through browser loop')
