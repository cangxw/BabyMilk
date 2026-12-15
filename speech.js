import {parseSpeech} from './model.js'
export const ozMl=29.5735295625
export const asMl=oz=>Math.round(oz*ozMl)
export const asOz=ml=>Number((ml/ozMl).toFixed(2))
export const examples={
 zh:['母乳左边十分钟，右边五分钟','奶粉一百二十毫升','换尿布，有尿也有大便','大便金黄色，中量，糊状'],
 ja:['授乳、左10分、右5分','朝8時にミルクを120ミリ飲みました','おむつ交換、おしっことうんち','うんち、黄色、少なめ、ペースト状'],
 en:['Nursing, left ten minutes, right five minutes','120 ml of formula at 8 AM','Changed diaper, wet and dirty','Yellow stool, small amount, soft']
}
const numbers=('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty').split(' ')
const words={...Object.fromEntries(numbers.map((n,i)=>[n,i])),thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90}
const wordPattern=new RegExp('\\b(?:'+[...Object.keys(words),'hundred'].join('|')+')(?:[ -]+(?:'+[...Object.keys(words),'hundred'].join('|')+'))*\\b','g')
function english(s){
 return s.replace(wordPattern,phrase=>phrase.split(/[ -]+/).reduce((n,w)=>w==='hundred'?Math.max(1,n)*100:n+words[w],0))
   .replace(/(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?\b/g,(_,h,m,p)=>' '+(Number(h)%12+(p==='p'?12:0))+':'+(m||'00')+' ')
   .replace(/(\d+(?:\.\d+)?)\s*(?:fl\.?\s*)?(?:oz|ounces?)/g,(_,v)=>asMl(v)+'毫升')
   .replace(/(\d+)\s*(?:minutes?|mins?)\s+ago/g,'$1分钟前')
   .replace(/yesterday/g,'昨天').replace(/today/g,'今天')
   .replace(/formula|bottle/g,'奶粉').replace(/millilit(?:er|re)s?/g,'毫升')
   .replace(/breast(?:feed(?:ing)?|fed)?|nurs(?:ed|ing)/g,'母乳')
   .replace(/left(?: side)?/g,'左侧').replace(/right(?: side)?/g,'右侧')
   .replace(/minutes?|mins?/g,'分钟').replace(/(\d+分钟)(左侧|右侧)/g,'$2$1')
   .replace(/diapers?|napp(?:y|ies)/g,'尿布').replace(/wet|pee(?:d)?|urine/g,'小便')
   .replace(/poo(?:p(?:ed)?)?|stools?|dirty|soiled/g,'大便')
   .replace(/both/g,'大小便').replace(/dry/g,'干爽')
   .replace(/golden yellow|gold/g,'金黄').replace(/yellow.green|lime/g,'黄绿').replace(/yellow/g,'黄色')
   .replace(/green/g,'绿色').replace(/brown/g,'棕色').replace(/black/g,'黑色').replace(/\bred\b/g,'红色').replace(/pale|white/g,'灰白')
   .replace(/small|little/g,'少量').replace(/medium|moderate/g,'中量').replace(/large|lots/g,'大量')
   .replace(/watery/g,'水样').replace(/loose/g,'稀糊状').replace(/pasty/g,'糊状').replace(/soft/g,'软条状').replace(/hard/g,'干硬').replace(/grainy/g,'颗粒状')
}
function japanese(s){
 return s.replace(/昨日|きのう/g,'昨天').replace(/今日|きょう/g,'今天').replace(/朝|午前/g,'上午').replace(/午後|夜/g,'下午')
   .replace(/時/g,'点').replace(/分前/g,'分钟前').replace(/授乳|母乳/g,'母乳').replace(/ミルク/g,'奶粉')
   .replace(/ミリ(?:リットル)?/g,'毫升').replace(/オムツ|おむつ/g,'尿布').replace(/おしっこ/g,'小便').replace(/うんち|ウンチ/g,'大便')
   .replace(/両方/g,'大小便').replace(/乾いている/g,'干爽').replace(/黄金色/g,'金黄').replace(/黄緑/g,'黄绿').replace(/緑/g,'绿')
   .replace(/茶色/g,'棕色').replace(/赤色/g,'红色').replace(/黒/g,'黑').replace(/少なめ|少し/g,'少量').replace(/普通/g,'中量').replace(/多め|たくさん/g,'大量')
   .replace(/水っぽい/g,'水样').replace(/ゆるい/g,'稀糊状').replace(/ペースト/g,'糊状').replace(/やわらかい|柔らかい/g,'软条状').replace(/硬い/g,'干硬').replace(/つぶつぶ/g,'颗粒状')
}
export function transcribe(raw,lang,day,now){
 if(lang==='zh')return parseSpeech(raw,day,now)
 const [base,...extra]=raw.split(lang==='en'?/\bnotes?\b:?\s*/i:/メモ[:：]?/)
 const normalized=base.normalize('NFKC').toLowerCase()
 const text=lang==='ja'?japanese(normalized):english(normalized)
 try{
   const entry=parseSpeech(text,day,now)
   entry.note=extra.join(' ').trim()
   return entry
 }catch{
   throw Error(lang==='ja'?'例のように1件ずつ入力し、量や授乳時間を確認してください。':'Use one entry per phrase. Include the volume or nursing side and duration.')
 }
}
