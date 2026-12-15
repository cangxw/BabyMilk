import assert from 'node:assert/strict'
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing'
import {doc,getDocFromServer,setDoc,updateDoc,collection,getDocsFromServer,query,where,setLogLevel,deleteDoc} from 'firebase/firestore'
import {household,token} from '../cloud/data.js'
setLogLevel('silent')
const env=await initializeTestEnvironment({projectId:'demo-babymilk',firestore:{host:'127.0.0.1',port:8188}})
const id=token().slice(0,8)
const user=s=>env.authenticatedContext(s+id).firestore()
const [a,b,c]=['a','b','c'].map(user)
const dbs=[a,b,c].map((db,i)=>household(db,'abc'[i]+id))
const [admin,parent,other]=dbs
const first={name:'小宝',birthday:''}
try{
 const fid=await admin.create('家庭A','爸爸','Asia/Tokyo',first)
 const fid2=await other.create('家庭B','妈妈','America/New_York',first)
 const profile=(await getDocsFromServer(collection(a,'families',fid,'babies'))).docs[0].id
 const second=await admin.addBaby(fid,{...first,name:'二宝'})
 const e={id:'123',type:'formula',ml:100,date:'2026-01-01',time:'11:00',note:''}
 await admin.save(fid,profile,e)
 await assertFails(getDocFromServer(doc(c,'families',fid)))
 await assertFails(getDocFromServer(doc(env.unauthenticatedContext().firestore(),'families',fid)))
 await assertFails(other.all(fid,profile))
 await assertFails(other.addBaby(fid,first))
 await assertFails(other.save(fid,profile,e))
 await assertFails(getDocFromServer(doc(a,'families',fid2)))
 await assertFails(updateDoc(doc(c,'families',fid),{owner:'c'+id}))
 console.log('PASS 家庭隔离、匿名访问、管理员权限')
 const expired=token()
 await env.withSecurityRulesDisabled(ctx=>setDoc(doc(ctx.firestore(),'invites',expired),{family:fid,created:new Date(0)}))
 await assertFails(parent.join(expired,'妈妈'))
 await admin.revoke(expired)
 const revoked=await admin.issue(fid)
 await admin.revoke(revoked)
 await assert.rejects(parent.join(revoked,'妈妈'),/invalid-invite/)
 console.log('PASS 过期和已撤销的邀请')
 const invite=await admin.issue(fid)
 await assertFails(getDocsFromServer(collection(c,'invites')))
 await assertFails(setDoc(doc(a,'invites',token()),{family:fid,created:new Date(0)}))
 await assertFails(other.revoke(invite))
 await parent.join(invite,'妈妈')
 await assert.rejects(other.join(invite,'哥哥'))
 assert.equal((await admin.invitations(fid)).length,0)
 assert.equal((await parent.all(fid,profile)).length,1)
 assert.equal((await parent.all(fid,second)).length,0)
 const families=await getDocsFromServer(query(collection(b,'families'),where('users','array-contains','b'+id)))
 assert.equal(families.size,1)
 await assertFails(parent.addBaby(fid,first))
 await assertFails(parent.issue(fid))
 await assertFails(parent.remove(fid,'a'+id))
 await assertFails(parent.erase(fid))
 console.log('PASS 一次性邀请、父母共享、多宝宝隔离')
 const prior=(await parent.all(fid,profile))[0]
 await assertFails(parent.save(fid,profile,{...e,ml:80},prior))
 await assertFails(parent.save(fid,profile,null,prior))
 let stop,timeout
 try{
   const incoming=new Promise((resolve,reject)=>{
     timeout=setTimeout(()=>reject(Error('sync timeout')),8000)
     stop=admin.watchEntries(fid,second,e.date,e.date,rows=>{if(rows.length)resolve(rows)},reject)
   })
   await parent.save(fid,second,e)
   assert.equal((await incoming)[0].ml,100)
 }finally{clearTimeout(timeout);stop?.()}
 const base={date:e.date,time:e.time,note:''}
 const stool={...base,id:'s',type:'poop',amount:'少量',color:'棕色',texture:'糊状'}
 await assertFails(parent.save(fid,second,{...stool,color:'other'}))
 await assertFails(parent.save(fid,second,{...stool,ml:4}))
 await assertFails(parent.save(fid,second,{...base,id:'z',type:'sleep',minutes:-2}))
 await parent.save(fid,second,stool)
 await parent.save(fid,second,{...stool,id:'d',type:'diaper',kind:'大小便'})
 await parent.save(fid,second,{...base,id:'g',type:'growth',weight:4.2,height:57})
 await parent.save(fid,second,{...base,id:'z',type:'sleep',minutes:33})
 console.log('PASS 跨账号同步、睡眠、成长和大便字段校验')
 await admin.save(fid,second,{...e,ml:60},(await admin.all(fid,second))[0])
 await assert.rejects(parent.save(fid,second,e,prior),/conflict/)
 assert.equal(await admin.migrate(fid,profile,[e,{...e,id:'124'}]),1)
 assert.equal(await admin.migrate(fid,profile,[e,{...e,id:'124'}]),0)
 await admin.remove(fid,'b'+id)
 await assertFails(parent.all(fid,second))
 await assertFails(parent.save(fid,profile,e))
 console.log('PASS 记录归属、并发冲突检查、重复迁移和移除成员')
 await admin.erase(fid)
 await assertFails(getDocFromServer(doc(a,'families',fid)))
 await assertFails(deleteDoc(doc(a,'families',fid)))
 await other.erase(fid2)
 console.log('PASS 家庭删除与禁止复用')
}finally{await env.cleanup()}
