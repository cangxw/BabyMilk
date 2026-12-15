import { initializeApp } from 'firebase/app'
import {
  GoogleAuthProvider,connectAuthEmulator,getAuth,onAuthStateChanged,signInWithPopup,
  signOut,deleteUser,reauthenticateWithPopup,signInWithEmailAndPassword,createUserWithEmailAndPassword
} from 'firebase/auth'
import {connectFirestoreEmulator,getFirestore} from 'firebase/firestore'
import QRCode from 'qrcode'
import {household} from './data.js'

export async function connect(change){
  const demo=import.meta.envDemo
  if(demo && !['localhost','127.0.0.1'].includes(location.hostname))throw Error('demo')
  const config=demo ? {projectId:'demo-babymilk',apiKey:'demo-only',authDomain:'demo-babymilk.firebaseapp.com'}:
    await (await fetch('/__/firebase/init.json',{cache:'no-store'})).json()
  const app=initializeApp(config)
  const auth=getAuth(app)
  const db=getFirestore(app)
  if(demo){
    connectAuthEmulator(auth,'http://127.0.0.1:9909',{disableWarnings:true})
    connectFirestoreEmulator(db,'127.0.0.1',8188)
  }
  auth.useDeviceLanguage()
  const provider=new GoogleAuthProvider()
  provider.setCustomParameters({prompt:'select_account'})
  const actions={
    demo,login:()=>signInWithPopup(auth,provider),logout:()=>signOut(auth),
    async eraseAccount(){
      if(!demo)await reauthenticateWithPopup(auth.currentUser,provider)
      await deleteUser(auth.currentUser)
    },
    qr:url=>QRCode.toDataURL(url,{margin:2,width:216}),
  }
  if(import.meta.envDemo)actions.preview=async i=>{
    const address='parent'+i+'@example.invalid', pass='local-emulator-'+i
    try{await signInWithEmailAndPassword(auth,address,pass)}
    catch{await createUserWithEmailAndPassword(auth,address,pass)}
  }
  onAuthStateChanged(auth,user=>change(actions,user,user?household(db,user.uid):null))
}
