'use strict';
const form=document.getElementById('maker-form');
if(form){
 let url='';
 const result=form.querySelector('.maker-result'),box=result.querySelector('textarea'),status=result.querySelector('.maker-status'),download=result.querySelector('[data-download]');
 form.querySelector('[type=submit]').disabled=false;
 document.querySelectorAll('[data-option]').forEach(a=>a.addEventListener('click',()=>{form.elements.option.selectedIndex=Number(a.dataset.option);result.hidden=true}));
 form.addEventListener('input',()=>{result.hidden=true});
 form.addEventListener('submit',e=>{e.preventDefault();const lines=[document.getElementById('project-title').textContent,'Huilarome LAB · Sidi Ghanem · Marrakech',''];
 for(const key of ['option','product','quantity','package','delivery','date']){const field=form.elements[key],value=field.value.trim();if(value){const label=field.closest('label').firstChild.textContent.trim();lines.push(label+': '+value)}} 
 box.value=lines.join('\n'); if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(new Blob([box.value],{type:'text/plain;charset=utf-8'}));download.href=url;status.textContent='';result.hidden=false;box.focus();
 });
 result.querySelector('[data-copy]').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(box.value);status.textContent=form.dataset.done}catch{box.focus();box.select();status.textContent=form.dataset.copyFail}});
}