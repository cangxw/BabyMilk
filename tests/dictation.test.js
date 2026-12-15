import test from 'node:test'
import assert from 'node:assert/strict'
import {getEventListeners} from 'node:events'
import {createDictation} from '../dictation.js'

function setup(t){
  t.mock.timers.enable({apis:['setTimeout']})
  const page=new EventTarget()
  const doc=Object.assign(new EventTarget(),{defaultView:page,hidden:false})
  const dialog=Object.assign(new EventTarget(),{ownerDocument:doc,open:true})
  const states=[],texts=[],sessions=[]
  class Recognition {
    stops=0
    aborts=0
    start(){sessions.push(this)}
    stop(){this.stops++}
    abort(){this.aborts++;this.onerror?.({error:'aborted'});this.onend?.()}
    result(transcript,isFinal=false){
      this.onresult?.({results:[Object.assign([{transcript}],{isFinal})]})
    }
  }
  const voice=createDictation({Recognition,lang:'zh-CN',dialog,
    onState:state=>states.push(state),onText:text=>texts.push(text)})
  voice.start()
  const session=sessions[0]
  const released=()=>{
    assert.equal(voice.active,false)
    assert.equal(session.aborts,1)
    for(const [target,name] of [[dialog,'close'],[dialog,'cancel'],[doc,'visibilitychange'],[page,'pagehide']])
      assert.equal(getEventListeners(target,name).length,0)
  }
  return {voice,states,texts,session,sessions,doc,dialog,page,released,tick:ms=>t.mock.timers.tick(ms)}
}

test('最终文字立即结束听写，不依赖浏览器的 end 事件',t=>{
  const {session,texts,states,released,tick}=setup(t)
  session.onstart()
  session.result('奶粉')
  session.result('奶粉九十毫升',true)
  released()
  tick(31000)
  assert.deepEqual(texts,['奶粉','奶粉九十毫升'])
  assert.deepEqual(states,['starting','listening','review'])
})

test('说完或手动结束时只 stop 一次，允许最后的文字到达',t=>{
  const {session,voice,texts,tick,released}=setup(t)
  session.onspeechend()
  voice.stop()
  assert.equal(session.stops,1)
  tick(900)
  session.result('换尿布',true)
  assert.deepEqual(texts,['换尿布'])
  released()
})

test('手动停止后未收到任何回调，限时释放并保留临时文字',t=>{
  const {voice,session,texts,tick,released}=setup(t)
  session.result('左侧十分钟')
  voice.stop()
  assert.equal(session.stops,1)
  tick(1500)
  released()
  assert.deepEqual(texts,['左侧十分钟'])
})

test('只有临时结果时从最后更新计时，停止后不再延长等待',t=>{
  const {session,tick,released}=setup(t)
  session.result('奶粉')
  tick(2000)
  session.result('奶粉九十')
  tick(2499)
  assert.equal(session.stops,0)
  tick(1)
  assert.equal(session.stops,1)
  session.result('奶粉九十毫升')
  tick(1500)
  released()
})

test('关闭、取消、后台、离开页面、错误、正常结束及超时均清理会话',t=>{
  const {voice,session,sessions,dialog,doc,page,tick,released}=setup(t)
  doc.dispatchEvent(new Event('visibilitychange'))
  assert.equal(voice.active,true)
  dialog.dispatchEvent(new Event('close'))
  released()
  for(const end of [
    ()=>dialog.dispatchEvent(new Event('cancel')),
    ()=>{doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));doc.hidden=false},
    ()=>page.dispatchEvent(new Event('pagehide')),
    s=>s.onerror({error:'not-allowed'}),s=>s.onend(),()=>tick(30000),
    s=>{s.stop=()=>{throw Error('already stopped')};voice.stop()}
  ]){
    voice.start()
    const current=sessions.at(-1)
    assert.notEqual(current,session)
    end(current)
    assert.equal(current.aborts,1)
    released()
  }
})

test('取消后迟到的回调不能覆盖下一次输入',t=>{
  const {voice,session,sessions,texts,released}=setup(t)
  const lateResult=session.onresult,lateEnd=session.onend
  voice.cancel()
  released()
  voice.start()
  lateResult({results:[[{transcript:'旧输入'}]]})
  lateEnd()
  assert.equal(voice.active,true)
  sessions.at(-1).result('新输入',true)
  assert.deepEqual(texts,['新输入'])
})
