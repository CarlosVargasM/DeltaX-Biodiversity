import {SOURCES,answer,normal,resolve,areaText} from "./chat-engine.mjs?v=5";
const tr=(lang,a,b)=>lang==="en"?b:a;
const fmt=(n,lang,d=2)=>Number.isFinite(n)?n.toLocaleString(lang==="en"?"en-US":"es-SV",{maximumFractionDigits:d}):"—";
const src=(key,label)=>({label,url:SOURCES[key]});
const MASTER=src("master","MRV · Maestro de cooperativas");
const AREA=src("areaBasis","MRV · Base de superficie");
const AGR=src("agronomy","CoffeeProbability · MRV / NASA POWER / SoilGrids");
const LOG=src("logistic","CoffeeProbability · Logístico Costa Rica 2024");
const WDI=src("wdi","FinancialIntelligence · World Bank WDI");
export const PROFILES=[
 {id:"general",es:"Público general",en:"General public"},
 {id:"child",es:"Niño/a o estudiante",en:"Child or student"},
 {id:"farmer",es:"Productor / campesino",en:"Farmer / producer"},
 {id:"cooperative",es:"Gestión cooperativa",en:"Cooperative manager"},
 {id:"technical",es:"Técnico / investigador",en:"Technician / researcher"},
 {id:"institution",es:"Institución / financiador",en:"Institution / funder"}
];
const Q={
 general:[["¿Qué cooperativas hay?","What cooperatives are there?"],["¿Cuántas hectáreas tiene San Carlos Dos?","How many hectares does San Carlos Dos have?"],["¿Qué produce San Carlos Dos?","What does San Carlos Dos produce?"]],
 child:[["¿Qué es una cooperativa?","What is a cooperative?"],["¿Qué cultivan en San Carlos Dos?","What crops grow in San Carlos Dos?"],["¿Qué es una hectárea?","What is a hectare?"],["¿Qué es CO₂?","What is CO₂?"]],
 farmer:[["Si recibo 1000 USD en San Carlos Dos, ¿cuánto es por hectárea?","If I receive 1000 USD in San Carlos Dos, how much per hectare?"],["¿Cuánta lluvia hubo en San Carlos Dos?","How much rain was there in San Carlos Dos?"],["¿Cuál es el pH del suelo de San Carlos Dos?","What is the soil pH of San Carlos Dos?"]],
 cooperative:[["¿Cuántos socios tienen las 25 cooperativas?","How many members do the 25 cooperatives have?"],["¿Cuáles cooperativas producen café?","Which cooperatives produce coffee?"],["Compara Siglo XXI con San Carlos Dos","Compare Siglo XXI with San Carlos Dos"]],
 technical:[["¿Qué significa SCL4 en San Carlos Dos?","What does SCL4 mean in San Carlos Dos?"],["Modelo logístico Costa Rica en San Carlos Dos","Costa Rica logistic model in San Carlos Dos"],["Datos de radiación y lluvia de San Carlos Dos","Radiation and rainfall data for San Carlos Dos"]],
 institution:[["¿Cuál es la cobertura de datos de las 25 cooperativas?","What is the data coverage of the 25 cooperatives?"],["Contexto económico agrícola de El Salvador","Agricultural economic context of El Salvador"],["¿Cuáles cooperativas producen cacao?","Which cooperatives produce cacao?"]]
};
export function suggestions(profile,lang){return [...(Q[profile]??Q.general).map(x=>x[lang==="en"?1:0]),tr(lang,"Calcula mi huella de carbono personal","Calculate my personal carbon footprint")]}
const reply=(text,sources=[],contextId=null,more={})=>({text,sources,...(contextId?{contextId}:{}),...more});
const areaQualification=(r,state,lang)=>{
 const b=state.areaBasis?.[r.id];if(!b)return "";
 if(lang==="en")return "\nArea basis: "+({provisional_user_assigned:"provisional operational reference; not verified productive area",limited_historical_reference:"limited historical reference; not the entire cooperative",innovatech_declared:"declared area; total cooperative area unconfirmed",user_corrected_unit:"unit corrected by owner; total area unconfirmed"}[b.kind]??"scope under review")+".";
 return "\nBase de superficie: "+b.scope+".";
};
function adapt(result,q,row,profile,lang,state){
 if(!row||profile==="general")return result;
 let txt=result.text;
 if(/hectarea|hectare|superficie|\barea\b/.test(q)&&!/(ingreso|dinero|dolar|usd|\$|income|profit|revenue)/.test(q)&&result.sources?.some(s=>s.url===SOURCES.master)){
  const detail=areaQualification(row,state,lang);
  if(profile==="child")txt=tr(lang,row.name+" tiene "+fmt(row.reported_area_ha,lang)+" hectáreas registradas. Una hectárea es un cuadrado de 100 por 100 metros. Todavía no sabemos si todo ese terreno se cultiva.",row.name+" has "+fmt(row.reported_area_ha,lang)+" recorded hectares. One hectare is a square 100 metres by 100 metres. We do not yet know whether all of that land is cultivated.")+detail;
  if(profile==="farmer")txt+=tr(lang,"\nPara calcular rendimiento o ingresos de tu finca, usa las hectáreas realmente sembradas, no toda la superficie registrada.","\nFor yield or farm receipts, use hectares actually planted rather than all recorded land.")+detail;
  if(profile==="technical"||profile==="institution"||profile==="cooperative")txt+=detail||tr(lang,"\nLa delimitación territorial y el área productiva requieren verificación.","\nTerritorial boundaries and productive area require verification.");
  if(detail)return {...result,text:txt,sources:[...result.sources,AREA]};
 }
 if(profile==="child"&&/scl4|vegetacion|vegetation/.test(q)&&result.chart)txt=tr(lang,"Un satélite toma muchas imágenes y distingue plantas de otros tipos de superficie. Estos porcentajes dicen cuántas observaciones fueron clasificadas como vegetación, no cuántas plantas hay.\n","A satellite takes many images and distinguishes plants from other surfaces. The percentages count observations classified as vegetation, not individual plants.\n")+result.chart.map(p=>p.label+": "+fmt(p.value,lang)+"%").join("\n");
 if(profile==="child"&&/socios|miembros|members/.test(q)&&Number.isFinite(row.memberCount)&&result.sources?.some(s=>s.url===SOURCES.master))txt=tr(lang,row.name+" tiene "+fmt(row.memberCount,lang)+" socios registrados. Son personas que se organizan para trabajar juntas. No es el número de todas sus familias.",row.name+" has "+fmt(row.memberCount,lang)+" recorded members. Members are people who organize to work together. This is not the total number of their families.");
 if(profile==="farmer"&&/(ingreso|dinero|dolar|usd|\$|income|revenue|profit)/.test(q)&&/USD\/ha/.test(txt))txt+=tr(lang,"\nSi sabes tus costos, réstalos de lo recibido antes de hablar de ganancia.","\nIf you know your costs, subtract them from receipts before calling the result profit.");
 return {...result,text:txt};
}

// Social conversation is independent of territory and source availability.
export function stripGreeting(query){
 return String(query??"").trim().replace(/^[¡!¿?\s]*(?:hola|buenos d[ií]as|buenas tardes|buenas noches|buenas|hey|hello|hi|good morning|good afternoon|good evening)(?=[\s,!.;:¿?¡]|$)[\s,!.;:¡]*/i,"").trim();
}
export function conversationReply(query,lang="es",profile="general"){
 const raw=normal(query).replace(/^[¡!¿?.,;:\s]+|[¡!¿?.,;:\s]+$/g,"").trim();
 const brief=normal(stripGreeting(query)).replace(/^[¡!¿?.,;:\s]+|[¡!¿?.,;:\s]+$/g,"").trim();
 if((!brief&&raw)||/^(buen dia|saludos|que hay|que onda|good day|greetings|howdy)$/.test(brief))return reply(tr(lang,"¡Hola! Qué gusto tenerte aquí. ¿Cómo llegaste hoy a Panamá?","Hello! Great to have you here. How did you get to Panama today?"));
 if(/^(como (estas|te va)|que tal|como va|how are you|how is it going|bien y tu|fine and you)$/.test(brief))return reply(tr(lang,"¡Muy bien, gracias! ¿De qué te gustaría conversar?","I'm doing well, thank you! What would you like to talk about?"));
 if(/^(gracias|muchas gracias|ok gracias|thanks|thank you|thank you very much|perfecto|excelente|muy bien|genial|entendido|okay|ok|great|got it)$/.test(brief))return reply(tr(lang,"¡Con gusto! Si tienes otra pregunta, aquí estoy.","You're welcome! I'm here if you have another question."));
 if(/^(hasta luego|adios|chao|nos vemos|bye|goodbye|see you)$/.test(brief))return reply(tr(lang,"¡Hasta pronto!","See you soon!"));
 if(/^(quien eres|como te llamas|que eres|who are you|what are you|what is your name)$/.test(brief))return reply(tr(lang,"Soy DeltaX Chat. Puedo ayudarte a entender información sobre cooperativas, agricultura, territorio, economía y huella de carbono.","I'm DeltaX Chat. I can help you understand information about cooperatives, agriculture, territory, economics and carbon footprints."));
 if(/^(que (puedes hacer|haces|sabes|me puedes contar)|como (funcionas|me puedes ayudar)|ayuda|ayudame|help|what can you do|how can you help|what do you know|i need help|necesito ayuda)$/.test(brief))return reply(tr(lang,"Puedo ayudarte con preguntas sobre cooperativas, cultivos, ingresos, clima, suelo o huella de carbono. Cuéntame qué necesitas, con tus propias palabras.","I can help with questions about cooperatives, crops, income, weather, soil or carbon footprints. Tell me what you need in your own words."),[],null,{choices:suggestions(profile,lang)});
 if(/^(que es|que significa|what is|what does) (la |a |the )?(huella (de )?carbono|carbon footprint)( mean)?$/.test(brief))return reply(tr(lang,"La huella de carbono estima los gases de efecto invernadero asociados a una actividad, expresados en CO₂ equivalente. Por ejemplo, el uso de electricidad y combustible genera una parte de la huella personal. Si quieres, podemos calcular un consumo en Panamá.","A carbon footprint estimates greenhouse gas emissions associated with an activity, expressed as CO₂ equivalent. Electricity and fuel use, for example, contribute to a personal footprint. If you like, we can calculate an activity in Panama."));
 if(/^(que es|que significa|what is|what does) (el |la |the )?(carbono|carbon|biomasa|biomass)( mean)?$/.test(brief)){const biomass=/biomas/.test(brief);return reply(biomass?tr(lang,"La biomasa es la materia orgánica de seres vivos, como los troncos, ramas, hojas y raíces de las plantas. Contiene carbono.","Biomass is organic material from living things, such as plant stems, branches, leaves and roots. It contains carbon."):tr(lang,"El carbono es un elemento químico presente en todos los seres vivos, en el suelo y en gases como el CO₂.","Carbon is a chemical element present in all living things, in soil, and in gases such as CO₂."))}
 return null;
}
const territorialQuestion=q=>/\bhectareas?\b|\bhectares?\b|superficie|\barea\b|\bsocios\b|\bmiembros\b|\bmembers\b|cafeto|plantas|cultivos|crops|\bproduccion\b|\byield\b|cuanto.*(?:carbono|co2|biomasa|carbon)|lluvia|precipitacion|rain|temperatura|temperature|radiacion|radiation|\bsuelo\b|\bsoil\b|\bph\b|\bingresos?\b|\bincome\b|\breceipts\b|\bganancias?\b|\bprofit\b|\btazas?\b|\bcups?\b|vegetacion|vegetation|\bndvi\b|\bscl4\b|\bcooperativa\b|\bcooperative\b/.test(q);
export function continueQuestion(query,pending,rows){
 if(!pending||!Array.isArray(rows))return query;
 const clean=normal(stripGreeting(query)).replace(/^[¡!¿?.,;:\s]+|[¡!¿?.,;:\s]+$/g,"");
 const match=resolve(clean,rows);
 if(match.length!==1)return query;
 const r=match[0];
 return ([r.id,r.name,r.short_name,r.legal_name].filter(Boolean).map(normal).includes(clean)||(r.id==="SV-05"&&clean==="san carlos"))?pending+" "+r.name:query;
}
export function respond(query,state,contextId=null,lang="es",profile="general"){
 const opening=conversationReply(query,lang,profile);if(opening)return opening;
 query=stripGreeting(query);
 const q=normal(query),rows=state?.master??[],found=resolve(q,rows),row=found.length===1?found[0]:rows.find(r=>r.id===contextId);
 const id=row?.id??null;
 if(/^(que es|what is|que significa|what does) (una |a |an )?(cooperativa|cooperative)\b/.test(q.replace(/^[¿?\s]+/,"")))return reply(tr(lang,"Una cooperativa es un grupo de personas que se organizan para trabajar, comprar o vender juntas y compartir beneficios y responsabilidades. Por ejemplo, productores de café pueden vender su producción en conjunto.","A cooperative is a group of people who organize to work, buy or sell together and share benefits and responsibilities. Coffee growers, for example, can sell their harvest together."));
 if(/^(que es|what is) (una |a |an )?(hectarea|hectare)\b/.test(q.replace(/^[¿?\s]+/,"")))return reply(tr(lang,"Una hectárea (ha) equivale a 10.000 m²: un cuadrado de 100 metros por lado.","One hectare (ha) is 10,000 m²: a square 100 metres on each side."));
 if(/^(que es|what is|que significa|what does) (el |the )?(co2|co₂|carbon dioxide|dioxido de carbono)\b/.test(q.replace(/^[¿?\s]+/,"")))return reply(tr(lang,"El dióxido de carbono (CO₂) es un gas presente en el aire. Las plantas absorben parte del CO₂ al crecer. El exceso de CO₂ en la atmósfera contribuye al calentamiento del planeta. No debemos confundir el CO₂ emitido con el carbono almacenado.","Carbon dioxide (CO₂) is a gas in the air. Plants absorb some CO₂ as they grow. Excess atmospheric CO₂ contributes to planetary warming. Emitted CO₂ is not the same as stored carbon."));
 if(!rows.length)return reply(tr(lang,"En este momento no tengo disponible la información de las cooperativas. Puedes hacer otra pregunta o volver a actualizar en unos segundos.","Cooperative information is currently unavailable. You can ask another question or refresh in a moment."));
 if(/cobertura de datos|data coverage|disponibilidad de datos/.test(q)&&!found.length){
  const members=rows.filter(r=>Number.isFinite(r.memberCount)).length,provisional=rows.filter(r=>r.area_status==="provisional_not_verified").length;
  return reply(tr(lang,"Maestro: 25 cooperativas identificadas. Socios registrados: ","Master: 25 identified cooperatives. Recorded membership: ")+members+"/25. "+tr(lang,"Superficies provisionales: ","Provisional areas: ")+provisional+"/25. "+tr(lang,"Las superficies registradas no acreditan límites ni área productiva. CoffeeProbability tiene resultados publicados para San Carlos Dos; no existe una matriz completa de producción, carbono o clima de las 25 cooperativas en este chat.","Recorded areas do not establish boundaries or productive area. CoffeeProbability publishes results for San Carlos Dos; this chat does not have a complete production, carbon or climate matrix for all 25."),[MASTER,AREA,src("coffee","CoffeeProbability · SV-05")]);
 }
 if(!found.length&&/(socios|miembros|members)/.test(q)&&/(25|todas|all|total)/.test(q)){
  const valid=rows.filter(r=>Number.isFinite(r.memberCount)),sum=valid.reduce((a,r)=>a+r.memberCount,0);
  return reply(tr(lang,"Total de socios registrados en el maestro: ","Total members recorded in the master: ")+fmt(sum,lang,0)+". "+valid.length+"/25 "+tr(lang,"cooperativas con dato; las restantes no se cuentan como cero. El total es un subtotal registrado, no el padrón completo.","cooperatives have data; the others are not counted as zero. This is a recorded subtotal, not the complete membership register."),[MASTER]);
 }
 const crops=[["cafe","coffee"],["cacao","cocoa"],["camaron","shrimp"],["miel","honey"],["cana","sugarcane"],["pesca","fishing"],["maiz","maize"],["ganaderia","livestock"]];
 const crop=crops.find(([es,en])=>new RegExp("\\b(?:"+es+"|"+en+")\\b").test(q));
 if(!found.length&&crop&&/(cuales|cuantas|which|how many|list|lista|producen|produce|cultivan|grow)/.test(q)){
  const eligible=rows.filter(r=>normal(r.activity).includes(crop[0]));return reply(eligible.length+" "+tr(lang,"cooperativas con esa actividad registrada:","cooperatives with that recorded activity:")+"\n"+eligible.map(r=>r.name+" — "+r.activity).join("\n"),[MASTER]);
 }
 if(!found.length&&/(contexto economico|economic context|pib agricola|agricultural gdp|valor agregado agricola|agricultural value added)/.test(q)){
  const d=state.wdi;
  const metrics=[["NV.AGR.TOTL.KD.ZG","Crecimiento real del valor agregado agrícola","Real agricultural value-added growth","%"],["NV.AGR.TOTL.ZS","Valor agregado agrícola como % del PIB","Agricultural value added as % of GDP","%"],["NV.AGR.TOTL.CD","Valor agregado de agricultura, silvicultura y pesca","Agriculture, forestry and fishing value added","USD"]];
  const vals=metrics.flatMap(([k,es,en,unit])=>{const arr=Object.entries(d?.values?.[k]?.SLV??{}).filter(([y,v])=>/^\d{4}$/.test(y)&&Number.isFinite(v)).sort((a,b)=>b[0].localeCompare(a[0]));return arr.length?[tr(lang,es,en)+" ("+arr[0][0]+"): "+fmt(arr[0][1],lang)+" "+unit]:[]});
  return reply(vals.length?tr(lang,"El Salvador · contexto nacional, no ingresos de cooperativas:\n","El Salvador · national context, not cooperative receipts:\n")+vals.join("\n")+"\n"+tr(lang,"Fuente de consulta: ","Retrieved: ")+(d.retrievedAt??"—"):tr(lang,"La serie nacional no está disponible.","National series unavailable."),[WDI]);
 }
 if(row&&found.length<=1&&/(lluvia|precipitacion|rain|clima|weather|temperatura|temperature|radiacion|radiation|humedad|humidity|viento|wind)/.test(q)&&!/(riesgo|risk|pronost|forecast|hoy|today|manana|tomorrow)/.test(q)){
  const wx=state.agronomy?.territory===id?state.agronomy.weather:null;
  if(!Array.isArray(wx?.scenarios)||!wx.scenarios.length)return reply(tr(lang,"No hay datos climáticos publicados para esta cooperativa en el chat.","No published weather data are available for this cooperative in chat."),[AGR],id);
  const vars=[["T2M","Temperatura media","Mean temperature"],["PRECTOTCORR","Precipitación media diaria","Mean daily precipitation"],["RH2M","Humedad relativa media","Mean relative humidity"],["ALLSKY_SFC_SW_DWN","Radiación solar media","Mean solar radiation"],["WS2M","Viento medio","Mean wind"]];
  return reply(row.name+" · "+(wx.period??[]).join(" – ")+"\n"+tr(lang,"Dos escenarios de celdas meteorológicas regionales, no mediciones de la finca ni promedio territorial.","Two regional weather-cell scenarios, not farm measurements or a cooperative-wide mean.")+"\n\n"+wx.scenarios.map((s,i)=>tr(lang,"Escenario ","Scenario ")+(i+1)+" ("+s.cell+")\n"+vars.flatMap(([k,es,en])=>{const v=s.variables?.[k];return Number.isFinite(v?.mean)?[tr(lang,es,en)+": "+fmt(v.mean,lang)+" "+v.unit+" · "+v.valid_days+" "+tr(lang,"días","days")+(profile==="technical"?" · "+v.source:"")]:[]}).join("\n")).join("\n\n"),[AGR],id);
 }
 if(row&&found.length<=1&&/(suelo|soil|\bph\b|arcilla|clay|arena|sand)/.test(q)&&!/(riesgo|risk)/.test(q)){
  const d=state.agronomy?.territory===id?state.agronomy.soil:null;
  if(!d)return reply(tr(lang,"No hay perfil de suelo publicado para esta cooperativa.","No published soil profile for this cooperative."),[AGR],id);
  const keys=/\bph\b/.test(q)?["phh2o"]:/arcilla|clay/.test(q)?["clay"]:/arena|sand/.test(q)?["sand"]:["phh2o","sand","clay"];
  const lines=keys.flatMap(k=>Array.isArray(d[k])?[k+": "+d[k].filter(v=>Number.isFinite(v.value)).map(v=>v.depth_cm+" cm = "+fmt(v.value,lang)+" "+v.unit).join("; ")]:[]);
  return reply(row.name+"\n"+tr(lang,"Perfil SoilGrids en un punto de referencia. Es una estimación de grilla, no un análisis de laboratorio ni de toda la finca.","SoilGrids profile at one reference point. Gridded estimate, not a laboratory test or whole-farm soil survey.")+"\n"+lines.join("\n"),[AGR],id);
 }
 if(row&&found.length<=1&&/(logistic|logistico|costa rica|edad.*cafeto|height.*coffee|altura.*cafeto)/.test(q)){
  const s=state.logistic?.territory===id?state.logistic:null;
  const h=s?.simulated_height_range_m,a=s?.simulated_size_equivalent_age_range_years;
  if(!Array.isArray(h)||!Array.isArray(a))return reply(tr(lang,"No hay escenario logístico publicado para esta cooperativa.","No published logistic scenario for this cooperative."),[LOG],id);
  return reply(row.name+" · "+tr(lang,"Modelo logístico Costa Rica 2024, escenarios de referencia","Costa Rica 2024 logistic model, reference scenarios")+"\n"+tr(lang,"Altura de referencia: ","Reference height: ")+h.map(n=>fmt(n,lang)).join("–")+" m\n"+tr(lang,"Edad equivalente por tamaño: ","Size-equivalent age: ")+a.map(n=>fmt(n,lang)).join("–")+" "+tr(lang,"años","years")+"\n"+tr(lang,"No es edad cronológica, altura observada localmente ni inventario de cafetos. Se transfirieron escenarios de fincas de Comasagua, no medidas individuales de San Carlos Dos.","Not chronological age, locally observed height or a coffee inventory. Scenarios were transferred from Comasagua farms, not individual San Carlos Dos measurements."),[LOG],id);
 }
 if(row&&found.length<=1&&/(que produce|que cultiva|que cultiv|what.*produce|what crops|actividad|activity)/.test(q))return reply(row.name+": "+(row.activity??tr(lang,"actividad no disponible","activity unavailable"))+". "+tr(lang,"Actividad registrada, no volumen de producción.","Recorded activity, not production volume."),[MASTER],id);
 if(!found.length&&/(que cooperativas hay|what cooperatives are there|lista de las 25|list all 25)/.test(q))return reply(tr(lang,"Las 25 cooperativas de El Salvador:","The 25 cooperatives in El Salvador:")+"\n"+rows.map(r=>r.name+" · "+r.activity).join("\n"),[MASTER]);
 if(!row&&!found.length){
  if(/(?:cuantas cooperativas|how many cooperatives|numero de cooperativas|number of cooperatives)/.test(q))return reply(tr(lang,"En el registro de El Salvador hay ","The El Salvador registry contains ")+rows.length+tr(lang," cooperativas."," cooperatives."),[MASTER]);
  if(/(?:todas|las 25|all cooperatives|all 25|mayor|menor|largest|smallest)/.test(q)&&territorialQuestion(q))return answer(query,state,null,lang);
  if(/(?:conocer|ver|mostrar|lista|list|show|know|learn about).*(?:cooperativas|cooperatives)/.test(q))return reply(tr(lang,"Las 25 cooperativas de El Salvador:","The 25 cooperatives in El Salvador:")+"\n"+rows.map(r=>r.name+" · "+r.activity).join("\n"),[MASTER]);
  if(territorialQuestion(q))return reply(tr(lang,"¿Sobre qué cooperativa te gustaría saber? Si no tienes una en mente, puedo mostrarte todas.","Which cooperative would you like to know about? If you have none in mind, I can show you all of them."),[],null,{choices:[tr(lang,"¿Qué cooperativas hay?","What cooperatives are there?")],pendingQuery:query});
  return reply(tr(lang,"Cuéntame un poco más sobre lo que quieres saber. Puedo ayudarte con agricultura, cooperativas, territorio, economía y carbono.","Tell me a little more about what you want to know. I can help with agriculture, cooperatives, territory, economics and carbon."));
 }
 const result=answer(query,state,contextId,lang);
 if(found.length>1||!result.contextId)return result;
 return adapt(result,q,row,profile,lang,state)
}
