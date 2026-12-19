// Panama personal footprint for reported operational activities, version 1.
export const CARBON_SOURCES=Object.freeze([
 {label:"SNE Panamá · SIN 2025, tabla VIII",url:"https://www.gacetaoficial.gob.pa/storage/gacetas/2026/08/30586/104555.pdf"},
 {label:"MiAmbiente · RTH/IPCC, tablas 1, 6 y 20",url:"https://transparencia-climatica.miambiente.gob.pa/wp-content/uploads/2024/09/Documento-Factores-de-Emision-y-Potenciales-de-Calentamiento-Global.pdf"},
 {label:"DESNZ 2025 · Aviation, table 45",url:"https://assets.publishing.service.gov.uk/media/6846b0870392ed9b784c0187/2025-GHG-CF-methodology-paper.pdf"}
]);
export const FACTORS=Object.freeze({
 electricity:0.1279, // kg CO2/kWh; direct generation (inventory, not project baseline)
 lpg:2.928+0.00005*28+0.000005*265, // kg CO2e/kg; stationary combustion
 gasoline:(2.302+9.775e-6*28+7.503e-6*265)*3.785411784, // kg CO2e/US gal
 diesel:(2.803+9.775e-6*28+9.775e-6*265)*3.785411784,
 domestic:0.1252,international:0.0778 // kg CO2e/passenger-km, average proxy, without RF/distance uplift
});
export const FIELDS=Object.freeze([
 {id:"people",es:"Personas en el hogar",en:"Household members",unit:"",integer:true},
 {id:"electricity",es:"Electricidad del hogar",en:"Household electricity",unit:"kWh/mes",unitEn:"kWh/month"},
 {id:"lpg",es:"Gas LPG del hogar",en:"Household LPG",unit:"kg/mes",unitEn:"kg/month"},
 {id:"gasoline",es:"Gasolina de uso personal",en:"Personal gasoline",unit:"gal EE. UU./mes",unitEn:"US gal/month"},
 {id:"diesel",es:"Diésel de uso personal",en:"Personal diesel",unit:"gal EE. UU./mes",unitEn:"US gal/month"},
 {id:"domestic",es:"Vuelos nacionales (distancia total)",en:"Domestic flights (total distance)",unit:"km/año",unitEn:"km/year"},
 {id:"international",es:"Vuelos internacionales (distancia total)",en:"International flights (total distance)",unit:"km/año",unitEn:"km/year"}
]);
export const emptyCarbon=()=>Object.fromEntries(FIELDS.map(f=>[f.id,null]));
export const fieldName=(f,lang)=>f[lang==="en"?"en":"es"];
export const fieldUnit=(f,lang)=>lang==="en"?(f.unitEn??f.unit):f.unit;
const t=(lang,es,en)=>lang==="en"?en:es;
export function parseActivity(value,field){
 if(value==null||String(value).trim()==="")return null;
 // Decimal comma or decimal point. Grouping separators are intentionally rejected.
 const raw=String(value).trim();if(!/^\d+(?:[.,]\d+)?$/.test(raw))throw Error("number");
 const n=Number(raw.replace(",","."));if(!Number.isFinite(n)||n<0||(field.integer&&(!Number.isInteger(n)||n<1)))throw Error("number");
 return n;
}
export function calculateCarbon(input,lang="es"){
 const rows=FIELDS.filter(f=>f.id!=="people").map(f=>{
  const raw=input[f.id]; const v=typeof raw==="number"&&Number.isFinite(raw)&&raw>=0?raw:null;
  const household=["electricity","lpg"].includes(f.id);
  const people=Number.isInteger(input.people)&&input.people>0?input.people:null;
  const annual=f.id==="domestic"||f.id==="international"?1:12;
  const kg=v===null||(household&&v!==0&&!people)?null:v*FACTORS[f.id]*annual/(household?(people??1):1);
  return {id:f.id,label:fieldName(f,lang),factor:FACTORS[f.id],kg:Number.isFinite(kg)?kg:null};
 });
 const measured=rows.filter(r=>r.kg!==null); const total=measured.length?measured.reduce((s,r)=>s+r.kg,0):null;
 return {rows:rows.map(r=>({...r,share:total>0&&r.kg!==null?100*r.kg/total:0})),kg:total,tonnes:total===null?null:total/1000,missing:rows.filter(r=>r.kg===null).map(r=>r.label),covered:measured.length};
}
export const nfmt=(n,lang,digits=3)=>n===null?"—":n.toLocaleString(lang==="en"?"en-US":"es-PA",{maximumFractionDigits:digits});
export function carbonSummary(data,lang="es"){
 const r=calculateCarbon(data,lang);
 const text=t(lang,"PANAMÁ · Huella personal estimada","PANAMA · Estimated personal footprint")+"\n"+
 (r.kg===null?t(lang,"Sin consumos calculables.","No calculable activities."):nfmt(r.tonnes,lang)+" t CO₂e/"+t(lang,"año","year")+" · "+nfmt(r.kg/12,lang,1)+" kg CO₂e/"+t(lang,"mes","month"))+"\n"+
 r.rows.filter(x=>x.kg!==null).map(x=>x.label+": "+nfmt(x.kg/1000,lang)+" t CO₂e/"+t(lang,"año","year")).join("\n")+"\n"+
 (r.missing.length?t(lang,"Sin cuantificar: ","Not quantified: ")+r.missing.join(", ")+".\n":"")+
 t(lang,"Estimación de actividades declaradas, no huella de ciclo de vida completa ni certificación. Vuelos: promedios británico nacional e internacional no británico de referencia, sin ajuste de distancia ni efectos no-CO₂ en altura.","Estimate of reported activities, not a complete lifecycle footprint or certification. Flights: UK domestic and non-UK international reference averages, without distance uplift or high-altitude non-CO₂ effects.");
 return {text,sources:CARBON_SOURCES,chart:r.rows.filter(x=>x.kg!==null).map(x=>({label:x.label,value:x.share,absolute:nfmt(x.kg/1000,lang)+" t"}))};
}
export function carbonIntent(query){
 const q=String(query).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 return /\bcalculadora\b|\bcalculator\b|huella (?:de )?(?:carbono|personal)|carbon footprint|emisiones personales|personal emissions/.test(q)&&!/(cooperativ|sv-?\d|san carlos|cafetal|biomasa)/.test(q);
}
export function carbonConversation(data,cursor,query,lang="es"){
 const q=String(query).trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const prompt=i=>{const f=FIELDS[i];return {text:t(lang,"Ingresa ","Enter ")+fieldName(f,lang).toLowerCase()+(fieldUnit(f,lang)?" ("+fieldUnit(f,lang)+")":"")+". "+(f.integer?t(lang,"Ingresa un entero mayor que cero u «omitir». «salir» para terminar.","Enter an integer greater than zero or 'skip'. 'exit' to stop."):t(lang,"Escribe un número, 0 si no consumes, u «omitir» si no lo sabes. «salir» para terminar.","Enter a number, 0 for no consumption, or 'skip' if unknown. 'exit' to stop."))};};
 if(cursor===null&&carbonIntent(q))return {data,cursor:0,reply:{text:t(lang,"Calcularemos la huella personal de Panamá. Los valores mensuales se anualizan. Las emisiones del hogar se dividen por sus habitantes.\n","We will estimate your personal footprint in Panama. Monthly amounts are annualized. Household emissions are shared among residents.\n")+prompt(0).text}};
 if(cursor===null)return null;
 if(/^(salir|cancelar|exit|cancel)$/.test(q))return {data,cursor:null,reply:{text:t(lang,"Calculadora cerrada. Tus datos de esta sesión se conservan.","Calculator closed. Your session inputs are retained.")}};
 if(/^(resultado|result|total)$/.test(q))return {data,cursor,reply:carbonSummary(data,lang)};
 if(/^(reiniciar|reset)$/.test(q))return {data:emptyCarbon(),cursor:0,reply:prompt(0)};
 const f=FIELDS[cursor];let v;
 try{v=/^(omitir|skip|no se|unknown)$/.test(q)?null:parseActivity(q,f);if(v===null&&!/^(omitir|skip|no se|unknown)$/.test(q))throw Error("number")}catch{return {data,cursor,reply:{text:t(lang,"Valor inválido. ","Invalid value. ")+prompt(cursor).text}}}
 const next={...data,[f.id]:v};return cursor+1===FIELDS.length?{data:next,cursor:null,reply:carbonSummary(next,lang)}:{data:next,cursor:cursor+1,reply:prompt(cursor+1)};
}

// Visitor-facing summary; the complete evidence remains available on demand.
export function conversationalCarbonSummary(data,lang="es"){
 const r=calculateCarbon(data,lang),full=carbonSummary(data,lang);
 const measured=r.rows.filter(row=>row.kg!==null);
 const shortLabel={electricity:["la electricidad de tu hogar","household electricity"],lpg:["el gas de cocina","cooking gas"],gasoline:["la gasolina","gasoline"],diesel:["el diésel","diesel"],domestic:["tus vuelos nacionales","domestic flights"],international:["tus vuelos internacionales","international flights"]};
 const subject=measured.length===1?shortLabel[measured[0].id][lang==="en"?1:0]:t(lang,"el conjunto de consumos que me contaste","the activities you shared");
 const text=r.kg===null?t(lang,"Todavía no tenemos un consumo que podamos calcular. ¿Quieres probar con otra actividad?","We don't have enough information to estimate an activity yet. Would you like to try another one?"):t(lang,"Con lo que me contaste, "+subject+" representa aproximadamente "+nfmt(r.kg,lang,1)+" kg de CO₂e al año. Es una parte de tu huella, no el total. ¿Quieres descubrir cuánto aporta otra actividad?","From what you told me, "+subject+" accounts for about "+nfmt(r.kg,lang,1)+" kg CO₂e a year. That's part of your footprint, not the total. Would you like to explore another activity?");
 return {...full,text,details:full.text};
}
