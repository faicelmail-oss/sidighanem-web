'use strict';
document.querySelector('.portal-lookup')?.addEventListener('submit',event=>{
  event.preventDefault();
  const result=document.getElementById('register-title');
  if(!result)return;
  history.replaceState(null,'','#annuaire');
  result.focus({preventScroll:true});
  result.scrollIntoView({block:'start',behavior:'instant'});
});
