export const ROOT="https://raw.githubusercontent.com/CarlosVargasM/";
export const SOURCES=Object.freeze({
 master:ROOT+"DeltaX-MRV/main/engine/DeltaX-Master-Cooperatives.json",
 coffee:ROOT+"DeltaX-CoffeeProbability/main/data/sv05-results.json",
 caf:ROOT+"DeltaX-CoffeeProbability/main/data/sv05-caf2021-simulation.json",
 dyn:ROOT+"DeltaX-CoffeeProbability/main/data/sv05-dynacof-simulation.json",
 logistic:ROOT+"DeltaX-CoffeeProbability/main/data/sv05-logistic-simulation.json",
 agronomy:ROOT+"DeltaX-CoffeeProbability/main/data/sv05-agronomy-inputs.json",
 areaBasis:ROOT+"DeltaX-MRV/main/engine/DeltaX-Master-Area-Basis.json",
 wdi:ROOT+"DeltaX-FinancialIntelligence/main/docs/data/wdi-snapshot.json",
 mrv:"https://github.com/CarlosVargasM/DeltaX-MRV/blob/main/deploy/README.md",
 ee:"https://github.com/CarlosVargasM/DeltaX-EarthEngine/blob/main/archive_api.py"
});
export const normal=s=>String(s??"").replaceAll("₂","2").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const known=Array.from({length:25},(_,i)=>"SV-"+String(i+1).padStart(2,"0"));
const f=(n,lang)=>typeof n==="number"&&Number.isFinite(n)?n.toLocaleString(lang==="en"?"en-US":"es-SV",{maximumFractionDigits:3}):"—";
const ES=(lang,a,b)=>lang==="en"?b:a;
export function validateMaster(raw){
 if(!Array.isArray(raw))throw Error("Invalid master");
 const rows=raw.filter(r=>r?.country==="SV"&&known.includes(r.id));
 if(rows.length!==25||new Set(rows.map(r=>r.id)).size!==25||!rows.every(r=>typeof r.name==="string"&&r.name.trim()))throw Error("Invalid SV cooperative scope");
 return rows.sort((a,b)=>a.id.localeCompare(b.id));
}
export async function loadJSON(url,fetcher=fetch){const r=await fetcher(url,{cache:"no-store"});if(!r.ok)throw Error("HTTP "+r.status);return r.json()}
export async function loadSources(fetcher=fetch){
 const entries=Object.entries(SOURCES).filter(([k])=>!["mrv","ee"].includes(k));
 const attempts=await Promise.allSettled(entries.map(async ([k,url])=>[k,await loadJSON(url,fetcher)]));
 const state={errors:{}};attempts.forEach((r,i)=>{if(r.status==="fulfilled"){state[r.value[0]]=r.value[1]}else state.errors[entries[i][0]]=String(r.reason)});
 state.master=validateMaster(state.master);return state;
}
function has(q,re){return re.test(q)}
export function resolve(q,rows){const n=normal(q);const ids=Array.from(n.matchAll(/\bsv[-\s]?0?([1-9]|1\d|2[0-5])\b/g),m=>"SV-"+String(+m[1]).padStart(2,"0"));return rows.filter(r=>ids.includes(r.id)||[r.name,r.short_name,r.legal_name].filter(Boolean).some(name=>normal(name).length>3&&n.includes(normal(name))));}
export function areaText(r,lang){if(!Number.isFinite(r.reported_area_ha))return ES(lang,"No disponible","Unavailable");return f(r.reported_area_ha,lang)+" ha ("+(r.area_status==="provisional_not_verified"?ES(lang,"provisional, no verificada","provisional, unverified"):ES(lang,"reportada, no delimitada","reported, not delineated"))+")";}
function source(k){return {label:k==="master"?"MRV · Master Cooperatives":k==="coffee"?"CoffeeProbability · MRV archive":k==="caf"?"CoffeeProbability · CAF2021":k==="dyn"?"CoffeeProbability · DynACof":k==="mrv"?"MRV · archive contract":"EarthEngine · archive contract",url:SOURCES[k]}}
function answerText(text,sources=[],extra={}){return {text,sources,...extra}}
function noData(lang,msg){return answerText(ES(lang,"No hay un resultado observado disponible para esa consulta. ","No observed result is available for this query. ")+msg,[source("mrv"),source("ee")])}
function money(q){
 const m=q.match(/(?:usd|us\$|\$)\s*([\d.,]+)|([\d.,]+)\s*(?:dolares|dollars|usd)/i);
 if(!m)return null;let s=m[1]??m[2];if(/^\d{1,3}(?:[.,]\d{3})+$/.test(s))s=s.replace(/[.,]/g,"");else if(s.includes(",")&&!s.includes("."))s=s.replace(",",".");else s=s.replace(/,/g,"");const v=Number(s);return Number.isFinite(v)&&v>=0?v:null;
}
function countCups(q){const m=q.match(/\b(\d+(?:[.,]\d{3})*)\s*(?:tazas|cups)\b/);return m?Number(m[1].replace(/[.,]/g,"")):null}
export function answer(query,state,contextId=null,lang="es"){
 const rows=state.master,q=normal(query),matches=resolve(q,rows);
 if(matches.length>1){return answerText(matches.map(r=>r.name+" ("+r.id+"): "+areaText(r,lang)+"; "+ES(lang,"socios","members")+": "+f(r.memberCount,lang)).join("\n"),[source("master")])}
 const row=matches[0]??rows.find(r=>r.id===contextId);const selected=row?.id??null;
 const multiple=has(q,/\b(todas|todas las cooperativas|all cooperatives|mayor|menor|largest|smallest|comparar|compare|lista|list|cuantas cooperativas|how many cooperatives)\b/);
 if(multiple&&!matches.length&&(has(q,/cooperativ|cooperative|hectarea|area|socios|members|lista|list|compar|mayor|menor|largest|smallest/))){
 const list=rows.slice();if(has(q,/mayor|largest/))list.sort((a,b)=>(b.reported_area_ha??-1)-(a.reported_area_ha??-1));if(has(q,/menor|smallest/))list.sort((a,b)=>(a.reported_area_ha??Infinity)-(b.reported_area_ha??Infinity));
 const total=rows.filter(r=>Number.isFinite(r.reported_area_ha)).reduce((s,r)=>s+r.reported_area_ha,0);
 return answerText(ES(lang,"25 cooperativas de El Salvador. Suma de superficies registradas: ","25 cooperatives in El Salvador. Sum of registered areas: ")+f(total,lang)+" ha. "+ES(lang,"Incluye áreas provisionales; no es una superficie delimitada ni depurada de traslapes.","Includes provisional areas; not a delineated, overlap-corrected area.")+"\n\n"+list.map(r=>r.id+" · "+r.name+" · "+areaText(r,lang)).join("\n"),[source("master")]);
 }
 if(!row)return answerText(ES(lang,"Indica el nombre o ID de la cooperativa (por ejemplo, San Carlos Dos o SV-05), o pregunta por las 25 cooperativas.","Enter a cooperative name or ID (e.g. San Carlos Dos or SV-05), or ask about all 25."));
 const title=row.name+" ("+row.id+")";
 const withContext=(a)=>({...a,contextId:selected});
 if(has(q,/dinero|ingreso|ganancia|dolar|\busd\b|\$|income|profit|revenue|taza|cup|precio|price|rentabilidad/)){
 const total=money(q),area=row.reported_area_ha,cups=countCups(q),wantCup=has(q,/taza|cup/);
 if(total!==null){let out=ES(lang,"Escenario introducido por ti: ingreso total ","Your scenario: total receipts ")+f(total,lang)+" USD. "+(area>0?ES(lang,"Por hectárea reportada: ","Per reported hectare: ")+f(total/area,lang)+" USD/ha ("+f(total,lang)+" / "+f(area,lang)+").":ES(lang,"No hay superficie válida.","No valid area."));if(wantCup)out+="\n"+(cups>0?ES(lang,"Por taza: ","Per cup: ")+f(total/cups,lang)+" USD/taza.":ES(lang,"Para calcular por taza necesito el número de tazas equivalentes vendidas.","To calculate per cup I need the number of equivalent cups sold."));return withContext(answerText(out+"\n"+ES(lang,"No es utilidad; faltan costos, período y superficie productiva verificada. ","This is not profit; costs, period and verified cultivated area are missing.")+areaText(row,lang),[source("master")]))}
 return withContext(noData(lang,ES(lang,"No dispongo de ventas o costos verificados de "+title+". Si ingresas el total recibido en USD y el período, puedo calcular el monto por hectárea reportada. Para el cálculo por taza, agrega el número equivalente de tazas.","I have no verified sales or costs for "+title+". Enter total USD receipts and the period to calculate receipts per reported hectare. For per-cup figures, provide equivalent cups.")));
 }
 if(has(q,/caf2021|dynacof|modelo|model|simulacion|simulation/)){
 const k=has(q,/dynacof/)?"dyn":"caf";const s=state[k];
 if(row.id!=="SV-05"||s?.territory!==row.id||!Array.isArray(s.results))return withContext(noData(lang,ES(lang,"No hay simulación publicada para este ID.","No published simulation for this ID.")));
 const out=s.results.map((r,i)=>ES(lang,"Escenario ","Scenario ")+(i+1)+": "+r.model+" · "+r.days+" "+ES(lang,"días","days")+"\n"+r.metrics.map(m=>m.variable+": "+f(m.last,lang)+(m.unit?" "+m.unit:"")+(m.last===null?ES(lang," (no aplica)"," (not applicable)"):"")).join("\n")).join("\n\n");
 return withContext(answerText(title+"\n"+ES(lang,"Simulaciones de referencia, NO mediciones ni resultados extrapolables de la cooperativa.","Reference simulations, NOT measurements or extrapolatable cooperative results.")+"\n"+s.period.join(" – ")+"\n\n"+out,[source(k)]));
 }
 if(has(q,/vegetacion|vegetation|satelit|satellite|scl|observaciones|observations|ndvi/)){
 const s=state.coffee;
 if(row.id==="SV-05"&&s?.territory===row.id&&Array.isArray(s.monthly)){
 if(has(q,/ndvi/))return withContext(noData(lang,ES(lang,"Los datos publicados contienen proporciones SCL4, no una serie NDVI validada.","Published data contain SCL4 shares, not a validated NDVI series.")));
 const points=s.monthly.filter(m=>Number.isFinite(m.scl4_share_of_scl_observations)).map(m=>({label:m.period,value:m.scl4_share_of_scl_observations*100}));
 return withContext(answerText(title+"\n"+ES(lang,"Observaciones transformadas del archivo MRV: ","Transformed MRV archive observations: ")+f(s.totals?.spectral_observations,lang)+"\n"+ES(lang,"Proporción de observaciones SCL clasificadas como vegetación (SCL4), no superficie cultivada, cobertura física ni identificación de café.","Share of SCL observations classified as vegetation (SCL4), not cultivated area, physical cover or coffee identification.")+"\n"+points.map(p=>p.label+": "+f(p.value,lang)+"%").join("\n"),[source("coffee")],{chart:points}));
 }
 return withContext(noData(lang,ES(lang,"Se requiere consulta autorizada al archivo central para este territorio. No se harán nuevas adquisiciones.","Authorized central archive query required for this territory. No new acquisitions.")));
 }
 if(has(q,/cafeto|plantas|coffee plants|arbol|tree|altura|height|edad|age|variedad|variety|especie|species|densidad|density|cosecha|harvest|produccion|yield|carbono|carbon|co2|biomasa|biomass|riesgo|risk|lluvia|rain/)){return withContext(noData(lang,ES(lang,"No puedo presentar inventarios, producción, carbono o riesgo sin métricas territoriales verificadas. Para SV-05 existen simulaciones CAF2021 y DynACof y observaciones SCL4, no inventarios de plantas ni stocks de carbono.","I cannot report inventory, yield, carbon or risk without verified territorial metrics. SV-05 has CAF2021 and DynACof scenarios and SCL4 observations, not plant inventory or carbon stocks.")))}
 if(has(q,/hectarea|hectare|superficie|area|terreno|territorio|land/))return withContext(answerText(title+": "+areaText(row,lang)+". "+ES(lang,"No equivale al área productiva confirmada.","Not equivalent to verified cultivated area."),[source("master")]));
 if(has(q,/socios|miembros|productores|members|farmers|familias|families/)){if(has(q,/familias|families/))return withContext(noData(lang,ES(lang,"El padrón de socios no equivale al número de familias. ","Member count is not household count.")));return withContext(answerText(title+": "+(Number.isFinite(row.memberCount)?f(row.memberCount,lang)+" "+ES(lang,"socios registrados en el maestro.","members recorded in the master."):ES(lang,"no hay padrón vigente disponible.","no current member register available."))+(row.historicalMembers?"\n"+ES(lang,"Referencia histórica: ","Historical reference: ")+row.historicalMembers:""),[source("master")]))}
 if(!matches.length&&!has(q,/donde|where|ubicacion|location|actividad|activity|perfil|profile|nombre|name|informacion|information|sobre|about|resumen|summary|ficha|details/))return withContext(answerText(ES(lang,"Consulta no reconocida. Puedo responder sobre superficie, socios, ubicación, actividad, escenarios económicos, observaciones SCL4 y simulaciones publicadas. Reformula la pregunta.","Query not recognized. I can answer about area, members, location, activity, economic scenarios, SCL4 observations and published simulations. Please rephrase.")));
 return withContext(answerText(title+"\n"+ES(lang,"Ubicación","Location")+": "+(row.location??"—")+"\n"+ES(lang,"Actividad","Activity")+": "+(row.activity??"—")+"\n"+ES(lang,"Superficie","Area")+": "+areaText(row,lang)+"\n"+ES(lang,"Socios","Members")+": "+f(row.memberCount,lang),[source("master")]));
}