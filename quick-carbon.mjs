import {FIELDS,carbonIntent,conversationalCarbonSummary,emptyCarbon,parseActivity,fieldName,fieldUnit} from "./carbon-engine.mjs?v=5";
const tr=(lang,es,en)=>lang==="en"?en:es;
export const CATEGORIES=FIELDS.filter(f=>f.id!=="people");
const choiceNames={electricity:["Electricidad","Electricity"],lpg:["Gas de cocina","Cooking gas"],gasoline:["Gasolina","Gasoline"],diesel:["Diésel","Diesel"],domestic:["Vuelo nacional","Domestic flight"],international:["Vuelo internacional","International flight"]};
export const categoryName=(id,lang)=>choiceNames[id]?.[lang==="en"?1:0]??id;
const choices=lang=>CATEGORIES.map(f=>categoryName(f.id,lang));
function normalized(s){return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim()}
function pick(q){return CATEGORIES.find((f,i)=>q===String(i+1)||q===normalized(f.es)||q===normalized(f.en)||q===normalized(categoryName(f.id,"es"))||q===normalized(categoryName(f.id,"en")))?.id??(/electric|\bkwh\b/.test(q)?"electricity":/gasolina|gasoline|petrol/.test(q)?"gasoline":/diesel/.test(q)?"diesel":/\blpg\b|\bglp\b|gas de cocina|cooking gas/.test(q)?"lpg":/internacional|international/.test(q)?"international":/vuelo nacional|domestic flight/.test(q)?"domestic":null)}
const menu=(lang)=>({text:tr(lang,"¿Qué más te gustaría descubrir? Podemos empezar por algo que haces todos los días.","What else would you like to explore? We can start with something you do every day."),choices:[...choices(lang),tr(lang,"Ver resultado","Show result")]});
const questions={electricity:["¿Sabes cuánta electricidad consume tu hogar al mes, en kWh?","Do you know how much electricity your household uses per month, in kWh?"],lpg:["¿Cuántos kilos de gas de cocina usan en tu casa al mes?","How many kilos of cooking gas does your household use in a month?"],gasoline:["¿Cuántos galones de gasolina usas aproximadamente al mes?","About how many US gallons of gasoline do you use per month?"],diesel:["¿Cuántos galones de diésel usas aproximadamente al mes?","About how many US gallons of diesel do you use per month?"],domestic:["¿Cuántos kilómetros aproximadamente volaste dentro de Panamá este año?","About how many kilometres have you flown within Panama this year?"],international:["¿Cuántos kilómetros aproximadamente volaste al exterior este año?","About how many kilometres have you flown internationally this year?"]};
const fieldPrompt=(id,lang)=>({text:questions[id][lang==="en"?1:0]+" "+tr(lang,"Si no lo sabes, podemos pasar a otra actividad.","If you don't know, we can try another activity."),choices:[tr(lang,"Omitir","Skip"),tr(lang,"Ver resultado","Show result")]});
const peoplePrompt=lang=>({text:tr(lang,"¿Cuántas personas comparten ese hogar?","How many people share that household?"),choices:[tr(lang,"Omitir","Skip"),tr(lang,"Ver resultado","Show result")]});
const isHousehold=id=>["electricity","lpg"].includes(id);
function completed(data,lang){const r=conversationalCarbonSummary(data,lang);return {...r,choices:[tr(lang,"Agregar otro consumo","Add another activity"),tr(lang,"Terminar","Finish")]}}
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