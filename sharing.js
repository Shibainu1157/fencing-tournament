const publicationFeedback42 = new Map();
const publicationChecks44 = new Map();
const publicationBusy44 = new Set();
function sharingTitle(){return rt('結果共有','Share results','分享賽果','Partage','Compartir')}
function sharePanel(){
 setTimeout(startSharing,0)
 return '<section id="shareBox"></section>'
}
function publicSnapshot(){
 const saved=G.cur
 try{
  const categories=[]
  G.cats.forEach((c,index)=>{
   if(!c.players.length)return
   G.cur=index
   const name=i=>c.players[i]?.name||'—'
   const entries=c.players.map((p,i)=>[p.name,p.club||'',c.pools.findIndex(ids=>ids.includes(i))+1||'—'])
   const groups=c.pools.length?gridGroups():[]
   const ranks=c.pools.length?qualData().rows.map(r=>[r.rank,name(r.id),r.status,r.V+'/'+r.M,(100*r.ratio).toFixed(1),r.TS,r.TR,r.ind]):[]
   const totals=poolTotals()
   const progress=c.pools.length?[TABS()[1]+' '+totals.done+'/'+totals.total]:[]
   let bracket=[],final=[]
   if(deReady()&&c.players.length>=2){
    const d=deData(),matches=allM(d).filter(m=>!m.bye)
    progress.push(TABS()[2]+' '+matches.filter(m=>m.w!==undefined).length+'/'+matches.length)
    bracket=matches.map(m=>{
     const v=deVal(m.key,m.a,m.b)
     const score=m.doubleForfeit?'DNF × 2':m.forfeit?'W/O':v[0]+' – '+v[1]
     return [mLabel(d,m),c.minfo[m.key]?.strip||'',name(m.a),score,name(m.b),name(m.w)]
    })
    final=finalList(d).map(x=>[x.label,name(x.r.id),clubOf(x.r.id)])
   }
   categories.push({name:catName(c,index),progress:progress.join(' · '),locked:c.dlock,groups,tables:[entries,[],ranks,bracket,final]})
  })
  return {title:G.title||L('フェンシング大会','Fencing tournament'),categories}
 }finally{G.cur=saved}
}
async function startSharingDetached43(replacement,old){
 await startSharing(replacement,true);
 if(old.isConnected)old.replaceWith(replacement);
}
async function startSharing(box=document.querySelector('#shareBox'),detached=false){
 if(!box || (!detached && !box.isConnected) || box.dataset.loading)return
 box.dataset.loading="1"
 const slot='ftm-publish-'+G.tid
 const snapshot=publicSnapshot()
 const json=JSON.stringify(snapshot)
 const state=JSON.parse(localStorage.getItem(slot)||'null')||{owner:Results.random(),key:Results.random(),revision:0}
 localStorage.setItem(slot,JSON.stringify(state))
 const id=await Results.hash(state.owner)
 const checksum=await Results.hash(json)
 if(!detached && !box.isConnected)return
 const url=new URL('results.html',location.href)
 url.searchParams.set('lang',G.lang)
 url.hash=id+'.'+state.key
 if(localStorage.getItem(slot+'Url'))url.search=new URL(localStorage.getItem(slot+'Url')).search
 else localStorage.setItem(slot+'Url',url.href)
 const date=n=>new Date(n).toLocaleString()
 const published=state.revision>0
 const status=state.state==='paused'?rt('停止中','Paused','暫停','Suspendu','En pausa'):state.state==='ended'?Results.text(18,G.lang):state.expires<=Date.now()?Results.text(15,G.lang):rt('公開中','Published','已發布','Publié','Publicado')
 function add(tag,label=''){
  const node=document.createElement(tag)
  node.textContent=label
  box.append(node)
  return node
 }
 function button(label,click){
  const b=add('button',label)
  b.type='button'
  b.className='btn s'
  b.onclick=click
  return b
 }
 add('h2',published?status+' · v'+state.revision:rt('未公開','Unpublished','未發布','Non publié','Sin publicar'))
 if(published)add('p',Results.text(13,G.lang)+' '+date(state.updated)+' · '+Results.text(17,G.lang)+' '+date(state.expires))
 if(snapshot.categories.length && published && state.expires>Date.now() && state.checksum!==checksum && state.state==='live')add('p',rt('未公開の変更があります。公開ボタンで反映してください。','Unpublished changes','尚有變更未發布','Modifications non publiées','Cambios sin publicar')).className='warn'
 if (published && state.state==='live' && state.expires>Date.now() && state.checksum===checksum) {
  add('p',rt('現在の結果は公開済みです','Current results published','目前賽果已發布','Résultats actuels publiés','Resultados actuales publicados')).className='confirmState'
 }
 if (!published && snapshot.categories.length) {
  add('p',rt('初回公開後に、下のプレビューと同じ内容をQRコードから閲覧できます。','After publication the QR code opens the results previewed below.','首次發布後即可掃碼查看下方預覽的內容。','Après publication, le QR code donne accès aux résultats présentés ci-dessous.','Tras publicar, el QR mostrará los resultados de la vista previa.'))
 }
 if (!snapshot.categories.length) {
  add('p',rt('先に名簿の登録を反映してください。','Apply the roster first.','請先套用名單。','Validez la liste des participants.','Aplica la lista de participantes.'))
 }
 add('p',rt('全カテゴリーの選手名・所属・試合結果をリンクを知る人に公開します。','Anyone with the link can view names, clubs and results across all categories.','持有連結者可查看所有組別的姓名、單位及賽果。','Le lien donne accès aux noms, clubs et résultats de toutes les catégories.','El enlace muestra nombres, clubes y resultados de todas las categorías.'))
 const lifetimeMs = 3 * 24 * 60 * 60 * 1000
 // Revisions retain the first publication deadline. Cap older, longer settings.
 function publicationDeadline() {
  const maximum = Date.now() + lifetimeMs
  return published ? Math.min(state.expires, maximum) : maximum
 }
 if (!published || state.expires > Date.now() + lifetimeMs) {
  add('p', rt(
   '公開期限は初回公開から3日間です。更新しても延長されません。',
   'Sharing expires 3 days after first publication. Updates keep the same deadline.',
   '首次發布後 3 天到期，更新不延長期限。',
   'Le partage expire 3 jours après la première publication, sans prolongation lors des mises à jour.',
   'El enlace caduca 3 días después de la primera publicación. Las actualizaciones mantienen el plazo.'
  ))
 }
 const feedback=add('p')
 feedback.setAttribute('role','status')
 feedback.setAttribute('aria-live','polite')
 feedback.textContent=publicationFeedback42.get(slot)||(published?rt('端末の記録（サーバー未確認）','Local record (server not checked)','本機記錄（未確認）','État local (non vérifié)','Registro local (sin verificar)'):'')
 const configured=location.protocol!=='file:'&&window.FTM_API&&!FTM_API.includes('YOUR-SUBDOMAIN')
 if(!configured)feedback.textContent=rt('接続先を設定してください','Configure endpoint','請設定連線','Configurer le serveur','Configurar servidor')+' · config.js'
 const labels={
  status:rt('公開状況を確認','Check publication','確認發布狀態','Vérifier la publication','Consultar publicación'),
  publish:published?rt('最新の大会結果を反映','Update published results','更新賽果','Actualiser les résultats','Actualizar resultados'):rt('最新結果を公開','Publish results','發布賽果','Publier','Publicar'),
  pause:rt('公開停止','Pause','暫停','Suspendre','Pausar'),
  finish:Results.text(18,G.lang)+' · '+Results.text(17,G.lang)+' +24h',
  delete:rt('公開データを削除','Delete publication','刪除公開資料','Supprimer la publication','Eliminar publicación')
 }
 async function send(action){
  if(publicationBusy44.has(slot))return;
  if(action!=='status'&&!confirm(labels[action]+' · '+snapshot.title+' ?'))return
  publicationBusy44.add(slot);
  const buttons=box.querySelectorAll('button')
  buttons.forEach(b=>b.disabled=true)
  feedback.textContent=rt('サーバーに確認中…','Checking server…','正在確認…','Vérification…','Consultando…')
  publicationFeedback42.set(slot,feedback.textContent)
  try{
   const payload=['publish','finish'].includes(action)?await Results.crypt(json,state.key,true):''
   const res=await fetch(FTM_API+'/'+id,{method:'POST',headers:{Authorization:'Bearer '+state.owner,'Content-Type':'application/json'},body:JSON.stringify({action,revision:state.revision,payload,until:publicationDeadline()}),signal:AbortSignal.timeout(20000)})
   if(!res.ok)throw Error(res.status===429?'30s · '+Results.text(21,G.lang):'HTTP '+res.status)
   const result=await res.json()
   if(action==='status'){
    const {payload,...info}=result
    const remote=payload?await Results.crypt(payload,state.key,false):''
    localStorage.setItem(slot,JSON.stringify({owner:state.owner,key:state.key,...info,checksum:remote?await Results.hash(remote):''}))
   }else if(action==='delete'){
    localStorage.removeItem(slot)
    localStorage.removeItem(slot+'Url')
    localStorage.removeItem('ftm-view-'+id)
   }else{
    Object.assign(state,result,{checksum:action==='pause'?'':checksum})
    localStorage.setItem(slot,JSON.stringify(state))
    if(action==='pause')localStorage.removeItem('ftm-view-'+id)
   }
   if(action==='status'){
    const message=rt('公開状況を確認しました','Publication status checked','已確認發布狀態','Publication vérifiée','Publicación comprobada')+' · '+new Date().toLocaleTimeString(G.lang);
    publicationChecks44.set(slot,{at:Date.now(),ok:true});
    publicationFeedback42.set(slot,message);
    feedback.textContent=message;
   }
   if(action!=='status'){publicationChecks44.set(slot,{at:Date.now(),ok:true});publicationFeedback42.set(slot,rt('サーバー更新済み','Server updated','伺服器已更新','Serveur mis à jour','Servidor actualizado')+' · '+new Date().toLocaleTimeString(G.lang));}
   if(box.isConnected){
    // Refresh only the sharing panel; keep the surrounding screen and scroll position.
    const replacement=document.createElement("section");
    replacement.id="shareBox";
    await startSharingDetached43(replacement,box);
   }
  }catch(e){
   feedback.textContent=rt('送信を確認できません','Publication unconfirmed','無法確認發布','Envoi non confirmé','Envío sin confirmar')+' · '+e.message
   publicationFeedback42.set(slot,feedback.textContent)
   publicationChecks44.set(slot,{at:Date.now(),ok:false});
   retry.hidden=false;
  }finally{
   publicationBusy44.delete(slot);
   buttons.forEach(b=>b.disabled=false)
  }
 }
 const actions=add('div')
 actions.className='publishActions'
 const manage=add('details')
 manage.className='shareAdmin'
 const summary=document.createElement('summary')
 summary.textContent=rt('公開停止・大会終了・削除','Pause, finish or delete','暫停、結束或刪除','Suspendre, terminer ou supprimer','Pausar, finalizar o eliminar')
 manage.append(summary)
 manage.hidden=true
 if(configured){
  for(const action of ["publish","pause","finish","delete"]){
   if(!published&&!['publish','status'].includes(action))continue
   if(published&&state.expires<=Date.now()&&!['status','delete'].includes(action))continue
   if(!snapshot.categories.length&&['publish','finish'].includes(action))continue
   const b=button(labels[action],()=>send(action))
   if(action==='publish')b.className='btn'
   if(action==='status'||action==='publish')actions.append(b)
   else {manage.hidden=false;manage.append(b)}
  }
 }
 const retry=button(rt('再確認','Retry check','重新確認','Réessayer','Reintentar'),()=>send('status'));
 retry.hidden=!configured||!publicationChecks44.has(slot)||publicationChecks44.get(slot).ok;
 actions.append(retry);
 const main=document.createElement('div')
 main.className='sharePrimary'
 main.append(...box.children)
 box.append(main)
 const side=add('div')
 side.className='shareSide'
 const link=add('a',rt('閲覧ページを開く ↗','Open viewer ↗','開啟賽果頁 ↗','Voir les résultats ↗','Ver resultados ↗'))
 link.title=url.href
 link.style.display='block'
 link.href=url.href
 link.target='_blank'
 link.rel='noopener'
 const copyButton=button(rt('URLをコピー','Copy URL','複製網址','Copier le lien','Copiar URL'),async()=>{
  try{await navigator.clipboard.writeText(url.href);feedback.textContent='✓ URL'}catch{feedback.textContent=url.href}
 })
 const qr=qrcode(0,'M')
 qr.addData(url.href)
 qr.make()
 const img=add('img')
 img.src=qr.createDataURL(5,20)
 img.alt='QR'
 const printButton=button('QR · '+L('印刷','Print'), () => {
  const title = G.title.trim() || snapshot.title
  const printed = new Date().toLocaleString(G.lang, {
   year:'numeric', month:'2-digit', day:'2-digit',
   hour:'2-digit', minute:'2-digit', hourCycle:'h23'
  })
  const label = rt('印刷日時','Printed','列印時間','Imprimé le','Impreso el')
  const eventDate = G.date ? '<p>'+L('開催日','Date')+'　'+esc(G.date)+'</p>' : ''
  printHTML(
   '<article style="text-align:center;overflow-wrap:anywhere;font-size:14pt">'+
   '<h1 style="font-size:23pt">'+esc(title)+'</h1>'+eventDate+
   '<p>'+label+'　'+esc(printed)+'</p>'+
   '<img width="320" height="320" style="image-rendering:pixelated" src="'+img.src+'" alt="QR">'+
   '<p style="font-size:9pt">'+esc(url.href)+'</p></article>'
  )
 })
 side.append(img,link,copyButton,printButton)
 const heading=add('h3',rt('公開プレビュー','Publication preview','發布預覽','Aperçu','Vista previa'))
 heading.className='wide'
 if(snapshot.categories.length){
  const preview=add('div')
  preview.className='wide'
  Results.render(preview,snapshot,G.lang)
 }
 else add('p',TABS()[0]+' · 0')
 // Check automatically on entry; never recursively check a detached refresh.
 if(configured && !detached && published && !publicationBusy44.has(slot)){
  const last=publicationChecks44.get(slot);
  if(!last || Date.now()-last.at>15000) void send('status');
 }
}
