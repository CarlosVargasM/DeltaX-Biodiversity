import {test} from "node:test";
import assert from "node:assert/strict";
import {FACTORS,FIELDS,emptyCarbon,parseActivity,calculateCarbon,carbonSummary,carbonIntent,carbonConversation} from "../carbon-engine.mjs";
const eps=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, a+" != "+b);
test("official SIN 2025 inventory factor, annualized and shared",()=>{
 const r=calculateCarbon({...emptyCarbon(),people:2,electricity:300});
 eps(r.kg,230.22);assert.equal(r.covered,1);assert.equal(r.missing.length,5);
});
test("US gallon conversion and IPCC GWP factors",()=>{
 eps(FACTORS.gasoline,(2.302+9.775e-6*28+7.503e-6*265)*3.785411784);
 eps(FACTORS.diesel,(2.803+9.775e-6*28+9.775e-6*265)*3.785411784);
 eps(FACTORS.lpg,2.928+0.00005*28+0.000005*265);
});
test("zero is not missing; household consumption requires occupants",()=>{
 const r=calculateCarbon({...emptyCarbon(),electricity:100,lpg:0});
 assert.equal(r.kg,0);assert.equal(r.covered,1);assert.equal(r.rows[0].kg,null);
 assert.equal(calculateCarbon(emptyCarbon()).kg,null);
});
test("flight annual distances not annualized again",()=>eps(calculateCarbon({...emptyCarbon(),domestic:1000,international:1000}).kg,203));
test("six sources, shares sum to 100 and totals match",()=>{
 const r=calculateCarbon({people:2,electricity:300,lpg:10,gasoline:10,diesel:5,domestic:1000,international:5000});
 assert.equal(r.covered,6);eps(r.rows.reduce((s,x)=>s+x.share,0),100);eps(r.kg,r.rows.reduce((s,x)=>s+x.kg,0));assert.equal(r.tonnes,r.kg/1000)
});
test("decimal numbers, missing values and invalid data",()=>{
 assert.equal(parseActivity("1,5",FIELDS[1]),1.5);assert.equal(parseActivity("0",FIELDS[1]),0);
 assert.throws(()=>parseActivity("-1",FIELDS[1]));assert.throws(()=>parseActivity("0",FIELDS[0]));assert.throws(()=>parseActivity("2.5",FIELDS[0]));assert.throws(()=>parseActivity("hello",FIELDS[1]));
});
test("chat trigger is distinct from territorial carbon questions",()=>{
 assert.ok(carbonIntent("Calcula mi huella de carbono personal"));assert.ok(carbonIntent("Carbon footprint"));assert.ok(!carbonIntent("Carbono de SV-05"));
});
test("conversation guides answers, skips unknown, returns same result as panel",()=>{
 let d=emptyCarbon(),c=null;for(const q of ["Calculadora","2","300","omitir","10","0","1000","5000"]){const result=carbonConversation(d,c,q);assert.ok(result);d=result.data;c=result.cursor;if(q==="5000"){assert.deepEqual(result.reply,carbonSummary(d));assert.match(result.reply.text,/Sin cuantificar: Gas LPG/);}}
 assert.equal(c,null);assert.equal(d.lpg,null);
});
test("conversation can exit or reset",()=>{const d={...emptyCarbon(),people:3};assert.equal(carbonConversation(d,1,"exit","en").cursor,null);assert.equal(carbonConversation(d,1,"reset","en").data.people,null);assert.equal(carbonConversation(d,1,"-1","es").cursor,1)});
