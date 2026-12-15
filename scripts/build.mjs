import {build} from 'esbuild'
import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises'
const demo=process.argv.includes('--demo')
const files=['logo.svg','art.svg','field.svg','ribbon.svg','style.css','paper.css']
await mkdir('dist',{recursive:true})
for(const f of files)await copyFile(f,'dist/'+f)
const html=(await readFile('index.html','utf8')).replace('<head>', '<head>\n  <meta name="cloud" content="'+(demo?'demo':'firebase')+'">')
await build({entryPoints:['app.js'],bundle:true,format:'esm',target:'es2022',minify:true,outfile:'dist/app.js',define:{'import.meta.envDemo':String(demo)}})
await writeFile('dist/index.html',html)
console.log(demo?'Demo build (loopback only)':'Production build (Firebase Hosting)')
