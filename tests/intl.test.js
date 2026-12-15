import test from 'node:test'
import assert from 'node:assert/strict'
import {localParts,setZone} from '../model.js'
import {asMl,asOz,examples,transcribe} from '../speech.js'

test('同一时刻按家庭所在时区跨天',()=>{
 const moment=new Date('2026-01-01T15:15:00Z')
 try{
  setZone('Asia/Tokyo')
  assert.deepEqual(localParts(moment),['2026-01-02','00:15'])
  setZone('America/Los_Angeles')
  assert.deepEqual(localParts(moment),['2026-01-01','07:15'])
 }finally{setZone(null)}
})
test('中日英语音样例结果一致',()=>{
 for(const [lang,items] of Object.entries(examples)){
  const [breast,formula,diaper,stool]=items.map(s=>transcribe(s,lang))
  assert.deepEqual([breast.left,breast.right],[10,5])
  assert.equal(formula.ml,120)
  if(lang!=='zh')assert.equal(formula.time,'08:00')
  assert.equal(diaper.kind,'大小便')
  assert.ok(stool.color&&stool.amount&&stool.texture)
 }
 assert.equal(transcribe('4 oz of formula at 3 pm','en').time,'15:00')
 assert.equal(transcribe('4 oz of formula at 3 pm','en').ml,118)
})
test('毫升与美制液体盎司切换保持整数毫升',()=>{
 for(let ml=1;ml<9999;ml++)assert.equal(asMl(asOz(ml)),ml)
})

import {validate,totals} from '../model.js'
test('睡眠和成长备份校验及统计',()=>{
 const base={date:'2025-12-31',time:'23:00',note:''}
 const sleep={...base,id:'s',type:'sleep',minutes:60}
 const growth={...base,id:'g',type:'growth',weight:5.08,height:60}
 const check=entries=>validate({version:1,name:'A',entries})
 assert.equal(totals(check([sleep,growth,{...sleep,id:'s2'}]).entries).sleep,120)
 for(const invalid of [{...sleep,minutes:0},{...sleep,minutes:1441},{...growth,height:NaN},{...growth,weight:-1}])
   assert.throws(()=>check([invalid]))
})
