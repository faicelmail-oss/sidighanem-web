(()=>{
const $=id=>document.getElementById(id),form=$('brief'),type=$('kind'),review=$('review'),body=$('body'),t=JSON.parse($('words').textContent),u=JSON.parse($('extra').textContent);
const contact=form.dataset.mode==='contact',endpoint='https://sidighanem-intake.onrender.com';
const kinds=contact?['general','list','correct','partner','press','technical','privacy']:['property','production','wholesale','partner','visit','other'];
function adapt(){
 const i=type.selectedIndex;
 $('hint').textContent=contact?u[24+i]:t[19+i];
 if(!contact){$('locationLabel').textContent=t[i===4?47:25];$('timeLabel').textContent=t[i===4?48:26]}
 document.querySelectorAll('#sg-top .switch a').forEach(a=>a.hash=kinds[i])
}
function choose(){const i=kinds.indexOf(location.hash.slice(1));if(i>=0)type.selectedIndex=i;adapt()}
type.onchange=adapt;choose();
let saved=[];
const place=new URLSearchParams(location.search).get('place');
if(contact&&place&&/^[a-z0-9-]+$/.test(place))$('details').value=place+' — ';
if(!contact){
 const places=JSON.parse($('places').textContent);
 try{saved=JSON.parse(localStorage.getItem('sg-save-v1')||'[]').filter(x=>Object.hasOwn(places,x)).map(x=>places[x])}catch{}
 if(saved.length){$('savedLabel').hidden=false;$('list').textContent=saved.join(', ')}
 const ref=new URLSearchParams(location.search).get('place');
 if(ref&&Object.hasOwn(places,ref))$('details').value=places[ref]+' — ';
}
try{
 const item=JSON.parse(sessionStorage.getItem('sg-transfer'));
 if(item&&!contact&&item.slug===place&&Date.now()-item.at<600000){
  $('details').value=item.text;$('details').maxLength=Math.max(3000,item.text.length+500);
  sessionStorage.removeItem('sg-transfer')
 }
}catch{}
function show(edit){
 form.hidden=!edit;review.hidden=edit;
 (edit?type:$('title')).focus({preventScroll:true});
 (edit?form:review).scrollIntoView({block:'start'});
}
let payload,ready=null;
const notice=$('availability');
function display(){
 $('early').hidden=ready!==false;$('early').textContent=u[52];
 notice.textContent=ready===null?u[56]:ready?u[53]:u[52];
 $('send').hidden=ready!==true
}
async function check(){
 try{const r=await fetch(endpoint+'/health',{signal:AbortSignal.timeout(60000)});ready=r.ok&&(await r.json()).ready===true}catch{ready=false}
 display()
}
const val=id=>$(id)?.value.trim()||'';
form.onsubmit=e=>{
 e.preventDefault();adapt();
 const lines=[];
 for(const el of form.elements){
 if(!el.id||el.type==='checkbox'||el.id==='webpage')continue;
 const value=el.value.trim();
 if(el.required&&!value){el.value='';el.reportValidity();return}
 if(value)lines.push(el.labels[0].querySelector('span').textContent+' — '+value)
 }
 const list=$('save')?.checked?t[38]+' — '+saved.join(', '):'';
 if(list)lines.push(list);
 body.value=lines.join('\n\n');
 const mail='mailto:contact@sidighanem.com?subject='+encodeURIComponent('Sidi Ghanem · '+val('kind'))+'&body='+encodeURIComponent(body.value);
 $('emailDraft').href=mail.length<=1900?mail:'mailto:contact@sidighanem.com';
 $('long').hidden=mail.length<=1900;$('fallback').open=false;
 payload={Name:val('name'),Email:val('email'),Company:val('company'),Topic:val('kind'),Message:[val('details'),list].filter(Boolean).join('\n\n'),Destination:val('location'),Budget:val('budget'),Currency:val('currency'),Timing:val('time'),Stage:val('stage'),webpage:val('webpage')};
 $('status').textContent='';show(false);display();if(ready===false)check()
};
$('send').onclick=async()=>{
 if(!ready||!payload)return;
 $('send').disabled=$('edit').disabled=true;notice.textContent=u[49];
 try{
  const res=await fetch(endpoint+'/request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(70000)});
  if(!res.ok||!(await res.json()).saved)throw Error();
  payload=null;$('fallback').hidden=true;notice.textContent=u[50];$('send').hidden=$('edit').hidden=true;$('title').textContent=u[50];notice.hidden=true;$('title').focus()
 }catch{notice.textContent=u[51];$('send').disabled=$('edit').disabled=false}
};
$('edit').onclick=()=>show(true);
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(body.value);$('status').textContent=t[43]}catch{body.focus();body.select();$('status').textContent=t[46]}};
$('download').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body.value],{type:'text/plain;charset=utf-8'}));a.download='Sidi-Ghanem.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
window.addEventListener('hashchange',()=>{if(kinds.includes(location.hash.slice(1))&&!$('edit').disabled){choose();show(true)}});
form.hidden=false;display();check()
})();