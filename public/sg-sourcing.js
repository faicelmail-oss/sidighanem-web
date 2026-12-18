'use strict';
function sourcingDraft(form){
 const lines=[];
 for(const field of form.querySelectorAll('select,input,textarea')){
   const value=field.value.trim();
   if(value){const label=field.closest('label').querySelector('span').textContent.trim();lines.push(label+'\n'+value);}
 }
 return 'mailto:info@sidighanem.com?subject='+encodeURIComponent(form.dataset.subject)+'&body='+encodeURIComponent(lines.join('\n\n'));
}
const sourcing=document.querySelector('.sg-sourcing-form');
if(sourcing){
 sourcing.querySelector('button').disabled=false;
 sourcing.addEventListener('submit',e=>{
   e.preventDefault();
   const detail=sourcing.elements.details;
   if(!detail.value.trim()){detail.focus();return;}
   location.href=sourcingDraft(sourcing);
   sourcing.querySelector('.sg-sourcing-status').textContent=sourcing.dataset.draft;
 });
}