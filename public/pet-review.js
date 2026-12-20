const format=(x,n=3)=>Number(x).toFixed(n)
const pc=x=>Math.round(x*100)+'%'
const count=n=>Number(n).toLocaleString('en-US')
function speciesCheck(report,species){
 const sample=report.subgroups?.[species]
 if(!sample)return ''
 const pets=species==='dog'?'dogs':'cats'
 return `On ${count(sample.n)} held-out ${pets}, the model averaged ${format(100*sample.mean_prediction,1)}%. The recorded long-wait rate was ${format(100*sample.actual_rate,1)}%.`
}
export async function modelReport(){
 try{
   const r=await fetch('/ml/report',{cache:'no-store',signal:AbortSignal.timeout(6000)})
   if(!r.ok)return null
   const report=await r.json()
   return report.available && report.adoption?.n===14993 && report.paw?.n===9912 ? report : null
 }catch{return null}
}
async function send(route,body){
 const type=route==='photo'?'image/jpeg':'application/json'
 const res=await fetch('/ml/'+route,{method:'POST',signal:AbortSignal.timeout(17000),
   headers:{'Content-Type':type},body})
 const result=await res.json()
 if(!res.ok)throw Error(result.error||'Could not review this input. Please try again.')
 return result
}
export function evidence(report){
 const {adoption:a,paw:p}=report
 const error=p.metrics.mae
 const rare=p.errors?.abs_error_at_least_20
 return `<h3>Can we spot a longer wait?</h3>
 <p>For the long-wait estimate, we kept all listings from each rescuer together. The model used ${count(a.split.train)} profiles for training and ${count(a.split.validation)} for selection. Across ${count(a.split.test)} unseen profiles its Brier score was <strong>${format(a.metrics.brier)}</strong>, versus ${format(a.baseline.brier)} for a constant rate. Lower is better. Its ROC AUC was ${format(a.metrics.roc_auc)}.</p>
 <p>${speciesCheck(a,'dog')} ${speciesCheck(a,'cat')}</p>
 <h3>How close are the photo scores?</h3>
 <p>We grouped detected near-duplicates, trained on ${count(p.split.train)} images and used ${count(p.split.validation)} to choose the model. We refitted it on both sets. On ${count(p.split.test)} unseen photos, root mean squared error was <strong>${format(p.metrics.rmse,2)}</strong>, versus ${format(p.baselines.mean.rmse,2)} for the mean score. Average absolute error was ${format(error,1)} points. This test cannot establish which photo of the same animal would get more views.</p>
 ${Number.isInteger(rare)?`<p>For ${pc(rare/p.split.test)} of the test photos, the estimate missed by at least 20 points. Prioritize clear, accurate photos over small differences in scores.</p>`:''}
 <p>These historical Malaysian listings have no donation outcomes. Different exposure, new locations and AI-generated images can change how well the estimates apply.</p>
 <a class="ml-link" target="_blank" rel="noreferrer" href="https://www.kaggle.com/competitions/petfinder-ai-fur-good/data">PetFinder.my data on Kaggle ↗</a>`
}
export async function enableReviews({button,display,body,dialog,photo,resize,choose}){
 const report=await modelReport()
 if(!report)return
 button.hidden=false
 button.onclick=()=>{
  const {adoption:a,paw:p}=report
  display(`<div class="ml-tools"><h2>Review your listing</h2>
  <p>Each check sends only the selected photo or listing details to ibouPet’s US server. The review service discards the input after scoring.</p>
  <section><h3>Compare cover photos</h3>
  <p>Compare up to three real photos of the same pet. Pawpularity estimates a historical page-view score from 1 to 100. It does not predict gifts.</p>
  <div class="ml-photos"></div>
  <input type="file" hidden accept="image/jpeg,image/png,image/webp">
  <div class="ml-actions"><button class="ml-ghost" data-add>Add a photo</button><button class="ml-primary" data-scan>Score photos</button></div>
  <p class="ml-note" role="status" data-results></p>
  </section>
  <section><h3>Plan for a longer stay</h3>
  <p>Estimate the chance of a listing going 100 days with no recorded adoption. Use this to plan follow-up, never to rank which pets deserve care.</p>
  <form class="ml-form">
  <label>Species<select name="species" required><option value="">Choose</option><option value="dog">Dog</option><option value="cat">Cat</option></select></label>
  <label>Age in months<input name="ageMonths" type="number" min="0" max="255" step="1" placeholder="e.g. 12" required></label>
  <label>Expected adult size<select name="size" required><option value="">Choose</option><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option><option value="extra-large">Extra large</option></select></label>
  <label>Sex<select name="gender" required><option value="">Choose</option><option value="female">Female</option><option value="male">Male</option><option value="mixed">Mixed group</option></select></label>
  <label>Listing photos<input name="photos" type="number" min="0" max="30" step="1" value="${photo()?1:0}" required></label>
  <button class="ml-primary">Estimate wait risk</button>
  </form>
  <div class="ml-note" role="status" data-wait></div></section>
  <details><summary>Validation and limitations</summary>${evidence(report)}</details>
  </div>`)
  const panel=body.querySelector('.ml-tools'),$=q=>panel.querySelector(q)
  const form=$('.ml-form'),info=$('[data-results]'),scan=$('[data-scan]'),add=$('[data-add]'),picker=$('[type=file]')
  const pictures=photo()?[{src:photo()}]:[]
  let busy=false
  function draw(){
   const row=$('.ml-photos')
   row.replaceChildren()
   pictures.forEach((entry,i)=>{
     const tile=document.createElement('div')
     tile.innerHTML=`<img alt="Candidate ${i+1}"><b>${entry.score==null?'Photo '+(i+1):format(entry.score,1)+' / 100'}</b><button class="ml-link" type="button">Use photo ${i+1}</button><button class="ml-remove" aria-label="Remove photo ${i+1}" type="button">×</button>`
     tile.querySelector('img').src=entry.src
     tile.querySelector('.ml-link').onclick=()=>{choose(entry.src);dialog.close()}
     tile.querySelector('.ml-remove').onclick=()=>{pictures.splice(i,1);info.textContent='';draw()}
     for(const btn of tile.querySelectorAll('button'))btn.disabled=busy
     row.append(tile)
   })
   add.disabled=busy||pictures.length>=3
   scan.disabled=busy||!pictures.length||pictures.every(pic=>pic.score!=null)
  }
  draw()
  add.onclick=()=>picker.click()
  picker.onchange=async()=>{
   if(!picker.files[0]||busy||pictures.length>=3)return
   busy=true;draw()
   try{
     const src=await resize(picker.files[0])
     if(pictures.some(q=>q.src===src))throw Error('Please select a different photo.')
     pictures.push({src})
     info.textContent=''
   }catch(e){info.textContent=e.message||'Could not read that photo.'}
   finally{busy=false;picker.value='';draw()}
  }
  scan.onclick=async()=>{
   busy=true;draw();info.textContent='Checking photos…'
   try{
     for(const picture of pictures){
       if(!dialog.open||!panel.isConnected)return
       if(picture.score!=null)continue
       const jpeg=Uint8Array.from(atob(picture.src.split(',')[1]),c=>c.charCodeAt(0))
       picture.score=(await send('photo',jpeg)).score
     }
     const scores=pictures.map(x=>x.score).sort((x,y)=>y-x)
     const gap=scores[0]-scores[1]
     const note=scores.length<2?'Add another photo for comparison.':gap<=p.metrics.mae?'The gap between the top photos is within the average error. Choose the clearest, most representative photo.':'Photo '+(pictures.findIndex(x=>x.score===scores[0])+1)+' has the highest estimate. Check that it shows this pet accurately.'
     info.textContent=note+' The average error was '+format(p.metrics.mae,1)+' points per photo. A higher score does not guarantee more views.'
   }catch(e){info.textContent=e.message||'Could not score this photo.'}
   finally{busy=false;draw()}
  }
  const result=$('[data-wait]')
  form.oninput=()=>{result.textContent=''}
  form.onsubmit=async e=>{
   e.preventDefault()
   const data=Object.fromEntries(new FormData(form))
   for(const k of ['ageMonths','photos'])data[k]=Number(data[k])
   for(const input of form.elements)input.disabled=true
   result.textContent='Checking this profile…'
   try{
     const {probability}=await send('adoption',JSON.stringify(data))
     const typical=a.baseline.mean_prediction
     const next=probability>typical?'Consider scheduling an earlier check-in on foster capacity and boarding costs.':'Keep the planned care review date and update the listing if needs change.'
     result.innerHTML=`<strong>${pc(probability)} estimated chance of a long wait</strong><p>The training group’s rate was ${pc(typical)}. ${next}</p><p>${speciesCheck(a,data.species)}</p>`
   }catch(e){result.textContent=e.message||'Please try again.'}
   finally{for(const input of form.elements)input.disabled=false}
  }
 }
 if(location.hash==='#review'&&!dialog.open&&!button.disabled)button.click()
}
