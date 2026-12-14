import {types, colors, amounts, textures, kinds, today, timeNow, offset, validDate, hasStool, totals, validate, parseSpeech} from './model.js'

const paths={
  mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-3 0h6"/>',
  book:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 3v18m4-13h4m-4 4h3"/>',
  chart:'<rect x="3" y="12" width="4" height="9" rx="1"/><rect x="10" y="3" width="4" height="18" rx="1"/><rect x="17" y="8" width="4" height="13" rx="1"/>',
  settings:'<path d="m9.4 4 .6-2h4l.6 2 2 1.2 2.1-.5 2 3.5-1.5 1.6v4.4l1.5 1.6-2 3.5-2.1-.5-2 1.2-.6 2h-4l-.6-2-2-1.2-2.1.5-2-3.5 1.5-1.6V9.8L3.3 8.2l2-3.5 2.1.5Z"/><circle cx="12" cy="12" r="3.3"/>',
  clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l4 2.5"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18m-13 5h.1m4 0h.1m4 0h.1"/>',
  left:'<path d="m14.5 6-6 6 6 6"/>',right:'<path d="m9.5 6 6 6-6 6"/>',
  down:'<path d="m6 9 6 6 6-6"/>',plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3"/>',
  upload:'<path d="M12 15V3m-5 5 5-5 5 5M4 16v3q0 2 2 2h12q2 0 2-2v-3"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 11v5m4-5v5"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>'
}
const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`
const art = name => `<svg class="art ${name}" aria-hidden="true"><use href="art.svg#${name}"/></svg>`
const escape = str => String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const $ = sel => document.querySelector(sel)
const main = $('#main'), dialog = $('#sheet')
document.querySelectorAll('i[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
const key = 'milk-diary-v1'
const categories = Object.keys(types)
let data={version:1,name:'宝宝',entries:[]}
let storageOK = true
let view='home', day=today(), lastDay=day, filter='all', metric='breast'
let toastTimer
function toast(msg) {
  clearTimeout(toastTimer)
  const el = $('#toast')
  el.textContent=msg
  el.classList.add('show')
  toastTimer=setTimeout(()=>el.classList.remove('show'),2500)
}
function load() {
  try {
    const saved=localStorage.getItem(key)
    data=saved ? validate(JSON.parse(saved)) : {version:1,name:'宝宝',entries:[]}
    storageOK=true
  } catch {
    storageOK=false
  }
}
function commit(next, msg, selectedDay) {
  if(!storageOK) return error('无法读取原有数据，为保护记录已暂停保存')
  try {
    validate(next)
    localStorage.setItem(key, JSON.stringify(next))
  } catch {return error('保存失败，请检查输入和浏览器存储空间')}
  data=next
  if (selectedDay) {day=selectedDay;filter='all'}
  dialog.close()
  render()
  toast(msg)
}
function stamp(d) {
  const date=new Date(d+'T12:00')
  if(d.slice(0,4)!==today().slice(0,4)) return d.replaceAll('-','.')
  return `${date.getMonth()+1}月${date.getDate()}日 <span>周${'日一二三四五六'[date.getDay()]}</span>`
}
function calendar() {
  return `<div class="datebar">
    <button data-act="prev" aria-label="前一天" ${day<='1900-01-01'?'disabled':''}>${icon('left')}</button>
    <button data-act="calendar" class="date" aria-label="选择日期">${icon('calendar')}${stamp(day)}</button>
    <button data-act="next" aria-label="后一天" ${day>=today()?'disabled':''}>${icon('right')}</button>
  </div>`
}
function summary(sum) {
  return `<div class="metrics">${categories.map(t=>`<div><div>${types[t][2]}</div><strong class="${sum[t]>=1000?'long':''}">${sum[t]}</strong><span>${types[t][3]}</span></div>`).join('')}</div>`
}
function details(e) {
  const items=[]
  if(e.type==='breast'){
    if(e.left) items.push(`左侧 ${e.left} 分钟`)
    if(e.right) items.push(`右侧 ${e.right} 分钟`)
  }
  if(e.type==='formula') items.push(`${e.ml} ml`)
  if(e.type==='diaper') items.push(e.kind)
  if(hasStool(e)){
    if(e.color) items.push(`<b class="swatch" style="background:${colors[e.color]}"></b>${e.color}`)
    if(e.amount) items.push(e.amount)
    if(e.texture) items.push(e.texture)
  }
  return items.join(' · ')
}
function timeline(entries) {
  const list=entries.filter(e=>filter==='all'||e.type===filter||(filter==='poop'&&hasStool(e)))
  const when = day===today()?'今天':'这一天'
  return `<section class="panel timeline">
   <div class="panel-head"><h2>${icon('clock')}记录时间轴<span class="count">${list.length}</span></h2>
   <div class="filters">${['all',...categories].map(t=>`<button data-act="filter" data-value="${t}" aria-pressed="${t===filter}">${t==='all'?'全部':types[t][1]}</button>`).join('')}</div></div>
   ${list.length?`<div class="list">${list.map(e=>`<button data-act="edit" data-value="${e.id}" class="entry ${e.type}">
    <time>${e.time}</time><span class="marker">${art(e.type)}</span>
    <span class="description"><strong>${types[e.type][0]}</strong><span>${details(e)}</span>${e.note?`<small>${escape(e.note)}</small>`:''}</span>${icon('right')}
   </button>`).join('')}</div>`:`<div class="blank">${art('empty')}<h3>${when}还没有${filter==='all'?'':types[filter][1]}记录</h3>
   <p>点击上方卡片，记下宝宝的日常吧</p></div>`}
  </section>`
}
function home() {
  const list=data.entries.filter(e=>e.date===day).sort((a,b)=>b.time.localeCompare(a.time))
  return `<section class="hero">
    <img src="field.svg" class="scene" alt="">
    <div class="overview"><h1>${day===today()?'今日概览':'当日概览'}${art('sun')}</h1>${calendar()}
    ${day!==today()?'<button data-act="today" class="return">今天</button>':''}</div>
    ${summary(totals(list))}
  </section>
  <section class="quick" aria-label="快速添加记录">
    ${categories.map(t=>`<button class="tile ${t}" data-act="new" data-value="${t}">${art(t)}<span>${types[t][0]}</span><span class="plus">${icon('plus')}</span></button>`).join('')}
  </section>
  ${timeline(list)}`
}
function stats() {
  const dates=Array.from({length:7},(_,i)=>offset(day,i-6))
  const week=dates.map(d=>totals(data.entries.filter(e=>e.date===d)))
  const max=Math.max(1,...week.map(s=>s[metric]))
  return `<section class="panel stats"><div class="overview"><h1>七日汇总</h1>${calendar()}
  ${day!==today()?'<button data-act="today" class="return">今天</button>':''}</div>
  <p>${dates[0].replaceAll('-','.')} — ${day.replaceAll('-','.')}</p>
  ${summary(totals(data.entries.filter(e=>dates.includes(e.date))))}
  </section>
  <section class="panel trends">
    <div class="panel-head"><h2>${icon('chart')}每日趋势</h2>
    <div class="filters">${categories.map(t=>`<button data-act="metric" data-value="${t}" aria-pressed="${metric===t}">${types[t][1]}</button>`).join('')}</div></div>
    <p>${types[metric][2]}（${types[metric][3]}）</p>
    <div class="graph ${metric}">${week.map((s,i)=>`<button data-act="see" data-value="${dates[i]}" ${dates[i]<'1900-01-01'?'disabled':''}><strong>${s[metric]}</strong><span style="height:${Math.max(1,s[metric]/max*75)}%"></span><small>${dates[i]===today()?'今天':dates[i].slice(5).replace('-','/')}</small></button>`).join('')}</div>
    <p class="hint">点击日期可查看当天的记录</p>
  </section>`
}
function render() {
  $('#nickname').textContent=data.name
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active', b.dataset.act===view))
  main.innerHTML=(storageOK?'':'<p class="warning">无法读取本机记录，已暂停保存。请检查浏览器的存储权限和设备日期。</p>')+
    (view==='home'?home():stats())+
    `<footer><button data-act="settings">${icon('lock')}数据仅保存在此浏览器 · 备份与恢复</button></footer>`
}
function sheet(title, body, controls='', form='') {
  dialog.innerHTML=`<form id="${form||'options'}">
    <div class="sheet-head"><h2 id="sheet-title">${title}</h2><button aria-label="关闭" type="button" data-act="close">${icon('close')}</button></div>
    <div class="fields">${body}</div>
    <div class="error" role="alert"></div>
    ${controls?`<div class="actions">${controls}</div>`:''}</form>`
  if(!dialog.open) dialog.showModal()
  dialog.scrollTop=0
}
function error(msg) {
  const el=$('.error')
  el.textContent=msg
  el.scrollIntoView({block:'nearest'})
}
const save = (title='保存记录')=>`<button type="submit" class="primary">${title}</button>`
function dateField(name,value) {
  return `<label>日期<input required name="${name}" type="date" min="1900-01-01" max="${today()}" value="${value}"></label>`
}
function counter(name,label,unit,value,step,max) {
  return `<div class="field"><label for="${name}">${label}</label><div class="counter">
    <button type="button" data-act="adjust" aria-label="减少${step}${unit}" data-value="-${step}">${icon('minus')}</button>
    <input id="${name}" name="${name}" type="number" min="0" max="${max}" inputmode="numeric" placeholder="0" value="${value||''}"><span>${unit}</span>
    <button type="button" data-act="adjust" aria-label="增加${step}${unit}" data-value="${step}">${icon('plus')}</button>
  </div></div>`
}
function choices(name,label,options,value,required=false) {
  return `<fieldset><legend>${label}</legend><div class="choices ${name}">
  ${options.map(o=>`<label><input type="radio" name="${name}" value="${o}" ${o===value?'checked':''} ${required?'required':''}><span>${name==='color'?`<b class="swatch" style="background:${colors[o]}"></b>`:''}${o}</span></label>`).join('')}
  </div></fieldset>`
}
function stool(e) {
  return `<div id="stool" ${hasStool(e)?'':'hidden'}>
    ${choices('color','大便颜色',Object.keys(colors),e.color)}
    ${choices('amount','大便量',amounts,e.amount)}
    ${choices('texture','性状',textures,e.texture)}
    <button class="clear" data-act="clear" type="button">清空大便详情</button>
  </div>`
}
function specific(e) {
  switch(e.type) {
    case 'breast': return counter('left','左侧时长','分钟',e.left,5,1440)+counter('right','右侧时长','分钟',e.right,5,1440)
    case 'formula': return counter('ml','实际喝奶量','ml',e.ml,10,9999)+
      `<div class="presets">${[30,60,90,120,150,180].map(v=>`<button type="button" data-act="preset" data-value="${v}">${v}</button>`).join('')}</div>`
    case 'diaper': return choices('kind','尿布情况',kinds,e.kind??kinds[0],true)+stool(e)
    case 'poop': return stool(e)
  }
}
function edit(e,transcript='') {
  sheet(art(e.type)+types[e.type][0],`
    ${transcript?`<div class="review"><span>请核对填写结果</span><button type="button" data-act="retry">修改原话</button><p>${escape(transcript)}</p></div>`:''}
    <div class="dates">${dateField('date',e.date)}<label>时间<input type="time" name="time" value="${e.time}" required></label></div>
    ${specific(e)}
    <label>备注 <span class="optional">选填</span><textarea name="note" maxlength="500" rows="2" placeholder="写下想记住的细节…">${escape(e.note||'')}</textarea></label>`,
    (e.id?`<button type="button" aria-label="删除记录" class="danger" data-act="delete">${icon('trash')}删除</button>`:'')+save(e.id?'保存修改':'保存记录'),'record')
  $('#record').onsubmit=event=>{
    event.preventDefault()
    const f=Object.fromEntries(new FormData(event.target))
    if(!validDate(f.date)||f.date+' '+f.time>today()+' '+timeNow()) return error('请选择不晚于现在的日期和时间')
    const entry={id:e.id||randomId(),type:e.type,date:f.date,time:f.time,note:f.note.trim()}
    if(e.type==='breast'){
      entry.left=Number(f.left)
      entry.right=Number(f.right)
      if(entry.left+entry.right<1||entry.left+entry.right>1440) return error('请填写喂养时长，合计 1 至 1440 分钟')
    }
    if(e.type==='formula'){
      entry.ml=Number(f.ml)
      if(!entry.ml) return error('请填写实际喝奶量')
    }
    if(e.type==='diaper') entry.kind=f.kind
    if(hasStool(entry)) Object.assign(entry,{color:f.color||'',amount:f.amount||'',texture:f.texture||''})
    commit({...data,entries:[entry,...data.entries.filter(x=>x.id!==e.id)]},e.id?'记录已更新':'记录已保存',entry.date)
  }
  if(e.id) $('[data-act="delete"]').onclick=()=>confirmDelete(e)
  if(transcript) $('[data-act="retry"]').onclick=()=>voiceInput(transcript)
}
function randomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('')
}
function confirmDelete(e) {
  sheet('删除这条记录？',`<p>${e.date}　${e.time}　${types[e.type][0]}</p><p>删除后无法撤销。</p>`,
  '<button type="button" data-act="cancel">取消</button><button type="button" class="remove">确认删除</button>')
  $('[data-act="cancel"]').onclick=()=>edit(e)
  $('.remove').onclick=()=>commit({...data,entries:data.entries.filter(x=>x.id!==e.id)},'记录已删除')
}
function profile() {
  sheet(art('bear')+'宝宝资料',`<label>宝宝昵称<input name="nickname" type="text" maxlength="16" required value="${escape(data.name)}"></label>`,save('保存'),'profile')
  $('#profile').onsubmit=e=>{
    e.preventDefault()
    const name=e.target.nickname.value.trim()
    if(!name) return error('请填写昵称')
    commit({...data,name},'宝宝资料已更新')
  }
}
function settings() {
  sheet('设置与备份',`<button type="button" data-act="profile" class="option">${art('bear')}宝宝资料<span>${escape(data.name)}</span>${icon('right')}</button>
    <div class="info"><strong>本机共 ${data.entries.length} 条记录</strong>
    <p>记录只保存在当前设备的此浏览器中，不会自动同步。清除网站数据或更换访问地址前，请导出备份并妥善保管。</p></div>
    <button class="option" data-act="download" type="button">${icon('download')}导出备份<span>JSON</span>${icon('right')}</button>
    <button class="option" data-act="upload" type="button">${icon('upload')}从备份恢复<span></span>${icon('right')}</button>
    <input type="file" id="file" accept=".json,application/json" hidden>`)
  $('#file').onchange=async e=>{
    const file=e.target.files[0]
    if(!file) return
    try{
      const next=validate(JSON.parse(await file.text()))
      if(!dialog.open||!$('#file'))return
      sheet('恢复备份？',`<p>备份中有 ${next.entries.length} 条记录，宝宝昵称为「${escape(next.name)}」。</p>
        <p class="warning">将替换此浏览器中现有的 ${data.entries.length} 条记录及宝宝资料。建议先导出当前记录。</p>`,
        '<button data-act="settings" type="button">取消</button><button type="button" class="primary">确认恢复</button>')
      $('.primary').onclick=()=>commit(next,'已恢复备份',today())
    }catch{
      if($('#file')) {$('#file').value='';error('无法恢复，请选择奶泡日记导出的有效备份文件')}
    }
  }
}
function download(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  const a=document.createElement('a')
  a.href=url
  a.download=`奶泡日记-${today()}.json`
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function pickDate() {
  sheet('选择日期',dateField('date',day),'<button type="button" data-act="today">回到今天</button>'+save('确定'),'calendar')
  $('#calendar').onsubmit=e=>{
    e.preventDefault()
    const value=e.target.date.value
    if(!validDate(value)) return error('请选择今天或之前的日期')
    dialog.close()
    day=value
    render()
  }
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-act]')
  if(!btn)return
  const {act,value}=btn.dataset
  switch(act){
    case 'home':case 'stats': view=act; break
    case 'prev': day=offset(day,-1);break
    case 'next': day=offset(day,1);break
    case 'today': day=today();dialog.close();break
    case 'filter':filter=value;break
    case 'metric':metric=value;break
    case 'see':day=value;view='home';filter='all';break
    case 'new':return edit({type:value,date:day,time:timeNow()})
    case 'voice':return voiceInput()
    case 'edit':return edit(data.entries.find(x=>x.id===value))
    case 'calendar':return pickDate()
    case 'close':return dialog.close()
    case 'clear':return document.querySelectorAll('#stool input').forEach(i=>i.checked=false)
    case 'preset':$('#ml').value=value;return
    case 'adjust':{
      const input=btn.parentElement.querySelector('input')
      input.value=Math.min(Number(input.max),Math.max(0,Number(input.value)+Number(value)))
      return
    }
    case 'profile':return profile()
    case 'settings':return settings()
    case 'download':return download()
    case 'upload':return $('#file').click()
    default:return
  }
  render()
})
dialog.addEventListener('change',e=>{
  if(e.target.name==='kind') $('#stool').hidden=!hasStool({type:'diaper',kind:e.target.value})
})
window.addEventListener('storage',e=>{
  if(e.key===key||e.key===null) {
    load()
    dialog.close()
    render()
    toast('其他页面已更新数据')
  }
})
function rollover(){
  if(today()!==lastDay) {
    if(day===lastDay) day=today()
    lastDay=today()
    render()
  }
}
setInterval(rollover,30000)
document.addEventListener('visibilitychange',rollover)
load()
render()

function voiceInput(initial='') {
  const Recognition=window.isSecureContext&&(window.SpeechRecognition||window.webkitSpeechRecognition)
  const examples=['母乳左边十分钟，右边五分钟','奶粉一百二十毫升','换尿布，有尿也有大便','大便金黄色，中量，糊状']
  sheet(icon('mic')+'语音记录',`
    <div class="dictation">
      ${Recognition?`<button type="button" id="listen">${icon('mic')}开始说话</button>
        <p>浏览器可能使用在线语音服务。也可以用键盘听写。</p>`:
        '<p>点下方输入框，再点手机键盘上的麦克风说话。也可以直接打字。</p>'}
      <textarea id="speech" aria-label="语音内容" rows="3" maxlength="500" placeholder="例如，上午八点半喝了九十毫升奶粉">${escape(initial)}</textarea>
      <p role="status" id="listening"></p>
    </div>
    <div class="examples"><strong>一次说一条，试试这样说</strong>
      ${examples.map((s,i)=>`<button type="button" data-example="${i}">${art(categories[i])}${s}${icon('right')}</button>`).join('')}
    </div>`,save('填入表单'),'voice')
  const form=$('#voice'), field=$('#speech'), listen=$('#listen'), status=$('#listening')
  const submit=form.querySelector('button[type=submit]')
  let active=null,timeout
  function finish(message=''){
    const session=active
    active=null
    clearTimeout(timeout)
    if(session) session.abort()
    field.readOnly=false
    submit.disabled=false
    if(listen) listen.innerHTML=icon('mic')+'开始说话'
    status.textContent=message
  }
  const cancel=()=>finish()
  dialog.addEventListener('close',cancel,{once:true})
  if(!Recognition) field.focus()
  if(listen) listen.onclick=()=>{
    if(active){
      active.stop()
      status.textContent='正在识别…'
      return
    }
    try {
      const session=new Recognition()
      active=session
      const before=field.value.trim()
      session.lang='zh-CN'
      session.continuous=false
      session.interimResults=true
      listen.innerHTML=icon('mic')+'结束说话'
      status.textContent='正在启动麦克风…'
      field.readOnly=true
      submit.disabled=true
      session.onstart=()=>{if(active===session) status.textContent='正在听，请说普通话…'}
      session.onresult=event=>{
        if(active!==session)return
        field.value=[before,Array.from(event.results,r=>r[0].transcript).join('')].filter(Boolean).join('，')
      }
      session.onerror=event=>{
        if(active!==session)return
        const reason=({'not-allowed':'未获得麦克风权限','no-speech':'没有听到声音','network':'语音服务连接失败'})[event.error]||'语音识别暂不可用'
        finish(reason+'，可改用键盘听写。')
      }
      session.onend=()=>{
        if(active!==session)return
        active=null
        finish(field.value.trim()===before?'没有听清，请再试一次或用键盘听写。':'请检查文字，再填入表单。')
      }
      session.start()
      timeout=setTimeout(()=>finish('已停止听写，请核对文字。'),30000)
    }catch{finish('无法启动麦克风，请使用键盘听写。')}
  }
  form.querySelectorAll('[data-example]').forEach(btn=>btn.onclick=()=>{
    finish()
    field.value=examples[btn.dataset.example]
    $('.error').textContent=''
  })
  field.oninput=()=>{$('.error').textContent='';status.textContent=''}
  form.onsubmit=event=>{
    event.preventDefault()
    if(active)return
    const text=field.value.trim()
    if(!text) return error('请先说话或输入一条记录。')
    if(text.length>500) return error('请将内容缩短至 500 字以内。')
    let draft
    try{draft=parseSpeech(text,day)}catch(err){return error(err.message)}
    dialog.removeEventListener('close',cancel)
    field.blur()
    edit(draft,text)
  }
}
