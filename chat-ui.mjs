import {TranslationClient,remoteLanguage,translateReply} from "./translation-client.mjs?v=6";
import {journeyConversation} from "./journey-engine.mjs?v=6";
import {loadSources} from "./chat-engine.mjs?v=6";
import {respond,conversationReply,stripGreeting,continueQuestion} from "./knowledge-engine.mjs?v=6";
import {CATEGORIES,categoryName,quickCarbonConversation} from "./quick-carbon.mjs?v=6";
import {CARBON_SOURCES,FIELDS,emptyCarbon,parseActivity,calculateCarbon,conversationalCarbonSummary,fieldName,fieldUnit,nfmt} from "./carbon-engine.mjs?v=6";
import {profileIntent,profileAcknowledgment,refreshIntent,graphicIntent,publicReply,languageIntent} from "./conversation-controls.mjs?v=6";
const $=id=>document.getElementById(id);let state=null,lang="es",ctx=null,loading=null,processing=false,profile="general",pendingTerritory=null,carbonData=emptyCarbon(),carbonCursor=null,carbonCategory="electricity",carbonAll=false,journeyCursor=null;
const translator=new TranslationClient();let activeRemote=null,pendingLanguage=null,remoteUI=null,choiceInput=null;
const terms=()=>state?.master?.flatMap(r=>[r.name,r.short_name,r.legal_name].filter(Boolean))??[];
const copy={es:{hero:"Conversemos sobre tu territorio.",inspiration:"Hacemos visible lo invisible.",invite:"¿Cómo llegaste hoy a Panamá?",ask:"Escribe tu pregunta…",send:"Enviar"},en:{hero:"Let’s talk about your territory.",inspiration:"We make the invisible visible.",invite:"How did you get to Panama today?",ask:"Type a question…",send:"Send"}};
function langUI(){const t=copy[lang];document.documentElement.lang=activeRemote?.code??lang;for(const k of ["es","en"])$(k).setAttribute("aria-pressed",String(!activeRemote&&lang===k));if($("hero")){$("hero").textContent=t.hero;$("inspiration").textContent=t.inspiration;$("welcome-invite").textContent=t.invite}$("question").placeholder=remoteUI?.ask??t.ask;$("send").textContent=remoteUI?.send??t.send;if(!$("carbon-panel").hidden)renderCarbon(true)}
function renderMessage(text,role,extra={}){if(role==="assistant"){extra=publicReply({...extra,text},state?.master??[],lang);text=extra.text}const e=document.createElement("div");e.className="message "+role;const content=document.createElement("div");content.textContent=text;e.append(content);if(extra.chart?.length){const graph=document.createElement("div");graph.className="chart";for(const p of extra.chart){const r=document.createElement("div");r.className="chart-row";const l=document.createElement("span");l.textContent=p.label;const t=document.createElement("div");t.className="track";const b=document.createElement("div");b.className="bar";b.style.width=Math.max(0,Math.min(100,p.value))+"%";t.append(b);const v=document.createElement("span");v.textContent=p.absolute?p.absolute+" · "+p.value.toFixed(1)+"%":p.value.toFixed(1)+"%";r.append(l,t,v);graph.append(r)}e.append(graph)}if(extra.choices?.length||extra.openCalculator){const actions=el("div","reply-choices");for(const [i,q] of (extra.choices??[]).entries()){const label=extra.choiceLabels?.[i]??q,b=el("button","",label);b.type="button";b.addEventListener("click",()=>{if(processing)return;choiceInput={canonical:q,label};$("question").value=label;$("composer").requestSubmit();actions.remove()});actions.append(b)}if(extra.openCalculator){const b=el("button","",remoteUI?.graphic??tr("Abrir calculadora gráfica","Open graphical calculator"));b.type="button";b.addEventListener("click",showCarbon);actions.append(b)}e.append(actions)}const details=extra.details?el("details","reply-details"):null;if(details){details.append(el("summary","",remoteUI?.details??tr("Cómo se calculó y fuentes","How it was calculated and sources")),el("div","method-text",extra.details));e.append(details)}if(extra.sources?.length){const s=document.createElement("div");s.className="sources";for(const src of extra.sources){const a=document.createElement("a");a.textContent=src.label;a.href=src.url;a.target="_blank";a.rel="noopener noreferrer";s.append(a)}(details??e).append(s)}$("history").append(e);$("history").scrollTop=$("history").scrollHeight}
async function message(text,role,extra={}){
 if(role!=="assistant"||!activeRemote){renderMessage(text,role,extra);return}
 const clean=publicReply({...extra,text},state?.master??[],"es");
 try{const translated=await translateReply(translator,clean,activeRemote.code,terms());renderMessage(translated.text,role,translated)}
 catch{renderMessage("No se pudo traducir esta respuesta. Original en español:\n"+clean.text,role,clean)}
}
function nativeLanguage(k){lang=k;activeRemote=null;pendingLanguage=null;remoteUI=null;langUI()}
async function requestLanguage(intent){
 if(intent.language){nativeLanguage(intent.language);renderMessage(tr("¡Claro! Sigamos en español. ¿Qué te gustaría conocer?","Of course! Let's continue in English. What would you like to explore?"),"assistant");return}
 const target=remoteLanguage(intent.name);
 if(!target){renderMessage(tr("Todavía no tenemos una traducción disponible para esa lengua.","Translation for that language is not available yet."),"assistant");return}
 if(!(await translator.available())){renderMessage(tr("La integración de "+target.label+" está preparada, pero aún no se ha conectado el servicio de traducción. Por ahora podemos conversar en español o inglés.","The "+target.label+" integration is prepared, but the translation service is not connected yet. For now we can chat in Spanish or English."),"assistant");return}
 pendingLanguage=target;
 renderMessage(tr("Para conversar en "+target.label+", Google Cloud traducirá el texto de tus mensajes y las respuestas. Es traducción automática; no compartas datos personales. ¿Continuamos?","To chat in "+target.label+", Google Cloud will translate your messages and the replies. This is automated translation; please avoid personal data. Shall we continue?"),"assistant",{choices:[tr("Sí, continuar","Yes, continue"),tr("No, gracias","No, thanks")]});
}
async function confirmLanguage(answer){
 const target=pendingLanguage;pendingLanguage=null;
 if(!/^(si|yes|si continuar|yes continue|acepto|continuar)$/i.test(answer.normalize("NFD").replace(/[\u0300-\u036f,!.]/g,"").trim())){renderMessage(tr("De acuerdo. Podemos mantener el idioma actual.","Of course. We can keep the current language."),"assistant");return}
 try{
  const texts=["¡Hola! Conversemos sobre tu territorio. ¿Cómo llegaste hoy a Panamá?","Escribe tu pregunta…","Enviar","Cómo se calculó y fuentes (original en español)","Abrir calculadora gráfica (en español)"];
  const r=await translator.translate(texts,"es",target.code,{terms:terms()});
  lang="es";activeRemote=target;remoteUI={ask:r[1],send:r[2],details:r[3],graphic:r[4]};journeyCursor={step:"arrival"};langUI();renderMessage(r[0],"assistant");
 }catch{renderMessage("No pude iniciar la traducción. Podemos seguir en español o inglés.","assistant")}
}
async function reload(){
 if(loading)return loading;
 loading=loadSources().then(s=>{state=s;return true}).catch(()=>false).finally(()=>{loading=null});return loading;
}
for(const k of ["es","en"])$(k).addEventListener("click",()=>{if(!processing)nativeLanguage(k)});
$("composer").addEventListener("submit",async e=>{
 e.preventDefault();if(processing)return;const raw=$("question").value.trim();if(!raw)return;const selected=choiceInput;choiceInput=null;$("question").value="";$("history").querySelector(".welcome")?.remove();renderMessage(raw,"user");
 processing=true;$("send").disabled=true;
 try{
 const cmd=languageIntent(stripGreeting(selected?.canonical??raw));
 if(cmd){await requestLanguage(cmd);return}
 if(pendingLanguage){await confirmLanguage(selected?.canonical??raw);return}
 let q=selected?.canonical??raw;
 if(activeRemote&&!selected){
  try{[q]=await translator.translate([q],activeRemote.code,"es",{terms:terms(),cache:false})}
  catch{renderMessage("No pude traducir tu mensaje. Inténtalo de nuevo o cambia a ES/EN.","assistant");return}
 }
 let clean=stripGreeting(q);const opening=conversationReply(q,lang,profile);if(opening){if(!clean.trim())journeyCursor={step:"arrival"};await message(opening.text,"assistant",opening);return}
 const pref=profileIntent(clean);if(pref){profile=pref.id;carbonCursor=null;journeyCursor=null;await message(profileAcknowledgment(profile,lang),"assistant");if(!pref.remainder||!/\?|cu[aá]nt|qu[eé] |c[oó]mo |d[oó]nde |how |what |which |where |quiero saber/i.test(pref.remainder))return;clean=pref.remainder}
 if(refreshIntent(clean)){const ok=await reload();await message(ok?tr("Información actualizada.","Information refreshed."):tr("No pude actualizar en este momento. "+(state?"Conservo la información anterior.":""),"I couldn't refresh right now. "+(state?"The previous information is retained.":"")),"assistant");return}
 if(graphicIntent(clean)){carbonCursor=null;journeyCursor=null;showCarbon();return}
 if(!carbonCursor||carbonCursor.step==="done"){const journey=journeyConversation(journeyCursor,clean,lang);if(journey){carbonCursor=null;journeyCursor=journey.cursor;if(journey.nextCarbon){const c=quickCarbonConversation(carbonData,{step:"done"},tr("Agregar otro consumo","Add another activity"),lang);carbonCursor=c.cursor;await message(journey.reply.text,"assistant",{...journey.reply,choices:c.reply.choices,openCalculator:true})}else await message(journey.reply.text,"assistant",journey.reply);return}journeyCursor=null}
 if(carbonCursor&&(/cooperativ|san carlos|\bsv[- ]?\d/i.test(clean)))carbonCursor=null;
 const carbon=quickCarbonConversation(carbonData,carbonCursor,clean,lang);
 if(carbon){carbonData=carbon.data;carbonCursor=carbon.cursor;if(!$("carbon-panel").hidden)renderCarbon();await message(carbon.reply.text,"assistant",{...carbon.reply,openCalculator:carbon.cursor?.step==="menu"});return}
 carbonCursor=null;
 if(!state)await reload();const actual=continueQuestion(clean,pendingTerritory,state?.master);const r=respond(actual,state,ctx,lang,profile);pendingTerritory=r.pendingQuery??null;if(r.contextId)ctx=r.contextId;await message(r.text,"assistant",r);
 }catch{renderMessage(tr("No pude procesar la consulta. Inténtalo de nuevo.","I couldn't process the question. Please try again."),"assistant")}
 finally{processing=false;$("send").disabled=false}
});
$("question").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();$("composer").requestSubmit()}});
langUI();reload();
// Keep composer above Android/iOS virtual keyboard rather than below the visual viewport.
let viewportWidth=window.innerWidth,fullViewportHeight=0;
function fitViewport(){const vv=window.visualViewport;const w=window.innerWidth;const h=Math.round(vv?.height??window.innerHeight);if(Math.abs(w-viewportWidth)>30){viewportWidth=w;fullViewportHeight=0}fullViewportHeight=Math.max(fullViewportHeight,h);document.documentElement.style.setProperty("--chat-height",h+"px");document.documentElement.classList.toggle("keyboard-open",fullViewportHeight-h>130);const history=$("history");if(history)history.scrollTop=history.scrollHeight;}
fitViewport();window.visualViewport?.addEventListener("resize",fitViewport);window.addEventListener("resize",fitViewport);
function tr(es,en){return lang==="en"?en:es}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function showCarbon(){journeyCursor=null;$("carbon-panel").hidden=false;renderCarbon();$("carbon-panel").scrollTop=0}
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
  const actions=el("div","carbon-actions");const reset=el("button","",tr("Reiniciar","Reset"));reset.type="button";reset.addEventListener("click",()=>{carbonData=emptyCarbon();carbonCursor=null;renderCarbon()});const send=el("button","carbon-primary",tr("Enviar resultado al chat","Send result to chat"));send.type="button";send.addEventListener("click",async()=>{if(processing)return;processing=true;$("send").disabled=true;try{$("history").querySelector(".welcome")?.remove();const r=conversationalCarbonSummary(carbonData,lang);carbonCursor={step:"done"};hideCarbon();await message(r.text,"assistant",{...r,choices:[tr("Agregar otro consumo","Add another activity"),tr("Terminar","Finish")]})}finally{processing=false;$("send").disabled=false}});actions.append(reset,send);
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
