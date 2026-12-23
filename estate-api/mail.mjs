const inbox='contact@sidighanem.com';
const config=()=>({client:process.env.ZOHO_CLIENT_ID,secret:process.env.ZOHO_CLIENT_SECRET,refresh:process.env.ZOHO_REFRESH_TOKEN,account:process.env.ZOHO_ACCOUNT_ID});
export const mailConfigured=()=>Object.values(config()).every(Boolean);
let cached,expires=0,refreshInFlight;
async function token(){
 if(cached&&Date.now()<expires)return cached;
 if(refreshInFlight)return refreshInFlight;
 refreshInFlight=(async()=>{
  const {client,secret,refresh}=config();
  const response=await fetch('https://accounts.zoho.eu/oauth/v2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:client,client_secret:secret,refresh_token:refresh,grant_type:'refresh_token'}),signal:AbortSignal.timeout(12000)});
  const result=await response.json();
  if(!response.ok||!result.access_token)throw Error('Zoho token unavailable');
  cached=result.access_token;expires=Date.now()+Math.max(30,(Number(result.expires_in)||3600)-120)*1000;return cached;
 })();
 try{return await refreshInFlight}finally{refreshInFlight=null}
}
const types={contact:'Contact / partnership',commercial:'Commercial enquiry',listing:'Property listing',request:'Property search','business-claim':'Business claim','business-photo':'Business photo','business-feedback':'Business feedback','business-update':'Business update','business-experience':'Business experience'};
const labels={name:'Name',contact:'Contact',email:'Email',company:'Company',phone:'Telephone',description:'Enquiry',destination:'Destination',location:'Location',budget:'Budget',currency:'Currency',timing:'Timing',stage:'Stage',surface:'Surface (m²)',surfaceMax:'Maximum area (m²)',price:'Price',priceMax:'Maximum budget',availability:'Availability',products:'Products',relation:'Relation',experienceType:'Experience',conditions:'Conditions',funding:'Funding',role:'Role',priceMode:'Price visibility',locale:'Language',details:'Details'};
const oneLine=(s)=>String(s||'').replace(/[\r\n\x00-\x1f]+/g,' ').slice(0,200);
export function formatNotification(row){
 const data=row.data||{},type=types[row.kind]||'Website enquiry',title=oneLine(data.title||row.category);
 const body=['SidiGhanem.com — '+type,'Reference: '+row.id,'Received: '+new Date(row.created).toISOString(),'Category: '+row.category,'Operation: '+row.operation,''];
 for(const [key,value] of Object.entries(data)){
  if(key==='title'||key==='consent'||value===null||value===undefined||value==='')continue;
  if(key==='details'&&value&&typeof value==='object'){for(const [k,v] of Object.entries(value))if(v)body.push(k+': '+String(v));continue}
  body.push((labels[key]||key)+': '+String(value));
 }
 if(row.photos>0)body.push('',row.photos+' photo(s) are available in the private moderation dashboard.');
 body.push('','Manage the submission: https://sidighanem.com/estate-admin/');
 return {fromAddress:inbox,toAddress:inbox,subject:'Sidi Ghanem · '+type+' · '+title+' ['+String(row.id).slice(0,8)+']',content:body.join('\n'),mailFormat:'plaintext',encoding:'UTF-8'};
}
async function sendMail(message){
 if(!mailConfigured())throw Error('Email not configured');
 let response;
 for(let retry=0;retry<2;retry++){
  response=await fetch('https://mail.zoho.eu/api/accounts/'+encodeURIComponent(config().account)+'/messages',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Zoho-oauthtoken '+await token()},body:JSON.stringify(message),signal:AbortSignal.timeout(20000)});
  if(response.status!==401)break; cached=null;expires=0;
 }
 const result=await response.json();
 if(!response.ok||(result.status&&Number(result.status.code)!==200))throw Error('Zoho send failed ('+response.status+')');
 return true;
}

export async function sendNotification(row){return sendMail(formatNotification(row))}
export async function sendVerification(email,code,lang){
 if(!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email))throw Error('Invalid email');
 if(!/^[a-f0-9]{64}$/.test(code))throw Error('Invalid verification token');
 const locale=['en','fr','ar'].includes(lang)?lang:'en',link='https://sidighanem.com/verify-email/#token='+code+'&lang='+locale;
 const copy={
 en:['Verify your Sidi Ghanem account','Confirm your email address and choose your password using the link below. The link expires in 30 minutes. If you did not request an account, you can ignore this email.'],
 fr:['Confirmez votre compte Sidi Ghanem','Confirmez votre adresse e-mail et choisissez votre mot de passe à l’aide du lien ci-dessous. Le lien expire après 30 minutes. Si vous n’avez pas demandé de compte, ignorez cet e-mail.'],
 ar:['تأكيد حسابك في سيدي غانم','أكد عنوان بريدك الإلكتروني واختر كلمة المرور عبر الرابط أدناه. تنتهي صلاحية الرابط بعد 30 دقيقة. إذا لم تطلب إنشاء حساب، يمكنك تجاهل هذه الرسالة.']
 }[locale];
 return sendMail({fromAddress:inbox,toAddress:email,subject:copy[0],content:copy[1]+'\n\n'+link+'\n\nSidiGhanem.com',mailFormat:'plaintext',encoding:'UTF-8'});
}
