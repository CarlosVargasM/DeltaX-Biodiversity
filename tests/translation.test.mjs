import {test} from "node:test";
import assert from "node:assert/strict";
import {TranslationClient,remoteLanguage,protectedText,translateReply} from "../translation-client.mjs";
import {languageIntent} from "../conversation-controls.mjs";
const base="https://carlosvargasm.github.io/DeltaX-Chat/?v=6",endpoint="https://example.org/api/translation";
function fake(fetcher=async(url,options)=>{const r=JSON.parse(options.body);return {ok:true,json:async()=>({translations:r.texts.map(s=>"T: "+s)})}}){return new TranslationClient({baseURL:base,config:{endpoint},fetcher})}
test("all six additional language codes, no extra button, no false coverage",()=>{
 assert.equal(remoteLanguage("quechua").code,"qu");assert.equal(remoteLanguage("aymara").code,"ay");assert.equal(remoteLanguage("guarani").code,"gn");assert.equal(remoteLanguage("portugues").code,"pt");assert.equal(remoteLanguage("frances").code,"fr");assert.equal(remoteLanguage("kreyol").code,"ht");assert.equal(remoteLanguage("ngabe"),null);assert.equal(languageIntent("Habla en Runasimi").name,"runasimi");assert.equal(languageIntent("English").language,"en");
});
test("protected facts survive translation; no substring match for Lima in clima",()=>{
 const text="El clima de San Carlos Dos: 490 ha y 124 socios. CO₂e: 10.5 kg.";
 const p=protectedText(text,["San Carlos Dos"]);
 assert.match(p.masked,/clima/);assert.doesNotMatch(p.masked,/490|124|San Carlos Dos|CO₂e/);
 assert.equal(p.restore(p.masked),text);
 assert.throws(()=>p.restore("no markers"));
 assert.throws(()=>p.restore(p.masked+" 17"));
});
test("ES/EN native, direct number inputs and same language do not call server",async()=>{
 let n=0;const client=fake(async()=>{n++;throw Error("not called")});
 assert.deepEqual(await client.translate(["490","2,5 kg"],"qu","es"),["490","2,5 kg"]);
 assert.deepEqual(await client.translate(["Hola"],"es","es"),["Hola"]);
 assert.equal(n,0);
});
test("translate reply preserves canonical context, actions, source and technical data",async()=>{
 const client=fake(),r=await translateReply(client,{text:"San Carlos Dos tiene 490 ha.",choices:["Otro consumo"],contextId:"SV-05",sources:[{label:"MRV",url:"https://example.org"}],details:"Original 490 ha",chart:[{label:"Gas",value:10}]},"qu",["San Carlos Dos"]);
 assert.match(r.text,/San Carlos Dos tiene 490 ha/);assert.deepEqual(r.choices,["Otro consumo"]);assert.deepEqual(r.choiceLabels,["T: Otro consumo"]);assert.equal(r.contextId,"SV-05");assert.equal(r.details,"Original 490 ha");assert.equal(r.chart[0].value,10);assert.equal(r.sources[0].url,"https://example.org");
});
test("static site with no endpoint honestly fails without contacting Google",async()=>{
 let n=0;const c=new TranslationClient({baseURL:base,config:{endpoint:null},fetcher:async()=>{n++;throw Error("unexpected")}});
 assert.equal(await c.available(),false);assert.equal(n,0);
});
test("reject non-HTTPS endpoint and corrupted translation",async()=>{
 const c=new TranslationClient({baseURL:base,config:{endpoint:"http://example.org/api/translation"}});
 assert.equal(await c.available(),false);
 await assert.rejects(fake(async()=>({ok:true,json:async()=>({translations:["incorrect"]})})).translate(["490 hectáreas"],"es","qu"));
});
