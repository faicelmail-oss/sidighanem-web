'use strict';
(()=>{
const $=s=>document.querySelector(s),lang=document.documentElement.lang;
const [favorites,save,mapped,more,reset,none]={
 ar:['المفضلة','حفظ','على الخريطة','عرض المزيد','مسح الفلاتر','لم تحفظ أي مؤسسة بعد. استخدم رمز الحفظ في بطاقة المؤسسة.'],
 fr:['Favoris','Enregistrer','Sur la carte','Voir plus','Réinitialiser','Aucun favori. Utilisez le marque-page sur une fiche pour la retrouver ici.'],
 en:['Saved','Save','On the map','Show more','Reset filters','No saved places yet. Use the bookmark on a business to save it here.']
}[lang];
const q=$('#search'),category=$('#category'),frame=$('iframe'),empty=$('#desk-empty'),original=empty.textContent,sector=$('#desk-sector-link');
const key=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[أإآ]/g,'ا').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const mark='<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" aria-hidden="true"><path d="M6 4Q6 3 7 3H17Q18 3 18 4V21L12 17L6 21Z"/></svg>';
function button(host,label,fn,cls){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.className=cls;b.onclick=fn;host.append(b);return b
}
let saved=new Set(),onlySaved=false,onlyMap=false,limit=12;
function read(){try{saved=new Set(JSON.parse(localStorage.getItem('sg-save-v1')||'[]'))}catch{}}
read();
const cards=[...document.querySelectorAll('.card')].map(c=>{
 const id=c.dataset.id,b=button(c,'',()=>{
 saved.has(id)?saved.delete(id):saved.add(id);
 try{localStorage.setItem('sg-save-v1',JSON.stringify([...saved]))}catch{}
 filter()
 },'bookmark');b.innerHTML=mark;b.setAttribute('aria-label',save+' · '+c.querySelector('h3').textContent);
 return {c,id,b,pin:c.hasAttribute('data-pin'),text:key(c.dataset.search+' '+c.textContent)}
});
const chips=[...document.querySelectorAll('.sgcat')];
chips.forEach(a=>{
 a.dataset.key=a.pathname.split('/').filter(Boolean).pop();
 a.querySelector('small').textContent=a.querySelector('small').textContent.match(/\d+/)?.[0]||'';
 a.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();category.value=category.value===a.dataset.key?'':a.dataset.key;refresh()}
});
const tools=$('.desk-filter'),fav=button(tools,'',()=>{onlySaved=!onlySaved;refresh()},'filter'),geo=button(tools,mapped,()=>{onlyMap=!onlyMap;refresh()},'filter');
const clear=button($('.desk-sectors h2'),reset,()=>{q.value=category.value='';onlySaved=onlyMap=false;refresh()},'reset');
const moreBtn=button($('.desk-results'),more,()=>{limit+=12;filter()},'more');
const undo=button($('.desk-results'),reset,()=>clear.click(),'more');
const suffix=$('#count').textContent.replace(/^\s*\d+\s*/,'');
const form=$('.portal-lookup'),suggest=document.createElement('div');
suggest.className='matches';suggest.hidden=true;form.append(suggest);
function suggestPlaces(){
 suggest.replaceChildren();
 const rows=cards.filter(row=>!row.c.hidden);
 if(!q.value.trim()||!form.contains(document.activeElement)){suggest.hidden=true;return}
 for(const {c} of rows.slice(0,4)){
  const a=document.createElement('a');a.href=c.querySelector('a').href;
  a.append(c.querySelector('h3').cloneNode(true),c.querySelector('.sg-row-location small').cloneNode(true));suggest.append(a)
 }
 if(!rows.length)suggest.textContent=original;
 suggest.hidden=false
}
form.addEventListener('focusout',e=>{if(!form.contains(e.relatedTarget))suggest.hidden=true});
form.addEventListener('keydown',e=>{
 if(e.key==='Escape'){q.focus();suggest.hidden=true}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  const items=[q,...suggest.querySelectorAll('a')];
  if(suggest.hidden)return;
  e.preventDefault();items[(items.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()
 }
});
q.addEventListener('focus',suggestPlaces);
function filter(){
 const terms=key(q.value).split(' '),ids=[];
 let n=0;
 for(const {c,b,id,pin,text} of cards){
 b.setAttribute('aria-pressed',saved.has(id));
 const show=(!category.value||category.value===c.dataset.cat)&&(!onlySaved||saved.has(id))&&(!onlyMap||pin)&&terms.every(x=>text.includes(x));
 c.hidden=!show||++n>limit;
 if(show&&pin)ids.push(id)
 }
 chips.forEach(a=>a.classList.toggle('chosen',category.value===a.dataset.key));
 const current=chips.find(a=>a.classList.contains('chosen'));
 sector.hidden=!current;if(current)sector.href=current.href;
 fav.innerHTML=mark+favorites+' ('+saved.size+')';fav.setAttribute('aria-pressed',onlySaved);geo.setAttribute('aria-pressed',onlyMap);
 $('#count').textContent=n+' '+suffix;
 $('.portal-sectionbar p').textContent=n+' '+suffix+' · '+ids.length+' '+mapped;
 $('#desk-clear').hidden=!q.value;clear.hidden=!(onlyMap||onlySaved||category.value||q.value);
 empty.hidden=undo.hidden=n>0;empty.textContent=onlySaved&&!saved.size?none:original;
 moreBtn.hidden=n<=limit;
 suggestPlaces();
 frame.contentWindow.postMessage({type:'district-filter',ids},location.origin)
}
function refresh(){limit=12;filter()}
q.oninput=category.onchange=refresh;
$('#desk-clear').onclick=()=>{q.value='';refresh();q.focus()};
$('.portal-lookup').onsubmit=e=>{e.preventDefault();$('#register-title').focus({preventScroll:true});$('#annuaire').scrollIntoView()};
window.addEventListener('storage',()=>{read();filter()});
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data==='district-ready')filter()});
filter()
})();
