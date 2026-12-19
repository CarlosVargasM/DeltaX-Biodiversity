import {FIELDS,carbonIntent,carbonSummary,emptyCarbon,parseActivity,fieldName,fieldUnit} from "./carbon-engine.mjs?v=4";
const tr=(lang,es,en)=>lang==="en"?en:es;
export const CATEGORIES=FIELDS.filter(f=>f.id!=="people");
const choiceNames={electricity:["Electricidad","Electricity"],lpg:["Gas de cocina","Cooking gas"],gasoline:["Gasolina","Gasoline"],diesel:["Diésel","Diesel"],domestic:["Vuelo nacional","Domestic flight"],international:["Vuelo internacional","International flight"]};
export const categoryName=(id,lang)=>choiceNames[id]?.[lang==="en"?1:0]??id;
const choices=lang=>CATEGORIES.map(f=>categoryName(f.id,lang));
function normalized(s){return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim()}
function pick(q){return CATEGORIES.find((f,i)=>q===String(i+1)||q===normalized(f.es)||q===normalized(f.en)||q===normalized(categoryName(f.id,"es"))||q===normalized(categoryName(f.id,"en")))?.id??(/electric|\bkwh\b/.test(q)?"electricity":/gasolina|gasoline|petrol/.test(q)?"gasoline":/diesel/.test(q)?"diesel":/\blpg\b|\bglp\b|gas de cocina|cooking gas/.test(q)?"lpg":/internacional|international/.test(q)?"international":/vuelo nacional|domestic flight/.test(q)?"domestic":null)}
const menu=(lang)=>({text:tr(lang,"¿Qué quieres calcular? Elige solo lo que conoces. Puedes terminar cuando quieras.","What would you like to calculate? Choose only what you know. Finish whenever you like."),choices:[...choices(lang),tr(lang,"Ver resultado","Show result")]});
const fieldPrompt=(id,lang)=>{const f=FIELDS.find(x=>x.id===id);return {text:tr(lang,"Indica ", "Enter ")+fieldName(f,lang).toLowerCase()+" ("+fieldUnit(f,lang)+"). "+tr(lang,"Solo un número; 0 si no consumes.","Just a number; 0 if no use."),choices:[tr(lang,"Omitir","Skip"),tr(lang,"Ver resultado","Show result")]};};
const peoplePrompt=lang=>({text:tr(lang,"¿Cuántas personas comparten ese hogar?","How many people share that household?"),choices:[tr(lang,"Omitir","Skip"),tr(lang,"Ver resultado","Show result")]});
const isHousehold=id=>["electricity","lpg"].includes(id);
function completed(data,lang){const r=carbonSummary(data,lang);return {...r,choices:[tr(lang,"Agregar otro consumo","Add another activity"),tr(lang,"Terminar","Finish")]}}
export function quickCarbonConversation(data,cursor,query,lang="es"){
 const q=normalized(query);
 if(cursor===null&&!carbonIntent(q)&&!(/^(co2|co₂|calculadora co2|co2 calculator)$/.test(q)))return null;
 if(cursor===null){const id=pick(q);return {data,cursor:id?{step:"amount",id}:{step:"menu"},reply:id?fieldPrompt(id,lang):menu(lang)}}
 if(/^(salir|cancelar|exit|cancel|terminar|finish)$/.test(q))return {data,cursor:null,reply:{text:tr(lang,"Listo. Puedes volver a la calculadora cuando quieras.","Done. You can return to the calculator whenever you like.")}};
 if(/^(resultado|ver resultado|result|show result|total)$/.test(q))return {data,cursor:{step:"done"},reply:completed(data,lang)};
 if(/^(reiniciar|reset)$/.test(q))return {data:emptyCarbon(),cursor:{step:"menu"},reply:menu(lang)};
 if(cursor.step==="done"||cursor.step==="menu"){
  if(/^(agregar otro consumo|add another activity|otra|another)$/.test(q))return {data,cursor:{step:"menu"},reply:menu(lang)};
  const id=pick(q);if(!id)return cursor.step==="done"?null:{data,cursor:{step:"menu"},reply:menu(lang)};
  return {data,cursor:{step:"amount",id},reply:fieldPrompt(id,lang)}
 }
 const id=cursor.step==="people"?"people":cursor.id;
 const f=FIELDS.find(x=>x.id===id);
 let val;
 try{if(/^(omitir|skip|no se|unknown)$/.test(q))val=null;else{const m=q.match(/^([\d.,]+)(?:\s*(?:kwh|kg|gal|galones|gallons|km|personas|people))?$/);if(!m)throw Error();val=parseActivity(m[1],f);if(val===null)throw Error();}}catch{return {data,cursor,reply:cursor.step==="people"?peoplePrompt(lang):fieldPrompt(id,lang)}}
 const next={...data,[id]:val};
 if(cursor.step==="amount"&&isHousehold(id)&&val>0&&!next.people)return {data:next,cursor:{step:"people",id},reply:peoplePrompt(lang)};
 return {data:next,cursor:{step:"done"},reply:completed(next,lang)};
}