import {test} from "node:test";import assert from "node:assert/strict";import {respond,suggestions,PROFILES,continueQuestion} from "../knowledge-engine.mjs";import {validateMaster} from "../chat-engine.mjs";
const rows=Array.from({length:25},(_,i)=>({id:"SV-"+String(i+1).padStart(2,"0"),country:"SV",name:i===4?"San Carlos Dos":"Cooperativa "+(i+1),reported_area_ha:i===4?490:10,area_status:"reported_not_delimited",activity:i<5?"Café":"Cacao",memberCount:i===4?124:null}));
const state={master:validateMaster(rows),areaBasis:{"SV-01":{kind:"limited_historical_reference",scope:"Referencia histórica"}},logistic:{territory:"SV-05",simulated_height_range_m:[1.63,2.57],simulated_size_equivalent_age_range_years:[1.59,4.14]},agronomy:{territory:"SV-05",weather:{period:["2025-01-01","2026-04-30"],scenarios:[{cell:"14,-88",variables:{T2M:{mean:23.16,unit:"C",valid_days:485,source:"MRV archive"},PRECTOTCORR:{mean:2.98,unit:"mm/day",valid_days:485,source:"MRV archive"}}}]},soil:{phh2o:[{depth_cm:"0-5",value:5.5,unit:"pH"}]}},wdi:{retrievedAt:"2026-12-16",values:{"NV.AGR.TOTL.KD.ZG":{SLV:{"2024":.2,"2025":1.96}}}}};
test("six profiles have distinct practical suggestions ES EN",()=>{assert.equal(PROFILES.length,6);assert.notDeepEqual(suggestions("child","es"),suggestions("farmer","es"));assert.match(suggestions("technical","en")[0],/SCL4/)});
test("different answers preserve evidence and same number",()=>{let a=respond("¿Cuántas hectáreas tiene San Carlos Dos?",state,null,"es","child");let b=respond("¿Cuántas hectáreas tiene San Carlos Dos?",state,null,"es","farmer");assert.match(a.text,/490/);assert.match(a.text,/100 por 100/);assert.match(b.text,/490/);assert.match(b.text,/realmente sembradas/);assert.notEqual(a.text,b.text)});
test("child questions without cooperative",()=>{assert.match(respond("¿Qué es una cooperativa?",state,null,"es","child").text,/grupo de personas/);assert.match(respond("¿Qué es CO₂?",state,null,"es","child").text,/gas/)});
test("recorded member subtotal and scope",()=>{assert.match(respond("¿Cuántos socios tienen las 25 cooperativas?",state).text,/124/);assert.match(respond("¿Cuántos socios tienen las 25 cooperativas?",state).text,/1\/25/)});
test("crop registry not estimate",()=>{assert.match(respond("¿Cuáles cooperativas producen café?",state).text,/5 cooperativas/);assert.match(respond("¿Qué produce SV-05?",state).text,/Café/)});
test("logistic scenario not observed age",()=>{assert.match(respond("Modelo logístico Costa Rica en SV-05",state).text,/1[.,]63/);assert.match(respond("Modelo logístico Costa Rica en SV-05",state).text,/No es edad cronológica/)});
test("weather archive reports units and scope",()=>{let a=respond("¿Cuánta lluvia hubo en SV-05?",state,null,"es","technical");assert.match(a.text,/2[.,]98 mm\/day/);assert.match(a.text,/MRV archive/);assert.match(a.text,/no mediciones de la finca/);assert.match(respond("Lluvia SV-01",state).text,/No hay datos climáticos/)});
test("soil reference not lab measurement",()=>{assert.match(respond("pH del suelo SV-05",state).text,/5[.,]5/);assert.match(respond("pH del suelo SV-05",state).text,/no un análisis de laboratorio/)});
test("WDI is national context, latest year not current year",()=>{let a=respond("Contexto económico agrícola de El Salvador",state);assert.match(a.text,/2025/);assert.match(a.text,/1[.,]96/);assert.match(a.text,/no ingresos de cooperativas/)});
test("provisional evidence basis",()=>assert.match(respond("área SV-01",state,null,"es","technical").text,/Referencia histórica/));
test("all-cooperative list stays aggregate with context",()=>{assert.match(respond("Lista de las 25 cooperativas",state,"SV-05","es","child").text,/Cooperativa 25/)});

test("hello, greetings, thanks, help require no cooperative or loaded sources",()=>{for(const q of ["Hola","¡Hola!","Buenos días","Buenas tardes","Saludos"]){const a=respond(q,null);assert.match(a.text,/Hola/);assert.doesNotMatch(a.text,/ID|cooperativa/)}assert.match(respond("Hello",null,null,"en").text,/Hello/);assert.match(respond("Gracias",null).text,/Con gusto/);assert.match(respond("¿Quién eres?",null).text,/DeltaX Chat/);assert.match(respond("¿Qué puedes hacer?",null).text,/Puedo ayudarte/)});
test("a greeting plus a real question keeps query and returns source",()=>{const a=respond("Hola, ¿cuántas hectáreas tiene San Carlos Dos?",state);assert.match(a.text,/490 ha/);assert.equal(a.contextId,"SV-05");assert.ok(a.sources.length)});
test("only ask for cooperative when a concrete local metric is missing context",()=>{assert.match(respond("¿Cuántas hectáreas tiene?",state).text,/Sobre qué cooperativa/);assert.doesNotMatch(respond("Necesito conversar",state).text,/ID|San Carlos Dos/);assert.match(respond("¿Qué es la huella de carbono?",null).text,/gases de efecto invernadero/)});

test("aggregate questions still work without selected cooperative",()=>{assert.match(respond("¿Cuántas cooperativas hay?",state).text,/25 cooperativas/);assert.match(respond("Quiero conocer las cooperativas",state).text,/Cooperativa 25/);assert.match(respond("Superficie de todas las cooperativas",state).text,/25 cooperativas/)});

test("clarification resumes the actual question rather than unrelated profile card",()=>{const a=respond("¿Cuántas hectáreas tiene?",state);const q=continueQuestion("San Carlos Dos",a.pendingQuery,state.master);assert.match(respond(q,state).text,/490 ha/);assert.equal(continueQuestion("¿Qué es una hectárea?",a.pendingQuery,state.master),"¿Qué es una hectárea?")});

import {readFileSync} from "node:fs";
import {profileIntent,refreshIntent,graphicIntent,publicText,publicReply} from "../conversation-controls.mjs";
test("V4 fixed header and composer only",()=>{
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 assert.doesNotMatch(html,/id="(?:profile|territory|refresh|carbon-toggle|suggestions)"/);
 assert.deepEqual([...html.match(/<header>.*?<\/header>/s)[0].matchAll(/<button id="([^"]+)"/g)].map(x=>x[1]),["es","en"]);
 assert.match(html,/id="question"/);assert.match(html,/id="send"/);
});
test("profile changes in conversation, not through controls",()=>{
 assert.equal(profileIntent("Soy agricultor").id,"farmer");
 assert.equal(profileIntent("Soy una niña").id,"child");
 assert.equal(profileIntent("I am a researcher").id,"technical");
 assert.match(profileIntent("Soy agricultor y quiero saber ¿Cuántas hectáreas tiene San Carlos?").remainder,/cuantas hectareas/);
 assert.equal(profileIntent("¿Qué hace un agricultor?"),null);
});
test("refresh and graphical calculator explicit chat requests",()=>{
 assert.ok(refreshIntent("Actualiza la información"));
 assert.ok(graphicIntent("Abre la calculadora gráfica"));
 assert.ok(graphicIntent("Open the graphical calculator"));
 assert.equal(graphicIntent("¿Qué es CO2?"),false);
});
test("public cooperative name not internal ID, including aliases and contextual response",()=>{
 const a=publicReply(respond("¿Quién es SV05?",state),state.master);
 assert.match(a.text,/San Carlos Dos/);assert.doesNotMatch(a.text,/\bSV[- ]?\d/i);assert.equal(a.contextId,"SV-05");
 const b=publicReply(respond("¿Cuántas hectáreas tiene San Carlos?",state),state.master);
 assert.match(b.text,/490/);assert.match(b.text,/San Carlos Dos/);
 assert.equal(publicText("San Carlos Dos (SV-05)\nSV-05 · San Carlos Dos\nSV05",state.master),"San Carlos Dos\nSan Carlos Dos\nSan Carlos Dos");
 const c=respond("¿Qué cooperativas hay?",state);assert.match(c.text,/Cooperativa 25/);assert.doesNotMatch(c.text,/\bSV[- ]?\d/i);
 for(const p of PROFILES)for(const l of ["es","en"])assert.doesNotMatch(suggestions(p.id,l).join(" "),/\bSV[- ]?\d/i);
 assert.equal(publicReply({text:"SV-05",sources:[{label:"SV-05",url:"https://example.com/SV-05"}],chart:[{label:"SV-05",value:5}]},state.master).sources[0].label,"San Carlos Dos");
});
