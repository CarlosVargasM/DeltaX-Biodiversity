import {test} from "node:test";
import assert from "node:assert/strict";
import {journeyConversation as chat,airportDistance} from "../journey-engine.mjs";
import {languageIntent} from "../conversation-controls.mjs";
import {conversationalCarbonSummary,emptyCarbon,calculateCarbon} from "../carbon-engine.mjs";
test("visitor journey begins simply and does not assume origin",()=>{
 let a=chat(null,"Calcula mi huella de carbono personal");assert.equal(a.cursor.step,"arrival");assert.match(a.reply.text,/Cómo llegaste/);
 a=chat(a.cursor,"Desde muy lejos");assert.equal(a.cursor.step,"origin");assert.match(a.reply.text,/ciudad/);
 a=chat(a.cursor,"Santiago");assert.match(a.reply.text,/Chile o de otro/);
 a=chat(a.cursor,"Santiago de Chile");assert.equal(a.cursor.step,"confirm-flight");assert.match(a.reply.text,/en avión/);a=chat(a.cursor,"Sí");assert.equal(a.cursor.step,"flight-result");assert.match(a.reply.text,/kg de CO₂e por persona/);assert.match(a.reply.text,/regreso/);
 assert.ok(a.cursor.flight.km>4700&&a.cursor.flight.km<5000);assert.match(a.reply.details,/sin escalas/);
 const b=chat(a.cursor,"Incluir regreso");assert.equal(b.cursor.step,"flight-done");assert.match(b.reply.text,/ida y vuelta/);assert.match(b.reply.text,/actividades diarias/);
});
test("flight unknown city requests input instead of inventing a distance, decimal km",()=>{
 let a=chat(null,"En avión");a=chat(a.cursor,"Ciudad no catalogada");assert.equal(a.cursor.step,"distance-kind");
 a=chat(a.cursor,"Internacional");assert.equal(a.cursor.step,"km");a=chat(a.cursor,"3500,5 km");assert.equal(a.cursor.flight.km,3500.5);assert.match(a.reply.text,/regreso/);
});
test("local visitor can skip travel and explore other topics, no coercion",()=>{
 let a=chat({step:"arrival"},"Vivo aquí");assert.equal(a.nextCarbon,true);assert.equal(chat({step:"arrival"},"¿Cuántas hectáreas tiene San Carlos?"),null);
 assert.equal(chat({step:"flight-result"},"¿Qué cooperativas hay?"),null);
});
test("simple local travel and fuel estimate not annual or per-person",()=>{
 let a=chat(null,"Por carretera");a=chat(a.cursor,"Auto");a=chat(a.cursor,"Gasolina");a=chat(a.cursor,"2 galones");assert.match(a.reply.text,/vehículo completo/);assert.doesNotMatch(a.reply.text,/año/);
 assert.match(chat(null,"Caminando").reply.text,/no tuvo emisiones directas/);
});
test("short carbon answer preserves details, calculated number and invitation",()=>{
 let d={...emptyCarbon(),people:1,lpg:10};let a=conversationalCarbonSummary(d);assert.match(a.text,/gas de cocina/);assert.match(a.text,/otra actividad/);assert.doesNotMatch(a.text,/certificación|Sin cuantificar/);assert.match(a.details,/Sin cuantificar/);assert.ok(a.sources.length);
 assert.match(a.details,/certificación/);assert.equal(calculateCarbon(d).covered,1);
});
test("conversational language changes only to implemented languages",()=>{
 assert.equal(languageIntent("Habla en inglés").language,"en");assert.equal(languageIntent("Speak Spanish").language,"es");assert.equal(languageIntent("Quechua").language,null);assert.equal(languageIntent("¿Qué es una cooperativa?"),null);
});
test("flight distance zero between identical points",()=>assert.equal(airportDistance({lat:1,lon:1},{lat:1,lon:1}),0));
