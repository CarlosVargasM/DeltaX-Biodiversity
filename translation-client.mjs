// Cloud Translation is only called through the explicitly configured server.
// ES and EN remain native and never need a cloud translation request.
const names={quechua:["qu","quechua"],kichwa:["qu","kichwa (verificar variedad)"],runasimi:["qu","quechua"],"runa simi":["qu","quechua"],aymara:["ay","aimara"],aimara:["ay","aimara"],guarani:["gn","guaraní"],portugues:["pt","portugués"],portuguese:["pt","portugués"],frances:["fr","francés"],french:["fr","francés"],creole:["ht","criollo haitiano"],creol:["ht","criollo haitiano"],criollo:["ht","criollo haitiano"],haitiano:["ht","criollo haitiano"],"kreyol":["ht","criollo haitiano"],"criollo haitiano":["ht","criollo haitiano"]};
export function remoteLanguage(name){const a=names[name];return a?{code:a[0],label:a[1]}:null}
const esc=s=>s.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,"\\$&");
export function protectedText(text,names=[]){
 const chunks=[],original=String(text);
 if(/DXQ[A-Z]+QXD/.test(original))throw Error("reserved marker");
 const proper=[...new Set([...names,"San Carlos Dos","DeltaX","Panamá","Panama","El Salvador","Santiago de Chile","Lima","San Salvador","Santo Domingo","Bogotá","Miami","Madrid","San José","Ciudad de Guatemala","David","MRV","EarthEngine","CoffeeProbability","CAF2021","DynACof","SCL4","NASA POWER","WDI","DESNZ","IPCC","MiAmbiente","OurAirports","CO₂e","CO₂","CO2e","CO2","CH₄","N₂O"])].filter(Boolean).sort((a,b)=>b.length-a.length).map(esc);
 const re=new RegExp("https?://[^\\s]+|(?<![\\p{L}\\p{N}])(?:"+proper.join("|")+")(?![\\p{L}\\p{N}])|(?:[-+]?\\d[\\d.,:/–-]*)(?:\\s*(?:kg|tCO₂e|tCO2e|tC|t|ha|km|kWh|USD|%|m³|m²))?|\\b(?:kg|ha|km|kWh|USD|tCO₂e|tCO2e|tC)\\b","giu");
 const marker=i=>{let a="";let n=i;do{a=String.fromCharCode(65+n%26)+a;n=Math.floor(n/26)-1}while(n>=0);return "DXQ"+a+"QXD"};
 const masked=original.replace(re,x=>{const tag=marker(chunks.length);chunks.push({tag,value:x});return tag});
 return {masked,restore(translated){let out=String(translated);for(const {tag} of chunks){const count=out.split(tag).length-1;if(count!==1)throw Error("translation altered a protected fact")}const outside=out.replace(/DXQ[A-Z]+QXD/g,"");if(chunks.length&&/\d/.test(outside))throw Error("translation introduced a number");for(const {tag,value} of chunks)out=out.replace(tag,()=>value);if(/DXQ[A-Z]+QXD/.test(out))throw Error("unexpected marker");return out}};
}
const numeric=/^\s*[-+]?\d+(?:[.,]\d+)?(?:\s*(?:kg|km|kwh|gal|galones|gallons|%))?\s*$/i;
export class TranslationClient{
 constructor({fetcher=fetch,baseURL,config}={}){this.fetcher=fetcher;this.baseURL=baseURL??(typeof location!=="undefined"?location.href:"https://localhost/");this.config=config??null;this.endpoint=null;this.cache=new Map()}
 async getEndpoint(){
  if(this.endpoint)return this.endpoint;
  const base=new URL(this.baseURL);
  let conf=this.config;
  if(!conf){const r=await this.fetcher(new URL("translation-config.json?v=6",base).href,{cache:"no-store"});if(!r.ok)throw Error("translation unavailable");conf=await r.json();this.config=conf}
  const configured=conf.endpoint;
  if(!configured&&base.hostname.endsWith(".github.io"))throw Error("translation server not configured");
  const u=new URL(configured??"api/translation",base);
  if(u.protocol!=="https:"&&!(u.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(u.hostname)))throw Error("insecure translation server");
  if(u.username||u.password||u.search||u.hash)throw Error("invalid translation server");
  this.endpoint=u.href.replace(/\/$/,"");return this.endpoint;
 }
 async available(){try{const u=await this.getEndpoint();const r=await this.fetcher(u+"/status",{cache:"no-store",signal:AbortSignal.timeout(5000)});if(!r.ok)return false;const v=await r.json();return v.available===true}catch{return false}}
 async translate(texts,source,target,{terms=[],cache=true}={}){
  if(source===target)return [...texts];const out=[...texts],pending=[];
  for(let i=0;i<texts.length;i++){const s=String(texts[i]);if(!s.trim()||numeric.test(s))continue;const key=JSON.stringify([source,target,s,terms]);if(cache&&this.cache.has(key)){out[i]=this.cache.get(key);continue}const masked=protectedText(s,terms);if(!masked.masked.replace(/DXQ[A-Z]+QXD/g,"").trim())continue;pending.push({i,key,masked})}
  if(!pending.length)return out;
  let batch=[],count=0;const groups=[];
  for(const p of pending){const n=[...p.masked.masked].length;if(n>6000)throw Error("translation too long");if(count+n>6000||batch.length>=15){groups.push(batch);batch=[];count=0}batch.push(p);count+=n}if(batch.length)groups.push(batch);
  const endpoint=await this.getEndpoint();
  for(const group of groups){const r=await this.fetcher(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({source,target,texts:group.map(p=>p.masked.masked)}),signal:AbortSignal.timeout(16000)});if(!r.ok)throw Error("translation unavailable");const v=await r.json();if(!Array.isArray(v.translations)||v.translations.length!==group.length||!v.translations.every(s=>typeof s==="string"))throw Error("invalid translation result");
   for(let n=0;n<group.length;n++){const p=group[n],s=p.masked.restore(v.translations[n]);out[p.i]=s;if(cache){if(this.cache.size>=256)this.cache.delete(this.cache.keys().next().value);this.cache.set(p.key,s)}}
  }return out;
 }
}
export async function translateReply(client,reply,language,terms=[]){
 const choices=reply.choices??[],chart=reply.chart??[];
 const original=[reply.text,...choices,...chart.map(p=>p.label)];
 const rendered=await client.translate(original,"es",language,{terms});
 return {...reply,text:rendered[0],choiceLabels:rendered.slice(1,1+choices.length),chart:chart.map((p,i)=>({...p,label:rendered[1+choices.length+i]}))};
}
