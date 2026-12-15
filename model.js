export const types = {
  breast: ['母乳喂养','母乳','母乳时长','分钟'],
  formula: ['奶粉喂养','奶粉','奶粉总量','ml'],
  diaper: ['换尿布','尿布','换尿布','次'],
  poop: ['大便','大便','大便','次'],
  sleep: ['睡眠','睡眠','睡眠时长','分钟'],
  growth: ['成长','成长','成长','次']
}
export const colors = {
  '金黄':'#ffbd32','黄色':'#f5dc50','黄绿':'#abb741','绿色':'#618e56',
  '棕色':'#99613b','黑色':'#393d40','红色':'#cc5142','灰白':'#d4d2c9'
}
export const amounts = ['少量','中量','大量']
export const textures = ['水样','稀糊状','糊状','软条状','干硬','颗粒状']
export const kinds = ['仅小便','仅大便','大小便','干爽']
export const pad = n => String(n).padStart(2,'0')
export const dateKey = d => [d.getFullYear(), pad(d.getMonth()+1), pad(d.getDate())].join('-')
let zone
export function setZone(value){
  zone=value?new Intl.DateTimeFormat('sv-SE',{timeZone:value,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}):null
}
export function localParts(d=new Date()){
  if(!zone)return [dateKey(d),d.toTimeString().slice(0,5)]
  const p=Object.fromEntries(zone.formatToParts(d).map(x=>[x.type,x.value]))
  return [p.year+'-'+p.month+'-'+p.day,p.hour+':'+p.minute]
}
export const today = () => localParts()[0]
export const timeNow = () => localParts()[1]
export function offset(day, n) {
  const d = new Date(day+'T12:00')
  d.setDate(d.getDate()+n)
  return dateKey(d)
}
export const validDate = day => typeof day==='string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && day>='1900-01-01' && day<=today() && dateKey(new Date(day+'T12:00'))===day
export const hasStool = e => e.type==='poop' || (e.type==='diaper' && [kinds[1],kinds[2]].includes(e.kind))
export function totals(list) {
  const sum = {breast:0,formula:0,diaper:0,poop:0}
  for (const e of list) {
    if (e.type==='breast') sum.breast+=e.left+e.right
    if (e.type==='formula') sum.formula+=e.ml
    if (e.type==='diaper') sum.diaper++
    if (hasStool(e)) sum.poop++
    if(e.type==='sleep')sum.sleep=(sum.sleep||0)+e.minutes
  }
  return sum
}
export function validate(data) {
  const bad = () => {throw new Error('记录格式不正确，请检查数据')}
  if (data?.version!==1 || typeof data.name!=='string' || !data.name.trim() || data.name.length>16 ||
      !Array.isArray(data.entries)) bad()
  const ids = new Set()
  const range = (x,min,max) => Number.isInteger(x) && x>=min && x<=max
  for(const e of data.entries) {
    if (!e || typeof e.id!=='string' || !/^[a-z0-9-]{1,64}$/.test(e.id) || ids.has(e.id) ||
        !Object.hasOwn(types,e.type) || typeof e.type!=='string' ||
        !validDate(e.date) || typeof e.time!=='string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time) ||
        typeof e.note!=='string' || e.note.length>500) bad()
    ids.add(e.id)
    if(e.type==='breast' && (!range(e.left,0,1440) || !range(e.right,0,1440) || !range(e.left+e.right,1,1440))) bad()
    if(e.type==='formula' && !range(e.ml,1,9999)) bad()
    if(e.type==='sleep' && !range(e.minutes,1,1440))bad()
    if(e.type==='growth' && !(Number.isFinite(e.height)&&e.height>0&&e.height<=250&&
      Number.isFinite(e.weight)&&e.weight>0&&e.weight<=200))bad()
    if(e.type==='diaper' && !kinds.includes(e.kind)) bad()
    if(hasStool(e) && (!(e.color==='' || (typeof e.color==='string' && Object.hasOwn(colors,e.color))) ||
        !['',...amounts].includes(e.amount) || !['',...textures].includes(e.texture))) bad()
  }
  return data
}

// 将中文听写转换为一条待确认的表单草稿，不写入存储。
function spokenNumber(token) {
  const digits=token.replace(/[零〇一二两三四五六七八九]/g,c=>c==='两'?2:c==='〇'?0:'零一二三四五六七八九'.indexOf(c))
  if (/^\d+$/.test(digits)) return digits
  let sum=0,part=''
  for(const c of digits) {
    if(/\d/.test(c)) part+=c
    else {
      sum+=Number(part||1)*({十:10,百:100,千:1000}[c])
      part=''
    }
  }
  return String(sum+Number(part))
}

export function parseSpeech(input,selected=today(),now=new Date()) {
  const [spoken,...notes]=input.normalize('NFKC').split(/备注[:，,]?/)
  let text=spoken.replace(/\s/g,'').toLowerCase()
    .replace(/一?点点/g,'少量')
    .replace(/昨晚/g,'昨天晚上').replace(/昨早/g,'昨天早上')
    .replace(/半个?小时/g,'30分钟').replace(/一刻钟/g,'15分钟')
    .replace(/[零〇一二两三四五六七八九十百千\d]+/g,spokenNumber)
  const [localDay,localTime]=localParts(now)
  const entry={date:selected,time:localTime,note:notes.join('备注').trim()}
  if (/前天|昨天|今天/.test(text)) entry.date=offset(localDay,text.includes('前天')?-2:text.includes('昨天')?-1:0)
  if (/明天|后天|[0-9]月[0-9]/.test(text)) throw new Error('请先在首页选好日期，再说这条记录。')
  const ago=text.match(/(\d+)分钟?前/)
  const clock=text.match(/(凌晨|早上|早晨|上午|中午|下午|傍晚|晚上|夜里)?(\d{1,2})(?:点钟?|时(?!间)|:)(半|1刻|3刻|\d{1,2}(?!\d|分钟|毫升|ml)分?)?/)
  if(ago){
    const then=new Date(now.getTime()-Number(ago[1])*60000)
    ;[entry.date,entry.time]=localParts(then)
    text=text.replace(ago[0],'')
  }else if(clock){
    let hour=Number(clock[2])
    const minute=({'半':30,'1刻':15,'3刻':45}[clock[3]]??parseInt(clock[3]||'0',10))
    if(/下午|傍晚|晚上|夜里/.test(clock[1])&&hour<12) hour+=12
    if(clock[1]==='中午'&&hour<6) hour+=12
    if(clock[1]==='凌晨'&&hour===12) hour=0
    if(hour>23||minute>59) throw new Error('没有听清时间，请改成“上午八点半”或“14:30”。')
    entry.time=pad(hour)+':'+pad(minute)
    text=text.replace(clock[0],'')
  }
  const volume=text.match(/(\d+)(?:毫升|毫生|ml|cc)/)
  const milk=/奶粉|配方奶/.test(text)||!!volume
  const breast=/母乳|亲喂|左[侧边乳胸]|右[侧边乳胸]|[左右]\d+分/.test(text)
  const diaper=/尿布|尿裤|尿不湿|纸尿|拉拉裤/.test(text)
  const contents=text.replace(/纸尿裤|尿布|尿裤|尿不湿|拉拉裤/g,'')
    .replace(/(?:没[有]?|无)(?:拉|排)?(?:大便|便便|小便|尿尿|尿|便|屎)/g,'')
  const both=/大小便|小便和大便|尿便都有/.test(contents)
  const stool=both||/大便|便便|拉了?屎|有便|臭臭|粑粑|拉臭|排便/.test(contents)
  const wet=both||/小便|尿/.test(contents)
  if([milk,breast,diaper||stool||wet].filter(Boolean).length>1 || (text.match(/\d+(?:毫升|毫生|ml|cc)/g)||[]).length>1)
    throw new Error('一次请说一条记录。换尿布和大便可以一起说。')
  if(breast){
    entry.type='breast'
    const minutes=side=>Number(text.match(new RegExp(side+'[^左右0-9]{0,10}([0-9]+)分'))?.[1]||0)
    entry.left=minutes('左')
    entry.right=minutes('右')
    if(!entry.left&&!entry.right) throw new Error('请说清侧别和时长，例如“母乳左侧十分钟”。')
  }else if(milk){
    entry.type='formula'
    entry.ml=Number(volume?.[1]||text.match(/(?:奶粉|配方奶)[喝喂吃了共]*([0-9]+)(?=$|[，,。])/)?.[1])
    if(!entry.ml||/\d[.点]\d+毫升/.test(spoken)) throw new Error('请用整数说明奶量，例如“奶粉九十毫升”。')
  }else if(diaper||wet||stool){
    entry.type=diaper||wet?'diaper':'poop'
    if(entry.type==='diaper') entry.kind=stool?(wet?'大小便':'仅大便'):wet?'仅小便':/干爽|干的/.test(text)?'干爽':''
    if(stool){
      const match=map=>map.find(([pattern])=>pattern.test(text))?.[1]||''
      entry.color=match([[/金黄|橙黄/,'金黄'],[/黄绿|绿黄/,'黄绿'],[/棕|褐|咖啡色/,'棕色'],[/灰白|白色/,'灰白'],[/红/,'红色'],[/黑/,'黑色'],[/绿/,'绿色'],[/黄/,'黄色']])
      entry.amount=match([[/少量|量[很偏较]?少|一点点|不多/,'少量'],[/中量|适中|中等|一般/,'中量'],[/大量|很多|量[很偏较]?大|量多/,'大量']])
      entry.texture=match([[/水样|水状|水一样/,'水样'],[/稀糊|偏稀|稀的/,'稀糊状'],[/糊|泥状/,'糊状'],[/软条|条状/,'软条状'],[/颗粒|粒状/,'颗粒状'],[/干硬|很硬/,'干硬']])
    }
  }else throw new Error('请说出记录类型，例如“奶粉六十毫升”或“换尿布，只有小便”。')
  return entry
}
