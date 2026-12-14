import test from 'node:test'
import assert from 'node:assert/strict'
import {hasStool, totals, validate, offset, validDate, today} from '../model.js'

const base = {date:today(),time:'00:00',note:''}
const stool = {color:'金黄',amount:'中量',texture:'糊状'}
const entries = [
  {...base,id:'1',type:'breast',left:12,right:8},
  {...base,id:'2',type:'breast',left:5,right:0},
  {...base,id:'3',type:'formula',ml:100},
  {...base,id:'4',type:'formula',ml:90},
  {...base,id:'5',type:'diaper',kind:'大小便',...stool},
  {...base,id:'6',type:'diaper',kind:'仅小便'},
  {...base,id:'7',type:'poop',...stool}
]
const backup = {version:1,name:'宝宝',entries}
test('合并记录只计一次大便，分开统计母乳和奶粉',()=>{
  assert.deepEqual(totals(entries),{breast:25,formula:190,diaper:2,poop:2})
  assert.deepEqual(totals([]),{breast:0,formula:0,diaper:0,poop:0})
  for (const kind of ['仅大便','大小便']) assert.equal(hasStool({type:'diaper',kind}),true)
  for (const kind of ['仅小便','干爽']) assert.equal(hasStool({type:'diaper',kind}),false)
})
test('跨年、闰日和未来日期',()=>{
  assert.equal(offset('2024-03-01',-1),'2024-02-29')
  assert.equal(offset('2026-01-01',-1),'2025-12-31')
  assert.equal(validDate('2025-02-29'),false)
  assert.equal(validDate(offset(today(),1)),false)
})
test('有效备份可还原，损坏的记录和重复记录被拒绝',()=>{
  assert.deepEqual(validate(JSON.parse(JSON.stringify(backup))),backup)
  assert.throws(()=>validate({...backup,entries:[...entries,entries[0]]}))
  for(const bad of [{ml:0},{ml:-3},{time:'24:00'},{id:'in valid'},{note:null},{type:'bad'}])
    assert.throws(()=>validate({...backup,entries:[{...entries[2],...bad}]}))
  assert.throws(()=>validate({...backup,entries:[{...entries[6],color:'unknown'}]}))
})
