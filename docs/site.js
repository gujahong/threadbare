'use strict'
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)]
const two=n=>String(n).padStart(2,'0')
const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)')
const navbar=$('#mast'),menu=$('#toggle-nav')
// Wait for a scroll or a deep link before queuing full-width photography below the cover.
function startPhotographs(){
 if(scrollY===0&&!location.hash)return
 for(const img of $$('img[data-next]')){
   if(!img.hasAttribute('src'))img.src=img.dataset.next
   delete img.dataset.next
 }
 removeEventListener('scroll',startPhotographs)
 removeEventListener('hashchange',startPhotographs)
}
addEventListener('scroll',startPhotographs,{passive:true})
addEventListener('hashchange',startPhotographs)
startPhotographs()
function toggleMenu(open){
 navbar.classList.toggle('open',open)
 menu.setAttribute('aria-expanded',String(open))
 menu.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기')
 $('use',menu).setAttribute('href',open?'#cancel':'#menu')
}
menu.addEventListener('click',()=>toggleMenu(!navbar.classList.contains('open')))
document.addEventListener('focusin',ev=>{
 if(navbar.classList.contains('open')&&!navbar.contains(ev.target))toggleMenu(false)
})
document.addEventListener('click',ev=>{
 if(navbar.classList.contains('open')&&(!navbar.contains(ev.target)||ev.target.closest('a')))toggleMenu(false)
})
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'&&navbar.classList.contains('open')){toggleMenu(false);menu.focus()}
})
function nav(){
 navbar.classList.toggle('filled',scrollY>16)
 let section=''
 for (const link of $$('#chapters a')){
  const el=$(link.hash)
  if(el&&el.getBoundingClientRect().top<innerHeight*.44)section=link.hash
 }
 for (const link of $$('#chapters a')){
  if(link.hash===section)link.setAttribute('aria-current','location')
  else link.removeAttribute('aria-current')
 }
}
addEventListener('scroll',nav,{passive:true})
addEventListener('resize',()=>{if(innerWidth>860)toggleMenu(false);nav()})
nav()
for(let i=0;i<24;i++){
 const mote=document.createElement('i')
 mote.style.cssText='--size:'+(1+(i*29)%24/12)+'px;--x:'+(i*47%94)+'%;--y:'+(31+i*37%58)+'%;--t:'+(7+i%8)+'s;--d:-'+(i*91%17)+'.5s'
 $('.glow').append(mote)
}
const slides=['08','07','02','04','12'].filter(id=>window.clocktown?.some(p=>p.id===id))
$('#hero-count').textContent=two(slides.length)
let sceneIndex=0,sceneRequest=0
async function showSlide(delta){
 const current=++sceneRequest
 sceneIndex=(sceneIndex+delta+slides.length)%slides.length
 const id=slides[sceneIndex], place=window.clocktown.find(v=>v.id===id)
 const pic=document.createElement('picture'),img=new Image(),small=document.createElement('source')
 small.media='(max-width:760px) and (orientation:portrait)';small.srcset='assets/town/'+id+'-portrait.webp'
 pic.append(small,img);img.alt=place.name+'의 풍경';img.src='assets/town/'+id+'.webp'
 try{await img.decode()}catch{return}
 if(sceneRequest!==current)return
 const old=$('.panorama picture:last-child')
 $('.panorama').append(pic);pic.classList.add('fade-in')
 $('#hero-index').textContent=two(sceneIndex+1);$('#hero-name').textContent=place.name
 // A busy browser may begin the CSS animation later than the JS click.
 // Keep the outgoing landscape behind the new one for the full fade.
 const fade=pic.getAnimations?.().find(a=>a.animationName==='fade')
 const retire=()=>old.remove()
 if(fade?.finished)fade.finished.then(retire,retire)
 else if(reduceMotion.matches)retire()
 else setTimeout(retire,900)
}
$$('[data-slide]').forEach(b=>b.onclick=()=>showSlide(+b.dataset.slide))
const films={reel:'게임플레이 모음',bear:'이불곰의 내려찍기',hedgehog:'헝겊고슴도치의 돌진',moth:'토끼나방의 날개',spider:'단추거미의 덫',melee:'광장 전투',spool:'여덟 발과 장전',hook:'생명실로 공중 이동',tower:'시계탑으로 가는 길',square:'꼭두극장의 막',bridge:'붉은 공중다리 위',village:'시계탑 마을 전경'}
const modal=$('#theater'),film=$('#film')
const portable=document.documentElement.hasAttribute('data-preview')
const qualities=$$('[data-resolution]'),issue=$('.film-issue')
let filmKey='',resolution='',preference='',resumeAt=0,filmRequest=0
$('#quality').hidden=portable
function playClip(size,at=0,play=true){
 if(!modal.open||!filmKey)return
 const current=++filmRequest
 resolution=portable?'432':size
 resumeAt=at
 issue.hidden=true
 const path='assets/movies/'+(!portable&&resolution==='432'?'mobile/':'')+filmKey+'.mp4'
 for(const button of qualities)button.setAttribute('aria-pressed',String(button.dataset.resolution===resolution))
 $('#direct').href=path
 film.onloadedmetadata=()=>{
    if(current!==filmRequest||!modal.open)return
    if(at>0)film.currentTime=Math.max(0,Math.min(film.duration-.05,at))
 }
 film.onerror=()=>{
   if(current!==filmRequest||!modal.open)return
   resumeAt=film.currentTime||resumeAt
   if(!portable&&resolution==='720'){playClip('432',resumeAt,play);return}
   issue.hidden=false
 }
 // A quality change made while paused still needs metadata to restore the playhead.
 film.preload='auto'
 film.src=path
 if(play)film.play().catch(()=>{})
 else film.load()
}
for(const button of qualities)button.onclick=()=>{
 const target=button.dataset.resolution
 preference=target
 if(!issue.hidden){playClip(target,resumeAt);return}
 if(target!==resolution)playClip(target,film.readyState?film.currentTime:resumeAt,!film.paused)
}
$('#film-retry').onclick=()=>playClip(resolution,resumeAt)
function movie(id){
 if(!Object.hasOwn(films,id))return
 filmKey=id
 const small=navigator.connection?.saveData||matchMedia('(max-width:760px)').matches||['2g','slow-2g','3g'].includes(navigator.connection?.effectiveType)
 $('#film-title').textContent=films[id]
 film.poster='assets/movies/'+id+'.webp'
 film.setAttribute('aria-label',films[id]+' 실제 게임 화면')
 modal.showModal();document.body.classList.add('locked')
 document.dispatchEvent(new CustomEvent('overlay',{detail:true}))
 playClip(preference||(small?'432':'720'))
}
document.addEventListener('click',ev=>{
 const target=ev.target.closest('[data-film]')
 if(target)movie(target.dataset.film)
})
function dismissible(el,cleanup){
 $('.close',el).onclick=()=>el.close()
 el.addEventListener('click',e=>{
   if(e.target!==el)return
   const r=el.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close()
 })
 el.addEventListener('close',()=>{
    // Dialog close events are queued. A new photograph can already be open.
    if(el.open)return
    const open=!!document.querySelector('dialog[open]')
    document.body.classList.toggle('locked',open)
    document.dispatchEvent(new CustomEvent('overlay',{detail:open}))
    cleanup?.()
 })
}
dismissible(modal,()=>{
 filmRequest++;filmKey='';issue.hidden=true
 film.onerror=null;film.onloadedmetadata=null
 film.pause();film.preload='none';film.removeAttribute('src');film.load()
})
// Galleries share one dialog. The film and the in-engine still stay linked to the same moment.
const playlist=[
 {key:'melee',label:'광장 전투',copy:'앞을 가로막는 이불곰과 그 틈을 파고드는 인형들.'},
 {key:'tower',label:'마을 탐험',copy:'골목 위를 가로지르는 붉은 융단을 따라 시계탑을 올려다본다.'},
 {key:'hook',label:'생명실 이동',copy:'높은 곳에 실을 걸고, 밀려오는 인형들의 머리 위를 가로지른다.'},
 {key:'bear',label:'이불곰',copy:'내려찍기를 피하고 솔기를 노리면 찢어진 이불 사이로 솜이 터진다.'},
 {key:'spool',label:'사격과 장전',copy:'빈 실타래가 튕겨 나가면 왼손으로 새 실타래를 끼운다.'},
 {key:'square',label:'꼭두극장',copy:'마을의 불빛을 따라가면 커다란 붉은 막이 길을 연다.'}
]
const records={
 bear:{name:'이불곰',latin:'QUILT BEAR',desc:'두껍게 말아 올린 이불이 두 앞팔이다. 목에 걸린 종이 뒤늦게 흔들릴 만큼 무겁게 바닥을 내려찍는다.',walk:'걷기',attack:'내려찍기'},
 hedgehog:{name:'헝겊고슴도치',latin:'PATCHWORK HEDGEHOG',desc:'누빈 가시가 일제히 곤두서면 돌진할 채비가 끝났다는 뜻이다. 두 발이 멎은 뒤에도 가시 끝은 잠시 흔들린다.',walk:'달리기',attack:'돌진'},
 moth:{name:'토끼나방',latin:'RABBIT MOTH',desc:'기다란 귀 아래로 자줏빛 날개 네 장이 펼쳐진다. 몸을 한껏 끌어올렸다가 날개를 활짝 펴며 실탄을 쏜다.',walk:'비행',attack:'날개 공격'},
 spider:{name:'단추거미',latin:'BUTTON SPIDER',desc:'등에 단 큰 단추를 흔들며 여덟 다리로 기어온다. 앞다리의 골무 두 개가 높이 들리면 실이 날아온다.',walk:'걷기',attack:'실 펼치기'}
}
const movieStill=(key,title)=>({src:'assets/movies/'+key+'.webp',title,kind:'실제 게임 화면'})
const stills=playlist.map(x=>movieStill(x.key,x.label))
const shots=window.clocktown.map(x=>({src:'assets/town/'+x.id+'.webp',title:x.name,kind:'마을 · Blender 렌더'}))
const townPicture=(i,j)=>{
 const place=shots[i]
 if(!j)return place
 const src=place.src.replace('.webp','-view'+j+'.webp')
 return {...place,src,title:place.title+' · '+window.clocktown[i].labels[j-1]}
}
const studioShots=Object.keys(records).map(id=>({src:'assets/dolls/'+id+'.webp',title:records[id].name,kind:'인형 · Blender 렌더'}))
const lightbox=$('#lightbox')
const frame=$('.photo-frame'),picture=$('#full-photo'),zoomPhoto=$('#zoom-photo')
const detailMenu=$('#place-views'),detailButtons=$$('button',detailMenu)
let deck=[],cursor=0,shotCallback,coverAngle=-1
function picturePage(step){
 cursor=(cursor+step+deck.length)%deck.length
 resetPhoto()
 const pic=deck[cursor]
 picture.src=pic.src;picture.alt=pic.title
 detailMenu.hidden=coverAngle<0
 if(coverAngle>=0){
  detailButtons[1].textContent=window.clocktown[cursor].labels[0]
  detailButtons[2].textContent=window.clocktown[cursor].labels[1]
  setActive(detailMenu,coverAngle)
 }
 $('#photo-title').textContent=pic.title
 $('#kind').textContent=pic.kind+(deck.length>1?'　'+two(cursor+1)+' / '+two(deck.length):'')
 $('.slide-controls',lightbox).hidden=deck.length<2
 if(step)shotCallback?.(cursor)
}
function photo(deckIn,start=0,onchange,view=-1){
 deck=deckIn;cursor=start;shotCallback=onchange;coverAngle=view
 picturePage(0)
 lightbox.showModal()
 document.body.classList.add('locked')
 document.dispatchEvent(new CustomEvent('overlay',{detail:true}))
}
dismissible(lightbox,()=>{resetPhoto();picture.removeAttribute('src')})
$$('[data-photo]').forEach(button=>button.onclick=()=>picturePage(+button.dataset.photo))
lightbox.addEventListener('keydown',e=>{
 if(['+','=','-','0','Home'].includes(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
   e.preventDefault()
   if(e.key==='0'||e.key==='Home')resetPhoto()
   else magnify(photoScale*(e.key==='-'?1/1.4:1.4))
   return
 }
 if(photoScale>1&&e.key.startsWith('Arrow')){
   e.preventDefault()
   panX+=e.key==='ArrowRight'?-54:e.key==='ArrowLeft'?54:0
   panY+=e.key==='ArrowDown'?-54:e.key==='ArrowUp'?54:0
   positionPhoto()
 }else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();picturePage(e.key==='ArrowLeft'?-1:1)}
})
function swipe(el,fn){
 let start
 el.addEventListener('touchstart',ev=>{start=ev.touches.length===1?ev.touches[0]:null},{passive:true})
 el.addEventListener('touchend',ev=>{
  if(!start||ev.touches.length)return
  const p=ev.changedTouches[0],dx=start.clientX-p.clientX,dy=start.clientY-p.clientY
  if(Math.abs(dx)>Math.max(48,2*Math.abs(dy)))fn(Math.sign(dx))
  start=null
 },{passive:true})
}
// Drag, pinch, scroll and keyboard controls work on the current photo only.
let photoScale=1,panX=0,panY=0,gesture
const fingers=new Map(),bound=(v,max)=>Math.max(-max,Math.min(max,v))
function positionPhoto(){
 const w=picture.clientWidth*photoScale,h=picture.clientHeight*photoScale
 panX=bound(panX,Math.max(0,(w-frame.clientWidth)/2))
 panY=bound(panY,Math.max(0,(h-frame.clientHeight)/2))
 picture.style.transform='translate('+panX+'px,'+panY+'px) scale('+photoScale+')'
 const zoomed=photoScale>1
 frame.classList.toggle('zoomed',zoomed)
 zoomPhoto.setAttribute('aria-pressed',String(zoomed))
 const name=zoomed?'원래 크기로 보기':'사진 확대'
 zoomPhoto.title=name;zoomPhoto.setAttribute('aria-label',name)
}
function magnify(scale,x=0,y=0){
 const next=Math.min(4,Math.max(1,scale))
 panX=x-(x-panX)*next/photoScale;panY=y-(y-panY)*next/photoScale
 photoScale=next;positionPhoto()
}
function resetPhoto(){
 photoScale=1;panX=panY=0;fingers.clear();gesture=null
 positionPhoto()
}
zoomPhoto.onclick=()=>photoScale>1?resetPhoto():magnify(2.4)
const offset=(x,y)=>{
 const r=frame.getBoundingClientRect()
 return [x-r.left-r.width/2,y-r.top-r.height/2]
}
frame.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey)return
 e.preventDefault()
 const amount=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?360:1)
 magnify(photoScale*Math.exp(-.0023*amount),...offset(e.clientX,e.clientY))
},{passive:false})
frame.onpointerdown=e=>{
 if(e.button!==0||fingers.size>=2)return
 frame.setPointerCapture(e.pointerId)
 fingers.set(e.pointerId,[e.clientX,e.clientY])
 gesture=fingers.size===1?{x:e.clientX,y:e.clientY,scale:photoScale,distance:0}:null
}
frame.onpointermove=e=>{
 const prev=fingers.get(e.pointerId)
 if(!prev)return
 const dx=e.clientX-prev[0],dy=e.clientY-prev[1]
 if(fingers.size===2){
   const b=Array.from(fingers.values()).find(p=>p!==prev)
   const old=Math.hypot(b[0]-prev[0],b[1]-prev[1])
   const now=Math.hypot(b[0]-e.clientX,b[1]-e.clientY)
   panX+=dx/2;panY+=dy/2
   if(old>3&&now>3)magnify(photoScale*now/old,...offset((b[0]+e.clientX)/2,(b[1]+e.clientY)/2))
 }else{
   if(gesture)gesture.distance=Math.max(gesture.distance,Math.hypot(gesture.x-e.clientX,gesture.y-e.clientY))
   if(photoScale>1){panX+=dx;panY+=dy;positionPhoto()}
 }
 fingers.set(e.pointerId,[e.clientX,e.clientY])
}
frame.onpointerup=e=>{
 if(!fingers.delete(e.pointerId)||!gesture)return
 const dx=gesture.x-e.clientX,dy=gesture.y-e.clientY
 if(gesture.scale===1&&Math.abs(dx)>Math.max(48,2*Math.abs(dy)))picturePage(Math.sign(dx))
 else if(gesture.distance<7&&Math.hypot(dx,dy)<7){
   if(photoScale>1)resetPhoto()
   else magnify(2.4,...offset(e.clientX,e.clientY))
 }
 gesture=null
}
frame.onpointercancel=frame.onlostpointercapture=e=>{if(fingers.delete(e.pointerId))gesture=null}
window.addEventListener('resize',()=>{if(lightbox.open)resetPhoto()})
swipe($('.hero'),showSlide)
function picker(container,entries,select){
 entries.forEach((entry,i)=>{
   const btn=document.createElement('button'),img=document.createElement('img'),caption=document.createElement('span')
   btn.type='button';btn.setAttribute('aria-pressed',i===0?'true':'false')
   img.alt='';img.loading='lazy';img.width=300;img.height=169;img.src=entry.src
   caption.textContent=entry.title
   btn.append(img,caption);btn.onclick=()=>select(i)
   container.append(btn)
 })
}
function setActive(parent,index){
 Array.from(parent.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)))
}
let movieIndex=0
function selectClip(i){
 movieIndex=i
 const item=playlist[i]
 setActive($('.filmstrip'),i)
 $('#screen-img').src=stills[i].src;$('#screen-img').alt='게임플레이 · '+item.label
 $('#screen').dataset.film=item.key
 $('#screen').setAttribute('aria-label',item.label+' 영상 재생')
 $('#screen-title').textContent=item.label;$('#screen-copy').textContent=item.copy
}
function bringUp(element){
 if(element.getBoundingClientRect().top<navbar.getBoundingClientRect().bottom)element.scrollIntoView({block:'center'})
}
picker($('.filmstrip'),stills.map(s=>({...s,src:s.src.replace('.webp','-sm.webp')})),i=>{
 selectClip(i)
 bringUp($('.projector'))
})
$('#photo').onclick=()=>photo(stills,movieIndex,selectClip)
$('.weapon-photo').onclick=()=>photo([movieStill('spool','실타래 권총 장전')])
let townIndex=0,townView=0
const viewMenu=$('.views'),viewChoices=$$('button',viewMenu)
function angle(j){
 townView=j
 const shot=townPicture(townIndex,j),pic=$('.current-photo img')
 pic.src=shot.src;pic.alt=shot.title
 $('.current-photo').setAttribute('aria-label',shot.title+' 크게 보기')
 setActive(viewMenu,j)
}
viewChoices.forEach((btn,j)=>btn.onclick=()=>angle(j))
function selectPlace(i,bring=false,j=0){
 townIndex=(i+shots.length)%shots.length
 const place=shots[townIndex]
 setActive($('#places'),townIndex)
 const labels=window.clocktown[townIndex].labels
 viewChoices[1].textContent=labels[0];viewChoices[2].textContent=labels[1]
 angle(j)
 $('.location h3').textContent=place.title
 $('.loc-index').textContent=two(townIndex+1)+'　 / 　'+two(shots.length)
 if(bring)bringUp($('.landmark'))
}
picker($('#places'),window.clocktown.map(p=>({title:p.name,src:'assets/town/'+p.id+'-sm.webp'})),i=>selectPlace(i,true))
selectPlace(0)
$$('[data-place]').forEach(b=>b.onclick=()=>selectPlace(townIndex+Number(b.dataset.place)))
const townDeck=j=>shots.map((_,i)=>townPicture(i,j))
$('.current-photo').onclick=()=>photo(townDeck(townView),townIndex,i=>selectPlace(i,false,coverAngle),townView)
detailButtons.forEach((btn,j)=>btn.onclick=()=>{
 coverAngle=j;deck=townDeck(j);picturePage(0)
 selectPlace(cursor,false,j)
})
let bundle
function load3D(){
 if(window.ThreadbareStudio)return Promise.resolve(window.ThreadbareStudio)
 if(!bundle)bundle=new Promise((resolve,reject)=>{
  const tag=document.createElement('script')
  const fail=()=>{clearTimeout(timer);tag.remove();bundle=null;reject(new Error('3D unavailable'))}
  const timer=setTimeout(fail,22500)
  tag.onload=()=>{clearTimeout(timer);if(!window.ThreadbareStudio)fail();else resolve(window.ThreadbareStudio)}
  tag.onerror=fail;tag.src='studio.js';document.head.appendChild(tag)
 })
 return bundle
}
function caseFor(id){
 const panel=$(id),isGun=id==='#firearm',scope=s=>$(s,panel)
 const stage=scope('.showcase'),badge=scope('.live'),enter=scope('.entry'),placeholder=scope('.standin')
 const loading=scope('.loading'),controls=scope('.tools'),mount=scope('.model'),help=scope('.help')
 let player,version=0,selected=isGun?'spool':'bear',showing='',pending=false,failed=false,focusMotion='idle'
 const description=isGun?'한 발씩 쏘며 실타래가 풀리는 모습을 확인해 보세요.':'동작을 누르면 3D로 재생할 수 있어요.'
 const clipButton=scope('.live-film')
 const buttons=$$('[data-motion]',panel)
 const chamber=$$('.spans i')
 const slider=scope('.timebar input')
 loading.tabIndex=-1
 function refresh(data){
  if(data.progress!=null)loading.textContent='모형을 불러오는 중　'+data.progress+'%'
  if(data.playing!=null&&!isGun){
   scope('.pause').textContent=data.done?'다시 보기':data.playing?'멈춤':'재생'
   if(data.motion)buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.motion===data.motion)))
  }
  if(data.spin!=null)scope('[data-tool=spin]').setAttribute('aria-pressed',String(data.spin))
  if(data.time!=null&&!isGun)slider.value=Math.round(data.time*1000)
  if(data.ammo!=null&&isGun){
    $('#ammo').textContent=data.ammo
    $('#mechanism').textContent=data.phase||(data.ammo?'남은 실 '+data.ammo+'발':'실을 모두 썼어요')
    chamber.forEach((s,i)=>s.classList.toggle('empty',i>=data.ammo))
    $('#fire').disabled=data.reloading
    scope('.reload').disabled=data.reloading||data.ammo===8
    $('#refill').disabled=false
    $('#refill').hidden=data.ammo===8&&!data.reloading
    $('#fire').textContent=data.reloading?'장전 중':'한 발 쏘기'
  }
 }
 function showPose(name){
  const active=buttons.find(b=>b.dataset.motion===name)
  if(!active)return
  focusMotion=name
  placeholder.src='assets/dolls/'+selected+'-'+(name==='idle'?'poster':name)+'.webp'
  placeholder.alt=records[selected].name+' · '+active.textContent+' 정지 화면'
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===active)))
 }
 function switchMode(mode){
  pending=mode==='loading'
  const on=mode==='ready'
  stage.dataset.status=mode
  stage.setAttribute('aria-busy',String(pending))
  badge.textContent=on?'3D 실시간':mode==='error'?'이미지 모드':'모델 미리보기'
  mount.classList.toggle('on',on)
  placeholder.hidden=on
  enter.hidden=on||pending
  controls.hidden=!on
  loading.hidden=!pending
  if(pending)loading.textContent='모형을 불러오는 중'
  if(!isGun)scope('.timebar').hidden=!on
  if(mode==='error'&&!isGun)showPose(focusMotion)
  else if(!on)buttons.forEach(b=>b.setAttribute('aria-pressed','false'))
  if(mode==='poster'&&!isGun){
   placeholder.src='assets/dolls/'+selected+'-poster.webp'
   placeholder.alt=records[selected].name+'의 웹용 3D 모델 미리보기'
  }
  if(isGun&&!on){
   $('#fire').disabled=pending
   $('#refill').hidden=true
   scope('.reload').disabled=true
   $('#fire').textContent=mode==='error'?'사격 영상 보기':'한 발 쏘기'
   $('#ammo').textContent='8'
   $('#mechanism').textContent='8발 · 장전 2초'
   chamber.forEach(s=>s.classList.remove('empty'))
  }
  scope('.start span').textContent=mode==='error'?'3D 다시 시도':'3D로 살펴보기'
  const backup=isGun?'3D를 열 수 없어 사진으로 표시했어요. 실제 게임에서 쏘는 모습을 볼 수 있어요.':'3D를 열 수 없어 사진으로 표시했어요. 동작을 누르면 해당 순간을 볼 수 있어요.'
  help.textContent=on?'드래그로 회전 · 휠이나 두 손가락으로 확대':mode==='error'?backup:pending?'모형을 준비하는 동안 사진과 영상도 볼 수 있어요.':description
 }
 function leave3D(error){
   const restore=stage.contains(document.activeElement)
   version++
   if(player){player.dispose();player=null}
   showing='';failed=error
   switchMode(error?'error':'poster')
   if(restore)scope('.start').focus({preventScroll:true})
 }
 function problem(){leave3D(true)}
 function finish(){leave3D(false)}
 async function loadID(motion='idle',fire=false){
   focusMotion=motion
   if(showing===selected&&player&&!pending){
     if(isGun&&fire)player.fire()
     if(!isGun)player.motion(motion,true)
     return
   }
   if(pending&&stage.dataset.loading===selected)return
   const request=++version
   stage.dataset.loading=selected
   const wasFocused=enter.contains(document.activeElement)
   switchMode('loading')
   if(wasFocused)loading.focus({preventScroll:true})
   try{
    const Studio=await load3D()
    if(request!==version)return
    if(!player)player=Studio.make(mount,refresh,problem)
    await player.show(selected,focusMotion,focusMotion!=='idle'||!reduceMotion.matches)
    if(request!==version)return
    failed=false;showing=selected
    const focusCanvas=document.activeElement===loading&&!document.querySelector('dialog[open]')
    switchMode('ready')
    if(focusCanvas)mount.querySelector('canvas')?.focus({preventScroll:true})
    if(!isGun)player.motion(focusMotion,focusMotion!=='idle'||!reduceMotion.matches)
    if(isGun&&fire)player.fire()
   }catch(e){if(request===version)problem()}
 }
 const tools=[
  ['spin','자동 회전','<path d="M7 12a10 10 0 1 1-1 8M3 7l4 6 6-4"/>'],
  ['plus','확대','<path d="M7 16h18M16 7v18"/>'],
  ['minus','축소','<path d="M7 16h18"/>'],
  ['reset','시점 복원','<path d="M5 13V5h8m6 0h8v8M5 19v8h8m6 0h8v-8"/><circle cx="16" cy="16" r="4"/>'],
  ['still','3D 닫고 사진 보기','<rect x="4" y="6" width="24" height="20" rx="2"/><path d="m4 23 8-9 6 7 4-4 6 6"/><circle cx="21" cy="11" r="2"/>']
 ]
 for(const [tool,label,symbol] of tools){
   const btn=document.createElement('button')
   btn.type='button';btn.dataset.tool=tool;btn.title=label
   btn.setAttribute('aria-label',label)
   btn.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true">'+symbol+'</svg>'
   if(tool==='spin')btn.setAttribute('aria-pressed','false')
   btn.onclick=()=>({spin:()=>player?.spin(),plus:()=>player?.dolly(.8),minus:()=>player?.dolly(1.25),reset:()=>player?.reset(),still:finish})[tool]()
   controls.append(btn)
 }
 scope('.start').onclick=()=>loadID(failed?focusMotion:'idle')
 if(!isGun){
  scope('.pause').onclick=()=>player?.pause()
  slider.oninput=()=>player?.seek(+slider.value/1000)
  buttons.forEach(b=>b.onclick=()=>{
   if(stage.dataset.status==='error')showPose(b.dataset.motion)
   else loadID(b.dataset.motion)
  })
  $$('#cast button').forEach((b,i)=>{
    b.onclick=()=>{
      const key=b.dataset.doll,record=records[key]
      if(selected===key){if(!showing&&!pending&&!failed)loadID();return}
      const auto=Boolean(player||pending||showing)
      selected=key;focusMotion='idle'
      scope('.counter').textContent=two(i+1)+' / 04'
      setActive($('#cast'),i)
      placeholder.src='assets/dolls/'+key+'-poster.webp'
      placeholder.alt=record.name+'의 웹용 3D 모델 미리보기'
      scope('.doll-name').textContent=record.name
      scope('.doll-desc').textContent=record.desc
      scope('.tag').textContent=record.latin
      scope('[data-motion=walk]').textContent=record.walk
      scope('[data-motion=attack]').textContent=record.attack
      clipButton.dataset.film=key
      if(auto)loadID()
      else switchMode(failed?'error':'poster')
    }
  })
  scope('.still-doll').onclick=()=>photo(studioShots,Object.keys(records).indexOf(selected))
 }else{
   $('#fire').onclick=()=>stage.dataset.status==='error'?movie('spool'):loadID('idle',true)
   scope('.reload').onclick=()=>player?.reload()
   $('#refill').onclick=()=>player?.refill()
 }
 switchMode('poster')
 return {start:()=>{if(!pending&&!showing&&!failed)loadID()},close:finish}
}
for(let i=0;i<8;i++)$('.spans').append(document.createElement('i'))
const toys=caseFor('#puppet'),weapon=caseFor('#firearm')
$('.hero-links .line-link').addEventListener('click',()=>{
 if(!navigator.connection?.saveData)toys.start()
})
