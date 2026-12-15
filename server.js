import http from 'node:http'
import { networkInterfaces } from 'node:os'
import { readFile } from 'node:fs/promises'

const port = Number(process.env.PORT || 8766)
const files = ['index.html','app.js','model.js','i18n.js','speech.js','dictation.js','theme.js','marks.js','avatar.js','style.css','paper.css','art.svg','field.svg','ribbon.svg','logo.svg']
const mime = {html:'text/html',css:'text/css',svg:'image/svg+xml',js:'text/javascript'}
const server = http.createServer(async (req,res)=>{
  let file = req.url.split('?')[0].slice(1) || 'index.html'
  if (!files.includes(file) || !['GET','HEAD'].includes(req.method)) return res.writeHead(404).end()
  try{
    const body = await readFile(new URL('./'+file,import.meta.url))
    res.writeHead(200,{
      'Content-Type':mime[file.split('.').pop()]+'; charset=utf-8',
      'Cache-Control':'no-cache',
      'X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'"
    }).end(body)
  } catch { res.writeHead(500).end() }
})
server.on('error', err=>{
  console.error(err.code==='EADDRINUSE' ? 'Port '+port+' is in use. Check the existing server.' : err.message)
  process.exitCode=1
})
server.listen(port,process.env.HOST || '0.0.0.0',()=>{
  console.log('Desktop: http://localhost:'+port+'/')
  for(const ip of Object.values(networkInterfaces()).flat())
    if(ip.family==='IPv4' && !ip.internal) console.log('Phone (same Wi-Fi): http://'+ip.address+':'+port+'/')
  console.log('Keep this window open. Press Ctrl+C to stop.')
})
