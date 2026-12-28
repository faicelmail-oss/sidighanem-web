(function(){
 'use strict';
 const names={ar:['الصبح','الشروق','الظهر','العصر','المغرب','العشاء'],fr:['Fajr','Chourouq','Dhohr','Asr','Maghrib','Icha'],en:['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha']};
 const copy={
  ar:{locale:'ar-MA',next:'الصلاة القادمة',unavailable:'مواقيت هذا اليوم غير متاحة حاليا. يرجى الرجوع إلى الموقع الرسمي.'},
  fr:{locale:'fr-MA',next:'Prochaine prière',unavailable:'Les horaires de ce jour sont momentanément indisponibles. Consultez le site officiel.'},
  en:{locale:'en-GB',next:'Next prayer',unavailable:'Today’s timetable is temporarily unavailable. Please consult the official timetable.'}
 };
 function dateKey(now){return now.toISOString().slice(0,10);}
 function select(data,now){
  // The Ministry's published legal clock is GMT since 20 Sep 2026.
  // UTC deliberately avoids stale Africa/Casablanca device timezone databases.
  if(!data||data.cityCode!==104||data.timezone!=='GMT'||data.version!==1)return null;
  const key=dateKey(now), day=Number(key.slice(8,10)), month=data.months&&data.months[key.slice(0,7)];
  const row=month&&month.times&&month.times[day-1];
  if(!Array.isArray(row)||row.length!==6||!row.every(t=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t))||row.some((t,i)=>i&&t<=row[i-1]))return null;
  const hh=now.getUTCHours()*60+now.getUTCMinutes();
  const next=row.findIndex((t,i)=>i!==1&&Number(t.slice(0,2))*60+Number(t.slice(3))>=hh);
  return {key,row,next};
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={select,dateKey};return;}
 const panels=[...document.querySelectorAll('[data-marrakech-prayers]')];
 if(!panels.length)return;
 let dataset=null, fetching=false,lastFetch=0,lastPaint='';
 const lang=Object.prototype.hasOwnProperty.call(names,document.documentElement.lang)?document.documentElement.lang:'en';
 const c=copy[lang];
 function formatDate(now){return new Intl.DateTimeFormat(c.locale,{timeZone:'UTC',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(now);}
 function render(now){
  const current=select(dataset,now);
  const marker=current?current.key+'|'+current.row.join(',')+'|'+current.next:'missing|'+dateKey(now);
  if(lastPaint===marker)return;lastPaint=marker;
  panels.forEach(panel=>{
   const date=panel.querySelector('[data-prayer-date]'),status=panel.querySelector('[data-prayer-status]'),grid=panel.querySelector('[data-prayer-grid]'),next=panel.querySelector('[data-prayer-next]');
   date.textContent=formatDate(now);date.dateTime=dateKey(now);
   if(!current){grid.hidden=true;next.hidden=true;status.textContent=c.unavailable;status.hidden=false;return;}
   status.hidden=true;grid.replaceChildren();
   current.row.forEach((value,i)=>{
    const cell=document.createElement('div'), label=document.createElement('dt'), time=document.createElement('dd');
    cell.className='prayer-time'+(i===current.next?' prayer-time-next':'');if(i===1)cell.classList.add('prayer-sunrise');
    label.textContent=names[lang][i];time.textContent=value;time.dir='ltr';cell.append(label,time);grid.append(cell);
   });
   grid.hidden=false;next.hidden=current.next<0;
   if(current.next>=0)next.textContent=c.next+' : '+names[lang][current.next]+' · '+current.row[current.next];
  });
 }
 async function refresh(){
  if(fetching)return;fetching=true;lastFetch=Date.now();
  try{
   const res=await fetch('/marrakech-prayer-times.json',{cache:'no-store',credentials:'same-origin'});
   if(!res.ok)throw new Error('timetable unavailable');
   const data=await res.json();if(data.cityCode!==104||data.timezone!=='GMT')throw new Error('invalid timetable');
   dataset=data;
  }catch(e){/* An already fetched, exact-date verified row can still be displayed. */}
  finally{fetching=false;render(new Date());}
 }
 refresh();
 setInterval(()=>{const now=new Date();render(now);if(Date.now()-lastFetch>600000||!select(dataset,now))refresh();},60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){render(new Date());refresh();}});
})();
