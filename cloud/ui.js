import {connect} from './connect.js'
import {themeButton,themeImage} from '../theme.js'
import {portrait,editAvatar} from '../avatar.js'
import {offset,setZone,today,validate} from '../model.js'
const $=s=>document.querySelector(s)
const noop=()=>{}
const localZone=Intl.DateTimeFormat().resolvedOptions().timeZone
const zones=Intl.supportedValuesOf?.('timeZone')||['Asia/Tokyo','Asia/Shanghai','America/New_York','Europe/London','UTC']
const input=(label,name,max=16)=>`<label>${label}<input name="${name}" type="text" maxlength="${max}" required pattern=".*\\S.*" autocomplete="off"></label>`
function inviteCode(v){
  const code=v.trim().split('#join=').pop()
  return /^[a-f0-9]{48}$/.test(code)?code:''
}
const message=err=>({
  'conflict':'这条记录已发生变化，请关闭后重新查看。',
  'permission-denied':'没有操作权限，或邀请已过期。请刷新后再次确认。',
  'invalid-invite':'邀请无效或已被使用，请索取新邀请。',
  'auth/popup-closed-by-user':'已取消登录。','auth/popup-blocked':'浏览器拦截了登录窗口，请允许弹窗。',
  'unavailable':'网络不可用，请连接网络后重试。'
}[err.code||err.message]||'操作未完成，请检查网络和权限后重试。')

export function createCloud(ctx){
 const {main,dialog,sheet,save,toast,error,escape:esc,download,render,icon,key,select,saved}=ctx
 const button=(action,text,id='',cls='option')=>`<button type="button" class="${cls}" data-family="${action}" data-id="${esc(id)}">${text}</button>`
 let auth,user,api,families=null,current=null,babies=null,baby=null
 let stopFamilies=noop,stopBabies=noop,stopRows=noop,rangeKey='',failed=false,busy=false
 function remember(k,v){
   try{
     if(v===undefined)return sessionStorage.getItem(k)||''
     if(v)sessionStorage.setItem(k,v)
     else sessionStorage.removeItem(k)
   }catch{return ''}
 }
 let invite=inviteCode(location.hash)||inviteCode(remember('pendingJoin')),status='正在同步',epoch=0
 let wantedBaby='',wantedFamily=''
 let stopGrowth=noop,growth=null
 if(invite){
   remember('pendingJoin',invite)
   history.replaceState(null,'',location.pathname+location.search)
 }
 function forgetInvite(){invite='';remember('pendingJoin','')}
 const owner=()=>user?.uid===current?.owner
 const allowed=()=>!!(current && baby && !failed)
 const demo=()=>auth?.demo?'<span class="demo">本机模拟 · 请勿输入真实资料</span>':''
 function fail(){
   failed=true
   reset()
   render()
 }
 function reset(){
   stopGrowth();growth=null
   epoch++
   stopRows();stopBabies()
   rangeKey=''
   babies=null;baby=null;current=null
   dialog.close()
   setZone(null)
 }
 function switchBaby(b){
   stopGrowth();growth=null
   stopRows();rangeKey=''
   baby=b
   if(b)remember('baby:'+user.uid+':'+current.id,b.id)
   select(b,[],true)
 }
 function switchFamily(f){
   reset()
   current=f
   remember('family:'+user.uid,f.id)
   wantedBaby=remember('baby:'+user.uid+':'+f.id)
   try{setZone(f.zone)}catch{setZone('Asia/Tokyo')}
   render()
   const stamp=epoch
   stopBabies=api.watchBabies(f.id,rows=>{
     if(epoch!==stamp)return
     babies=rows
     const wanted=rows.find(b=>b.id===wantedBaby)
     if(wanted){wantedBaby='';return switchBaby(wanted)}
     const selected=rows.find(b=>b.id===baby?.id)
     if(!selected) switchBaby(rows[0])
     else if(selected.name!==baby.name||selected.avatar!==baby.avatar){baby=selected;select(baby)}
   },fail)
 }
 function onUser(actions,account,store){
   stopFamilies()
   reset()
   failed=false;families=null
   wantedFamily='';wantedBaby=''
   auth=actions;user=account;api=store
   select(null,[],true)
   if(!user)return
   stopFamilies=api.watchFamilies(rows=>{
     families=rows
     const active=rows.find(f=>f.id===current?.id)
     const target=rows.find(f=>f.id===wantedFamily)
     if(target){wantedFamily='';switchFamily(target)}
     else if(active){current=active;render()}
     else if(rows.length&&!invite)switchFamily(rows.find(f=>f.id===remember('family:'+user.uid))||rows[0])
     else{reset();select(null,[],true)}
   },fail)
 }
 function state(label){
   status=label
   if($('#sync'))$('#sync').textContent=label
 }
 function range(day){
   const id=current.id,b=baby.id,next=id+'/'+b+'/'+day
   if(rangeKey===next)return
   rangeKey=next
   stopRows()
   state('正在同步')
   stopRows=api.watchEntries(id,b,offset(day,-6),day,rows=>{
     if(next!==rangeKey)return
     state('已同步')
     select(baby,rows.filter(row=>{
       try{validate({version:1,name:'宝宝',entries:[row]});return true}catch{return false}
     }))
   },fail)
 }
 function gate(){
   const busyPage=failed?'连接中断，请刷新重试':!user?'全家一起，记录宝宝的日常':families===null||current&&!babies?'正在加载家庭…':invite?'收到家庭邀请':current?'添加宝宝':'开启家庭日记'
   let controls=''
   if(failed)controls=button('reload','重新加载')
   else if(!user)controls=button('login','使用 Google 登录','','primary')+
     (auth.demo?`<div class="demo-logins">${[1,2,3].map(i=>button('preview','测试家长 '+i,i)).join('')}</div>`:'')
   else if(families!==null)controls=(current?(babies&&owner()?button('add','添加宝宝','','primary'):''):
     (invite?button('join','接受邀请','','primary')+button('ignore','忽略邀请'):button('create','创建家庭','','primary')+button('join','我有邀请码')))+
     (current?button('settings','管理家庭'):'')
   main.innerHTML=`<div class="welcome"><div class="scene-box"><img src="${themeImage()}" alt=""></div>
     <div class="welcome-body">${demo()}<h1>${busyPage}</h1>
     <p>${user?esc(user.email||''):'喂养、换尿布和成长记录，受邀家人可共同查看。'}</p>
     ${controls}${user?button('logout','退出登录')+(families?.length===0?button('deleteAccount','注销账号'):''):'<details class="privacy"><summary>数据与隐私</summary><p>Google 用于登录。家庭资料和记录存放在东京的 Firebase 数据库，家庭成员可以查看和导出所有宝宝的记录。请使用昵称。管理员可删除家庭，退出所有家庭后可注销账号。</p></details>'}
     <p role="alert" id="gate-error"></p></div></div>${themeButton()}`
 }
 function bar(){
   return `<div class="family-bar"><button data-family="settings">${icon('lock')}<b class="literal">${esc(current.name)}</b>${icon('down')}</button>
    <span>${esc(current.zone)}</span><small id="sync">${status}</small>${demo()}</div>`
 }
 async function task(fn){
   if(busy)return
   if(!navigator.onLine)return toast('网络不可用，请连接网络后重试。')
   busy=true
   document.body.classList.add('pending')
   if($('.error'))$('.error').textContent=''
   try{await fn()}catch(err){
     const msg=message(err)
     if(dialog.open)error(msg)
     else if($('#gate-error'))$('#gate-error').textContent=msg
     else toast(msg)
   }finally{busy=false;document.body.classList.remove('pending')}
 }
 function form(title,body,caption,fn){
   sheet(title,body,save(caption),'familyForm')
   const f=$('#familyForm')
   f.onsubmit=e=>{
     e.preventDefault()
     const fields=Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,v.trim()]))
     task(()=>fn(fields))
   }
 }
 function confirm(title,body,label,fn){
   form(title,body,label,async()=>{await fn();dialog.close()})
 }
 const babyFields=()=>input('宝宝昵称','baby')+`<label>出生日期（选填）<input type="date" name="birthday" min="1900-01-01" max="${today()}"></label>`
 function create(){
   form('创建家庭',input('家庭名称','family',32)+input('家人怎么称呼你','label')+
     `<label>家庭时区<select name="zone">${[...new Set([localZone,'Asia/Tokyo',...zones])].map(z=>`<option>${esc(z)}</option>`).join('')}</select></label>`+
     babyFields()+'<p>同一个家庭的所有记录和每日统计均使用这个时区。</p>','创建家庭',async f=>{
       const id=await api.create(f.family,f.label,f.zone,{name:f.baby,birthday:f.birthday})
       dialog.close()
       const created=families.find(x=>x.id===id)
       if(!created)wantedFamily=id
       else if(current?.id!==id)switchFamily(created)
     })
 }
 function join(){
   form('加入家庭',input('家人怎么称呼你','label')+
     `<label>邀请链接或邀请码<textarea name="code" required maxlength="1000">${invite}</textarea></label><p>仅接受可信家人的邀请。加入后，家人可以看到你的称呼和新增记录。本机记录不会自动上传。</p>`,
     '确认加入',async f=>{
       const id=await api.join(inviteCode(f.code),f.label)
       forgetInvite();dialog.close()
       const joined=families.find(x=>x.id===id)
       if(joined)switchFamily(joined)
       else wantedFamily=id
       toast('已加入家庭')
     })
 }
 function profiles(){
   sheet('切换宝宝',babies.map(b=>button('switchBaby',portrait(b.avatar)+`<b class="literal">${esc(b.name)}</b><span>${esc(b.birthday)}</span>${b.id===baby?.id?'✓':''}`,b.id)).join('')+
    (owner()&&baby?button('avatar',icon('camera')+'更换宝宝头像')+button('rename','修改当前宝宝昵称'):'')+
    (owner()?button('add',icon('plus')+'添加宝宝'):'')+button('settings','管理家庭'))
 }
 function settings(){
   const admin=owner()
   sheet('家庭与账号',`<div class="info"><strong class="literal">${esc(current.name)}</strong> · ${admin?'管理员':'家庭成员'}
    <p class="literal">${esc(user.email||'')}</p><p>家庭记录保存在云端，所有成员均可查看。</p></div>
    ${themeButton()}
    ${button('profiles',portrait(baby?.avatar)+'切换宝宝'+`<span class="literal">${esc(baby?.name||'')}</span>`)}
    ${button('members','家庭成员'+`<span>${current.users.length}</span>`)}
    ${admin?button('invite','邀请家人'):''}
    ${baby?button('export',icon('download')+'导出当前宝宝的记录'):''}
    ${admin&&baby?button('import',icon('upload')+'导入旧记录'):''}
    ${button('list','切换或加入家庭')}
    ${button('logout','退出登录')}
    ${admin?button('erase','删除家庭','','option danger'):button('leave','退出家庭','','option danger')}`)
 }
 async function members(){
   const f=current
   const links=owner()?await api.invitations(f.id):[]
   if(f.id!==current?.id)return
   sheet('家庭成员',f.users.map(id=>`<div class="person"><strong class="literal">${esc(f.names[id])}</strong>
    ${id===f.owner?'管理员':owner()?button('remove','移除',id,'danger'):'家庭成员'}</div>`).join('')+
    (owner()?button('invite',icon('plus')+'邀请家人')+links.map(t=>button('revoke','撤销邀请 · '+t.id.slice(-6),t.id)).join(''):''))
 }
 async function issue(){
   const id=current.id
   const code=await api.issue(id)
   const url=location.origin+location.pathname+'#join='+code
   const qr=await auth.qr(url)
   if(current?.id!==id)return
   sheet('邀请家人',`<p>邀请 24 小时内有效，仅可使用一次。请私下分享给可信的家人。</p>
     <img class="qr" src="${qr}" alt="邀请二维码"><label>邀请链接<textarea readonly id="link">${esc(url)}</textarea></label>
     ${button('revoke','撤销邀请',code)}`,button('copy','复制邀请链接','','primary'))
 }
 function importRecords(){
   const id=current.id,b=baby.id
   sheet('导入旧记录',`<p>在原网址的设置里导出 JSON 备份，再选择文件。仅追加新记录，保留原件。</p>
     <input id="backup" type="file" accept=".json,application/json">
     ${localStorage.getItem(key)?button('local','读取此浏览器中的旧记录'):''}`)
   const read=raw=>{
     try{
       const backup=validate(JSON.parse(raw))
       if(current?.id!==id||baby?.id!==b||!dialog.open||!$('#backup'))return
       confirm('确认导入',`<p class="literal">${esc(backup.name)} → ${esc(current.name)} / ${esc(baby.name)}</p>
         <p>共 ${backup.entries.length} 条。将上传到当前家庭，所有成员可见。相同编号的记录会跳过。</p>`,'确认上传',async()=>{
           const count=await api.migrate(id,b,backup.entries)
           toast('已导入 '+count+' 条记录')
         })
     }catch{error('请使用有效的奶泡日记备份。')}
   }
   $('#backup').onchange=async e=>{if(e.target.files[0])read(await e.target.files[0].text())}
   const local=$('[data-family="local"]')
   if(local)local.onclick=()=>read(localStorage.getItem(key))
 }
 const actions={
  reload:()=>location.reload(),login:()=>auth.login(),preview:i=>auth.preview(i),
  logout:async()=>{forgetInvite();await auth.logout()},create,join,settings,profiles,members,invite:issue,import:importRecords,
  ignore(){forgetInvite();if(families.length)switchFamily(families[0]);else render()},
  list:()=>sheet('我的家庭',families.map(f=>button('switchFamily',`<b class="literal">${esc(f.name)}</b>${f.id===current.id?' ✓':''}`,f.id)).join('')+button('create','创建家庭')+button('join','加入家庭')),
  switchFamily:id=>switchFamily(families.find(f=>f.id===id)),
  switchBaby:id=>switchBaby(babies.find(b=>b.id===id)),
  avatar:()=>{
    if(!owner()||!baby)return
    const fid=current.id,bid=baby.id
    editAvatar(ctx,baby,value=>task(async()=>{
      if(!owner()||current?.id!==fid||baby?.id!==bid)return
      await api.setAvatar(fid,bid,value)
      if(current?.id===fid&&baby?.id===bid){dialog.close();toast('头像已更新')}
    }),true)
  },
  add:()=>form('添加宝宝',babyFields(),'添加宝宝',async f=>{
    const id=await api.addBaby(current.id,{name:f.baby,birthday:f.birthday})
    dialog.close()
    const added=babies.find(b=>b.id===id)
    if(added)switchBaby(added)
    else wantedBaby=id
  }),
  rename:()=>{form('修改昵称',input('宝宝昵称','baby'),'保存',async f=>{
    await api.rename(current.id,baby.id,f.baby);dialog.close()
  });$('#familyForm input').value=baby.name},
  remove:id=>confirm('移除成员',`<p class="literal">${esc(current.names[id])}</p><p>此成员将失去家庭访问权限，已有记录保留。</p>`,'确认移除',()=>api.remove(current.id,id)),
  leave:()=>confirm('退出家庭','<p>退出后需要新邀请才能加入。已添加的记录会保留。</p>','确认退出',()=>api.remove(current.id,user.uid)),
  erase(){
    if(current.users.length>1)return error('请先移除其他家庭成员。')
    form('删除家庭',`<p class="warning">将永久删除整个家庭的所有宝宝和记录。请先导出备份，再输入家庭名称确认。</p>
      <strong class="literal">${esc(current.name)}</strong>`+input('家庭名称','confirm',32),'永久删除',async f=>{
       if(f.confirm!==current.name)return error('家庭名称不一致')
       await api.erase(current.id)
       dialog.close()
     })
  },
  deleteAccount:()=>confirm('注销账号','<p>将永久删除你的登录账号。已退出家庭中的记录会保留。</p>','确认注销',()=>auth.eraseAccount()),
  revoke:async code=>{await api.revoke(code);dialog.close();toast('已撤销邀请')},
  copy:async()=>{try{await navigator.clipboard.writeText($('#link').value);toast('已复制');dialog.close()}catch{$('#link').select();error('请长按复制链接')}},
  export:async()=>{
    const b=baby
    const rows=await api.all(current.id,b.id)
    if(b.id===baby?.id)download({name:b.name,version:1,entries:rows.map(({author,version,...e})=>e)})
  }
 }
 document.addEventListener('click',event=>{
   const btn=event.target.closest('[data-family]')
   if(btn&&Object.hasOwn(actions,btn.dataset.family))task(()=>actions[btn.dataset.family](btn.dataset.id))
 })
 window.addEventListener('offline',()=>state('离线'))
 window.addEventListener('online',()=>{rangeKey='';render()})
 return {start:()=>connect(onUser),get ready(){return allowed()},bar,gate,range,profiles,settings,
   get scope(){return current&&baby?[user.uid,current.id,baby.id].join('/'):''},
   growth(){
     if(!growth){
       growth=[]
       const id=baby.id
       stopGrowth=api.watchGrowth(current.id,id,rows=>{
         if(baby?.id!==id)return
         growth=rows.filter(e=>{
           try{validate({version:1,name:'宝宝',entries:[e]});return true}catch{return false}
         })
         render()
       },fail)
     }
     return growth
   },
   canEdit:e=>owner()||user.uid===e.author,
   author:e=>current.names[e.author]||'已退出成员',
   save:(entry,prior)=>task(async()=>{
     const b=baby.id,f=current.id
     await api.save(f,b,entry,prior)
     if(current?.id===f&&baby?.id===b){saved(entry?.date);toast(entry?'记录已保存':'记录已删除')}
   })}
}
