'use strict';
(()=>{
const $=s=>document.querySelector(s),lang=document.documentElement.lang;
const [favorites,save,mapped,more,reset,none]={
 ar:['المفضلة','حفظ في المفضلة','على الخريطة','عرض المزيد','مسح الفلاتر','لم تحفظ أي مؤسسة بعد. استخدم رمز الحفظ في بطاقة المؤسسة.'],
 fr:['Mes favoris','Ajouter aux favoris','Sur la carte','Voir plus','Réinitialiser','Aucun favori. Utilisez le marque-page sur une fiche pour la retrouver ici.'],
 en:['My favorites','Add to favorites','On the map','Show more','Reset filters','No saved places yet. Use the bookmark on a business to save it here.']
}[lang];
const q=$('#search'),category=$('#category'),frame=$('iframe'),empty=$('#desk-empty'),original=empty.textContent,sector=$('#desk-sector-link');
const key=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[أإآ]/g,'ا').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const mark='<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" aria-hidden="true"><path d="M6 4Q6 3 7 3H17Q18 3 18 4V21L12 17L6 21Z"/></svg>';
function button(host,label,fn,cls){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.className=cls;b.onclick=fn;host.append(b);return b
}
let saved=new Set(),onlySaved=false,onlyMap=false,limit=12,signedIn=false;const API='https://sidighanem-estate.onrender.com',session=()=>sessionStorage.getItem('sg-estate-session')||'',accountWords={ar:['مفضلتي','حفظ في المفضلة','تُحفظ المفضلة في حسابك.','تعذر حفظ المفضلة، حاول مجدداً.'],fr:['Mes favoris','Ajouter aux favoris','Vos favoris sont enregistrés dans votre compte.','Impossible de modifier les favoris. Réessayez.'],en:['My favorites','Add to favorites','Favorites are saved to your account.','Unable to update favorites. Please try again.']}[lang];async function api(path,body){let h={Authorization:'Bearer '+session()};if(body!==undefined)h['Content-Type']='application/json';let r=await fetch(API+path,{method:body===undefined?'GET':'POST',headers:h,...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(10000)});if(!r.ok){let e=new Error('Favorites unavailable');e.status=r.status;throw e}return r.json()}async function syncSaved(){if(!session()){signedIn=false;read();note.textContent=savedNote;onlySaved=false;filter();return}try{let data=await api('/community/mine');saved=new Set(data.favourites);signedIn=true;note.textContent=accountWords[2];filter()}catch(e){if(e.status===401){sessionStorage.removeItem('sg-estate-session');signedIn=false;read();onlySaved=false;note.textContent=savedNote;filter()}else note.textContent=accountWords[3]}}
function read(){saved=new Set()}
read();
const cards=[...document.querySelectorAll('.card')].map(c=>{
 const id=c.dataset.id,b=button(c,'',async()=>{let name=c.querySelector('h3').textContent;if(!session()){promptSave(id,name,b);return}b.disabled=true;try{if(!signedIn){let d=await api('/community/mine');saved=new Set(d.favourites);signedIn=true}let next=!saved.has(id);await api('/community/save',{business:id,saved:next});next?saved.add(id):saved.delete(id);note.textContent=accountWords[2];window.dispatchEvent(new CustomEvent('sg-favorite-notice',{detail:{name,saved:next}}))}catch(e){if(e.status===401){sessionStorage.removeItem('sg-estate-session');signedIn=false;read();promptSave(id,name,b)}else note.textContent=accountWords[3]}finally{b.disabled=false;filter()}},'bookmark');b.innerHTML=mark;b.setAttribute('aria-label',save+' · '+c.querySelector('h3').textContent);
 return {c,id,b,pin:c.hasAttribute('data-pin'),text:key(c.dataset.search+' '+c.textContent)}
});

const blockIds=new Set(["scenes-de-lin","youssef-impressions","marrakech-fine-food","studio-lid","les-artisans-createurs","sketch-design","medflex-decoration","atelier-maloukti","acotec","li-zine-zine","primaconfort","artisanat-bladna-tissus","maison-ach","galerie-f","dar-cuisines","ar-chic","kim-garo","kasbah-design","maitre-cirier","pil-poele","kaviar-crossfit","design-and-co","le-matelas","mimosa-collection","visilium","elegance-kitchen","luna-sarah","teak-house","galerie-pop","chic-print","luminaires-art-deco","um-mami","lab-shop","galerie-des-tanneurs","bibi-home","hightech-events","nuit-et-confort","wagarzam-tiss","deluxe-design","natus","atelier-sana","oriental-legend","stella-h","made-in-diva","jocker-cuir","nour-bougie","planet-kitchen","les-dix-doigts","maroc-fournitures-info","elite-et-chic","trendy-interiors","vision-originale","pretty-linge","cr-alu","moroccan-touch","verre-et-fusion","maison-d-ete","cmt","editions-vetiver","arzen","angie","stean-art-floral","sissi-morocco","florence-teillet","w-home","kader-oudainia"]);

const savedNote={en:'Sign in to access your favorites on any device.',fr:'Connectez-vous pour retrouver vos favoris sur tous vos appareils.',ar:'سجّل الدخول للوصول إلى مفضلتك من أي جهاز.'}[lang];function promptSave(business,name,trigger,onSuccess){let e=new CustomEvent('sg-save-intent',{cancelable:true,detail:{business,name,trigger,onSuccess}});if(window.dispatchEvent(e)){let u={ar:'/compte/',fr:'/fr/compte/',en:'/en/account/'}[lang];location.assign(business?u+'?business='+encodeURIComponent(business)+'&action=save':u+'?view=saved')}}
const note=document.createElement('p');note.className='bookmark-note';note.textContent=savedNote;
$('.desk-tools').after(note);
const chips=[...document.querySelectorAll('.sgcat:not(.sg-worship)')];
chips.forEach(a=>{
 a.dataset.key=a.pathname.split('/').filter(Boolean).pop();

 a.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();category.value=category.value===a.dataset.key?'':a.dataset.key;refresh()}
});
const tools=$('.desk-filter'),fav=button(tools,'',()=>{if(!session()){promptSave(null,'',fav,()=>{onlySaved=true;refresh()});return}onlySaved=!onlySaved;refresh()},'filter');
const clear=button($('.desk-sectors h2'),reset,()=>{q.value=category.value=info.value='';onlySaved=onlyMap=false;refresh()},'reset');
const moreBtn=button($('.desk-results'),more,()=>{limit+=12;filter()},'more');
const undo=button($('.desk-results'),reset,()=>clear.click(),'more');

const form=$('.portal-lookup'),suggest=document.createElement('div');
suggest.className='matches';suggest.hidden=true;form.append(suggest);

const civicBase={"ar":"/mosques/","fr":"/fr/mosquees/","en":"/en/mosques/"},civicTitle={"ar":"المساجد القريبة من سيدي غانم","fr":"Mosquées près de Sidi Ghanem","en":"Mosques near Sidi Ghanem"},civicLabel={"ar":"المساجد","fr":"Mosquées","en":"Mosques"},civicPlaces=[{"id":"al-massar","names":{"ar":"مسجد المسار","fr":"Mosquée Al Massar","en":"Al Massar Mosque"},"area":{"ar":"حي المسار · طريق آسفي","fr":"Quartier Al Massar · Route de Safi","en":"Al Massar neighborhood · Route de Safi"},"aliases":"massar al massar tayssir tissir المسار"},{"id":"al-jawhar","names":{"ar":"مسجد الجوهر","fr":"Mosquée Al Jawhar","en":"Al Jawhar Mosque"},"area":{"ar":"محور تاركة – سيدي غانم","fr":"Route reliant Targa et Sidi Ghanem","en":"Road connecting Targa and Sidi Ghanem"},"aliases":"jawhar jouhar جوهر الجوهر تarga تاركة"},{"id":"al-izdihar","names":{"ar":"مسجد الازدهار","fr":"Mosquée Al Izdihar","en":"Al Izdihar Mosque"},"area":{"ar":"حي الازدهار · شرق سيدي غانم","fr":"Quartier Al Izdihar · à l’est de Sidi Ghanem","en":"Al Izdihar neighborhood · east of Sidi Ghanem"},"aliases":"izdihar imran iimran العمران الإزدهار ازدهار"},{"id":"khalid-ibn-al-walid","names":{"ar":"مسجد خالد بن الوليد","fr":"Mosquée Khalid Ibn Al Walid","en":"Khalid Ibn Al Walid Mosque"},"area":{"ar":"حي الصنوبر · شرق سيدي غانم","fr":"Lotissement Sanaoubar · à l’est de Sidi Ghanem","en":"Sanaoubar neighborhood · east of Sidi Ghanem"},"aliases":"khalid walid oualid sanaoubar sanawbar خالد الوليد صنوبر الصنوبر"}];
function civicMatches(value){const term=key(value);if(!term)return null;const isGeneric=/(^| )(mosqu[eé]es?|mosques?|masjids?|masajid|مسجد|مساجد|المساجد|جامع|جوامع|صلاة|prayer)( |$)/u.test(term)||['mosq','mosqu','masj','مسج'].includes(term);const words=term.split(' ').filter(x=>!['mosque','mosquee','mosques','mosquees','masjid','مسجد','جامع','near','de','du','the','sidi','ghanem','سيدي','غانم'].includes(x));const specific=words.length?civicPlaces.filter(p=>words.every(w=>key(Object.values(p.names).join(' ')+' '+p.aliases).includes(w))):[];const identified=specific.length>0&&(isGeneric||term.length>=4);return isGeneric||identified?{rows:specific.length?specific:civicPlaces,hub:civicBase[lang]}:null;}
function civicLink(name,location,href){const a=document.createElement('a');a.href=href;const h=document.createElement('h3');h.textContent=name;const small=document.createElement('small');small.textContent=location;a.append(h,small);suggest.append(a)}
function suggestPlaces(){
 suggest.replaceChildren();
 const rows=cards.filter(row=>!row.c.hidden);
 if(!q.value.trim()||!form.contains(document.activeElement)){suggest.hidden=true;return}
 const civic=civicMatches(q.value);if(civic){civicLink(civicTitle[lang],civicLabel[lang],civic.hub);for(const p of civic.rows.slice(0,4))civicLink(p.names[lang],p.area[lang],civic.hub+p.id+'/');suggest.hidden=false;return}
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
const [quick,,clearText,full,call,email,website,hours,today,closed,appt,unknown,locate,closeText,choose,available,allInfo,contact,locationText,services]={
 en:['Quick view','','Clear','Full profile','Call','Email','Website','Opening hours','Today in Marrakech','Closed','By appointment','Not listed','Show on map','Close','','Filter by available information','All businesses','Contact','Location','Products and services'],
 fr:['Aperçu','','Effacer','Fiche complète','Appeler','E-mail','Site web','Horaires','Aujourd’hui à Marrakech','Fermé','Sur rendez-vous','Non renseigné','Voir sur la carte','Fermer','','Filtrer par information disponible','Toutes les fiches','Contact','Adresse','Produits et services'],
 ar:['نظرة سريعة','','مسح','الملف الكامل','اتصال','البريد الإلكتروني','الموقع الإلكتروني','ساعات العمل','اليوم في مراكش','مغلق','بموعد مسبق','غير متوفر','عرض على الخريطة','إغلاق','','تصفية حسب المعلومات المتاحة','جميع المؤسسات','التواصل','العنوان','المنتجات والخدمات']
}[lang];
const localeIndex={fr:0,en:1,ar:2}[lang];
function make(host,tag,cls='',label=''){
 const e=document.createElement(tag);e.className=cls;e.textContent=label;host.append(e);return e
}
const info=make(tools,'select','info-choice');
info.setAttribute('aria-label',available);info.hidden=true;
for(const [v,l] of [['',allInfo],['phone',{fr:'Téléphone',ar:'رقم الهاتف',en:'Phone'}[lang]],['email',email],['website',website],['hours',hours]])info.add(new Option(l,v));
info.onchange=refresh;
const sheet=make(document.body,'dialog','preview');
sheet.setAttribute('aria-labelledby','sheetTitle');
function action(host,label,href,kind=''){
 const a=make(host,'a',kind,label);a.href=href;
 if(/^https?:/.test(href)){a.rel='noopener noreferrer';a.target='_blank'}
 return a
}
function hoursText(h){return h==='closed'?closed:h==='appointment'?appt:h||unknown}
function openSheet(rows){
 sheet.replaceChildren();
 const header=make(sheet,'header');
 make(header,'h2','',quick).id='sheetTitle';
 button(header,'×',()=>sheet.close(),'close-sheet').setAttribute('aria-label',closeText);

 const rail=make(sheet,'div','sheet-grid');
 rail.style.setProperty('--cols',rows.length);
 const now=new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Casablanca',weekday:'short'}).format(new Date());
 const day=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(now);
 const formatter=new Intl.DateTimeFormat(lang,{weekday:'long',timeZone:'UTC'});
 for(const row of rows){
  const {record:r,c,pin}=row,box=make(rail,'section');
  make(box,'small','sector-label',c.querySelector('.tag').textContent);
  make(box,'h3','',r.name).dir='auto';
  make(box,'p','summary',r[lang]);
  const actions=make(box,'div','quick-actions');
  action(actions,full,c.querySelector('a').getAttribute('href'),'primary-action');

  button(actions,pin||blockIds.has(r.id)?locate:({ar:'العنوان',fr:'Adresse',en:'Address'})[lang],()=>{
   sheet.close();frame.contentWindow.postMessage({type:'district-focus',id:r.id},location.origin);
   $('#carte').scrollIntoView({block:'center'})
  },'map-action');
  function block(title){const el=make(box,'div','detail-block');make(el,'h4','',title);return el}
  const address=block(locationText);
  make(address,'p','',[c.querySelector('.sg-row-location small').textContent,r.street].filter(Boolean).join(' · '));

  const links=block(contact);
  if(r.phone)action(links,r.phone,'tel:'+r.phone).dir='ltr';
  if(r.email)action(links,r.email,'mailto:'+r.email).dir='ltr';
  if(/^https?:\/\//i.test(r.website))action(links,website,r.website);
  if(!links.querySelector('a'))links.remove();
  if(r.hours){const schedule=block(today);
  make(schedule,'p','',hoursText(r.hours?.[day])).dir='auto';
  {
   const details=make(schedule,'details');make(details,'summary','',hours);
   r.hours.forEach((value,i)=>{
    const line=make(details,'div',day===i?'current-day':'');
    make(line,'span','',formatter.format(new Date(Date.UTC(2024,0,i+1))));
    make(line,'span','',hoursText(value)).dir='auto'
   })
  }
  }
  const offers=r.offers?.map(item=>item[localeIndex]).filter(Boolean);
  if(offers?.length){const list=make(block(services),'ul');offers.forEach(label=>make(list,'li','',label))}
  const desc=lang==='ar'?r.detailsAr:r.details?.[localeIndex];
  if(typeof desc==='string')make(box,'p','description',desc)
 }
 sheet.showModal();sheet.scrollTop=0
}
sheet.onclick=e=>{if(e.target===sheet){const rect=sheet.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)sheet.close()}};
fetch('/catalogue.json?v=14').then(res=>res.json()).then(data=>{
 const records=new Map(data.records.map(r=>[r.id,r]));
 if(cards.some(x=>!records.has(x.id)))return;
 for(const row of cards){
  const r=row.record=records.get(row.id);
  row.text+=' '+key([r.street,...(r.offers||[]).flat()].join(' '));
  const bar=make(row.c,'div','card-tools');
  button(bar,quick,()=>openSheet([row]),'quick').setAttribute('aria-label',quick+' · '+r.name);

 }
 info.hidden=false;filter()
}).catch(err=>console.warn('Business details unavailable',err));

function filter(){
 const terms=key(q.value).split(' '),ids=[];
 let n=0;
 for(const {c,b,id,pin,text,record} of cards){
 b.setAttribute('aria-pressed',saved.has(id));b.title=signedIn?accountWords[2]:savedNote;b.setAttribute('aria-label',(saved.has(id)?({ar:'إزالة من المفضلة',fr:'Retirer des favoris',en:'Remove bookmark'})[lang]:(signedIn?accountWords[1]:save))+' · '+c.querySelector('h3').textContent);
 const show=(!info.value||record?.[info.value])&&(!category.value||category.value===c.dataset.cat)&&(!onlySaved||saved.has(id))&&(!onlyMap||pin)&&terms.every(x=>text.includes(x));
 c.hidden=!show||++n>limit;
 if(show)ids.push(id)
 }
 chips.forEach(a=>a.classList.toggle('chosen',category.value===a.dataset.key));
 const current=chips.find(a=>a.classList.contains('chosen'));
 sector.hidden=!current;if(current)sector.href=current.href;
 fav.innerHTML=mark+(signedIn?accountWords[0]+' ('+saved.size+')':favorites);fav.setAttribute('aria-pressed',onlySaved);
 $('#desk-clear').hidden=!q.value;clear.hidden=!(info.value||onlyMap||onlySaved||category.value||q.value);
 empty.hidden=undo.hidden=n>0;empty.textContent=onlySaved&&!saved.size?none:original;const civic=civicMatches(q.value);if(civic&&!n){empty.hidden=false;empty.replaceChildren();const a=document.createElement('a');a.href=civic.hub;a.textContent=civicTitle[lang];empty.append(a);undo.hidden=true;}
 moreBtn.hidden=n<=limit;
 suggestPlaces();
 frame.contentWindow.postMessage({type:'district-filter',ids},location.origin)
}
function refresh(){limit=12;filter()}
q.oninput=category.onchange=refresh;
$('#desk-clear').onclick=()=>{q.value='';refresh();q.focus()};
$('.portal-lookup').onsubmit=e=>{e.preventDefault();const civic=civicMatches(q.value);if(civic){location.assign(civic.hub);return}$('#register-title').focus({preventScroll:true});$('#annuaire').scrollIntoView()};
window.addEventListener('storage',()=>{if(!session()){read();filter()}});window.addEventListener('sg-account-change',syncSaved);window.addEventListener('pageshow',syncSaved);
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data==='district-ready')filter()});
filter();if(session())syncSaved()
})();
