'use strict';
const d=document.querySelector('.district-desk');
if(d){
 const q=d.querySelector('#search'),category=d.querySelector('#category'),count=d.querySelector('#count'),clear=d.querySelector('#desk-clear'),empty=d.querySelector('#desk-empty'),sector=d.querySelector('#desk-sector-link'),title=d.querySelector('#register-title'),cards=[...d.querySelectorAll('.registry .card')];
 const name=count.textContent.replace(/^\s*\d+\s*/,'');
 const key=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[أإآ]/g,'ا').replace(/[’']/g,' ').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const searchable=cards.map(c=>key(c.dataset.search||c.textContent));
 const routes=new Map([...d.querySelectorAll('.sgcat[href]')].map(a=>[new URL(a.href).pathname.split('/').filter(Boolean).at(-1),a.href]));
 function filter(){
   const terms=key(q.value).split(' ').filter(Boolean);
   let n=0;cards.forEach((card,i)=>{const yes=(!category.value||card.dataset.cat===category.value)&&terms.every(x=>searchable[i].includes(x));card.hidden=!yes;if(yes)n++;});
   count.textContent=n+' '+name;clear.hidden=!q.value;empty.hidden=n!==0;sector.hidden=!routes.has(category.value);
   if(!sector.hidden)sector.href=routes.get(category.value);else sector.removeAttribute('href');
 }
 q.addEventListener('input',filter);category.addEventListener('change',filter);
 clear.addEventListener('click',()=>{q.value='';filter();q.focus();});
 d.querySelector('form').addEventListener('submit',e=>{e.preventDefault();filter();title.focus({preventScroll:true});title.scrollIntoView({block:'start'});});
 filter();
}