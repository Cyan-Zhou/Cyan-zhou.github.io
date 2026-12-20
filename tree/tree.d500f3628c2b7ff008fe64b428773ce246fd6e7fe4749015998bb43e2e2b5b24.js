(() => {
'use strict'
const root = document.getElementById('article-tree')
const $ = selector => root.querySelector(selector)
const area = $('section'), dlg = $('dialog')
const posts = JSON.parse($('#tree-posts').textContent)
const groups = ['Life','Log','Mind','Tech'].map((name,i)=>({
 name, label:['生活','日志','随想','技术'][i],
 items:posts.filter(post=>post.categories.some(c=>c.toLowerCase()===name.toLowerCase()))
}))
function openGroup(g,filter='全部'){
 $('dialog i').textContent=g.name+' · '+g.label
 const filters=$('dialog nav'),list=$('.tree-results')
 filters.replaceChildren()
 for(const tag of ['全部',...new Set(g.items.flatMap(p=>p.tags))]){
 const b=document.createElement('button');filters.append(b);b.textContent=tag
 b.onclick=()=>{
 for(const el of filters.children)el.classList.toggle('on',el===b)
 dlg.scrollTop=0
 list.replaceChildren()
 for(const {url,title,date,tags} of g.items){
 if(tag!=='全部'&&!tags.includes(tag))continue
 const a=document.createElement('a'),s=document.createElement('small')
 a.href=url;a.textContent=title;s.textContent=date+'  ↗';a.append(s);list.append(a)
 }}
 }
 const selected=[...filters.children].find(b=>b.textContent===filter)
 selected.click()
 // Preserve the current paths and the queue of fine roots until dismissal.
 cancelAnimationFrame(frame)
 frame=prev=0
 dlg.showModal()
 dlg.scrollTop=0
}
dlg.addEventListener('close',()=>{
 resizeIfNeeded()
 wake()
})
$('dialog button').onclick=()=>dlg.close()
dlg.onclick=e=>{
 const r=dlg.getBoundingClientRect()
 if(e.target===dlg&&(e.clientX<r.left||e.clientY<r.top))dlg.close()
}
$('#random').disabled=!posts.length
$('#random').onclick=()=>location.href=posts[Math.floor(Math.random()*posts.length)].url
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const hint=$('#hint'),statusText=$('#status')
const narrow=matchMedia('(max-width:960px)'),touch=matchMedia('(pointer:coarse)')
let W,H,X,Y,phone,frame=0,prev=0,seed,origin,fast=false
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const collar=$('#collar')
function fitCollar(size){
 const soil=$('#soil')
 soil.style.width=Math.min(size*1.38,W*(phone?.445:.72))+'px'
 soil.style.top=Y+'px'
 collar.style.width=size*.32+'px'
 collar.style.top=Y+'px'
 seed=874
 let grain=''
 for(let i=0;i<76;i++){
 const x=rand()*14-7,y=-13+rand()*10
 const end=x*(1+rand()*.84)
 grain+='<path d="M'+x+' '+y+' Q'+(x+rand()-.5)+' 0 '+end+' '+(2+rand()*2)+'" stroke="'+(i%3?'#34231b':'#efcf95')+'" opacity=".32" stroke-width="'+(.1+rand()*.43)+'"/>'
 }
 $('#fibres').innerHTML=grain
}
let pending=[],time=0,replaying=false,hovered=null
function wake(){if(!dlg.open&&!frame)frame=requestAnimationFrame(tick)}
function guide(g,goal=1){
 if(fast||dlg.open)return
 hovered=g
 for(const other of groups){
 if(!other.pinned)other.goal=other===g?Math.max(other.progress,goal):other.progress
 }
 if(g){hint.style.opacity=0;wake()}
}
function select(g){
 g.pinned=true
 g.el.setAttribute('aria-expanded','true')
 g.goal=1
 hint.style.opacity=0
 wake()
}
function button(g,tag){
 const b=document.createElement('button')
 b.className=tag?'tag':'node'
 b.textContent=tag||g.name
 const detail=document.createElement(tag?'sup':'small')
 detail.textContent=tag?g.items.filter(p=>p.tags.includes(tag)).length:g.label+' · '+g.items.length+' 篇'
 b.append(detail)
 b.onpointerenter=e=>{if(e.pointerType==='mouse'){guide(g)}}
 b.onpointerleave=()=>{if(hovered===g)guide(null)}
 b.onfocus=()=>{if(b.matches(':focus-visible'))guide(g)}
 b.onblur=()=>{if(hovered===g)guide(null)}
 b.onclick=()=>{
 if(!tag&&g.tags.length&&g.progress<1&&!g.pinned){select(g);return}
 openGroup(g,tag)
 }
 area.append(b)
 return b
}
// Fixed positions keep branches clear of the labels. All tags remain in the article panel.
for(const [index,g] of groups.entries()){
 g.el=button(g)
 g.tags=[...new Set(g.items.flatMap(p=>p.tags))].slice(0,index<2?2:3).map(tag=>({tag,el:button(g,tag)}))
}
const tree=$('#tree')
const roots=$('#roots'),batches=new Map()
function stroke(a,b,w,wood=false,scale=1,tag=false){
 const at=wood?Math.min(1,Math.hypot(b.x-X,b.y-Y)/(phone?23:39)):1
 const tone=tag?11:Math.round(at*10)
 w=(w+(wood?(1-at)*1.35:0))*scale
 const width=Math.max(.35,Math.round(w*4)/4)
 const key=width*1000+tone;let batch=batches.get(key)
 if(!batch){batch={width,tone,data:''};batches.set(key,batch)}
 const xy=p=>p.x.toFixed(1)+' '+p.y.toFixed(1)
 batch.data+='M'+xy(a)+'L'+xy(b)
 batch.dirty=true
}
// Batch by line weight, sealing each path after 4 KB to limit redraw work.
function flush(){
 for(const b of batches.values()){
 const {width,tone}=b
 if(!b.dirty)continue
 b.dirty=false
 if(!b.el){
 b.el=document.createElementNS('http://www.w3.org/2000/svg','path')
 b.el.setAttribute('stroke-width',width)
 b.el.setAttribute('stroke',tone===11?'#333332':tone<10?'rgb('+(107-tone*6)+','+(77-tone*3)+','+(54-tone)+')':width<.6?'#ababaa':width<1?'#828281':width<1.6?'#666':width<2.5?'#454545':'#292929')
 roots.append(b.el)
 }
 b.el.setAttribute('d',b.data)
 if(b.data.length>4096){b.el=null;b.data=''}
 }
}
// Fine lateral roots taper and fork as the parent advances.
function filament(p,angle,len,width,level,birth=time+120+rand()*320){
 const n=Math.ceil(len/2.5)
 for(let i=0;i<n;i++){
 angle+=(rand()-.5)*.58+.034*Math.cos(angle)
 const q={x:p.x+2.5*Math.cos(angle),y:p.y+2.5*Math.sin(angle)}
 if(q.y<Y+2||q.y>H-4||q.x<2||q.x>W-2||reserved(q))return
 const due=birth+i*19
 const w=width*(1-.85*i/n)
 if(replaying||fast||reduced.matches)stroke(p,q,w)
 else pending.push({due,p,q,w})
 if(level&&rand()<.2)filament(q,angle+(rand()<.5?1:-1)*.9,len*.32,width*.6,0,due+65+rand()*130)
 p=q
 }
}
let boxes=[]
function reserved(q){return boxes.some(b=>q.x>b.l&&q.x<b.r&&q.y>b.t&&q.y<b.b)}
// Interpolate broad bends first. Smaller irregularities follow the local normal.
function path(start,end,weight,tail=.14,via=[]){
 const knots=[start,...via.map(([x,y])=>({x:x*W,y:y*H})),end]
 const arr=[start]
 let bend=0,drift=0
 for(let i=0;i<knots.length-1;i++){
 const b=knots[i],c=knots[i+1],a=knots[i-1]||b,d=knots[i+2]||c
 const len=Math.max(1,distance(b,c)),n=Math.ceil(len/2.6)
 const nx=(b.y-c.y)/len,ny=(c.x-b.x)/len
 for(let j=1;j<=n;j++){
 const t=j/n
 const curve=k=>b[k]+t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k])))/2
 bend=.76*bend+(rand()-.5)*1.24
 drift=drift*.945+bend
 const off=(drift+(rand()-.5)*1.15)*Math.sin(Math.PI*t)**.46
 arr.push({x:curve('x')+nx*off,y:Math.max(Y+1,curve('y')+ny*off),seed:rand()*1e9})
 }
 }
 return {arr,weight,tail,at:0,phase:rand()*9}
}
function drawTo(r,f){
 const {arr,weight,tail}=r,n=arr.length-1
 while(r.at<Math.round(f*n)){
 const a=arr[r.at],b=arr[++r.at]
 seed=b.seed
 const w=weight*(1-(1-tail)*Math.pow(r.at/n,.69))*(.96+rand()*.08)
 const wood=arr[0]===origin
 // Keep the advancing tip narrow. Older segments thicken behind it.
 const lag=wood&&!fast&&!reduced.matches?Math.min(9,Math.floor(n*.35)):0
 if(!lag)stroke(a,b,w,wood,1,r.tag)
 else{
 const size=k=>weight*(1-(1-tail)*Math.pow(k/n,.69))
 stroke(a,b,w,true,.24)
 for(const offset of [3,6,9]){
 const k=r.at-offset
 if(k>0)stroke(arr[k-1],arr[k],size(k),true,offset/9)
 }
 }
 const patch=Math.sin(r.at*.093+r.phase)+.7*Math.sin(b.x*.037+b.y*.041)
 if((!wood||distance(b,origin)>16)&&rand()<.025+.25*Math.max(0,patch))filament(b,Math.atan2(b.y-a.y,b.x-a.x)+(rand()<.5?-1:1)*(.63+rand()*.68),(phone?27:52)*rand()+5,.52+rand()*.56,1)
 }
}
function place(o,x,y,upper=false){
 o.x=x*W;o.y=y*H
 o.el.classList.toggle('upper',upper)
 const h=o.el.offsetHeight,w=o.el.offsetWidth
 const side=o===groups[2]?-1:o===groups[3]?1:0
 const shift=side*(w/2+6)
 o.el.style.setProperty('--offset',-shift+'px')
 o.el.style.left=(o.x+shift)+'px';o.el.style.top=(o.y+(upper?-1:1)*h/2)+'px'
 boxes.push({l:o.x+shift-w/2,r:o.x+shift+w/2,t:o.y+(upper?-h:7),b:o.y+(upper?-6:h)})
}
function render(g){
 drawTo(g.root,Math.min(1,g.progress/.57))
 g.el.classList.toggle('live',g.progress>=.57)
 g.el.setAttribute('aria-expanded',String(g.pinned||g.progress>=1))
 for(const [i,t] of g.tags.entries()){
 const p=Math.max(0,Math.min(1,(g.progress-.57-i*.04)/.35))
 drawTo(t.root,p)
 t.el.classList.toggle('show',p===1)
 t.el.disabled=p<1
 }
 for(const r of g.sides)drawTo(r,Math.max(0,Math.min(1,(g.progress-r.delay)/(1-r.delay))))
}
function branches(g,r,count,from,duration,dir){
 const n=r.arr.length
 for(let i=0;i<count;i++){
 const index=Math.floor((n-1)*(.04+rand()*.91)),f=index/(n-1),p=r.arr[index]
 const horizontal=g===groups[0]||g===groups[1]
 let dx=(horizontal?dir*(.06+rand()*.16):(rand()-.46)*.28)*W
 let dy=(.035+rand()*.18)*H
 if(horizontal&&rand()<.29)dy=-rand()*.047*H
 if(!horizontal&&rand()<.26)dx=dir*.025*W
 let end={x:Math.min(.99*W,Math.max(.01*W,p.x+dx)),y:Math.max(Y+6,Math.min(.975*H,p.y+dy))}
 const side=path(p,end,(phone?.7:1)*(.8+rand()*1.3),.13,[
 [(p.x+(end.x-p.x)*(.2+.5*rand()))/W,Math.min(.96,(p.y+dy*rand())/H)]
 ])
 const stop=side.arr.findIndex((a,j)=>j>0&&reserved(a))
 if(stop>0)side.arr.length=stop
 side.delay=Math.min(.996,from+duration*f+.013+rand()*.025)
 g.sides.push(side)
 }
}
function layout(reset=false){
 cancelAnimationFrame(frame);frame=0;prev=0
 W=area.clientWidth;H=area.clientHeight;phone=narrow.matches;X=W*.5;Y=H*(phone?.337:.39)
 hint.textContent=phone||touch.matches?'轻点分类，展开下方标签':'缓缓移动指针，停留让根系生长'
 tree.style.top=Y+'px'
 const size=Math.min(W*.52,H*(phone?.219:.373))
 tree.style.width=size+'px'
 fitCollar(size)
 replaying=true;pending=[];hovered=null
 roots.replaceChildren();batches.clear()
 seed=276;origin={x:X,y:Y}
 if(reset){fast=false;hint.style.opacity=1}
 boxes=[]
 const coords=phone?[
 [[.15,.377],[.137,.447],[.244,.528]],
 [[.836,.389],[.862,.46],[.782,.541]],
 [[.346,.695],[.153,.76],[.201,.838],[.35,.924]],
 [[.67,.707],[.85,.77],[.785,.85],[.696,.932]]
 ]:[
 [[.185,.457],[.048,.497],[.112,.612]],
 [[.719,.445],[.94,.449],[.86,.614]],
 [[.308,.619],[.194,.687],[.319,.791],[.411,.91]],
 [[.595,.693],[.814,.68],[.705,.816],[.544,.922]]
 ]
 const routes=phone?[
 [[.415,.363],[.32,.357],[.263,.381]],[[.59,.376],[.694,.365],[.755,.396]],
 [[.435,.42],[.35,.492],[.392,.58]],[[.53,.43],[.605,.492],[.583,.574]]
 ]:[
 [[.463,.413],[.399,.409],[.352,.44],[.273,.421],[.241,.454]],
 [[.537,.43],[.609,.419],[.656,.458]],
 [[.473,.455],[.412,.49],[.39,.555],[.333,.571]],
 [[.524,.462],[.559,.513],[.571,.564],[.57,.622]]
 ]
 const mobileTags=[
 [[[.105,.413]],[[.262,.419],[.266,.476]]],
 [[[.892,.425]],[[.716,.427],[.692,.488]]],
 [[[.26,.741]],[[.321,.779]],[[.451,.78],[.459,.866]]],
 [[[.759,.747]],[[.676,.779]],[[.566,.802],[.567,.873]]]
 ]
 const tagRoutes=[
 [[[.115,.472],[.078,.451]],[[.183,.52],[.14,.546]]],
 [[[.778,.48],[.85,.459]],[[.734,.552],[.806,.557]]],
 [[[.245,.672]],[[.281,.699],[.335,.738]],[[.382,.652],[.368,.75],[.419,.817]]],
 [[[.647,.718],[.728,.681]],[[.646,.747],[.694,.754]],[[.559,.769],[.579,.827]]]
 ]
 // Place labels first so fine roots can grow around the text.
 groups.forEach((g,i)=>{
 const [center,...ends]=coords[i]
 place(g,...center,true)
 g.tags.forEach((t,j)=>place(t,...ends[j]))
 })
 for(const [i,g] of groups.entries()){
 seed=276+i*743
 const dir=i%2?1:-1
 g.root=path(origin,g,phone?3.9:5.6,.38,routes[i])
 g.sides=[]
 branches(g,g.root,phone?5:[9,6,11,7][i],0,.57,dir)
 for(const [j,t] of g.tags.entries()){
 t.root=path(g,t,(phone?2.05:2.85)*(j===0?1:.91),.49,phone?mobileTags[i][j]:tagRoutes[i][j])
 t.root.tag=true
 branches(g,t.root,phone?3:5,.57+j*.04,.35,dir)
 }
 // Independent laterals and a single winding taproot break the radial pattern.
 const runners=phone?[
 [[.03,.418],[.37,.391],[.245,.412]],
 [[.965,.431],[.62,.414],[.77,.427]],
 [[.46,.951],[.508,.46],[.447,.695],[.51,.771]],
 [[.71,.571],[.613,.455],[.67,.521]]
 ]:[
 [[.008,.561],[.455,.439],[.33,.476],[.275,.507],[.188,.495],[.067,.547]],
 [[.995,.533],[.562,.403],[.647,.466],[.747,.511],[.862,.493]],
 [[.472,.981],[.487,.487],[.51,.552],[.456,.668],[.486,.712],[.457,.808],[.5,.913]],
 [[.888,.574],[.574,.468],[.658,.514],[.793,.536]]
 ]
 const [end,...via]=runners[i]
 const tap=path(origin,{x:W*end[0],y:H*end[1]},(phone?.7:1)*[3.2,2.6,4.7,3.4][i],.09,via)
 tap.delay=.11;g.sides.push(tap)
 branches(g,tap,phone?6:[10,6,15,8][i],.11,.89,dir)
 if(reset||!g.progress){g.pinned=false;g.goal=g.progress=phone?.105:.032}
 if(!g.pinned)g.goal=g.progress
 g.speed=0
 render(g)
 }
 replaying=false;flush();update();wake()
}
function update(){
 const count=groups.filter(g=>g.progress>=1).length
 statusText.textContent=phone?(count?count+' / 4':posts.length+' 篇'):count?count+' / 4 · 点击标签阅读':'沿根探索 · '+posts.length+' 篇文章'
 $('#all').disabled=count===4
 $('#all').style.opacity=count===4?.4:1
}
function tick(now){
 frame=0
 const dt=prev?Math.min(35,now-prev):16
 prev=now
 let more=false
 time+=dt
 for(const g of groups){
 if(g.progress>=g.goal){g.speed=0;continue}
 const duration=fast?1550:Math.min(3920,3250+g.root.arr.length*4)
 g.speed+=(1-g.speed)*(1-Math.exp(-dt/180))
 g.progress=Math.min(g.goal,g.progress+(reduced.matches?1:dt*(fast?1:g.speed)/duration))
 render(g)
 if(g.progress===1)update()
 if(g.progress<g.goal)more=true
 }
 let keep=0
 for(const s of pending){
 if(s.due<=time||fast)stroke(s.p,s.q,s.w)
 else pending[keep++]=s
 }
 pending.length=keep
 flush()
 if(more||keep)wake()
 else prev=0
}
function move(e){
 if(e.pointerType==='touch')return
 const rect=area.getBoundingClientRect(),p={x:e.clientX-rect.left,y:e.clientY-rect.top}
 for(const item of groups)item.el.classList.toggle('near',distance(p,item)<65)
 if(e.target.closest('button')){return}
 if(p.y<Y||reserved(p)){guide(null);return}
 const radius=distance(origin,p)
 if(radius<12){guide(null);return}
 // The pointer steers growth without drawing a second trail.
 const angle=q=>Math.atan2(q.y-Y,q.x-X)
 const g=groups.reduce((a,b)=>Math.abs(angle(p)-angle(a))<Math.abs(angle(p)-angle(b))?a:b)
 const near=distance(p,g)
 const ratio=radius/distance(origin,g)
 guide(g,near<46?1:Math.min(1,ratio*.66))

}
area.onpointermove=move
area.onpointerdown=move
area.onclick=e=>{
 if(e.target.closest('button')||(!phone&&!touch.matches))return
 const rect=area.getBoundingClientRect(),p={x:e.clientX-rect.left,y:e.clientY-rect.top}
 if(p.y<Y)return
 const g=groups.reduce((a,b)=>distance(p,a)<distance(p,b)?a:b)
 if(distance(g,p)<35)g.el.click()
}
area.onpointerleave=()=>{groups.forEach(g=>g.el.classList.remove('near'));guide(null)}
$('#all').onclick=()=>{fast=true;groups.forEach(select)}
$('#reset').onclick=()=>layout(true)
// Ignore scrollbar changes while the panel is open. A real viewport resize
// is applied once on close, after the original scrollbar has returned.
function resizeIfNeeded(){
 if(dlg.open)return
 if(area.clientWidth!==W||area.clientHeight!==H||phone!==narrow.matches)layout()
}
new ResizeObserver(resizeIfNeeded).observe(area)
document.fonts.ready.then(()=>{if(!dlg.open)layout()})
layout(true)

})()
