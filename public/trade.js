(()=>{
const form=document.getElementById('brief'),kind=document.getElementById('kind'),kinds=JSON.parse(document.getElementById('kinds').textContent);
function start(){if(!kinds.includes(location.hash.slice(1)))return;kind.selectedIndex=kinds.indexOf(location.hash.slice(1));kind.dispatchEvent(new Event('change'));if(!form.hidden)form.scrollIntoView({block:'start'})}
document.querySelectorAll('[data-start]').forEach(a=>a.addEventListener('click',()=>{if(location.hash===a.hash)start()}));
start();
const share=document.getElementById('shareTrade'),url=document.querySelector('link[rel=canonical]').href;
share.onclick=async()=>{if(navigator.share){try{await navigator.share({title:document.title,url});return}catch(e){if(e.name==='AbortError')return}}
try{await navigator.clipboard.writeText(url);share.textContent=share.dataset.copied}catch{const field=document.getElementById('linkTrade');field.hidden=false;field.value=url;field.select()}};
const area=document.getElementById('area');if(area){const city=document.getElementById('supplierCity');area.onchange=()=>{city.disabled=city.parentElement.hidden=area.selectedIndex!==4;city.required=!city.disabled;if(city.disabled)city.value=''};area.onchange()}
})();