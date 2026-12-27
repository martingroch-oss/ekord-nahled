'use strict'
const $=s=>document.querySelector(s)
const dlg=$('dialog'), frame=$('.frame'), pan=$('.pan'), range=$('input')
const items=[...document.querySelectorAll('.preview')]
const stage=$('#stage')
let sectionId='',displayed=''
function updateStage(a,b){
 const section=a.closest('section')
 if(section.id!==sectionId){
  sectionId=section.id
  makePhases(section)
  stage.replaceChildren()
  const group=title=>{
   const g=document.createElement('optgroup')
   g.label=title
   stage.append(g)
   return g
  }
  const main=group('Výkres a model'),pairs=group('Porovnání posuvníkem'),details=group('Další pohledy a detaily')
  const seen=new Set()
  for(const item of section.querySelectorAll('.preview')){
   const fig=item.closest('figure'),number=fig.querySelector('.num').textContent
   const title=fig.querySelector('h3').textContent,badge=fig.querySelector('.badge').textContent
   const name=number+' · '+title+' · '+badge
   const base=/^0[12345]$/.test(number)&&!seen.has(number)
   const garden=item.href.endsWith("/shora.jpg")||/\/(r\d+|retus\d+)\.jpg$/.test(item.href)
   const dest=base||garden?main:details
   dest.append(new Option(name,item.getAttribute('href')))
   seen.add(number)
  }
  for(const pair of section.querySelectorAll('[data-pair]')){
   pairs.append(new Option(pair.textContent.replace(' ↔',''),pair.dataset.pair))
  }
  if(!details.children.length)details.remove()
 }
 const key=a.getAttribute('href')+(b?'|'+b.getAttribute('href'):'')
 stage.value=key
 stage.setAttribute('aria-label','Záběry a porovnání domu '+section.id.slice(4))
}
stage.onchange=()=>{
 const key=stage.value
 // A shared image keeps the same registration when switching comparison pairs.
 const keep=dlg.open&&(key.split('|').some(k=>displayed.split('|').includes(k))||
   byPair.has(key+'|'+displayed)||byPair.has(displayed+'|'+key))
 const snapshot=keep?{zoom,x:pan.scrollLeft,y:pan.scrollTop,fade:dlg.classList.contains('fading'),amount:range.value}:null
 if(key.includes('|')){
  const btn=[...document.querySelectorAll('[data-pair]')].find(el=>el.dataset.pair===key)
  btn.click()
 }else show(items.findIndex(el=>el.getAttribute('href')===key))
 if(snapshot){
  size(snapshot.zoom)
  pan.scrollLeft=snapshot.x
  pan.scrollTop=snapshot.y
  range.value=snapshot.amount
  fading(snapshot.fade&&key.includes('|'))
 }
}

let pos=0,zoom=1,ratio=1
function size(factor=zoom){
 const x=(pan.scrollLeft+pan.clientWidth/2)/Math.max(frame.offsetWidth,pan.clientWidth)
 const y=(pan.scrollTop+pan.clientHeight/2)/Math.max(frame.offsetHeight,pan.clientHeight)
 zoom=Math.max(1,Math.min(6,factor))
 const w=Math.min(pan.clientWidth,pan.clientHeight*ratio)*zoom
 frame.classList.toggle('zoomed',zoom>1);frame.style.width=w+'px'
 frame.style.height=w/ratio+'px'
 pan.scrollLeft=x*w-pan.clientWidth/2
 pan.scrollTop=y*w/ratio-pan.clientHeight/2
 $('#reset').textContent=Math.round(100*zoom)+' %'
}
function show(index,second,names){
 pos=(index+items.length)%items.length
 const a=items[pos], pic=a.querySelector('img')
 ratio=Number(pic.getAttribute('width'))/Number(pic.getAttribute('height'))
 dlg.classList.toggle('compare',!!second)
 $('#under').src=second?second.href:a.href
 $('#under').alt=(second||a).querySelector('img').alt
 updateStage(a,second)
 displayed=stage.value
 markPhase(displayed)
 const ai=[a,second].some(el=>el&&el.getAttribute('href').includes('/retus'))
 $('#tit').textContent=a.dataset.name.split(' · ')[0]+' · HOLD'+(ai?' · AI ilustrace':'')
 if(second){
  $('#over').src=a.href
  $('#over').alt=pic.alt
  range.value=50
  range.oninput()
  const labels=$('.split').querySelectorAll('span')
  const captions=(names||(a.href.endsWith('.png')?'Originál|Překreslení':'Render|Retuš')).split('|')
  labels.forEach((label,i)=>label.textContent=captions[i])
 }
 fading(false)
 if(!dlg.open)dlg.showModal()
 size(1)
}
const blend=$('#blend')
function fading(on){
 dlg.classList.toggle('fading',on)
 blend.setAttribute('aria-pressed',String(on))
 range.setAttribute('aria-label',on?'Průhlednost překryvu':'Rozdělení snímků')
 range.oninput()
}
blend.onclick=()=>fading(!dlg.classList.contains('fading'))
range.oninput=()=>{
 frame.style.setProperty('--cut',range.value+'%')
 frame.style.setProperty('--amount',String(Number(range.value)/100))
 const [a,b]=Array.from(dlg.querySelectorAll('.split span'),el=>el.textContent)
 range.setAttribute('aria-valuetext',a+' '+range.value+' %, '+b+' '+(100-Number(range.value))+' %')
}
items.forEach((a,i)=>a.onclick=e=>{
 if(e.ctrlKey||e.metaKey||!dlg.showModal)return
 e.preventDefault()
 show(i)
})
document.querySelectorAll('[data-pair]').forEach(btn=>btn.onclick=()=>{
 const [a,b]=btn.dataset.pair.split('|').map(path=>items.find(el=>el.getAttribute('href')===path))
 show(items.indexOf(a),b,btn.dataset.labels)
})
$('#minus').onclick=()=>size(zoom/1.5)
$('#plus').onclick=()=>size(zoom*1.5)
$('#reset').onclick=()=>size(1)
$('#prev').onclick=()=>show(pos-1)
$('#next').onclick=()=>show(pos+1)
$('#close').onclick=()=>dlg.close()
if(!dlg.requestFullscreen)$('#full').hidden=true
$('#full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen()
 else await document.documentElement.requestFullscreen()}catch{$("#full").hidden=true}
}
dlg.onclose=()=>{if(document.fullscreenElement)document.exitFullscreen()
 if(!dlg.open&&targets.has(location.hash)){
  const id=byPath.get(displayed.split('|')[0]).closest('figure').id
  history.replaceState(null,'','#'+id)
  document.getElementById(id).scrollIntoView()
 }
}
dlg.onkeydown=e=>{
 if(e.target===stage||e.target===range)return
 if(e.key==='+')size(zoom*1.5)
 if(e.key==='-')size(zoom/1.5)
 if(!dlg.classList.contains('compare')&&zoom===1){
  if(e.key==='ArrowRight')show(pos+1)
  if(e.key==='ArrowLeft')show(pos-1)
 }
}
frame.ondblclick=()=>size(zoom>1?1:2)
window.addEventListener('resize',()=>{if(dlg.open)size()})
const links=[...document.querySelectorAll('nav a[href^="#dum-"]')]
const chooser=$('#choose'),backHouse=$('#backHouse'),nextHouse=$('#nextHouse')
for(const a of links)chooser.add(new Option(a.textContent,a.hash))
function jumpHouse(i){
 const dest=chooser.options[i].value
 if(location.hash!==dest)location.hash=dest
 else $(dest).scrollIntoView()
}
chooser.onchange=()=>jumpHouse(chooser.selectedIndex)
backHouse.onclick=()=>jumpHouse(chooser.selectedIndex-1)
nextHouse.onclick=()=>jumpHouse(chooser.selectedIndex+1)
$('nav').classList.add('hasSelect')
$('nav').classList.toggle('many',links.length>12)
function mark(){
 let id=''
 for(const a of links)if($(a.hash).getBoundingClientRect().top<=150)id=a.hash
 links.forEach(a=>{a.classList.toggle('active',a.hash===id)
  if(a.hash===id)a.setAttribute('aria-current','location')
  else a.removeAttribute('aria-current')
 })
 const idx=links.findIndex(a=>a.hash===id)+1
 if(chooser.selectedIndex!==idx)chooser.selectedIndex=idx
 backHouse.disabled=idx===0
 nextHouse.disabled=idx===links.length
}
window.addEventListener('scroll',mark,{passive:true})
mark()
let drag
function track(e){
 if(!drag||drag.id!==e.pointerId)return
 if(drag.split){
  const box=frame.getBoundingClientRect()
  range.value=Math.round(100*(e.clientX-box.left)/box.width)
  range.oninput()
 }else{
  pan.scrollLeft=drag.x-e.clientX
  pan.scrollTop=drag.y-e.clientY
 }
}
frame.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 const split=zoom===1&&dlg.classList.contains('compare')
 if(!split&&(zoom===1||e.pointerType==='touch'))return
 drag={id:e.pointerId,x:pan.scrollLeft+e.clientX,y:pan.scrollTop+e.clientY,split}
 frame.setPointerCapture(e.pointerId)
 track(e)
}
frame.onpointermove=track
frame.onlostpointercapture=()=>{drag=null}

document.querySelectorAll('[data-open]').forEach(a=>{
 a.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!dlg.showModal)return
  const key=a.dataset.open
  const target=key.includes('|')?[...document.querySelectorAll('[data-pair]')].find(btn=>btn.dataset.pair===key):items.find(item=>item.getAttribute('href')===key)
  if(!target)return
  e.preventDefault()
  target.click()
 }
})

// Use the same house-specific choices as the cover, including the earliest real render.
const byPath=new Map(items.map(a=>[a.getAttribute('href'),a]))
const byPair=new Map(Array.from(document.querySelectorAll('[data-pair]'),b=>[b.dataset.pair,b]))
const phases=$('#phases'),share=$('#share')
function makePhases(section){
 const house=section.id.slice(4)
 const cover=[...document.querySelectorAll('.route')].find(el=>el.querySelector('.all').hash==='#'+section.id)
 const steps=cover?[...cover.querySelectorAll('div [data-open]')].map(a=>a.dataset.open).filter(k=>!k.includes('|')):
   ['original','prekresleni','freecad','relief'].map(stem=>house+'/'+stem+(stem==='relief'?'.jpg':'.png'))
 const names=['Výkres','Překreslení','FreeCAD',...(cover?['První render','Render '+steps[4].split('/')[1].split('.')[0].toUpperCase(),'Retuš AI']:['Maketa'])]
 const short=['Plán','Linie','CAD',...(cover?['První',names[4].slice(7),'AI']:['Maketa'])]
 const compare=cover?cover.querySelector('.reveal').dataset.open:steps.slice(0,2).join('|')
 if(byPair.has(compare)){
  steps.push(compare)
  names.push(cover?'Render a retuš':'Výkres a překreslení')
  short.push('↔')
 }
 phases.replaceChildren()
 for(const [i,key] of steps.entries()){
  if(!byPath.has(key)&&!byPair.has(key))continue
  const b=document.createElement('button')
  b.type='button'
  b.dataset.target=key
  b.title=names[i]
  b.setAttribute('aria-label',names[i])
  b.innerHTML='<span></span><small></small>'
  b.firstChild.textContent=names[i]
  b.lastChild.textContent=short[i]
  b.onclick=()=>{stage.value=key;stage.onchange()}
  phases.append(b)
 }
}
function markPhase(key){
 for(const b of phases.children){
  b.setAttribute('aria-pressed',String(b.dataset.target===key))
 }
}
const targets=new Map()
function fragment(key){
 return '#nahled-'+key.split('|').map(p=>byPath.get(p).closest('figure').id).join('+')
}
for(const [key,el] of [...byPath,...byPair])targets.set(fragment(key),el)
function openFragment(){
 const el=targets.get(location.hash)
 if(el&&dlg.showModal)el.click()
 else if(dlg.open)dlg.close()
}
let feedback
share.onclick=async()=>{
 const hash=fragment(displayed)
 const url=new URL(location.href)
 url.hash=hash
 try{
  await navigator.clipboard.writeText(url.href)
  clearTimeout(feedback)
  share.textContent='Hotovo'
  feedback=setTimeout(()=>{share.textContent='Odkaz'},1800)
 }catch{
  window.prompt('Zkopírujte odkaz na otevřený pohled',url.href)
 }
}
window.addEventListener('hashchange',openFragment)
openFragment()
