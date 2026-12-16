// A single page revision pins the entire module graph across CDN cache windows.
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
const root=new URL('../site/',import.meta.url)
const read=name=>readFileSync(new URL(name,root))
const mods=readdirSync(root).filter(n=>n.endsWith('.mjs')).sort()
const digest=createHash('sha256')
for(const name of [...mods,'style.css'])digest.update(name).update(read(name))
const suffix='?v='+digest.digest('hex').slice(0,12)
const imports=Object.fromEntries(mods.map(name=>['./'+name,'./'+name+suffix]))
const tag='<script type="importmap">'+JSON.stringify({imports})+'</script>\n<script type="module">import "./app.mjs"</script>'
const old=read('index.html').toString()
const page=old.replace(/\.\/style\.css(?:\?v=[0-9a-f]+)?/,'./style.css'+suffix)
              .replace(/<script type="(?:importmap|module)"[\s\S]*?<\/body>/,tag+'\n</body>')
if(!page.includes(tag))throw Error('Missing module entry point')
if(process.argv.includes('--check')){
 if(page!==old)throw Error('Run node scripts/version.mjs before publishing')
}else if(page!==old)writeFileSync(new URL('index.html',root),page)
console.log('Exhibit build',suffix.slice(3))
