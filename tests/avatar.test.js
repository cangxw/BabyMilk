import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cropBox,validAvatar,presets,portrait} from '../avatar.js'

test('六个内置头像都有图形，旧资料和异常值回退至小熊',()=>{
  const svg=readFileSync(new URL('../art.svg',import.meta.url),'utf8')
  assert.equal(Object.keys(presets).length,6)
  for(const id of Object.keys(presets)){
    assert.ok(validAvatar(id))
    assert.ok(svg.includes('id="'+id+'"'))
    assert.ok(portrait(id).includes('art.svg#'+id))
  }
  for(const v of [undefined,null,{},'__proto__','https://example.invalid','" onerror="','data:image/svg+xml;base64,abc']){
    assert.equal(validAvatar(v),false)
    assert.equal(portrait(v),portrait('bear'))
  }
})
test('只接受长度受限的 JPEG Base64 或内置头像编号',()=>{
  const photo='/9j/'+'A'.repeat(32764)
  assert.ok(validAvatar(photo))
  assert.ok(portrait(photo).includes('src="data:image/jpeg;base64,'))
  for(const v of [photo+'AAAA',photo.slice(1),photo.slice(0,-1),photo.slice(0,-1)+'"', '/9j/'])assert.equal(validAvatar(v),false)
})
test('横图、竖图居中裁剪，放大后移动与缩小时不露出边缘',()=>{
  assert.deepEqual(cropBox(1200,800,1),{left:200,top:0,side:800})
  assert.deepEqual(cropBox(600,800,1),{left:0,top:100,side:600})
  assert.deepEqual(cropBox(600,800,2,0,900),{left:0,top:500,side:300})
  assert.deepEqual(cropBox(600,800,1,100,750),{left:0,top:200,side:600})
})
