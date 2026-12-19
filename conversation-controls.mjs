import {normal} from "./chat-engine.mjs?v=5";
import {stripGreeting} from "./knowledge-engine.mjs?v=5";
const tr=(l,a,b)=>l==="en"?b:a;
const profileNames=[
 ["child",/^(?:(?:un|una|a|an) )?(?:nino|nina|estudiante|escolar|child|student)(?:\b|$)/],
 ["farmer",/^(?:(?:un|una|a|an) )?(?:agricultor|agricultora|campesino|campesina|productor|productora|caficultor|caficultora|farmer|producer|coffee grower)(?:\b|$)/],
 ["cooperative",/^(?:(?:un|una|a|an) )?(?:gestor(?:a)? de cooperativa|gestion cooperativa|gerente(?: de cooperativa)?|dirigente cooperativ[oa]|cooperative manager)(?:\b|$)/],
 ["technical",/^(?:(?:un|una|a|an) )?(?:tecnico|tecnica|investigador|investigadora|agronomo|agronoma|technician|researcher|agronomist)(?:\b|$)/],
 ["institution",/^(?:(?:un|una|a|an) )?(?:institucion|financiador|financiadora|inversionista|institution|funder|investor)(?:\b|$)/],
 ["general",/^(?:publico general|general public|general)(?:\b|$)/]
];
export function profileIntent(query){
 const clean=normal(stripGreeting(query)).replace(/^[¡!¿?\s]+|[¡!¿?\s]+$/g,"");
 const explicit=clean.match(/^(?:soy|mi perfil es|perfil|cambia(?:r)? (?:el )?perfil a|responde como|explicame como|i am|i'm|my profile is|answer as|explain as)\s+(.+)$/);
 const candidate=explicit?.[1]??clean;
 for(const [id,re] of profileNames){const m=candidate.match(re);if(!m)continue;const tail=candidate.slice(m[0].length).trim();if(!explicit&&tail)return null;return {id,remainder:tail.replace(/^(?:[,;:]|y quiero saber|y quiero|y|and i want to know|and)\s*/,"").trim()}}
 return null;
}
export function profileAcknowledgment(id,lang){return ({
 child:tr(lang,"Entendido. Te explicaré con palabras sencillas y ejemplos.","Got it. I'll explain in simple words with examples."),
 farmer:tr(lang,"Entendido. Enfocaré las respuestas en el trabajo de campo y la producción.","Got it. I'll focus on fieldwork and production."),
 cooperative:tr(lang,"Entendido. Enfocaré las respuestas en la gestión de la cooperativa.","Got it. I'll focus on cooperative management."),
 technical:tr(lang,"Entendido. Incluiré métodos, datos y alcances técnicos cuando sean relevantes.","Got it. I'll include methods, data and technical scope when relevant."),
 institution:tr(lang,"Entendido. Enfocaré las respuestas en resultados, evidencia, cobertura e impacto.","Got it. I'll focus on outcomes, evidence, coverage and impact."),
 general:tr(lang,"Entendido. Te responderé en lenguaje general.","Got it. I'll use general language.")
 })[id]}
export function refreshIntent(query){return /^(?:actualiza(?:r)?(?: la)?(?: informacion| datos| fuentes)?|refresca(?:r)?(?: los)? datos|refresh(?: the)?(?: data| sources| information)?|update(?: the)?(?: data| sources| information)?)\b[.!?]*$/.test(normal(stripGreeting(query)).trim())}
export function graphicIntent(query){return /^(?:abr[ei]r? (?:la )?calculadora(?: grafica)?(?: (?:de )?co2)?|(?:ver|mostrar|quiero ver|quiero abrir) (?:la )?calculadora(?: grafica)?(?: (?:de )?co2)?|calculadora grafica(?: (?:de )?co2)?|open (?:the )?(?:graphic(?:al)? )?(?:co2 )?calculator|show (?:the )?(?:graphic(?:al)? )?(?:co2 )?calculator)[.!?]*$/.test(normal(stripGreeting(query)).trim())}
export function publicText(value,rows=[],lang="es"){
 let out=String(value??"");
 // Names are the public identifiers. Internal SV keys remain only in execution context and source URLs.
 for(const r of rows){
  const name=String(r.name??"").trim();if(!name||!r.id)continue;
  const key=String(r.id).replace(/[- ]/g,"[- ]?");
  // remove the redundant code following a human name and before the same canonical name
  const esc=name.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,"\\$&");
  out=out.replace(new RegExp(esc+"\\s*\\(\\s*"+key+"\\s*\\)","gi"),()=>name);
  out=out.replace(new RegExp("\\b"+key+"\\s*[-·:–—]\\s*"+esc,"gi"),()=>name);
  out=out.replace(new RegExp("\\b"+key+"\\b","gi"),()=>name);
 }
 return out.replace(/\(\s*SV[- ]?\d{1,2}\s*\)/gi,"").replace(/\bSV[- ]?\d{1,2}\b/gi,tr(lang,"esta cooperativa","this cooperative")).replace(/nombre o ID de la cooperativa/gi,"nombre de la cooperativa").replace(/name or ID of the cooperative/gi,"name of the cooperative");
}
export function publicReply(result,rows=[],lang="es"){
 return {...result,text:publicText(result.text,rows,lang),...(result.sources?{sources:result.sources.map(s=>({...s,label:publicText(s.label,rows,lang)}))}:{}),...(result.choices?{choices:result.choices.map(q=>publicText(q,rows,lang))}:{}),...(result.details?{details:publicText(result.details,rows,lang)}:{}),...(result.chart?{chart:result.chart.map(p=>({...p,label:publicText(p.label,rows,lang)}))}:{})};
}

export function languageIntent(query){
 const q=normal(query).trim().replace(/[¡!¿?.,]/g,"").trim();
 const m=q.match(/^(?:(?:habla|hablar|puedes hablar|sabes hablar|responde|responder|conversa|conversar|quiero hablar|quiero conversar|prefiero|idioma|cambiar idioma)\s+(?:en\s+|a\s+)?|(?:speak|can you speak|answer|talk|respond|switch|change language)\s+(?:in\s+|to\s+)?|(?:in|en)\s+)?(espanol|castellano|spanish|ingles|english|quechua|kichwa|runasimi|runa simi|aymara|aimara|guarani|portugues|portuguese|frances|french|creole|creol|criollo|haitiano|kreyol|criollo haitiano|ngabe|ngabere|guna|dulegaya|nahuat|nahuatl)$/);
 if(!m)return null;
 return {language:/^(espanol|castellano|spanish)$/.test(m[1])?"es":/^(ingles|english)$/.test(m[1])?"en":null,name:m[1]};
}
