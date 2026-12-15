import {t} from './i18n.js'

export const presets={bear:'小熊',rabbit:'小兔',cat:'小猫',panda:'熊猫',chick:'小鸡',dog:'小狗'}
const jpegPrefix='data:image/jpeg;base64,'
const limit=32768 // 24 KiB of JPEG after Base64 decoding

export function validAvatar(value){
  return typeof value==='string' && (Object.hasOwn(presets,value) ||
    (value.length>=128 && value.length<=limit && value.length%4===0 && /^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(value)))
}

export function portrait(value){
  const id=validAvatar(value)?value:'bear'
  if(Object.hasOwn(presets,id))return `<svg class="portrait" aria-hidden="true"><use href="art.svg#${id}"/></svg>`
  return `<img class="portrait" alt="" src="${jpegPrefix}${id}">`
}

// Keep the entire crop inside the photo, even after zooming back out.
export function cropBox(width,height,zoom,x=width/2,y=height/2){
  const side=Math.min(width,height)/zoom
  return {left:Math.max(0,Math.min(width-side,x-side/2)),
          top:Math.max(0,Math.min(height-side,y-side/2)),side}
}

function encode(canvas){
  for(const quality of [.88,.78,.65,.5,.35,.22]){
    const url=canvas.toDataURL('image/jpeg',quality)
    if(!url.startsWith(jpegPrefix))break
    const value=url.slice(jpegPrefix.length)
    if(validAvatar(value))return value
  }
  throw Error('jpeg')
}

export function editAvatar({sheet,dialog,save,error,icon,escape},profile,onSave,cloud=false){
  let value=validAvatar(profile.avatar)?profile.avatar:'bear'
  const hint=cloud?'保存后仅家庭成员可见。只上传压缩后的头像。':'头像仅保存在此浏览器中。'
  sheet('更换宝宝头像',`<div class="portrait-editor">
    <div class="portrait-preview">${portrait(value)}</div>
    <canvas width="256" height="256" tabindex="0" aria-label="拖动照片调整位置" hidden></canvas>
    <div class="portrait-adjust" hidden>
      <p>拖动照片调整位置</p>
      <label>缩放<input type="range" min="1" max="3" step="0.05" value="1"></label>
    </div>
    <strong class="literal">${escape(profile.name)}</strong>
    <div class="portrait-choices">${Object.entries(presets).map(([id,name])=>
      `<button type="button" data-preset="${id}" aria-pressed="${id===value}" aria-label="${t(name)}">${portrait(id)}</button>`).join('')}</div>
    <button type="button" class="photo-picker">${icon('camera')}上传照片</button>
    <input type="file" hidden accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif">
    <p role="status">${hint}</p>
  </div>`,save('保存头像'),'avatarEditor')
  const form=dialog.querySelector('#avatarEditor')
  const find=s=>form.querySelector(s)
  const preview=find('.portrait-preview'),canvas=find('canvas'),zoom=find('[type=range]')
  const picker=find('[type=file]'),submit=find('[type=submit]'),status=find('[role=status]')
  const buttons=form.querySelectorAll('[data-preset]')
  let photo=null,box,drag,revision=0
  function paint(x,y){
    const {naturalWidth:w,naturalHeight:h}=photo
    box=cropBox(w,h,Number(zoom.value),x,y)
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#fff'
    ctx.fillRect(0,0,256,256)
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(photo,box.left,box.top,box.side,box.side,0,0,256,256)
  }
  function move(dx,dy){
    paint(box.left+box.side/2-dx,box.top+box.side/2-dy)
  }
  function refresh(){
    for(const b of buttons)b.setAttribute('aria-pressed',String(!photo&&b.dataset.preset===value))
    canvas.hidden=find('.portrait-adjust').hidden=!photo
    preview.hidden=!!photo
    submit.disabled=false
    status.textContent=t(hint)
  }
  for(const b of buttons)b.onclick=()=>{
    revision++
    photo=null
    value=b.dataset.preset
    preview.innerHTML=portrait(value)
    find('.error').textContent=''
    refresh()
  }
  zoom.oninput=()=>move(0,0)
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    drag=e
  }
  canvas.onpointermove=e=>{
    if(!photo||drag?.pointerId!==e.pointerId||!canvas.hasPointerCapture(e.pointerId))return
    const ratio=box.side/canvas.clientWidth
    move((e.clientX-drag.clientX)*ratio,(e.clientY-drag.clientY)*ratio)
    drag=e
  }
  canvas.onlostpointercapture=()=>{drag=null}
  canvas.onkeydown=e=>{
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key]
    if(delta&&photo){e.preventDefault();move(...delta.map(v=>v*box.side/24))}
  }
  find('.photo-picker').onclick=()=>picker.click()
  picker.onchange=async()=>{
    const file=picker.files[0]
    picker.value=''
    if(!file)return
    const request=++revision
    find('.error').textContent=''
    submit.disabled=true
    status.textContent=t('正在处理照片…')
    let url
    try{
      if(file.size>20*1024*1024||!/^image\/(jpeg|png|webp|heic|heif|avif)$/.test(file.type))throw Error('file')
      const image=new Image()
      url=URL.createObjectURL(file)
      image.src=url
      await image.decode()
      if(request!==revision||!form.isConnected||!dialog.open)return
      photo=image
      zoom.value=1
      paint()
    }catch{
      if(request===revision&&form.isConnected&&dialog.open)error('无法读取照片，请选择 20 MB 以内的 JPG、PNG 或 WebP 图片。')
    }finally{
      if(url)URL.revokeObjectURL(url)
      if(request===revision)refresh()
    }
  }
  form.onsubmit=async e=>{
    e.preventDefault()
    if(submit.disabled)return
    let next=value
    if(photo){
      try{next=encode(canvas)}catch{return error('照片压缩失败，请换一张照片。')}
    }
    submit.disabled=true
    try{await onSave(next)}finally{submit.disabled=false}
  }
  dialog.addEventListener('close',()=>{
    revision++
    photo=null
    form.remove()
  },{once:true})
}
