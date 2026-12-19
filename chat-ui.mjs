import {loadSources} from "./chat-engine.mjs?v=4";
import {respond,conversationReply,stripGreeting,continueQuestion} from "./knowledge-engine.mjs?v=4";
import {CATEGORIES,categoryName,quickCarbonConversation} from "./quick-carbon.mjs?v=4";
import {CARBON_SOURCES,FIELDS,emptyCarbon,parseActivity,calculateCarbon,carbonSummary,fieldName,fieldUnit,nfmt} from "./carbon-engine.mjs?v=4";
import {profileIntent,profileAcknowledgment,refreshIntent,graphicIntent,publicReply} from "./conversation-controls.mjs?v=4";
const $=id=>document.getElementById(id);let state=null,lang="es",ctx=null,loading=null,processing=false,profile="general",pendingTerritory=null,carbonData=emptyCarbon(),carbonCursor=null,carbonCategory="electricity",carbonAll=false;
const copy={es:{hero:"¡Hola! ¿En qué puedo ayudarte?",ask:"Escribe tu pregunta…",send:"Enviar"},en:{hero:"Hello! How can I help?",ask:"Type a question…",send:"Send"}};
function langUI(){const t=copy[lang];document.documentElement.lang=lang;for(const k of ["es","en"])$(k).setAttribute("aria-pressed",String(lang===k));if($("hero"))$("hero").textContent=t.hero;$("question").placeholder=t.ask;$("send").textContent=t.send;if(!$("carbon-panel").hidden)renderCarbon(true)}
function message(text,role,extra={}){if(role==="assistant"){extra=publicReply({...extra,text},state?.master??[],lang);text=extra.text}const e=document.createElement("div");e.className="message "+role;const content=document.createElement("div");content.textContent=text;e.append(content);if(extra.chart?.length){const graph=document.createElement("div");graph.className="chart";for(const p of extra.chart){const r=document.createElement("div");r.className="chart-row";const l=document.createElement("span");l.textContent=p.label;const t=document.createElement("div");t.className="track";const b=document.createElement("div");b.className="bar";b.style.width=Math.max(0,Math.min(100,p.value))+"%";t.append(b);const v=document.createElement("span");v.textContent=p.absolute?p.absolute+" · "+p.value.toFixed(1)+"%":p.value.toFixed(1)+"%";r.append(l,t,v);graph.append(r)}e.append(graph)}if(extra.choices?.length||extra.openCalculator){const actions=el("div","reply-choices");for(const q of extra.choices??[]){const b=el("button","",q);b.type="button";b.addEventListener("click",()=>{$("question").value=q;$("composer").requestSubmit();actions.remove()});actions.append(b)}if(extra.openCalculator){const b=el("button","",tr("Abrir calculadora gráfica","Open graphical calculator"));b.type="button";b.addEventListener("click",showCarbon);actions.append(b)}e.append(actions)}if(extra.sources?.length){const s=document.createElement("div");s.className="sources";for(const src of extra.sources){const a=document.createElement("a");a.textContent=src.label;a.href=src.url;a.target="_blank";a.rel="noopener noreferrer";s.append(a)}e.append(s)}$("history").append(e);$("history").scrollTop=$("history").scrollHeight}
async function reload(){
 if(loading)return loading;
 loading=loadSources().then(s=>{state=s;return true}).catch(()=>false).finally(()=>{loading=null});return loading;
}
for(const k of ["es","en"])$(k).addEventListener("click",()=>{lang=k;langUI()});
$("composer").addEventListener("submit",async e=>{
 e.preventDefault();if(processing)return;const q=$("question").value.trim();if(!q)return;$("question").value="";$("history").querySelector(".welcome")?.remove();message(q,"user");
 let clean=stripGreeting(q);const opening=conversationReply(q,lang,profile);if(opening){message(opening.text,"assistant",opening);return}
 const pref=profileIntent(clean);if(pref){profile=pref.id;carbonCursor=null;message(profileAcknowledgment(profile,lang),"assistant");if(!pref.remainder||!/\?|cu[aá]nt|qu[eé] |c[oó]mo |d[oó]nde |how |what |which |where |quiero saber/i.test(pref.remainder))return;clean=pref.remainder}
 if(refreshIntent(clean)){processing=true;$("send").disabled=true;try{const ok=await reload();message(ok?tr("Información actualizada.","Information refreshed."):tr("No pude actualizar en este momento. "+(state?"Conservo la información anterior.":""),"I couldn't refresh right now. "+(state?"The previous information is retained.":"")),"assistant")}finally{processing=false;$("send").disabled=false}return}
 if(graphicIntent(clean)){carbonCursor=null;showCarbon();return}
 if(carbonCursor&&(/cooperativ|san carlos|\bsv[- ]?\d/i.test(clean)))carbonCursor=null;
 const carbon=quickCarbonConversation(carbonData,carbonCursor,clean,lang);
 if(carbon){carbonData=carbon.data;carbonCursor=carbon.cursor;if(!$("carbon-panel").hidden)renderCarbon();message(carbon.reply.text,"assistant",{...carbon.reply,openCalculator:carbon.cursor?.step==="menu"});return}
 carbonCursor=null;processing=true;$("send").disabled=true;
 try{if(!state)await reload();const actual=continueQuestion(clean,pendingTerritory,state?.master);const r=respond(actual,state,ctx,lang,profile);pendingTerritory=r.pendingQuery??null;if(r.contextId)ctx=r.contextId;message(r.text,"assistant",r)}finally{processing=false;$("send").disabled=false}
});
$("question").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();$("composer").requestSubmit()}});
langUI();reload();
// Keep composer above Android/iOS virtual keyboard rather than below the visual viewport.
let viewportWidth=window.innerWidth,fullViewportHeight=0;
function fitViewport(){const vv=window.visualViewport;const w=window.innerWidth;const h=Math.round(vv?.height??window.innerHeight);if(Math.abs(w-viewportWidth)>30){viewportWidth=w;fullViewportHeight=0}fullViewportHeight=Math.max(fullViewportHeight,h);document.documentElement.style.setProperty("--chat-height",h+"px");document.documentElement.classList.toggle("keyboard-open",fullViewportHeight-h>130);const history=$("history");if(history)history.scrollTop=history.scrollHeight;}
fitViewport();window.visualViewport?.addEventListener("resize",fitViewport);window.addEventListener("resize",fitViewport);
function tr(es,en){return lang==="en"?en:es}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function showCarbon(){$("carbon-panel").hidden=false;renderCarbon();$("carbon-panel").scrollTop=0}
function hideCarbon(){$("carbon-panel").hidden=true;$("history").scrollTop=$("history").scrollHeight}
function renderCarbon(rebuild=false){
 const panel=$("carbon-panel");
 if(rebuild||!$("carbon-inputs")){
  panel.setAttribute("aria-label",tr("Calculadora de huella personal de Panamá","Panama personal footprint calculator"));
  const head=el("div","carbon-head");const back=el("button","carbon-back",tr("Volver al chat","Back to chat"));back.type="button";back.addEventListener("click",hideCarbon);head.append(back,el("span","carbon-location","PANAMÁ / PA"),el("h2","",tr("Huella personal","Personal footprint")),el("p","",tr("Elige un consumo. No tienes que completar todos.","Choose one activity. You do not need to complete all of them.")));
  const selector=el("div","carbon-selector");const label=el("label","",tr("¿Qué quieres calcular?","What would you like to calculate?"));label.htmlFor="carbon-category";const select=el("select");select.id="carbon-category";select.append(...CATEGORIES.map(f=>new Option(categoryName(f.id,lang),f.id)),new Option(tr("Todos los consumos (opcional)","All activities (optional)"),"all"));select.value=carbonAll?"all":carbonCategory;select.addEventListener("change",()=>{carbonAll=select.value==="all";if(!carbonAll)carbonCategory=select.value;renderCarbon()});selector.append(label,select);const inputs=el("div","carbon-inputs");inputs.id="carbon-inputs";
  for(const f of FIELDS){
   const row=el("label","carbon-field");row.dataset.field=f.id;row.htmlFor="carbon-"+f.id;const name=el("span","",fieldName(f,lang)),unit=el("small","",fieldUnit(f,lang)||tr("personas","people"));name.append(unit);
   const input=el("input");input.id="carbon-"+f.id;input.type="number";input.min=f.integer?"1":"0";input.step=f.integer?"1":"any";input.inputMode=f.integer?"numeric":"decimal";input.placeholder="—";
   input.addEventListener("input",()=>{try{if(input.validity.badInput)throw Error("number");carbonData={...carbonData,[f.id]:parseActivity(input.value,f)};input.removeAttribute("aria-invalid");input.setCustomValidity("");}catch{carbonData={...carbonData,[f.id]:null};input.setAttribute("aria-invalid","true");input.setCustomValidity(tr("Ingresa un valor válido.","Enter a valid value."));}updateCarbonResults()});
   row.append(name,input);inputs.append(row)
  }
  const totals=el("div","carbon-total");totals.id="carbon-result";totals.setAttribute("aria-live","polite");
  const bars=el("div","carbon-bars");bars.id="carbon-bars";
  const actions=el("div","carbon-actions");const reset=el("button","",tr("Reiniciar","Reset"));reset.type="button";reset.addEventListener("click",()=>{carbonData=emptyCarbon();carbonCursor=null;renderCarbon()});const send=el("button","carbon-primary",tr("Enviar resultado al chat","Send result to chat"));send.type="button";send.addEventListener("click",()=>{$("history").querySelector(".welcome")?.remove();const r=carbonSummary(carbonData,lang);carbonCursor=null;hideCarbon();message(r.text,"assistant",r)});actions.append(reset,send);
  const notes=el("details","carbon-method");notes.append(el("summary","",tr("Método y fuentes","Method and sources")),el("p","",tr("SIN 2025: 0,1279 kg CO₂/kWh. Combustibles: IPCC/MiAmbiente con CH₄ y N₂O (AR5). Galón estadounidense = 3,785411784 L. Vuelos: km reales o estimados de todos los trayectos, promedios DESNZ 2025 (doméstico británico / internacional no británico) sin corrección por distancia ni efectos no-CO₂ en altura. Se divide electricidad y LPG por habitantes. No incluye alimentación, compras, residuos ni emisiones de ciclo de vida.","SIN 2025: 0.1279 kg CO₂/kWh. Fuels: IPCC/MiAmbiente CH₄ and N₂O (AR5). US gallon = 3.785411784 L. Flights: actual or estimated travelled km, DESNZ 2025 averages (UK domestic / non-UK international) without distance or high-altitude non-CO₂ uplift. Household electricity and LPG divided by residents. Excludes food, purchases, waste and lifecycle emissions.")));
  for(const src of CARBON_SOURCES){const a=el("a","",src.label);a.href=src.url;a.target="_blank";a.rel="noopener noreferrer";notes.append(a)}panel.replaceChildren(head,selector,inputs,totals,bars,actions,notes)
 }
 for(const f of FIELDS){const input=$("carbon-"+f.id);input.closest(".carbon-field").hidden=!(carbonAll||f.id===carbonCategory||(f.id==="people"&&["electricity","lpg"].includes(carbonCategory)));input.value=carbonData[f.id]??"";input.removeAttribute("aria-invalid");input.setCustomValidity("")}
 updateCarbonResults()
}
function updateCarbonResults(){
 const r=calculateCarbon(carbonData,lang),totals=$("carbon-result"),bars=$("carbon-bars");
 const a=el("div","");a.append(el("span","carbon-kpi-label",tr("Estimación anual declarada","Reported annual estimate")),el("strong","",nfmt(r.tonnes,lang)+" t CO₂e"));
 const b=el("div","");b.append(el("span","carbon-kpi-label",tr("Promedio mensual","Monthly average")),el("strong","",nfmt(r.kg===null?null:r.kg/12,lang,1)+" kg CO₂e"));
 totals.replaceChildren(a,b,el("p","carbon-coverage",r.covered+" / 6 "+tr("fuentes cuantificadas · no es certificación","sources quantified · not a certification")));
 const rows=r.rows.filter(x=>x.kg!==null).map(x=>{const row=el("div","carbon-bar-row");row.append(el("span","",x.label));const track=el("div","track"),bar=el("div","bar");bar.style.width=x.share+"%";track.append(bar);row.append(track,el("span","carbon-weight",x.kg===null?"—":nfmt(x.kg/1000,lang)+" t"));return row});bars.replaceChildren(...rows);
}
