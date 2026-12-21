(()=>{
const $=id=>document.getElementById(id),form=$('brief'),type=$('kind'),review=$('review'),body=$('body'),t=JSON.parse($('words').textContent);
const kinds=['property','production','wholesale','partner','visit','other'];
type.selectedIndex=Math.max(0,kinds.indexOf(location.hash.slice(1)));
function adapt(){
 const i=type.selectedIndex;
 $('hint').textContent=t[19+i];
 $('locationLabel').textContent=t[i===4?47:25];
 $('timeLabel').textContent=t[i===4?48:26];
}
form.hidden=false;type.onchange=adapt;adapt();
const places=JSON.parse($('places').textContent);
let saved=[];
try{saved=JSON.parse(localStorage.getItem('sg-save-v1')||'[]').filter(x=>Object.hasOwn(places,x)).map(x=>places[x])}catch{}
if(saved.length){$('savedLabel').hidden=false;$('list').textContent=saved.join(', ')}
function show(edit){
 form.hidden=!edit;review.hidden=edit;
 (edit?type:$('title')).focus({preventScroll:true});
 (edit?form:review).scrollIntoView({block:'start'});
}
form.onsubmit=e=>{
 e.preventDefault();adapt();
 const lines=[];
 for(const el of form.elements){
 if(!el.id||el.type==='checkbox')continue;
 const val=el.value.trim();
 if(el.required&&!val){el.value='';el.reportValidity();return}
 if(val)lines.push(el.labels[0].querySelector('span').textContent+' — '+val)
 }
 if($('save').checked)lines.push(t[38]+' — '+saved.join(', '));
 body.value=lines.join('\n\n');
 const subject=['Sidi Ghanem',type.value,$('budget').value,$('budget').selectedIndex?$('currency').value:'',$('stage').value].filter(Boolean).join(' | ');
 const href='mailto:contact@sidighanem.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body.value.replaceAll('\n','\r\n'));
 $('mail').hidden=href.length>1900;
 $('mail').href=$('mail').hidden?'mailto:contact@sidighanem.com':href;
 $('instructions').textContent=t[$('mail').hidden?50:40];
 $('status').textContent='';show(false)
};
$('edit').onclick=()=>show(true);
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(body.value);$('status').textContent=t[43]}catch{body.focus();body.select();$('status').textContent=t[46]}};
})();