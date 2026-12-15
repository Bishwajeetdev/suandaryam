const $=(s,e=document)=>e.querySelector(s),all=(s,e=document)=>Array.from(e.querySelectorAll(s)),root=document.body.dataset.root, money=n=>'₹'+(n/100).toLocaleString('en-IN'), safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const open=id=>{let d=document.getElementById(id);if(!d.open)d.showModal();return d}
function warn(msg){let t=$('#toast');($('dialog[open]:last-of-type')||all('dialog[open]').at(-1)||document.body).append(t);t.textContent=msg;clearTimeout(t.timer);t.timer=setTimeout(()=>t.textContent='',3500)}
async function api(path,data){let r=await fetch(root+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{});let j=await r.json();if(!r.ok)throw Error(j.description||'Please try again');return j}
async function cart(path,data,now=false){
 let note=($('.cartpage textarea')||$('#basket textarea'))?.value
 let r=await api('cart/'+path+'.js',{...data,sections:'bag'})
 if(now){location.assign(root+'checkout');return}
 let markup=r.sections?.bag||await fetch(root+'cart?section_id=bag').then(r=>r.text())
 for(let m of all('#basket .mount,.cartpage')){m.innerHTML=markup;if(note&&$('textarea',m))$('textarea',m).value=note}
 for(let n of all('[data-count]')){n.textContent=$('#basket [data-size]').dataset.size;if(n.tagName==='SUP')n.parentNode.setAttribute('aria-label','Shopping bag, '+n.textContent+' items')}
 if($('#quick').open)$('#quick').close()
 open('basket');hearts()
 if(data.discount)warn(r.discount_codes?.some(d=>d.applicable)?'Code accepted · '+money(r.total_discount)+' total savings':'Check code and eligibility')
}
const stored=()=>JSON.parse(localStorage.getItem('sau-love')||'[]')
function hearts(){const saved=new Set(stored());for(let h of all('[data-heart]'))h.setAttribute('aria-pressed',saved.has(h.dataset.heart))}
hearts()
$('.navcopy').innerHTML=$('.nav').innerHTML
addEventListener('scroll',()=>document.body.classList.toggle('scrolled',scrollY>15))
function closeMenus(except){all('.nav details[open]').forEach(d=>{if(d!==except)d.open=false})}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus()})
document.addEventListener('change',e=>{
 let s=e.target;if(!s.matches('.buy select'))return
 let f=s.form,v=s.selectedOptions[0].dataset,sold=v.stock!=='true'
 $('[data-price]',f).textContent=money(v.price);$('[data-mrp]',f).textContent=+v.mrp>+v.price?money(v.mrp):'';$('[data-off]',f).textContent=+v.mrp>+v.price?Math.floor(100-100*v.price/v.mrp)+'% off':''
 all('[data-add],[name=now]',f).forEach(b=>b.hidden=sold);$('[data-notify]',f).hidden=!sold
 if(f.closest('.info')){let u=new URL(location.href);u.searchParams.set('variant',s.value);if(u.protocol.startsWith('http'))history.replaceState({},'',u)} if(v.img){let box=f.closest('[data-item]');let slide=$('[data-media="'+v.img+'"]',box);if(slide)slide.parentNode.scrollLeft=slide.offsetLeft;else if(v.url&&$('.photo img',box)){let img=$('.photo img',box);img.removeAttribute('srcset');img.src=v.url}}
})
document.addEventListener('submit',async e=>{
 if(!e.target.matches('.buy'))return;e.preventDefault();let f=e.target,b=e.submitter||$('[data-add]',f);if(b.hidden||b.disabled)return;b.disabled=true
 try{await cart('add',{items:[{id:Number(f.elements.id.value),quantity:Number(f.elements.quantity?.value||1)}]},b.name==='now')}catch(err){warn(err.message)}finally{b.disabled=false}
})
document.addEventListener('click',async e=>{
 closeMenus(e.target.closest('.nav details'))
 let b=e.target.closest('button,dialog');if(!b)return;let d=b.dataset
 try{
 if(d.open){open(d.open);if(d.open==='search')$('#search input').focus()}
 if(d.close!=null||e.target===b&&b.tagName==='DIALOG'&&e.clientX<b.getBoundingClientRect().left)b.closest('dialog').close()
 if(d.heart){let a=stored();if(a.includes(d.heart)){a=a.filter(x=>x!==d.heart);b.closest('#saved .card')?.remove()}else a.push(d.heart);localStorage.setItem('sau-love',JSON.stringify(a));hearts();if($('#saved')&&!a.length)$('#saved').textContent='Your wishlist is empty.'}
 if(d.step){let q=$('input',b.parentNode);q.value=Math.max(1,+q.value+Number(d.step))}
 if(d.notify){open('notify');$('#Stock [type=hidden][name="contact[body]"]').value='Restock request: '+d.notify+' variant '+b.form.elements.id.value}
 if(d.change){b.disabled=true;await cart('change',{id:b.parentNode.dataset.key,quantity:+d.change})}
 if(d.code!=null)await cart('update',{discount:b.form.elements.discount.value,note:b.form.elements.note.value})
 if(d.quick){let m=$('.mount',open('quick'));m.textContent='Loading…';try{m.innerHTML=await section(d.quick,'quick');hearts()}catch{m.innerHTML='<a class=btn>Open product</a>';m.firstChild.href=d.quick}}
 if(d.zoom){let m=$('.mount',open('zoom'));m.replaceChildren(new Image());m.firstChild.src=d.zoom;m.firstChild.alt=b.querySelector('img').alt}
 if(d.group){b.disabled=true;await cart('add',{items:d.group.split(',').filter(Boolean).map(id=>({id:+id,quantity:1}))})}
 }catch(err){warn(err.message)}finally{if(b.hasAttribute('data-group')||b.hasAttribute('data-change'))b.disabled=false}
})
async function section(url,id){let u=new URL(url,location.href);u.searchParams.set('section_id',id);let r=await fetch(u);if(!r.ok)throw Error('Unable to load. Please retry.');return r.text()}
let timer,seq=0,input=$('#search input'),terms=all('#search .chips a')
setInterval(()=>{if(terms.length)input.placeholder='Search for '+terms[seq++%terms.length].textContent},2400)
input.oninput=()=>{clearTimeout(timer);let q=input.value.trim(),m=$('#results');m.replaceChildren();if(q)timer=setTimeout(async()=>{
 try{let {resources:{results:r}}=await api('search/suggest.json?resources[type]=product,collection,page&q='+encodeURIComponent(q));if(q!==input.value.trim())return
 m.innerHTML=[...r.products,...r.collections,...r.pages].map(x=>'<a class="mini" href="'+safe(x.url)+'">'+(x.image?'<img alt="" src="'+safe(x.image)+'">':'')+safe(x.title)+(x.price?' · '+money(x.price*100):'')+'</a>').join('')||'No matches'
 }catch{m.textContent='Press Search for full results.'}},250)}
if($('#saved')){let a=stored();$('#saved').innerHTML=a.length?(await Promise.all(a.map(h=>section(root+'products/'+encodeURIComponent(h),'single').catch(()=>'')))).join(''):'Your wishlist is empty.';hearts()}

function setupHero(s){
 if(s.classList.contains('ready'))return
 const slides=all('.campaign-item',s),dots=all('[data-dot]',s),control=$('[data-pause]',s),motion=matchMedia('(prefers-reduced-motion:reduce)')
 if(!slides.length)return
 let index=0,paused=motion.matches,timer,start
 const schedule=()=>{
  clearTimeout(timer)
  if(!paused&&slides.length>1&&s.isConnected)timer=setTimeout(()=>{
   if(!s.isConnected)return
   if(!document.hidden&&!s.querySelector('.campaign-item:focus-visible')&&!$('dialog[open]'))go(index+1)
   else schedule()
  },6000)
 }
 function go(n){
  index=(n+slides.length)%slides.length
  slides.forEach((slide,k)=>{
   slide.hidden=false
   slide.inert=k!==index
   slide.classList.toggle('current',k===index)
   slide.setAttribute('aria-hidden',k!==index)
   dots[k].setAttribute('aria-pressed',k===index)
  })
  schedule()
 }
 function pause(value){
  paused=value;control.textContent=paused?'▷':'Ⅱ'
  control.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow')
  schedule()
 }
 dots.forEach((b,k)=>b.onclick=()=>go(k))
 control.onclick=()=>pause(!paused)
 s.addEventListener('keydown',e=>{
  if(e.target.closest('dialog'))return
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();go(index+(e.key==='ArrowRight'?1:-1));dots[index].focus({preventScroll:true})}
 })
 s.addEventListener('touchstart',e=>{start=e.touches.length===1&&!e.target.closest('dialog')?e.touches[0]:null},{passive:true})
 s.addEventListener('touchend',e=>{
  if(!start)return
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.6)go(index+(dx<0?1:-1))
  start=null
 },{passive:true})
 slides.forEach(item=>{
  const backdrop=item.querySelector('picture').cloneNode(true)
  backdrop.className='campaign-fill'
  backdrop.setAttribute('aria-hidden','true')
  item.prepend(backdrop)
 })
 // Reserve space for both navigation bars and the slideshow controls.
 const fitHero=()=>{
  const bars=[...document.querySelectorAll('.bar,.mast,.nav,.bottom'),s.querySelector('.campaign-nav')]
  const height=bars.reduce((sum,el)=>sum+(el?.getBoundingClientRect().height||0),0)
  s.style.setProperty('--reserved-height',Math.ceil(height)+2+'px')
 }
 const sizeObserver=new ResizeObserver(fitHero)
 document.querySelectorAll('.bar,.mast,.nav,.bottom').forEach(el=>sizeObserver.observe(el))
 sizeObserver.observe(s.querySelector('.campaign-nav'))
 fitHero()
 window.addEventListener('store:home',schedule)
 const preference=()=>pause(motion.matches)
 motion.addEventListener('change',preference)
 s.classList.add('ready');go(0);preference()
 s.addEventListener('shopify:block:select',e=>{let k=slides.indexOf(e.target.closest('.campaign-item'));if(k>=0){go(k);pause(true)}})
 s.closest('.shopify-section')?.addEventListener('shopify:section:unload',()=>{sizeObserver.disconnect();clearTimeout(timer);window.removeEventListener('store:home',schedule);motion.removeEventListener('change',preference)})
}
all('[data-slider]').forEach(setupHero)
document.addEventListener('shopify:section:load',e=>all('[data-slider]',e.target).forEach(setupHero))

for(let m of all('.module')){
 all('[data-tab],[data-filter]',m).forEach(b=>b.onclick=()=>{
 all('.tabs button',m).forEach(x=>x.setAttribute('aria-pressed',x===b))
 if(b.dataset.tab)all('[data-panel]',m).forEach((p,i)=>p.hidden=i!==+b.dataset.tab)
 else{all('[data-kind]',m).forEach(x=>x.hidden=!['all',x.dataset.kind].includes(b.dataset.filter));$('[data-empty]',m).hidden=!!$('[data-kind]:not([hidden])',m)}
 })
 all('[data-move]',m).forEach(b=>b.onclick=()=>{let r=$('.rail',b.closest('[data-panel]')||m),card=$(':scope > :not([hidden])',r);if(!card)return;let x=r.scrollLeft+b.dataset.move*(card.offsetWidth+16);if(x< -1)x=r.scrollWidth;else if(b.dataset.move==='1'&&r.scrollLeft+r.clientWidth>=r.scrollWidth-2)x=0;r.scrollTo({left:x,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})})
 let spend=$('[data-spend]',m);if(spend){spend.oninput=()=>all('[data-threshold]',m).forEach(t=>{let n=t.dataset.threshold-spend.value;$('strong',t).textContent=n>0?'Add '+money(n*100):'Unlocked'});spend.oninput()}
}
document.addEventListener('click',async e=>{
 let b=e.target.closest('[data-thumb],[data-variant],[data-next]');if(!b)return
 if(b.hasAttribute('data-thumb')){let r=$('.slides',b.closest('.gallery'));r.scrollTo({left:r.clientWidth*b.dataset.thumb,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})}
 if(b.dataset.variant){let v=$('.buy select',b.closest('[data-item]'));v.value=b.dataset.variant;v.dispatchEvent(new Event('change',{bubbles:true}))}
 if(b.hasAttribute('data-next')){e.preventDefault();try{let r=await fetch(b.href);if(!r.ok)throw Error();let doc=new DOMParser().parseFromString(await r.text(),'text/html'),g=$('[data-grid]');g.append(...$('[data-grid]',doc).children);g.append(...all('.sold',g));let n=$('[data-next]',doc);if(n)b.href=n.href;else b.remove();hearts()}catch{location.href=b.href}}
})
for(let s of all('.sorting select[name=sort_by]'))s.onchange=()=>s.form.requestSubmit()
for(let s of all('.compare input'))s.oninput=()=>s.parentNode.style.setProperty('--cut',s.value+'%')
if($('[data-recommend]')){
 let m=$('[data-recommend]');fetch(m.dataset.recommend).then(r=>r.ok?r.text():'').then(s=>{m.innerHTML=s;hearts()}).catch(()=>{})
}
for(let c of all('[data-country]'))if(c.dataset.country)c.value=c.dataset.country
for(let d of all('#early,#vote'))setTimeout(()=>{if(!sessionStorage.getItem('promo')&&!$('dialog[open]')){open(d.id);sessionStorage.setItem('promo',d.id)}},1000*Number(d.dataset.delay||25))
const otp=$('#otp')
$('#account').addEventListener('toggle',()=>{
 let provider=window.SaundaryamAuth;if(!provider||otp.children.length)return
 let phone,token,challenge
 function stage(html,label,fn){
 otp.innerHTML='<form>'+html+'<button class="btn wide">'+label+'</button></form>'
 $('form',otp).onsubmit=async e=>{e.preventDefault();let b=e.submitter;b.disabled=true;try{await fn(Object.fromEntries(new FormData(e.target)))}catch(err){warn(err.message)}finally{b.disabled=false}}
 }
 async function send(){challenge=await provider.send(phone)
 stage('<label>Four-digit code<input required name="code" pattern="[0-9]{4}" inputmode="numeric" autocomplete="one-time-code"></label><button type="button" id="resend" disabled>Resend in 30</button>','Verify',async data=>{
 token=await provider.verify(challenge,data.code);clearInterval(timer)
 stage('<h3>One last step</h3><label>Name<input required name="name"></label><label>Email<input type="email" required name="email"></label><label>Gender (optional)<input name="gender"></label>','Finish',async profile=>{await provider.finish(token,profile);location.reload()})
 })
 let b=$('#resend'),n=30,timer=setInterval(()=>{b.textContent=--n?'Resend in '+n:'Resend';if(!n){b.disabled=false;clearInterval(timer)}},1000)
 b.onclick=()=>send().catch(e=>warn(e.message))
 }
 stage('<label>Phone<input name="phone" type="tel" autocomplete="tel" required></label>','Send code',data=>{phone=data.phone;return send()})
})
document.addEventListener('change',e=>{if(e.target.matches('textarea[name=note]')){let note=e.target.value;all('textarea[name=note]').forEach(t=>t.value=note);api('cart/update.js',{note}).catch(()=>warn('Could not save note. Please retry.'))}})
document.addEventListener('click',e=>{let d=e.target;if(d.tagName==='DIALOG'){let r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})
for(let g of all('.gallery .slides'))g.addEventListener('scroll',()=>all('video',g).forEach(v=>{if(Math.abs(v.parentElement.offsetLeft-g.scrollLeft)>g.clientWidth/2)v.pause()}))
let initial=$('.info select');if(initial&&location.search.includes('variant='))initial.dispatchEvent(new Event('change',{bubbles:true}))
for(let t of all('.nav details'))t.addEventListener('focusout',e=>{if(e.relatedTarget&&!t.contains(e.relatedTarget))t.open=false})


// Shared interactions for storefront sections and the offline preview.
function bindShopping(scope){
 for(const g of scope.querySelectorAll('.gallery:not([data-bound])')){
  g.dataset.bound='true'
  const r=$('.slides',g),thumbs=all('[data-thumb]',g),count=thumbs.length
  if(!count)continue
  const page=()=>Math.round(r.scrollLeft/Math.max(1,r.clientWidth))
  function select(n){thumbs[(n+count)%count]?.click()}
  for(const b of all('[data-skip]',g))b.onclick=()=>select(page()+Number(b.dataset.skip))
  r.addEventListener('keydown',e=>{
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();select(page()+(e.key==='ArrowRight'?1:-1))}
  })
  function show(){
   let n=page()
   thumbs.forEach((b,i)=>b.setAttribute('aria-pressed',i===n))
   if($('output',g))$('output',g).textContent=(n+1)+' / '+count
   all('video',r).forEach(v=>{if(!r.children[n]?.contains(v))v.pause()})
  }
  r.addEventListener('scroll',show,{passive:true})
  show()
 }
 for(const page of scope.querySelectorAll('.product:not([data-bound])')){
  page.dataset.bound='true'
  const v=$('.info select',page),sticky=$('[data-sticky]',page)
  if(!v)continue
  function syncVariant(){
   let opt=v.selectedOptions[0]
   all('[data-variant]',page).forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.variant===v.value))
   if(sticky){
    sticky.textContent=(opt.dataset.stock==='true'?'Add to cart':'Notify me')+' · '+money(opt.dataset.price)
    sticky.onclick=()=>$('.info .buy button.wide:not([hidden])',page)?.click()
   }
  }
  v.addEventListener('change',syncVariant);syncVariant()
  all('a[href^="#"]',page).forEach(a=>a.addEventListener('click',()=>{
   const target=document.getElementById(a.hash.slice(1))
   if(target?.tagName==='DETAILS')target.open=true
  }))
  const body=$('.prose',page)
  if(body&&body.scrollHeight>340){
   let more=document.createElement('button');more.className='expand';more.textContent='Read more ↓'
   more.setAttribute('aria-expanded','false');body.classList.add('short');body.after(more)
   more.onclick=()=>{let short=body.classList.toggle('short');more.textContent=short?'Read more ↓':'Show less ↑';more.setAttribute('aria-expanded',!short);if(short)body.scrollIntoView({block:'start'})}
  }
 }
 for(const rail of scope.querySelectorAll('.rail:not([data-bound])')){
  rail.dataset.bound='true';rail.tabIndex=0
  if(rail.parentElement.querySelector(':scope > .row [data-move],:scope > .story-nav'))continue
  const controls=document.createElement('div');controls.className='pager'
  controls.innerHTML='<button aria-label="Previous items">←</button><button aria-label="Next items">→</button>'
  rail.after(controls)
  const [prev,next]=controls.children
  const update=()=>{controls.hidden=rail.scrollWidth<=rail.clientWidth+2;prev.disabled=rail.scrollLeft<2;next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2}
  for(const b of controls.children)b.onclick=()=>rail.scrollBy({left:(b===prev?-1:1)*((rail.firstElementChild?.offsetWidth||150)+16),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
  rail.addEventListener('scroll',update,{passive:true})
  controls.hidden=true;new ResizeObserver(update).observe(rail)
 }
}
bindShopping(document)
for(const host of [$('#main'),$('#quick .mount'),$('#basket .mount')].filter(Boolean)){
 new MutationObserver(entries=>{if(entries.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches('.gallery,.product,.rail')||n.querySelector('.gallery,.product,.rail')))))bindShopping(host)}).observe(host,{childList:true,subtree:true})
}
document.addEventListener('shopify:section:load',e=>bindShopping(e.target))

const header=document.getElementById('shopify-section-header')
if(header)new ResizeObserver(()=>document.documentElement.style.setProperty('--mast',header.offsetHeight+'px')).observe(header)
// Store finish
document.body.id='top'
document.addEventListener('click',event=>{
 const back=event.target.closest('.back-top')
 if(back){event.preventDefault();window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});$('.skip').focus({preventScroll:true})}
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.activeElement.closest('.nav details'))document.activeElement.closest('details').querySelector('summary').focus()
})
for(const el of all('[data-close]'))if(!el.hasAttribute('aria-label'))el.setAttribute('aria-label','Close dialog')
for(const input of all('.buy input[name=quantity]'))input.addEventListener('change',()=>{input.value=String(Math.max(1,Math.floor(Number(input.value)||1)))})

