import test from 'node:test'
import assert from 'node:assert/strict'
import {parseSpeech} from '../model.js'
const parse=s=>parseSpeech(s,'2026-12-12', new Date('2026-12-14T00:04:00'))
test('听写中文奶量、半点、选中日期和备注',()=>{
  assert.deepEqual(parse('下午两点半，喝了奶粉一百二十毫升，备注 拍嗝了'),
    {type:'formula',date:'2026-12-12',time:'14:30',ml:120,note:'拍嗝了'})
  assert.equal(parse('今天 08:15 喝了 90 mL 奶粉').ml,90)
  assert.equal(parse('上午八点半喝了九十毫升奶粉').time,'08:30')
})
test('左右侧与跨天的相对时间',()=>{
  assert.deepEqual(parse('十分钟前母乳左边十分钟，右边五分钟'),
    {type:'breast',date:'2026-12-13',time:'23:54',left:10,right:5,note:''})
  assert.equal(parse('昨天上午九点二十分亲喂右侧十五分钟').time,'09:20')
  assert.throws(()=>parse('喂了母乳二十分钟'),/侧别/)
})
test('换尿布的情况与单独的大便详情',()=>{
  assert.deepEqual(parse('昨晚九点换了纸尿裤，有尿也有大便，金黄色、中量、糊状'),
    {type:'diaper',date:'2026-12-13',time:'21:00',kind:'大小便',note:'',color:'金黄',amount:'中量',texture:'糊状'})
  assert.equal(parse('换尿布，只有小便，没有大便').kind,'仅小便')
  assert.equal(parse('换尿布，没有尿，只有大便').kind,'仅大便')
  assert.equal(parse('换尿布').kind,'')
  assert.equal(parse('大便金黄色，中量，糊状').type,'poop')
  assert.equal(parse('大便黄绿色，少量，稀糊状').color,'黄绿')
  assert.equal(parse('便便只有一点点').amount,'少量')
})
test('含混记录应由用户重新输入',()=>{
  assert.throws(()=>parse('今天好开心'))
  assert.throws(()=>parse('喝了奶粉，换了尿布'))
  assert.throws(()=>parse('九十毫升又喝了三十毫升'))
  assert.throws(()=>parse('奶粉'))
})
