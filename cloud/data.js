import {
  arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, FieldPath,
  getDocFromServer, getDocsFromServer, onSnapshot, query, runTransaction, serverTimestamp,
  setDoc, updateDoc, where, writeBatch
} from 'firebase/firestore'

const items=s=>s.docs.map(d=>({...d.data(),id:d.id}))
const field=(k,id)=>new FieldPath(k,id)
export const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),v=>v.toString(16).padStart(2,'0')).join('')
export function household(db,uid){
  const fam=id=>doc(db,'families',id)
  const baby=(id,b)=>doc(fam(id),'babies',b)
  const entries=(id,b)=>collection(baby(id,b),'entries')
  const invite=t=>doc(db,'invites',t)
  function watch(q,cb,fail){
    return onSnapshot(q,{includeMetadataChanges:true},s=>{
      if(!s.metadata.hasPendingWrites && !s.metadata.fromCache)cb(items(s))
    },fail)
  }
  return {
    watchFamilies:(cb,fail)=>watch(query(collection(db,'families'),where('users','array-contains',uid)),cb,fail),
    watchBabies:(id,cb,fail)=>watch(collection(fam(id),'babies'),cb,fail),
    watchEntries:(id,b,from,to,cb,fail)=>watch(query(entries(id,b),where('date','>=',from),where('date','<=',to)),cb,fail),
    watchGrowth:(id,b,cb,fail)=>watch(query(entries(id,b),where('type','==','growth')),cb,fail),
    async create(name,label,zone,first){
      const ref=doc(collection(db,'families'))
      const batch=writeBatch(db)
      batch.set(ref,{name,owner:uid,users:[uid],names:{[uid]:label},zone,lastJoin:''})
      batch.set(doc(collection(ref,'babies')),first)
      await batch.commit()
      return ref.id
    },
    async issue(id){
      const code=token()
      await setDoc(invite(code),{family:id,created:serverTimestamp()})
      return code
    },
    revoke:code=>deleteDoc(invite(code)),
    invitations:async id=>items(await getDocsFromServer(query(collection(db,'invites'),where('family','==',id)))),
    async join(code,label){
      if(!/^[a-f0-9]{48}$/.test(code))throw Error('invalid-invite')
      const snap=await getDocFromServer(invite(code))
      if(!snap.exists())throw Error('invalid-invite')
      const {family}=snap.data()
      const batch=writeBatch(db)
      batch.update(fam(family),'users',arrayUnion(uid),field('names',uid),label,'lastJoin',code)
      batch.delete(invite(code))
      await batch.commit()
      return family
    },
    remove:(id,target)=>updateDoc(fam(id),'users',arrayRemove(target),field('names',target),deleteField()),
    async addBaby(id,profile){
      const ref=doc(collection(fam(id),'babies'))
      await setDoc(ref,profile)
      return ref.id
    },
    rename:(id,b,name)=>updateDoc(baby(id,b),{name}),
    setAvatar:(id,b,avatar)=>updateDoc(baby(id,b),{avatar}),
    async save(id,b,entry,prior){
      const ref=doc(entries(id,b),entry?.id||prior.id)
      return runTransaction(db,async tx=>{
        const previous=await tx.get(ref)
        if(previous.exists()!==Boolean(prior)||previous.data()?.version!==prior?.version)throw Error('conflict')
        if(entry)tx.set(ref,{...entry,author:prior?.author||uid,version:(prior?.version||0)+1})
        else tx.delete(ref)
      })
    },
    async all(id,b){return items(await getDocsFromServer(entries(id,b)))},
    async migrate(id,b,list){
      const existing=new Set(items(await getDocsFromServer(entries(id,b))).map(x=>x.id))
      const fresh=list.filter(x=>!existing.has(x.id))
      for(let i=0;i<fresh.length;i+=100){
        const batch=writeBatch(db)
        for(const e of fresh.slice(i,i+100)){
          const {id:entryId,type,date,time,note}=e
          const clean={id:entryId,type,date,time,note,author:uid,version:1}
          for(const k of ['left','right','ml','kind','color','amount','texture','minutes','height','weight']){
            if(Object.hasOwn(e,k))clean[k]=e[k]
          }
          batch.set(doc(entries(id,b),entryId),clean)
        }
        await batch.commit()
      }
      return fresh.length
    },
    async erase(id){
      const root=fam(id)
      await updateDoc(root,{closing:true})
      for(const link of await this.invitations(id))await this.revoke(link.id)
      for(const profile of items(await getDocsFromServer(collection(root,'babies')))){
        const rows=await this.all(id,profile.id)
        for(let i=0;i<rows.length;i+=200){
          const batch=writeBatch(db)
          rows.slice(i,i+200).forEach(e=>batch.delete(doc(entries(id,profile.id),e.id)))
          await batch.commit()
        }
        await deleteDoc(baby(id,profile.id))
      }
      await setDoc(root,{closed:true})
    }
  }
}
