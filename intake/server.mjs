import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
const origins=['https://sidighanem.com','https://www.sidighanem.com','https://sidighanem.onrender.com'];
const token=process.env.AIRTABLE_TOKEN;
const endpoint='https://api.airtable.com/v0/app6H15gRmxzWbV8r/tblwFbAVoDLhg2b0N';
const hits=new Map(),pending=new Map();
setInterval(()=>{hits.clear();pending.clear()},600000).unref();
const keys=['Name','Email','Company','Topic','Message','Destination','Budget','Currency','Timing','Stage'];
async function save(fields){
 const res=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({fields}),signal:AbortSignal.timeout(14000)});
 return res.ok && Boolean((await res.json()).id)
}
createServer(async(req,res)=>{
 const done=(code,value={})=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value))};
 const origin=req.headers.origin;
 if(origins.includes(origin)){
  res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Vary','Origin');
  res.setHeader('Access-Control-Allow-Methods','POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type');
 }
 if(req.method==='GET'&&req.url==='/health')return done(200,{ready:!!token});
 if(!origins.includes(origin)||req.url!=='/request')return done(403);
 if(req.method==='OPTIONS')return done(204);
 if(req.method!=='POST'||req.headers['content-type']!=='application/json')return done(400);
 if(!token)return done(503);
 const ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').pop().trim();
 if(hits.size>10000||(hits.get(ip)||0)>=10)return done(429);
 hits.set(ip,(hits.get(ip)||0)+1);
 let data;
 try{
  let size=0;const chunks=[];
  for await(const part of req){size+=part.length;if(size>40000)return done(413);chunks.push(part)}
  data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 }catch{return done(400)}
 if(!data||typeof data!=='object'||data.webpage)return done(422);
 const fields={Pipeline:'New'};
 for(const k of keys){
  const v=data[k]??'';
  if(typeof v!=='string'||v.length>(k==='Message'?12000:250)||k!=='Message'&&/[\r\n]/.test(v))return done(422);
  if(v.trim())fields[k]=v.trim();
 }
 if(!fields.Name||!fields.Topic||!fields.Message||!/^\S+@[^\s@]+\.[^\s@]+$/.test(fields.Email||''))return done(422);
 const key=createHash('sha256').update(JSON.stringify(fields)).digest('hex');
 if(!pending.has(key))pending.set(key,save(fields).catch(()=>false));
 if(await pending.get(key))return done(201,{saved:true});
 pending.delete(key);return done(502)
}).listen(process.env.PORT||10000,'0.0.0.0');