(()=>{
const book=document.querySelector('.atelier-book');
if(!book)return;
const pick=book.querySelector('.leaf-choices'),leaves=book.querySelectorAll('[data-leaf]'),tabs=[...pick.querySelectorAll('button')];
let index=0;
function select(i){
 index=(i+tabs.length)%tabs.length;
 for(const el of leaves)el.hidden=Number(el.dataset.leaf)!==index;
 for(const [j,tab] of tabs.entries())tab.setAttribute('aria-pressed',j===index?'true':'false')
}
tabs.forEach((tab,i)=>{tab.onclick=()=>select(i)});
pick.hidden=false;
pick.addEventListener('keydown',e=>{
 const delta={ArrowDown:1,ArrowUp:-1,ArrowRight:1,ArrowLeft:-1}[e.key];
 if(!delta)return;
 e.preventDefault();select(index+delta);tabs[index].focus()
});
const art=book.querySelector('.leaf-art');
let start;
art.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
art.addEventListener('touchend',e=>{if(!start||!e.changedTouches.length)return;
 const x=e.changedTouches[0].clientX-start.clientX,y=e.changedTouches[0].clientY-start.clientY;start=null;
 if(Math.abs(x)>50&&Math.abs(x)>2*Math.abs(y))select(index+Math.sign(-x)*(document.documentElement.dir==='rtl'?-1:1))
},{passive:true});
const search=document.getElementById('search'),heading=document.getElementById('register-title'),results=document.getElementById('annuaire');
if(!search||!heading||!results)return;
const original=heading.textContent;
const undo=document.createElement('button');
undo.className='leaf-all';undo.type='button';undo.hidden=true;
undo.textContent={en:'Show all businesses',fr:'Voir toutes les entreprises',ar:'عرض جميع المؤسسات'}[document.documentElement.lang];
heading.after(undo);
undo.onclick=()=>{document.querySelector('.desk-sectors button.reset')?.click();heading.focus({preventScroll:true})};
let term='';
const clearTitle=()=>{if(term&&search.value!==term){heading.textContent=original;undo.hidden=true;term=''}};
search.addEventListener('input',clearTitle);
document.addEventListener('click',clearTitle);
book.querySelectorAll('.leaf-lookup').forEach(a=>a.addEventListener('click',e=>{
 const reset=document.querySelector('.desk-sectors button.reset');
 if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||!reset)return;
 e.preventDefault();
 reset.click();term=search.value=a.dataset.term;
 search.dispatchEvent(new Event('input',{bubbles:true}));
 heading.textContent=a.textContent;undo.hidden=false;
 results.scrollIntoView({block:'start'});heading.focus({preventScroll:true});
}));
})();