'use strict'
const [id,key]=location.hash.slice(1).split('.')
const cache='ftm-view-'+id
const language=document.querySelector('#language')
const refreshIntervalMs = 3 * 60 * 1000
const refresh=document.querySelector('#refresh')
const output=document.querySelector('#results')
const stamp=document.querySelector('#stamp')
const message=document.querySelector('#message')
language.value=new URLSearchParams(location.search).get('lang')||navigator.language.slice(0,2)
if(!language.value)language.value='en'
const tr=i=>Results.text(i,language.value)
let current, data, busy=false, error=0
function paint(){
 document.documentElement.lang=language.value
 output.replaceChildren()
 stamp.textContent=''
 if(data){
  stamp.textContent=(current.state==='ended'?tr(18)+' · ':'')+tr(13)+' '+new Date(current.updated).toLocaleString()+' · '+tr(17)+' '+new Date(current.expires).toLocaleString()
  Results.render(output,data,language.value)
 }
 tick()
}
function tick(){
 if(current&&Date.now()>=current.expires){
  current=data=null
  localStorage.removeItem(cache)
  error=15
  return paint()
 }
 const delay=Math.ceil((Number(localStorage.getItem(cache+'Next'))-Date.now())/1000)
 refresh.disabled=busy||delay>0
 const countdown = Math.floor(delay / 60) + ':' + String(delay % 60).padStart(2, '0')
 refresh.textContent = tr(14) + (delay > 0 ? ' (' + countdown + ')' : '')
 message.textContent=error?tr(error):''
}
async function getResults(){
 if(busy)return
 if(!id||!key){error=15;paint();return}
 busy=true
 try{
  if(+localStorage.getItem(cache+'Next')>Date.now()){
   const saved=JSON.parse(localStorage.getItem(cache)||'null')
   if(saved&&saved.expires>Date.now()){
    data=JSON.parse(await Results.crypt(saved.payload,key,false))
    current=saved
   }else if(!data)error=15
   return
  }
  localStorage.setItem(cache+'Next',Date.now() + refreshIntervalMs)
  tick()
  const reader=localStorage.getItem('ftReader')||Results.random(16)
  localStorage.setItem('ftReader',reader)
  const res=await fetch(FTM_API+'/'+id,{headers:{'X-Reader':reader},signal:AbortSignal.timeout(15000)})
  if(res.status===404){
   localStorage.removeItem(cache)
   data=current=null
   error=15
   return
  }
  if(!res.ok)throw Error()
  const row=await res.json()
  data=JSON.parse(await Results.crypt(row.payload,key,false))
  current=row
  error=0
  localStorage.setItem(cache,JSON.stringify(row))
 }catch{error=16}
 finally{busy=false;paint()}
}
language.onchange=paint
refresh.onclick=getResults
window.onhashchange=()=>location.reload()
window.addEventListener('storage',e=>{if(e.key===cache&&!e.newValue){data=current=null;error=15;paint()}})
setInterval(tick,1000)
paint()
getResults()
