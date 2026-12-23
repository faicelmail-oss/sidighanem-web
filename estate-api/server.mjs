import http from 'node:http';
import {randomBytes,randomUUID,scrypt as sc,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
import pg from 'pg';
import sharp from 'sharp';
import {mailConfigured,sendNotification,sendVerification} from './mail.mjs';
const scrypt=promisify(sc), allowed=new Set(['https://sidighanem.com','https://www.sidighanem.com','https://sidighanem.onrender.com']);
const db=new pg.Pool({connectionString:process.env.DATABASE_URL,max:5});
const kinds=new Set(['factory','warehouse','workshop','showroom','commercial','office','industrial-land','land','investment','apartment','villa','house','riad','other']);
const intakeOpen=process.env.ESTATE_INTAKE_OPEN==='true';
const types=new Set(['sale','rent']), statuses=new Set(['pending','published','rejected','withdrawn']);
const logo='<svg xmlns="http://www.w3.org/2000/svg" width="220" height="90" viewBox="0 0 220 90"><rect x="0" y="0" width="220" height="90" rx="6" fill="white" opacity=".58"/><g transform="translate(9 5) scale(.068) translate(-409 -545)"><path fill="#121b24" d="M883 820H707A205 205 0 0 0 523 1114A205 205 0 0 0 614 1503H902V1367H614A69 69 0 0 1 614 1229H1638V880H1510V1094H1399V906H1271V1094H1160V932H1032V1094H707A69 69 0 0 1 707 956H883Z"/><path fill="#ce4c31" d="M665 545H793V682H665Z"/></g><text x="99" y="47" font-family="sans-serif" font-size="12" font-weight="bold" fill="#121b24">SidiGhanem.com</text></svg>';
const hash=s=>createHash('sha256').update(s).digest('hex');
const clean=(s,max=250)=>typeof s==='string'?s.trim().slice(0,max):'';
const emailOk=e=>/^\S+@[^\s@]+\.\S+$/.test(e)&&e.length<=254;
const sessions=new Map(), rates=new Map(); // session hashes persisted in DB; maps used only for throttling
setInterval(()=>rates.clear(),600000).unref();
async function init(){await db.query(`CREATE TABLE IF NOT EXISTS re_accounts(id uuid PRIMARY KEY,email text UNIQUE NOT NULL,name text NOT NULL,password text NOT NULL,created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS re_sessions(token text PRIMARY KEY,account uuid REFERENCES re_accounts(id) ON DELETE CASCADE,expires timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS re_items(id uuid PRIMARY KEY,account uuid REFERENCES re_accounts(id),kind text NOT NULL,operation text NOT NULL,category text NOT NULL,status text NOT NULL DEFAULT 'pending',data jsonb NOT NULL,created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS re_photos(id uuid PRIMARY KEY,item uuid REFERENCES re_items(id) ON DELETE CASCADE,image bytea NOT NULL,position integer NOT NULL);
CREATE INDEX IF NOT EXISTS re_items_status ON re_items(status,kind);
ALTER TABLE re_accounts ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'individual';
ALTER TABLE re_accounts ADD COLUMN IF NOT EXISTS email_verified_at timestamptz;
CREATE TABLE IF NOT EXISTS re_email_verifications(email text PRIMARY KEY, token_hash text NOT NULL UNIQUE, name text NOT NULL, role text NOT NULL, expires timestamptz NOT NULL,last_sent timestamptz NOT NULL,day_start date NOT NULL,sends int NOT NULL);
CREATE INDEX IF NOT EXISTS re_email_verifications_expiry ON re_email_verifications(expires);
DELETE FROM re_email_verifications WHERE expires < now()-interval '7 days';
CREATE TABLE IF NOT EXISTS re_favourites(account uuid REFERENCES re_accounts(id) ON DELETE CASCADE,business text NOT NULL,created timestamptz DEFAULT now(),PRIMARY KEY(account,business));
CREATE UNIQUE INDEX IF NOT EXISTS re_verified_business_unique ON re_items(category) WHERE kind='business-claim' AND status='published';
CREATE TABLE IF NOT EXISTS re_mail_outbox(item uuid PRIMARY KEY REFERENCES re_items(id) ON DELETE CASCADE,sent_at timestamptz,attempts int NOT NULL DEFAULT 0,next_attempt timestamptz NOT NULL DEFAULT now());
CREATE OR REPLACE FUNCTION queue_re_mail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN INSERT INTO re_mail_outbox(item) VALUES(NEW.id) ON CONFLICT DO NOTHING; RETURN NEW; END $$;
DROP TRIGGER IF EXISTS re_mail_queue ON re_items;
CREATE TRIGGER re_mail_queue AFTER INSERT ON re_items FOR EACH ROW EXECUTE FUNCTION queue_re_mail();`)}
const businessIds=new Set(["chabi-chic","crea-jit","scenes-de-lin","marrakine","youssef-impressions","event-print","4s-print","marrakech-fine-food","studio-lid","tapis-marocain","les-artisans-createurs","d-co-art-gallery","le-pavillon-jit","tribaliste-the-lab","retroplus","alu-inc","z-inside","proec","sketch-design","medflex-decoration","alaq-aluminium","aluminium-du-maroc","mon-tapis","tam-tam-edit","magasin-general","atelier-balagan","atelier-landon","the-boho-lab","yam-distribution","agro-food-industrie","lumieres-mediterraneennes","screentex","atelier-maloukti","cartier-saada","studio-rachad","fatina-food","maison-nicole","ilmatex","moon-garden","soufiane-zarib","acotec","dome-living-berberpoint","li-zine-zine","primaconfort","beldi-design","antik-fauteuil","artisanat-bladna-tissus","henry-cath","maison-ach","the-makers","galerie-f","jad-design","marrakech-sidi-ghanem","le-zinc","attijariwafa-bank","bank-of-africa","atraxion-4x4","kanzek","pharmacie-al-balsam","pharmacie-haj-boubker","pharmacie-hay-sinai","pharmacie-bismillah","smart-appliance","ajiad-auto-services","data-embassy","ebf-emerging-business-factory","lrnce-studio","biocylab","moroccan-travertine","rigotang-art-gallery","odora-marrakech","dar-cuisines","c-lab-dermatology-292","alqasr","la-marrakechoise","caisson-meuble","cote-bougie","megaconfort","kech-design","ar-chic","purnaturel","be-artisan","sitaara-couture","topolina","the-atlas-craft","rpm-garage","au-sable-blanc","camiverre","hesperis-coffee-factory","l-as-du-carrelage","atelier-zellige","kim-garo","ottoman-interior","koala-pvc","com-to-print","kasbah-design","gouartech","losning-company","sbcit","aquaplast","insideast","kifcom-360","marrakech-fournitures-equipements","impelab","stella-cadente","carre-lighting","maitre-cirier","pil-poele","ks-event","kaviar-crossfit","le-matelas","mimosa-collection","visilium","elegance-kitchen","luna-sarah","teak-house","galerie-pop","chic-print","luminaires-art-deco","um-mami","lab-shop","galerie-des-tanneurs","bibi-home","hightech-events","les-sens-de-marrakech","comptoir-agricole-et-industriel","nuit-et-confort","wagarzam-tiss","deluxe-design","natus","atelier-sana","oriental-legend","stella-h","made-in-diva","jocker-cuir","nour-bougie","ama-garden","outlet-shop","planet-kitchen","itrane-marbre","les-dix-doigts","maroc-fournitures-info","elite-et-chic","lalla","flamme-plus","huilarome","mcc-gallery","trendy-interiors","mf-interiors","iki-restaurant","vision-originale","pretty-linge","cr-alu","comptoir-paysan","moroccan-touch","glee-naturals","verre-et-fusion","maison-d-ete","cmt","editions-vetiver","arzen","angie","stean-art-floral","virginie-darling","maison-sarayan","heritage-berbere","sissi-morocco","florence-teillet","w-home","gueliz-pneus","zamzam-mall","cogemil","kader-oudainia","jajjah","fiasom","menalco","provema","max-guadagno","outa-architects","crearchid","bleu-architecture","ladar-concept","naterra-factory","adaoulia","marbre-d-or","bricoma","electroplanet","sepalumic","sud-transmission","touvis","cosmetiklab-laboratoires","es-confection","equipement-el-joud","enomaroc"]),memberRoles=new Set(['individual','professional','owner']);
function businessId(v){const id=clean(v,128);if(!businessIds.has(id))fail(422,'Unknown business');return id}
const ready=process.env.DATABASE_URL?init().then(()=>true).catch(e=>{console.error('Database initialization failed',e.code);return false}):Promise.resolve(false);
async function deliverMail(item=null){
 if(!mailConfigured())return;
 // Claim once with a retry delay; failures remain in the private durable outbox.
 const {rows}=await db.query(`WITH target AS (SELECT item FROM re_mail_outbox WHERE sent_at IS NULL AND next_attempt<=now() AND ($1::uuid IS NULL OR item=$1::uuid) ORDER BY next_attempt LIMIT 1 FOR UPDATE SKIP LOCKED), claimed AS (UPDATE re_mail_outbox o SET attempts=attempts+1,next_attempt=now()+interval '5 minutes' FROM target WHERE o.item=target.item RETURNING o.item) SELECT i.*, (SELECT count(*)::int FROM re_photos WHERE item=i.id) photos FROM claimed c JOIN re_items i ON i.id=c.item`,[item]);
 if(!rows.length)return;
 const row=rows[0];
 try{await sendNotification(row);await db.query('UPDATE re_mail_outbox SET sent_at=now() WHERE item=$1',[row.id]);console.info('Enquiry email delivered',row.kind,row.id)}
 catch(e){console.error('Enquiry email queued for retry',row.kind,row.id)}
}
function notify(item){return deliverMail(item).catch(()=>console.error('Enquiry email queue delayed'))}
let draining=false;
async function drain(){if(draining||!(await ready)||!mailConfigured())return;draining=true;try{for(let i=0;i<10;i++){await deliverMail();}}catch{console.error('Email queue retry delayed')}finally{draining=false}}
ready.then(async ok=>{if(!ok)return;try{const {rows}=await db.query("SELECT kind,count(*)::int AS submissions FROM re_items WHERE created>=now()-interval '24 hours' GROUP BY kind ORDER BY kind");console.info('Last 24 hours submission counts',JSON.stringify(rows));}catch{console.error('Submission count check failed')}await drain()});
setInterval(drain,60000).unref();

async function read(req){let bytes=0,parts=[];for await(const b of req){bytes+=b.length;if(bytes>12_000_000)throw Object.assign(Error('Payload too large'),{status:413});parts.push(b)}let result;try{result=JSON.parse(Buffer.concat(parts).toString())}catch{throw Object.assign(Error('Invalid JSON'),{status:400})}if(!result||Array.isArray(result)||typeof result!=='object')throw Object.assign(Error('Invalid input'),{status:400});return result}
function fail(status,msg){throw Object.assign(Error(msg),{status})}
function authToken(req){return (req.headers.authorization||'').replace(/^Bearer /,'')}
function validVerificationEmail(email){return email.length<=254&&/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)}
async function issueVerification(email,name,role,lang){
 if(!mailConfigured())fail(503,'Verification email unavailable; try later');
 const token=randomBytes(32).toString('hex'),client=await db.connect();
 try{await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(58392043)');
 const {rows}=await client.query("SELECT COALESCE(sum(sends),0)::int AS total FROM re_email_verifications WHERE day_start=CURRENT_DATE");if(rows[0].total>=100)fail(429,'Verification limit reached; try later');
 const r=await client.query(`INSERT INTO re_email_verifications(email,token_hash,name,role,expires,last_sent,day_start,sends) VALUES($1,$2,$3,$4,now()+interval '30 minutes',now(),CURRENT_DATE,1) ON CONFLICT(email) DO UPDATE SET token_hash=EXCLUDED.token_hash,name=EXCLUDED.name,role=EXCLUDED.role,expires=EXCLUDED.expires,last_sent=now(),day_start=CURRENT_DATE,sends=CASE WHEN re_email_verifications.day_start=CURRENT_DATE THEN re_email_verifications.sends+1 ELSE 1 END WHERE re_email_verifications.last_sent<now()-interval '2 minutes' AND (re_email_verifications.day_start<>CURRENT_DATE OR re_email_verifications.sends<3) RETURNING email`,[email,hash(token),name,role]);if(!r.rowCount)fail(429,'Please wait before requesting another verification email');await client.query('COMMIT');
 }catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
 try{await sendVerification(email,token,lang);console.info('Account verification email accepted')}catch{console.error('Account verification email failed');fail(503,'Verification email unavailable; try again in a few minutes')}
}
async function account(req){const token=authToken(req);if(!/^[a-f0-9]{64}$/.test(token))fail(401,'Sign in required');const {rows}=await db.query('SELECT a.id,a.email,a.name,a.role FROM re_sessions s JOIN re_accounts a ON a.id=s.account WHERE s.token=$1 AND s.expires>now() AND a.email_verified_at IS NOT NULL',[hash(token)]);if(!rows.length)fail(401,'Sign in required');return rows[0]}
async function session(a){const token=randomBytes(32).toString('hex');await db.query("INSERT INTO re_sessions VALUES($1,$2,now()+interval '7 days')",[hash(token),a.id]);return {token,name:a.name,email:a.email}}
function admin(req){let actual=authToken(req),expected=process.env.ESTATE_ADMIN_TOKEN||'';if(!expected||actual.length!==expected.length||!timingSafeEqual(Buffer.from(actual),Buffer.from(expected)))fail(401,'Unauthorized')}
function dataValidation(body,kind){const category=clean(body.category),operation=clean(body.operation);if(!kinds.has(category)||!types.has(operation))fail(422,'Choose transaction and property type');const data={};for(const k of ['location','surface','surfaceMax','price','priceMax','priceMode','title','description','contact','phone','role','availability','currency','conditions','funding','timing','locale'])data[k]=clean(body[k],k==='description'?4000:250);if(!data.location||!data.phone||!data.contact)fail(422,'Location and contact required');if(!body.privacy||body.consentVersion!=='2026-12-22')fail(422,'Consent required');if(kind==='listing'&&(!body.rights||!body.authority||!body.partnership||!data.title||!data.description||!data.surface||!data.role))fail(422,'Listing details and declarations required');if(kind==='request'&&!data.description)fail(422,'Describe your requirements');for(const k of ['surface','surfaceMax','price','priceMax'])if(data[k]&&(!/^\d+(\.\d{1,2})?$/.test(data[k])||Number(data[k])<=0))fail(422,'Invalid amount');if(data.priceMode==='public'&&!data.price)fail(422,'Price required');if(!['public','private','negotiable',''].includes(data.priceMode))fail(422,'Invalid price visibility');data.currency=['MAD','EUR','USD'].includes(data.currency)?data.currency:'MAD';data.details={};if(body.details&&typeof body.details==='object'&&!Array.isArray(body.details))for(const [k,v] of Object.entries(body.details).slice(0,40)){if(/^[a-zA-Z0-9_-]{1,50}$/.test(k))data.details[k]=clean(v,500)}data.consent={privacy:true,rights:!!body.rights,authority:!!body.authority,partnership:!!body.partnership,version:body.consentVersion,at:new Date().toISOString()};return {category,operation,data}}
async function photo(raw){if(typeof raw!=='string'||!/^data:image\/(jpeg|png|webp);base64,/.test(raw))fail(422,'Invalid image');const b=Buffer.from(raw.split(',')[1],'base64');if(b.length>2_000_000)fail(413,'Photo too large');try{const initial=await sharp(b,{limitInputPixels:30_000_000}).rotate().resize({width:1400,height:1400,fit:'inside',withoutEnlargement:true}).jpeg({quality:82}).toBuffer();const meta=await sharp(initial).metadata();if(meta.width<240||meta.height<180)fail(422,'Image too small');const watermark=await sharp(Buffer.from(logo)).resize({width:Math.min(220,Math.max(100,Math.round(meta.width*.22)))}).png().toBuffer();return await sharp(initial).composite([{input:watermark,gravity:'southeast'}]).jpeg({quality:84}).toBuffer()}catch(e){if(e.status)throw e;fail(422,'Invalid photo')}}
http.createServer(async(req,res)=>{const u=new URL(req.url,'http://localhost'),origin=req.headers.origin;const send=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body))};try{
if(origin&&allowed.has(origin)){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization')}
if(req.method==='OPTIONS')return send(allowed.has(origin)?204:403,{});
if(u.pathname==='/health')return send(await ready?200:503,{ready:await ready,intakeOpen,emailReady:mailConfigured()});
if(!(await ready))return send(503,{error:'Storage unavailable'});
if(origin&&!allowed.has(origin))fail(403,'Origin not allowed');
const ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress||'').split(',').pop().trim(),path=u.pathname;
if(req.method==='POST'){if(!allowed.has(origin))fail(403,'Origin not allowed');const key=ip+':'+path,n=(rates.get(key)||0)+1;rates.set(key,n);if(n>18||rates.size>10000)fail(429,'Try again later');if(!String(req.headers['content-type']).startsWith('application/json'))fail(415,'JSON required')}
if(req.method==='POST'&&['/register','/listing','/request','/contact-request'].includes(path)&&!intakeOpen)fail(503,'Submissions are not open yet');
if(req.method==='POST'&&path==='/contact-request'){
 const b=await read(req);if(clean(b.webpage))fail(422,'Invalid request');
 const email=clean(b.Email,254).toLowerCase(),name=clean(b.Name,120),message=clean(b.Message,6000),topic=clean(b.Topic,250);
 if(!emailOk(email)||!name||!message||!topic)fail(422,'Complete your contact information and enquiry');
 const data={title:topic,name,email,description:message,company:clean(b.Company,160),phone:clean(b.Phone,80),destination:clean(b.Destination,160),budget:clean(b.Budget,80),currency:clean(b.Currency,10),timing:clean(b.Timing,120),stage:clean(b.Stage,120)};
 const id=randomUUID(),kind=b.FormType==="project"?"commercial":"contact",category=b.FormType==="partnership"?"partnership":b.FormType==="project"?"general-project":"general";await db.query("INSERT INTO re_items(id,account,kind,operation,category,data) VALUES($1,NULL,$2,'enquiry',$3,$4)",[id,kind,category,data]);await notify(id);return send(201,{saved:true,id});
}
if(req.method==='POST'&&path==='/commercial-request'){
if(!intakeOpen)fail(503,'Submissions are not open yet');
const b=await read(req),category=clean(b.Category,80),categories=new Set(['hotel-procurement','private-label','commercial-fitout','equipment-trade','business-transfers','technical-installations','general-project']);
if(!categories.has(category)||b.Consent!==true)fail(422,'Choose project type and confirm consent');
if(clean(b.webpage))fail(422,'Invalid request');
const email=clean(b.Email,254).toLowerCase(),name=clean(b.Name,120),message=clean(b.Message,6000),destination=clean(b.Destination,160),topic=clean(b.Topic,250);
if(!emailOk(email)||!name||!message||!destination||!topic)fail(422,'Complete your project and contact information');
const data={title:topic,name,email,description:message,company:clean(b.Company,160),phone:clean(b.Phone,80),destination,budget:clean(b.Budget,80),currency:clean(b.Currency,10),timing:clean(b.Timing,120),stage:clean(b.Stage,120),consent:{privacy:true,version:'2026-12-22',at:new Date().toISOString()}};
const id=randomUUID();await db.query("INSERT INTO re_items(id,account,kind,operation,category,data) VALUES($1,NULL,'commercial','enquiry',$2,$3)",[id,category,data]);await notify(id);return send(201,{saved:true,id});
}
if(req.method==='POST'&&path==='/register'){
 const b=await read(req),email=clean(b.email,254).toLowerCase(),name=clean(b.name,120),role=memberRoles.has(b.role)?b.role:'individual';
 if(!validVerificationEmail(email)||!name||b.privacy!==true&&b.privacy!=='on')fail(422,'Complete account details');
 const {rows}=await db.query('SELECT email_verified_at FROM re_accounts WHERE email=$1',[email]);
 // Never replace a verified account or disclose whether the address is registered.
 if(!rows[0]?.email_verified_at)await issueVerification(email,name,role,b.lang);
 return send(202,{verificationRequired:true});
}
if(req.method==='POST'&&path==='/login'){
 const b=await read(req),email=clean(b.email,254).toLowerCase();if(typeof b.password!=='string'||b.password.length>128)fail(401,'Invalid credentials');
 const {rows}=await db.query('SELECT id,email,name,password,role,email_verified_at FROM re_accounts WHERE email=$1',[email]),a=rows[0],parts=(a?.password||'00000000000000000000000000000000:'+('00'.repeat(64))).split(':'),v=await scrypt(b.password,parts[0],64);
 if(!a||!timingSafeEqual(v,Buffer.from(parts[1],'hex')))fail(401,'Invalid credentials');
 if(!a.email_verified_at){await issueVerification(a.email,a.name,a.role,b.lang);return send(202,{verificationRequired:true})}
 return send(200,await session(a))
}
if(req.method==='POST'&&path==='/verify-email'){
 const b=await read(req),code=clean(b.token,64),password=b.password,name=clean(b.name,120);if(!/^[a-f0-9]{64}$/.test(code)||typeof password!=='string'||password.length<12||password.length>128||!name)fail(422,'Complete your details and choose a password of at least 12 characters');
 const salt=randomBytes(16).toString('hex'),value=(await scrypt(password,salt,64)).toString('hex'),client=await db.connect();let a;
 try{await client.query('BEGIN');const {rows}=await client.query('UPDATE re_email_verifications SET expires=now() WHERE token_hash=$1 AND expires>now() RETURNING email,name,role',[hash(code)]);if(!rows.length)fail(400,'Verification link is invalid or expired');const pending=rows[0];
 const existing=await client.query('SELECT id,email,name,email_verified_at FROM re_accounts WHERE email=$1 FOR UPDATE',[pending.email]);
 if(existing.rows[0]?.email_verified_at)fail(409,'Account already verified; please sign in');
 if(existing.rows.length){a=existing.rows[0];await client.query('UPDATE re_accounts SET name=$2,password=$3,email_verified_at=now() WHERE id=$1',[a.id,name,salt+':'+value]);await client.query('DELETE FROM re_sessions WHERE account=$1',[a.id]);a.name=name}
 else{a={id:randomUUID(),email:pending.email,name};await client.query('INSERT INTO re_accounts(id,email,name,password,role,email_verified_at) VALUES($1,$2,$3,$4,$5,now())',[a.id,a.email,a.name,salt+':'+value,pending.role])}
 await client.query('COMMIT')}catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
 return send(200,{verified:true})
}
if(req.method==='POST'&&path==='/logout'){await db.query('DELETE FROM re_sessions WHERE token=$1',[hash(authToken(req))]);return send(200,{ok:true})}

if(req.method==='GET'&&path==='/community/public'){
const {rows}=await db.query("SELECT category business,kind,data->>'description' description,data->>'title' title,data->>'products' products,data->>'experienceType' experience_type,(SELECT COALESCE(json_agg(id ORDER BY position),'[]'::json) FROM re_photos WHERE item=re_items.id) photos FROM re_items WHERE status='published' AND kind IN ('business-claim','business-photo','business-update','business-experience') ORDER BY created DESC LIMIT 1000");
return send(200,{items:rows.map(r=>r.kind==='business-claim'?{business:r.business,kind:r.kind}:r.kind==='business-photo'?{business:r.business,kind:r.kind,photos:r.photos}:r.kind==='business-experience'?{business:r.business,kind:r.kind,description:r.description,experienceType:r.experience_type}: {business:r.business,kind:r.kind,description:r.description,products:r.products,photos:r.photos})});
}
if(req.method==='GET'&&path==='/community/mine'){const a=await account(req);const {rows:items}=await db.query("SELECT id,kind,category,status,created,data->>'title' title FROM re_items WHERE account=$1 ORDER BY created DESC LIMIT 100",[a.id]);const {rows:favourites}=await db.query("SELECT business FROM re_favourites WHERE account=$1 ORDER BY created DESC LIMIT 500",[a.id]);return send(200,{account:a,items,favourites:favourites.map(r=>r.business)})}
if(req.method==='POST'&&path==='/community/role'){const a=await account(req),b=await read(req);if(!memberRoles.has(b.role))fail(422,'Choose account type');await db.query('UPDATE re_accounts SET role=$1 WHERE id=$2',[b.role,a.id]);return send(200,{ok:true})}
if(req.method==='POST'&&path==='/community/save'){const a=await account(req),b=await read(req),id=businessId(b.business);if(b.saved===true)await db.query('INSERT INTO re_favourites(account,business) VALUES($1,$2) ON CONFLICT DO NOTHING',[a.id,id]);else await db.query('DELETE FROM re_favourites WHERE account=$1 AND business=$2',[a.id,id]);return send(200,{ok:true})}
if(req.method==='POST'&&path==='/community/submit'){
if(!intakeOpen)fail(503,'Submissions are not open yet');const a=await account(req),b=await read(req),id=businessId(b.business),kind=clean(b.kind,40),allowedKinds=new Set(['business-claim','business-photo','business-feedback','business-update','business-experience']);if(!allowedKinds.has(kind)||b.privacy!==true)fail(422,'Complete confirmation');
const message=clean(b.description,3000),products=clean(b.products,2500),relation=clean(b.relation,160),phone=clean(b.phone,100);
if(kind==='business-claim'){
 if(!message||!relation||!phone||b.authority!==true)fail(422,'Provide your role, contact and authorization');
 const {rowCount}=await db.query("SELECT 1 FROM re_items WHERE category=$1 AND kind='business-claim' AND (status='published' OR (status='pending' AND account=$2))",[id,a.id]);if(rowCount)fail(409,'Business is verified or your claim is already pending')
}
const experienceType=clean(b.experienceType,40);if(kind==='business-experience'){if(!['visit','purchase','enquiry','professional'].includes(experienceType)||message.length<20||message.length>2000||b.firsthand!==true||b.publishConsent!==true)fail(422,'Choose an experience type, describe it and confirm publication consent');const {rowCount}=await db.query("SELECT 1 FROM re_items WHERE category=$1 AND account=$2 AND ((kind='business-experience' AND status IN ('pending','published')) OR (kind='business-claim' AND status='published'))",[id,a.id]);if(rowCount)fail(409,'An experience already exists or you represent this business')}
if(kind==='business-feedback'&&!message)fail(422,'Describe your experience');
if(kind==='business-update'){
 const {rowCount}=await db.query("SELECT 1 FROM re_items WHERE category=$1 AND account=$2 AND kind='business-claim' AND status='published'",[id,a.id]);if(!rowCount)fail(403,'Verified business representative required');
 if(!message&&!products)fail(422,'Describe the proposed update')
}
const raw=Array.isArray(b.photos)?b.photos:[];if(raw.length>3||kind==='business-photo'&&!raw.length||raw.length&&(!['business-photo','business-update'].includes(kind)||b.rights!==true))fail(422,'Confirm image rights and provide up to three photographs');
const {rows:counts}=await db.query("SELECT count(*)::int n FROM re_items WHERE account=$1 AND kind IN ('business-claim','business-photo','business-feedback','business-update','business-experience') AND created>now()-interval '1 day'",[a.id]);if(counts[0].n>=10)fail(429,'Daily submission limit');
const images=[];for(const img of raw)images.push(await photo(img));const item=randomUUID(),client=await db.connect();const data={title:kind+' — '+id,description:message,products,relation,phone,experienceType:kind==='business-experience'?experienceType:'',email:a.email,name:a.name,consent:{privacy:true,rights:b.rights===true,authority:b.authority===true,firsthand:b.firsthand===true,publishConsent:b.publishConsent===true,version:'2026-12-22',at:new Date().toISOString()}};
try{await client.query('BEGIN');await client.query("INSERT INTO re_items(id,account,kind,operation,category,data) VALUES($1,$2,$3,'community',$4,$5)",[item,a.id,kind,id,data]);for(let i=0;i<images.length;i++)await client.query('INSERT INTO re_photos VALUES($1,$2,$3,$4)',[randomUUID(),item,images[i],i]);await client.query('COMMIT')}catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}await notify(item);return send(201,{id:item,status:'pending'});
}
if(req.method==='GET'&&path==='/mine'){const a=await account(req);const {rows}=await db.query("SELECT id,kind,operation,category,status,created,data->>'title' AS title FROM re_items WHERE account=$1 ORDER BY created DESC LIMIT 100",[a.id]);return send(200,{items:rows,account:a})}
if(req.method==='POST'&&(path==='/listing'||path==='/request')){const kind=path.slice(1),a=kind==='listing'?await account(req):authToken(req)?await account(req):null,b=await read(req),{category,operation,data}=dataValidation(b,kind);data.email=a?.email||clean(b.email).toLowerCase();if(!emailOk(data.email))fail(422,'Valid email required');const raw=kind==='listing'?b.photos:[];if(!Array.isArray(raw)||raw.length>8||kind==='listing'&&raw.length<1)fail(422,'Add 1–8 photos');const images=[];for(const img of raw)images.push(await photo(img));const id=randomUUID(),client=await db.connect();try{await client.query('BEGIN');await client.query('INSERT INTO re_items(id,account,kind,operation,category,data) VALUES($1,$2,$3,$4,$5,$6)',[id,a?.id||null,kind,operation,category,data]);for(let i=0;i<images.length;i++)await client.query('INSERT INTO re_photos VALUES($1,$2,$3,$4)',[randomUUID(),id,images[i],i]);await client.query('COMMIT')}catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}await notify(id);return send(201,{id,status:'pending'})}
if(req.method==='POST'&&path==='/withdraw'){const a=await account(req),b=await read(req);if(!/^[0-9a-f-]{36}$/.test(b.id||''))fail(422,'Invalid id');await db.query("UPDATE re_items SET status='withdrawn' WHERE id=$1 AND account=$2",[b.id,a.id]);return send(200,{ok:true})}
if(req.method==='GET'&&path==='/listings'){const {rows}=await db.query("SELECT id,category,operation,data->>'title' title,data->>'location' location,data->>'surface' surface,data->>'currency' currency,data->>'priceMode' price_mode,CASE WHEN data->>'priceMode'='public' THEN data->>'price' ELSE NULL END price,(SELECT id FROM re_photos WHERE item=re_items.id ORDER BY position LIMIT 1) photo FROM re_items WHERE kind='listing' AND status='published' ORDER BY created DESC LIMIT 100");return send(200,{items:rows})}
if(req.method==='GET'&&path.startsWith('/image/')){const id=path.slice(7);if(!/^[0-9a-f-]{36}$/.test(id))fail(404,'Not found');const {rows}=await db.query("SELECT p.image FROM re_photos p JOIN re_items i ON i.id=p.item WHERE p.id=$1 AND i.status='published'",[id]);if(!rows.length)fail(404,'Not found');res.writeHead(200,{'Content-Type':'image/jpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(rows[0].image)}
if(path==='/admin/items'&&req.method==='GET'){admin(req);const {rows}=await db.query("SELECT i.*,COALESCE((SELECT json_agg(id ORDER BY position) FROM re_photos WHERE item=i.id),'[]'::json) photo_ids FROM re_items i ORDER BY created DESC LIMIT 200");return send(200,{items:rows})}
if(path==='/admin/status'&&req.method==='POST'){admin(req);const b=await read(req);if(!statuses.has(b.status)||!(/^[0-9a-f-]{36}$/.test(b.id||'')))fail(422,'Invalid status');const {rowCount}=await db.query("UPDATE re_items SET status=$1 WHERE id=$2 AND ($1!='published' OR kind IN ('listing','business-claim','business-photo','business-update','business-experience'))",[b.status,b.id]);if(!rowCount)fail(404,'Not found');return send(200,{ok:true})}
if(path.startsWith('/admin/image/')&&req.method==='GET'){admin(req);const id=path.slice(13);if(!/^[0-9a-f-]{36}$/.test(id))fail(404,'Not found');const {rows}=await db.query('SELECT image FROM re_photos WHERE id=$1',[id]);if(!rows.length)fail(404,'Not found');res.writeHead(200,{'Content-Type':'image/jpeg','Cache-Control':'no-store'});return res.end(rows[0].image)}
return send(404,{error:'Not found'});
}catch(e){if(e.code==='23505')return send(409,{error:'This business already has an approved claim'});if(!e.status)console.error('Request failed',e.code||e.name);return send(e.status||500,{error:e.status?e.message:'Request could not be saved'})}}).listen(process.env.PORT||10000,'0.0.0.0');
