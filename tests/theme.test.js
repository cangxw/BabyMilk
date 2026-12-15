import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readTheme,applyTheme,themeImage,themeChoices,paper} from '../theme.js'

test('主题偏好独立于家庭记录，默认薄荷，重载恢复，禁用存储时仍可切换',()=>{
  const meta={},sheet={}
  const saved=new Map([['milk-diary-v1','existing diary']])
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)
  }})
  globalThis.document={getElementById:()=>sheet,querySelector:()=>meta}
  try{
    assert.equal(readTheme(),'mint')
    assert.ok(applyTheme('paper',true))
    assert.equal(readTheme(),'paper')
    assert.equal(themeImage(),'ribbon.svg')
    assert.equal(sheet.media,'all')
    assert.equal(paper,true)
    assert.match(themeChoices(),/data-value="paper" aria-pressed="true"/)
    assert.equal(applyTheme('__proto__',true),false)
    assert.deepEqual([...saved],[['milk-diary-v1','existing diary'],['milk-theme','paper']])
    assert.ok(applyTheme('mint',true))
    assert.equal(sheet.media,'not all')
    assert.equal(themeImage(),'field.svg')
    saved.set('milk-theme','unknown')
    assert.equal(readTheme(),'mint')
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('no storage')}})
    assert.equal(readTheme(),'mint')
    assert.equal(applyTheme('paper',true),false)
    assert.equal(paper,true)
  }finally{
    applyTheme('mint')
    delete globalThis.document
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
  }
})
