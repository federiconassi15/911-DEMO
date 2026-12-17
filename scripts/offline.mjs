// Bundle this small, acyclic, named-export module graph for an offline file URL.
import fs from 'node:fs'
import vm from 'node:vm'
const read=name=>fs.readFileSync('site/'+name,'utf8')
const uri=(file,mime)=>'data:'+mime+';base64,'+fs.readFileSync('site/'+file).toString('base64')
const modules=['geometry','visibility','dynamics','course','sound','body','cockpit','instruments','road','controller','boxer','stand','scene','shaders','software','display','app']
let js="'use strict';const bundle=Object.create(null);\n"
for(let key of modules){
 let src=read(key+'.mjs').replace(/^import (.+?) from '\.\/(.+?)\.mjs'/gm,(_,items,id)=>'const '+items.replace('* as ','')+'=bundle.'+id+';')
 src=src.replace(/^export /gm,'')
 const exports=key==='app'?[]:Object.keys(await import('../site/'+key+'.mjs'))
 js+='bundle.'+key+'=(()=>{\n'+src+'\nreturn {'+exports.join(',')+'}})();\n'
}
js=js.replace('./livery.png',uri('livery.png','image/png')).replace('./canopy.webp',uri('canopy.webp','image/webp'))
const movie=Buffer.concat(JSON.parse(read('film/list.json')).map(x=>fs.readFileSync('site/'+x)))
js=js.slice(0,js.indexOf('async function getFilm()'))+"async function getFilm(){return 'data:video/mp4;base64,"+movie.toString('base64')+"'}\n"+js.slice(js.indexOf("$('film').onclick"))

new vm.Script(js)
const css=read('style.css').replace(/\.\/(inter-\d+.ttf)/g,(_,name)=>uri(name,'font/ttf'))
const html=read('index.html').replace(/<link rel="stylesheet" href="\.\/style\.css(?:\?v=[a-f0-9]+)?">/,()=>'<style>'+css+'</style>\n<!--\n'+read('OFL.txt')+'\n-->').replace(/<script type="importmap">.*?<\/script>\s*<script type="module">.*?<\/script>/,()=>'<script>'+js+'</script>')
if(/(?:src|href)="\.\//.test(html))throw Error('Local dependency remains')
fs.mkdirSync('delivery',{recursive:true})
fs.writeFileSync(process.argv[2]||'delivery/FED-003.html',html)
