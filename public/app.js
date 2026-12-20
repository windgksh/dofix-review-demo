import {classify} from './impact-model.js?v=10'
import {enableReviews} from './pet-review.js?v=2'
const $=s=>document.querySelector(s)
const modal=$('dialog'),body=$('#body'),notes=$('#notes'),drop=$('#drop')
const sample={photo:'meadow.webp',title:'A fresh start for Milo',story:'Milo loves a good run and a gentle ear scratch. Help his shelter cover warm meals and a safe place to sleep while he waits for a family.',caption:'A warm bed and a full bowl for Milo. Can you help with a meal or share his story?',prompt:"A continuous low-angle wildlife tracking shot. A single small shaggy caramel and white terrier with a red bandana bounds joyfully toward the viewer through the golden meadow. The camera smoothly tracks backwards at his speed, keeping his whole body centered. His front paws reach out then touch down in a natural rhythmic gallop, his soft floppy ears bounce, the knot of his red scarf flutters and he pants happily. The white daisies sway past the lens as warm sunlight catches individual hairs. The same dog's markings and face remain consistent. Soft breeze in the grass, quick soft paw sounds, distant birdsong. No speech or music.",example:true}
let current,photo,examplePhoto,loading=false
function preview(item){
 current=item
 $('#publish').hidden=!!item.example
 $('#play').hidden=!(item.example||item.url)
 $('#cover').src=item.photo
 $('#cover').alt=item.example?'AI illustration of Milo playing in a meadow':'Shelter photo'
 $('#tag').textContent=item.example?'Example campaign':'Campaign draft'
 $('#category').textContent=item.example?'Shelter care':'Support this pet'
 $('#headline').textContent=item.title
 $('#story').textContent=item.story
 $('#credit').textContent=item.example?'AI-generated image and video · Fictional campaign':item.url?'Original photo · AI-generated video':item.free?'Browser preview · Check facts before sharing':'Provided photo · Review AI copy before sharing'
}
preview({...sample})
function display(html){
 body.innerHTML=html
 const heading=body.querySelector('h2')
 modal.setAttribute('aria-label',heading?.textContent||'Campaign studio')
 if(!modal.open)modal.showModal()
 if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
 modal.scrollTop=0
}
$('#close').onclick=()=>modal.close()
modal.onclose=()=>{if(!modal.open)body.replaceChildren()}
modal.onclick=e=>{if(e.target===modal)modal.close()}
$('#how').onclick=()=>display('<h2>How it works</h2><p>1. Choose one clear pet photo you have permission to use. Add a name, a little personality and a specific need in your language. GPT writes in English.</p><p>2. Free care plans use an English text classifier in the browser. Paid generation sends the resized photo and notes to OpenAI. You’ll get a fundraising story, social caption and an English prompt for LTX-2.5. Video mode also sends the photo and prompt to a rented Vast.ai GPU. The server deletes the GPU after download, then stores the clip on Cloudflare R2. Anyone with the link can view it.</p><p>3. Check the facts and save a private draft on this browser. Removing a draft does not remove a stored clip. No donations are collected.</p>')
const labels={food:'Food',medical:'Vet care',shelter:'Shelter',general:'General care'}
const explainNeed=p=>({
  no_cue:'What needs funding? Choose an expense in your plan.',
  uncertain_or_settled:'Some costs may already be covered. Check which expenses remain.',
  multiple_needs:'Several needs mentioned. Add a line for each expense still due.',
  single_need:'Suggested budget · '+labels[p.category]+' · You can change this.'
})[p.reason]||'Check the expense category in your plan.'
notes.oninput=()=>{
 $('#count').textContent=notes.value.length+' / 600'
 const suggestion=$('#suggest')
 suggestion.hidden=notes.value.trim().length<4
 if(!suggestion.hidden){
   const prediction=classify(notes.value)
   suggestion.textContent=explainNeed(prediction)
 }
}
drop.onclick=()=>$('#file').click()
drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')}
drop.ondragleave=()=>drop.classList.remove('over')
drop.ondrop=e=>{e.preventDefault();drop.ondragleave();if(!loading)selectPhoto(e.dataTransfer.files[0])}
$('#file').onchange=e=>selectPhoto(e.target.files[0])
function lock(on){
 loading=on
 for(const el of $('#studio').elements)el.disabled=on
 $('#textOnly').disabled=on
 $('#free').disabled=on
}
function showPhoto(src){
 photo=src
 drop.innerHTML='<img alt="Selected photo"><span>Photo ready<small><u>Change photo</u></small></span>'
 drop.firstChild.src=photo
}
async function resizePhoto(file){
 try{
 if(file.size>10485760||!['image/jpeg','image/webp','image/png'].includes(file.type))throw Error()
 const img=await createImageBitmap(file)
 const c=document.createElement('canvas'),ctx=c.getContext('2d')
 const scale=Math.min(1,1200/Math.max(img.width,img.height))
 c.width=Math.max(1,Math.round(img.width*scale))
 c.height=Math.max(1,Math.round(img.height*scale))
 ctx.fillStyle='#ffda49';ctx.fillRect(0,0,c.width,c.height)
 ctx.drawImage(img,0,0,c.width,c.height)
 img.close()
 return c.toDataURL('image/jpeg',.86)
 }catch{throw Error('Choose a valid JPG, PNG or WebP up to 10 MB.')}
}
enableReviews({button:$('#review-models'),display,body,dialog:modal,photo:()=>photo===examplePhoto?null:photo,resize:resizePhoto,choose:showPhoto})
async function selectPhoto(file){
 if(!file||loading)return
 $('#error').textContent=''
 lock(true)
 try{
 const src=await resizePhoto(file)
 showPhoto(src)
 return src
 }catch{$('#error').textContent='Choose a valid JPG, PNG or WebP up to 10 MB.'}
 finally{lock(false);$('#file').value=''}
}
$('#sample').onclick=async e=>{
 const trigger=document.activeElement===e.currentTarget?e.currentTarget:null
 examplePhoto=await selectPhoto(await (await fetch('meadow.webp')).blob())
 notes.value='Milo is a rescue terrier who loves running and ear scratches. Our shelter needs help paying for his food and a safe bed while he waits for adoption.'
 notes.oninput()
 preview({...sample})
 if(trigger&&document.activeElement===document.body)trigger.focus()
}
async function authorize(){
 const session=await fetch('/session',{cache:'no-store'})
 if(session.ok&&(await session.json()).authenticated)return true
 display('<h2>Unlock the studio</h2><p>Enter your studio key to publish a campaign or use paid AI tools.</p><form id="login"><label>Studio key<input required type="password" autocomplete="current-password" maxlength="128"></label><p role="alert"></p><button class="primary">Continue</button></form>')
 return new Promise(resolve=>{
   let unlocked=false
   modal.addEventListener('close',()=>resolve(unlocked),{once:true})
   $('#login').onsubmit=async e=>{
     e.preventDefault()
     const form=e.currentTarget
     try{
      const r=await fetch('/unlock',{method:'POST',body:form.querySelector('input').value})
      if(!r.ok)throw Error()
      unlocked=true
      modal.close()
     }catch{form.querySelector('p').textContent='Could not unlock the studio. Check your key.'}
   }
 })
}
async function draft(){
 if(!photo||!notes.value.trim()){ $('#error').textContent='Add a pet photo and a short description first.';return }
 $('#error').textContent=''
 lock(true)
 $('.primary span').textContent='Writing your campaign…'
 try{
 if(!await authorize())return
 const r=await fetch('/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({photo,notes:notes.value})})
 if(!r.ok)throw Error(r.status===422?'Choose a clear photo of a pet.':'Could not generate a campaign. Try again in a moment.')
 preview({...await r.json(),photo,id:crypto.randomUUID()})
 $('#result').scrollIntoView({block:'nearest'})
 review()
 }catch(e){$('#error').textContent=e.message}
 finally{lock(false);$('.primary span').textContent='Create campaign + video'}
}
const drafts=()=>JSON.parse(localStorage.getItem('campaigns')||'[]')
function save(){
 const list=drafts().filter(d=>d.id!==current.id)
 try{localStorage.setItem('campaigns',JSON.stringify([current,...list]));$('#save').textContent='Saved ✓'}
 catch{$('#save').textContent='Storage full. Remove a draft.'}
}
function review(video=false){
 display('<h2>'+(video?'LTX-2.5 video prompt':'Campaign preview')+'</h2>')
 if(!video){
  const img=new Image()
  img.src=current.photo
  img.alt=current.example?'AI-generated example':'Uploaded photo'
  body.append(img)
 }
 const keys=video?['prompt']:['title','story','caption']
 for(const k of keys){
  const label=document.createElement('label')
  label.style.display='block'
  label.textContent={title:'Headline',story:'Fundraising story',caption:'Social post',prompt:'Imagined scene · LTX-2.5'}[k]
  const field=document.createElement('textarea')
  field.value=current[k]
  if(k==='title')field.style.minHeight='65px'
  if(k==='prompt')field.style.minHeight='230px'
  field.oninput=()=>{current[k]=field.value;preview(current);$('#save').textContent='Save draft'}
  label.append(field);body.append(label)
 }
 body.insertAdjacentHTML('beforeend','<button class="action" id="copy">Copy text</button><button class="action" id="save">Save draft</button><button class="action" id="switch"></button>')
 $('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(keys.map(k=>current[k]).join('\n\n'));$('#copy').textContent='Copied ✓'}
  catch{$('#copy').textContent='Select and copy the text'}
 }
 $('#switch').textContent=video?'Campaign':'Video prompt'
 $('#switch').onclick=()=>review(!video)
 $('#save').onclick=()=>{if(!current.id)current.id=crypto.randomUUID();save()}
}
$('#expand').onclick=$('#view').onclick=()=>review()
$('#video').onclick=()=>review(true)
$('#drafts').onclick=()=>{
 const items=drafts()
 display('<h2>My drafts</h2><p>'+(items.length?'Saved on this browser.':'Open a campaign and select Save draft to keep it here.')+'</p>')
 for(const d of items){
  const row=document.createElement('div')
  row.className='row'
  const open=document.createElement('button'),remove=document.createElement('button')
  open.textContent=d.title||'Untitled'
  open.onclick=()=>{preview(d);review()}
  remove.textContent='Remove'
  remove.onclick=()=>{if(confirm('Remove this draft from this browser? Any shared R2 video stays online.')){if(d.id===localStorage.getItem('latestJob')){setJob('');localStorage.removeItem('jobPhoto')} localStorage.setItem('campaigns',JSON.stringify(drafts().filter(x=>x.id!==d.id)));$('#drafts').click()}}
  row.append(open,remove);body.append(row)
 }
}

function play(item){
 const url=item.example?'https://cdn.kaidan.world/pet/videos/7433f1cf-7065-44be-8e9f-282556600f81.mp4':item.url
 if(!url || (!item.example&&!/^https:\/\/cdn\.kaidan\.world\/pet\/videos\/[0-9a-f-]+\.mp4$/.test(url)))return
 display('<video controls autoplay playsinline aria-label="AI-generated pet video"></video><div class="row"><small>AI-generated with LTX-2.5</small><a class="action" target="_blank" rel="noopener">Open MP4 ↗</a></div>')
 const video=body.querySelector('video')
 video.poster=item.photo
 video.src=url
 const link=body.querySelector('a')
 link.href=url

}
$('#play').onclick=()=>play(current)

const phases={
 prompt:['Writing your campaign',1],searching:['Finding a GPU',2],
 renting:['Renting a GPU',3],connecting:['Starting the GPU',3],
 models:['Preparing LTX-2.5',4],rendering:['Generating your video',5],
 downloading:['Checking the video',6],releasing:['Deleting the GPU',7],
 uploading:['Saving to Cloudflare R2',7],done:['Your video is ready',8],
 failed:['Video job stopped',0],cancelled:['Cancelled',0]
}
const activity=$('#activity')
function running(on){
 lock(on)
 $('#studio').classList.toggle('running',on)
 $('.studio-actions').hidden=on
}
const message=$('#error')
const request=(url,method='POST',data)=>fetch(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(20000)})
function setJob(id){
 try{localStorage.setItem('latestJob',id)}catch{}
}
function archive(item){
 try{
  const list=drafts().filter(d=>d.id!==item.id)
  localStorage.setItem('campaigns',JSON.stringify([item,...list]))
 }catch{message.textContent='Browser storage is full. Keep the MP4 link before leaving.'}
}
async function monitor(id,image){
 running(true)
 activity.hidden=false
 $('#retry').hidden=$('#openClip').hidden=true
 $('#cancel').disabled=false
 $('#cancel').onclick=async()=>{
   $('#cancel').disabled=true
   try{
     const r=await request('/jobs/'+id,'DELETE')
     if(!r.ok)throw Error()
     $('#stage').textContent='Cancelling…'
   }catch{$('#cancel').disabled=false;message.textContent='Could not cancel. Please try again.'}
 }
 let item
 for(;;){
  try{
   const res=await fetch('/jobs/'+id,{signal:AbortSignal.timeout(10000)})
   if(res.status===401){if(await authorize())continue;activity.hidden=true;running(false);return}
   if(res.status===404){setJob('');activity.hidden=true;running(false);return}
   const j=await res.json()
   const [title,index]=phases[j.stage]
   $('#stage').textContent=title
   $('#steps').value=index
   $('#cancel').hidden=j.finished||j.stage==='releasing'
   const elapsed=Math.max(0,Math.floor((Date.now()-j.started)/1000))
   const clock=Math.floor(elapsed/60)+'m '+(elapsed%60)+'s'
   const rate=j.gpu?j.gpu+' · $'+j.rate.toFixed(3)+'/hr':''
   const info=j.released?'GPU deleted':rate
   $('#detail').textContent=[info,clock].filter(Boolean).join(' · ')
   if(j.campaign&&!item){
    item=drafts().find(x=>x.id===id)||{...j.campaign,id,photo:image}
    preview(item)
   }
   if(j.finished){
    $('#cancel').hidden=true
    if(j.url){
      item.url=j.url
      preview(item)
      if(!drafts().some(d=>d.id===id&&d.url===j.url))archive(item)
      $('#detail').textContent='GPU deleted · Saved to R2 and My drafts'
      $('#openClip').hidden=false
      $('#openClip').onclick=()=>play(item)
    }else if(j.retryUpload){
      $('#retry').hidden=false
      $('#retry').onclick=async()=>{
       $('#retry').disabled=true
       try{
         const r=await request('/jobs/'+id+'/retry')
         if(!r.ok)throw Error()
         monitor(id,image)
       }catch{message.textContent='Upload unavailable. Try again shortly.'}
       finally{$('#retry').disabled=false}
      }
      $('#detail').textContent='GPU deleted · The file is safe on the server. Retry without renting a GPU.'
    }else if(j.stage==='failed'){
      const reason=j.invalid?'Use a clear photo of a pet.':'Stopped during '+(phases[j.failedAt]?.[0]||j.failedAt)+'.'
      $('#detail').textContent=reason+(j.released?' GPU cleanup confirmed.':'')
    }
    running(false)
    $('.primary span').textContent='Create campaign + video'
    return
   }
  }catch{
    $('#stage').textContent='Reconnecting…'
    $('#detail').textContent='Checking the existing job. No new rental will start.'
  }
  await new Promise(resolve=>setTimeout(resolve,3000))
 }
}
$('#textOnly').onclick=()=>{
 activity.hidden=true
 draft()
}
$('#studio').onsubmit=async e=>{
 e.preventDefault()
 if(loading)return
 if(!photo||!notes.value.trim()){message.textContent='Add a pet photo and description first.';return}
 lock(true)
 message.textContent=''
 $('.primary span').textContent='Creating your video…'
 try{
  if(!await authorize()){lock(false);$('.primary span').textContent='Create campaign + video';return}
  const r=await request('/jobs','POST',{photo,notes:notes.value})
  if(!r.ok)throw Error(r.status===409?'A video job is already running.':'Cannot start the video job.')
  const {id}=await r.json()
  setJob(id)
  try{localStorage.setItem('jobPhoto',JSON.stringify({id,photo,notes:notes.value}))}catch{}
  monitor(id,photo)
  activity.scrollIntoView({block:'nearest'})
 }catch(e){
   message.textContent=e.message
   lock(false)
   $('.primary span').textContent='Create campaign + video'
 }
}
const last=localStorage.getItem('latestJob')
if(!['#edit','#review'].includes(location.hash)&&last&&/^[a-f0-9-]{36}$/.test(last)){
 const stored=JSON.parse(localStorage.getItem('jobPhoto')||'{}')
 if(stored.id===last){
   showPhoto(stored.photo)
   notes.value=stored.notes||''
   notes.oninput()
 }
 monitor(last,stored.id===last?stored.photo:'')
}

const needs={
 food:['Meals and supplies','food and daily essentials'],
 medical:['Veterinary care','a visit to the vet'],
 shelter:['Boarding and bedding','a safe place to stay'],
 general:['Care supplies','everyday care']
}
$('#free').onclick=()=>{
 if(!photo||!notes.value.trim()){message.textContent='Choose a photo and describe the care needed.';return}
 message.textContent=''
 const category=classify(notes.value).category
 preview({id:crypto.randomUUID(),photo,title:'Help cover '+needs[category][1],story:notes.value.trim(),caption:'Share this care plan to help with '+needs[category][1]+'.',prompt:'A pet in a quiet garden, seen at eye level in warm light. Preserve the markings in the photo. Gentle motion, one continuous shot, no text.',free:true})
 openPlan()
}
$('#publish').onclick=openPlan
function openPlan(){
 const item=current
 const prediction=classify(item.story)
 const category=prediction.category
 const isExample=notes.value.startsWith('Milo is a rescue terrier')&&item.photo===photo
 const saved=item.plan
 display(`<h2>Build a care plan</h2>
 <p>${item.free?'Free preview · Suggested from your English notes. No AI service or GPU was charged.':'Check the draft against the shelter’s records.'}</p>
 <form id="plan">
 <label>Pet name<input name="pet" maxlength="80" required></label>
 <label>Recipient shelter<input name="shelter" maxlength="120" placeholder="Who would receive the funds?" required></label>
 <label>Need suggested by the model<select name="category">${Object.entries(labels).map(([key,text])=>'<option value="'+key+'">'+text+'</option>').join('')}</select></label>
 <small>${explainNeed(prediction)} <a href="/#research" target="_blank" rel="noopener">See model limitations ↗</a></small>
 <label>Headline<input name="title" maxlength="140" required></label>
 <label>Story in English<textarea name="story" rows="4" maxlength="2400" required></textarea></label>
 <strong>Itemized goal · USD</strong><div id="budget"></div>
 <div class="row"><button id="add" type="button" class="action">+ Add item</button><strong id="total"></strong></div>
 <label>Evidence note<textarea name="evidence" rows="3" maxlength="1200" placeholder="What supports the estimate? List a redacted quote reference or explain what is pending."></textarea></label>
 <small>Do not include personal details. Generated media never counts as proof.</small>
 <p role="alert"></p><div class="plan-actions"><button class="primary" id="tryPlan" type="submit">Preview as a supporter →</button>
 <button class="action" id="keep" type="submit">Save private draft</button></div>
 <small>The preview stays in this tab. Saved drafts stay in this browser.</small>
 <hr><strong>Publish a demo</strong><label class="verify"><input name="reviewed" type="checkbox"> I reviewed the English copy, category, recipient, budget and facts. I have permission to share this photo.</label>
 <small>Anyone with the published link can see the photo, story and evidence note. No money is collected.</small>
 <button class="action" id="publishNow" type="submit">Publish demo with studio key ↗</button></form>`)
 const form=$('#plan'),fields=form.elements
 for(const [key,value] of Object.entries({pet:isExample?'Milo':'',shelter:isExample?'Willow House Rescue':'',title:item.title,story:item.story,category,evidence:''})){
   fields.namedItem(key).value=saved?.[key]??value
 }
 function total(){
   const amount=Array.from(form.querySelectorAll('[name=amount]')).reduce((v,n)=>v+Math.round((n.valueAsNumber||0)*100),0)
   $('#total').textContent='$'+(amount/100).toFixed(2)
   $('#add').disabled=$('#budget').childElementCount>=12
   for(const b of form.querySelectorAll('.expense button'))b.disabled=$('#budget').childElementCount===1
 }
 function line(label='',amount=''){
  const div=document.createElement('div')
  div.className='expense'
  div.innerHTML='<input aria-label="Budget item" required maxlength="100" placeholder="Expense"><input aria-label="Amount in USD" placeholder="USD" required name="amount" type="number" min=".01" max="100000" step=".01"><button type="button" aria-label="Remove expense">×</button>'
  div.children[0].value=label
  div.children[1].value=amount
  div.children[2].onclick=()=>{div.remove();total()}
  $('#budget').append(div)
  total()
 }
 if(saved)for(const b of saved.budget)line(b.label,b.amount/100)
 else if(isExample){line('Boarding',840);line('Food',300);line('Laundry',60)}
 else line(needs[category][0])
 $('#add').onclick=()=>line()
 fields.category.onchange=()=>{
  const label=$('.expense input')
  if($('#budget').childElementCount===1&&Object.values(needs).some(v=>v[0]===label.value))label.value=needs[fields.category.value][0]
 }
 form.oninput=total
 form.onsubmit=async e=>{
  e.preventDefault()
  const {pet,shelter,title,story,category,evidence}=Object.fromEntries(new FormData(form))
  const budget=Array.from(form.querySelectorAll('.expense'),row=>({label:row.children[0].value.trim(),amount:Math.round(row.children[1].valueAsNumber*100)}))
  const plan={pet,shelter,title,story,category,evidence,budget}
  const feedback=form.querySelector('[role=alert]')
  feedback.textContent=''
  if(![pet,shelter,title,story,...budget.map(x=>x.label)].every(x=>x.trim())){
    feedback.textContent='Add a pet, shelter, headline, story and expense names.'
    feedback.scrollIntoView({block:'center'})
    return
  }
  Object.assign(item,{plan,title,story})
  preview(item)
  if(!e.submitter||e.submitter.id==='tryPlan'){
    try{
      sessionStorage.setItem('ibou-preview',JSON.stringify({item,notes:notes.value}))
      location.assign('/#preview')
    }catch{feedback.textContent='This tab could not save the preview. Try a smaller photo or allow browser storage.'}
    return
  }
  if(e.submitter.id==='keep'){
   try{
    localStorage.setItem('campaigns',JSON.stringify([item,...drafts().filter(d=>d.id!==item.id)]))
    $('#keep').textContent='Saved to My drafts ✓'
   }catch{feedback.textContent='Browser storage full. Remove an older draft and try again.'}
   return
  }
  if(!fields.reviewed.checked){feedback.textContent='Please check the facts and photo permissions first.';feedback.scrollIntoView({block:'center'});return}
  try{
    $('#publishNow').disabled=true
    if(!await authorize()){openPlan();return}
    if(!modal.open)display('<h2>Publishing your demo…</h2>')
    const r=await request('/fund/cases','POST',{...plan,name:pet,photo:item.photo,video:item.url||''})
    const data=await r.json()
    if(!r.ok)throw Error(data.error||'Could not publish.')
    location.assign('/#case/'+data.id)
  }catch(error){
    openPlan()
    $('#plan [role=alert]').textContent=error.message
    $('#publishNow').scrollIntoView({block:'center'})
  }
 }
}
if(location.hash==='#edit'){
 const previous=JSON.parse(sessionStorage.getItem('ibou-preview')||'null')
 if(previous?.item?.plan){
   showPhoto(previous.item.photo)
   notes.value=previous.notes||previous.item.story
   notes.oninput()
   preview(previous.item)
   openPlan()
 }
}
