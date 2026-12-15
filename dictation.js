// One utterance per recording. A final transcript can arrive without an end event.
export function createDictation({Recognition,lang,dialog,onText,onState}){
  const doc=dialog.ownerDocument
  let active=null,stopping=false,deadline,silence,grace

  function finish(state,reason){
    const session=active
    if(!session)return
    active=null
    stopping=false
    clearTimeout(deadline)
    clearTimeout(silence)
    clearTimeout(grace)
    doc.removeEventListener('visibilitychange',visibility)
    doc.defaultView.removeEventListener('pagehide',cancel)
    dialog.removeEventListener('cancel',cancel)
    dialog.removeEventListener('close',cancel)
    // Detach first. abort() can synchronously send error or end on some engines.
    session.onstart=session.onresult=session.onspeechend=session.onerror=session.onend=null
    try{session.abort()}catch{try{session.stop()}catch{}}
    onState(state,reason)
  }
  const cancel=()=>finish('cancelled')
  const visibility=()=>{if(doc.hidden)cancel()}

  function stop(){
    if(!active||stopping)return
    stopping=true
    clearTimeout(silence)
    onState('stopping')
    // Stop capturing now, but let the recognizer deliver the last words.
    grace=setTimeout(()=>finish('review'),1500)
    try{active.stop()}catch{finish('review')}
  }

  function start(){
    if(active||doc.hidden||!dialog.open)return
    try{
      const session=new Recognition()
      active=session
      session.lang=lang
      session.continuous=false
      session.interimResults=true
      session.onstart=()=>{if(active===session&&!stopping)onState('listening')}
      session.onspeechend=()=>{if(active===session)stop()}
      session.onresult=event=>{
        if(active!==session||!event.results.length)return
        const results=Array.from(event.results)
        onText(results.map(r=>r[0].transcript).join(''))
        if(results.every(r=>r.isFinal))return finish('review')
        // Some browsers only send interim text and never signal speechend.
        clearTimeout(silence)
        if(!stopping)silence=setTimeout(stop,2500)
      }
      session.onerror=event=>{if(active===session)finish('error',event.error)}
      session.onend=()=>{if(active===session)finish('review')}
      dialog.addEventListener('cancel',cancel)
      dialog.addEventListener('close',cancel)
      doc.addEventListener('visibilitychange',visibility)
      doc.defaultView.addEventListener('pagehide',cancel)
      deadline=setTimeout(cancel,30000)
      onState('starting')
      session.start()
    }catch{
      if(active)finish('failed')
      else onState('failed')
    }
  }
  return {start,stop,cancel,get active(){return !!active}}
}
