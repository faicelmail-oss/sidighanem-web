(()=>{
const $=id=>document.getElementById(id),form=$('brief'),type=$('kind'),review=$('review'),body=$('body'),t=JSON.parse($('words').textContent),u=JSON.parse($('extra').textContent);
const contact=form.dataset.mode!=='project',endpoint=contact?'https://sidighanem-intake.onrender.com':'https://sidighanem-estate.onrender.com',language=document.documentElement.lang;
if(!contact&&!$('projectConsent')){const label=document.createElement('label'),box=document.createElement('input'),span=document.createElement('span');box.type='checkbox';box.id='projectConsent';box.required=true;label.className='sg-project-consent';span.textContent=({ar:'أوافق على معالجة معلوماتي لدراسة طلبي والرد عليه.',fr:'J’accepte le traitement de mes informations pour étudier ma demande et y répondre.',en:'I agree to the processing of my information to review and respond to my enquiry.'})[language]||'I agree to the processing of my enquiry.';label.append(box,span);form.insertBefore(label,form.querySelector('button'))}
const kinds=JSON.parse($('kinds').textContent);
function adapt(){
 const i=type.selectedIndex;
 $('hint').textContent=JSON.parse($('hints').textContent)[i];
 document.querySelectorAll('#sg-top .switch a').forEach(a=>{a.hash=kinds[i];a.search=location.search})
}
function choose(){const i=kinds.indexOf(location.hash.slice(1));if(i>=0)type.selectedIndex=i;adapt()}
type.onchange=adapt;choose();
let saved=[];
const place=new URLSearchParams(location.search).get('place');
if(contact&&Object.hasOwn(JSON.parse($('places').textContent),place)&&location.hash==='#correct'&&place&&/^[a-z0-9-]+$/.test(place))$('details').value=JSON.parse($('places').textContent)[place]+' — ';
if(!contact){
 const area=$('area'),city=$('supplierCity');
 if(area&&city){
  area.onchange=()=>{const specific=area.selectedIndex===4;city.disabled=city.parentElement.hidden=!specific;city.required=specific;if(!specific)city.value=''};
  area.onchange();
 }
 const places=JSON.parse($('places').textContent);
 try{saved=JSON.parse(localStorage.getItem('sg-save-v1')||'[]').filter(x=>Object.hasOwn(places,x)).map(x=>places[x])}catch{}
 // Commercial enquiries do not attach saved business profiles.
}

function show(edit){
 form.hidden=!edit;review.hidden=edit;
 (edit?type:$('title')).focus({preventScroll:true});
 (edit?form:review).scrollIntoView({block:'start'});
}
let payload,ready=null;
const notice=$('availability');
function display(){
 $('send').hidden=ready!==true;
 $('fallback').open=ready!==true;
 if(ready===false)notice.textContent=u[52];
}
async function check(){
 try{const r=await fetch(endpoint+'/health',{signal:AbortSignal.timeout(60000)});const h=await r.json();ready=r.ok&&h.ready===true&&(contact||h.intakeOpen===true)}catch{ready=false}
 display()
}
const val=id=>$(id)?.value.trim()||'';
form.onsubmit=e=>{
 e.preventDefault();adapt();
 const lines=[];
 for(const el of form.elements){
 if(el.disabled||!el.id||el.type==='checkbox'||el.id==='webpage')continue;
 const value=el.value.trim();
 if(el.required&&!value){el.value='';el.reportValidity();return}
 if(value)lines.push(el.labels[0].querySelector('span').textContent+' : '+(el.tagName==='SELECT'?el.selectedOptions[0].textContent:value))
 }
 const list=$('save')?.checked?t[38]+' — '+saved.join(', '):'';
 if(list)lines.push(list);
 body.value=lines.join('\n\n');
 const mail='mailto:contact@sidighanem.com?subject='+encodeURIComponent('Sidi Ghanem · '+form.dataset.topic+' · '+val('kind'))+'&body='+encodeURIComponent(body.value);
 $('emailDraft').href=mail.length<=1900?mail:'mailto:contact@sidighanem.com';
 $('long').hidden=mail.length<=1900;$('fallback').open=false;
 payload={Name:val('name'),Email:val('email'),Company:val('company'),Topic:(form.dataset.topic+' / '+val('kind')).slice(0,250),Message:[val('details'),...['quantity','frequency'].filter(id=>val(id)).map(id=>$(id).labels[0].querySelector('span').textContent+' — '+val(id)),...[...form.querySelectorAll('[data-project-field]')].filter(el=>el.value.trim()).map(el=>el.labels[0].querySelector('span').textContent+' — '+el.value.trim()),list].filter(Boolean).join('\n\n'),Destination:val('location'),Budget:val('budget'),Currency:val('currency'),Timing:val('time'),Stage:val('stage'),webpage:val('webpage'),...(!contact?{Category:form.dataset.category||'general-project',Consent:$('projectConsent').checked,Phone:val('phone')}: {})};
 $('status').textContent='';show(false);display()
};
$('send').onclick=async()=>{
 if(!ready||!payload)return;
 $('send').disabled=$('edit').disabled=true;notice.textContent=u[49];
 try{
  const res=await fetch(endpoint+(contact?'/request':'/commercial-request'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(70000)});
  if(!res.ok||!(await res.json()).saved)throw Error();
  payload=null;$('fallback').hidden=true;notice.textContent=u[50];$('send').hidden=$('edit').hidden=true;$('title').textContent=u[50];notice.hidden=true;$('title').focus()
 }catch{$('fallback').open=true;notice.textContent=u[51];$('send').disabled=$('edit').disabled=false}
};
$('edit').onclick=()=>show(true);
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(body.value);$('status').textContent=t[43]}catch{body.focus();body.select();$('status').textContent=t[46]}};
$('download').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body.value],{type:'text/plain;charset=utf-8'}));a.download='Sidi-Ghanem.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
window.addEventListener('hashchange',()=>{if(kinds.includes(location.hash.slice(1))&&!$('edit').disabled&&!$('edit').hidden){choose();show(true)}});
form.hidden=false;display();check()
})();