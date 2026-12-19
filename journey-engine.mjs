import {FACTORS,CARBON_SOURCES,nfmt,carbonIntent,parseActivity} from "./carbon-engine.mjs?v=5";
import {normal} from "./chat-engine.mjs?v=5";
const tr=(l,a,b)=>l==="en"?b:a;
const airports=[
 {city:"Santiago de Chile",aliases:["santiago de chile","santiago chile","scl"],lat:-33.390252,lon:-70.794697,code:"SCEL"},
 {city:"Lima",aliases:["lima","lim"],lat:-12.021900,lon:-77.114305,code:"SPIM"},
 {city:"San Salvador",aliases:["san salvador","sal"],lat:13.444470,lon:-89.055784,code:"MSLP"},
 {city:"Santo Domingo",aliases:["santo domingo","sdq"],lat:18.429701,lon:-69.668900,code:"MDSD"},
 {city:"Bogotá",aliases:["bogota","bog"],lat:4.701590,lon:-74.146900,code:"SKBO"},
 {city:"Miami",aliases:["miami","mia"],lat:25.796011,lon:-80.289751,code:"KMIA"},
 {city:"Madrid",aliases:["madrid","mad"],lat:40.493407,lon:-3.572249,code:"LEMD"},
 {city:"San José, Costa Rica",aliases:["san jose costa rica","san jose de costa rica","sjo"],lat:9.993860,lon:-84.208801,code:"MROC"},
 {city:"Ciudad de Guatemala",aliases:["ciudad de guatemala","guatemala city","gua"],lat:14.582896,lon:-90.527515,code:"MGGT"},
 {city:"David, Panamá",aliases:["david panama","david chiriqui","dav"],lat:8.388983,lon:-82.436425,code:"MPDA",domestic:true}
];
const destination={lat:9.071360,lon:-79.383499};
const rad=d=>d*Math.PI/180;
export function airportDistance(a,b=destination){const dlat=rad(b.lat-a.lat),dlon=rad(b.lon-a.lon),h=Math.sin(dlat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dlon/2)**2;return 6371.0088*2*Math.asin(Math.sqrt(Math.min(1,h)))}
const norm=q=>normal(q).replace(/[¡!¿?;:]/g," ").replace(/(?<!\d)[,.]|[,.](?!\d)/g," ").replace(/\s+/g," ").trim();
const airport=q=>airports.find(a=>a.aliases.some(n=>new RegExp("(?:^|\\s)"+n+"(?:$|\\s)").test(q)));
const arrival=l=>({text:tr(l,"Empecemos por tu viaje. ¿Cómo llegaste hoy a Panamá?","Let's start with your journey. How did you get to Panama today?"),choices:[tr(l,"En avión","By plane"),tr(l,"Por carretera","By road"),tr(l,"Vivo aquí","I live here"),tr(l,"Otro consumo","Another activity")]});
const origin=l=>({text:tr(l,"¡Bienvenido a Panamá! ¿Desde qué ciudad viajaste?","Welcome to Panama! Which city did you travel from?"),choices:[tr(l,"No recuerdo la distancia","I don't remember the distance"),tr(l,"Otro consumo","Another activity")]});
const other=l=>({text:tr(l,"¡Qué bueno tenerte aquí! Podemos explorar también las cosas que hacemos cada día. ¿Qué te gustaría calcular?","Great to have you here! We can also explore everyday activities. What would you like to calculate?"),nextCarbon:true});
const response=(cursor,reply,extra={})=>({cursor,reply,...extra});
function flightSummary(f,l,returnIncluded=false){
 const multiplier=returnIncluded?2:1,d=f.km*multiplier,k=d*FACTORS[f.domestic?"domestic":"international"],route=f.city?f.city+" → Panamá":tr(l,"Tu vuelo","Your flight"),label=returnIncluded?tr(l,"ida y vuelta","return trip"):tr(l,"solo ida","one way");
 return {
 text:tr(l,"¡Qué viaje! En "+label+", "+route+" representa aproximadamente "+nfmt(k,l,0)+" kg de CO₂e por persona. "+(returnIncluded?"¿Quieres descubrir cuánto aportan tus actividades diarias?":"¿Quieres calcular también el regreso?"),"Quite a journey! For your "+label+", "+route+" represents about "+nfmt(k,l,0)+" kg CO₂e per person. "+(returnIncluded?"Would you like to explore your everyday activities?":"Would you like to include the return trip?")),
 details:tr(l,"Distancia "+(f.city?"en línea aérea entre aeropuertos (sin escalas)":"aproximada declarada por ti")+": "+nfmt(d,l,0)+" km. Factor de referencia DESNZ 2025: "+FACTORS[f.domestic?"domestic":"international"]+" kg CO₂e/pasajero-km. Sin ajuste de distancia ni efectos no-CO₂ en altura. Es una estimación del viaje, no de toda la huella anual.","Distance "+(f.city?"in a straight line between airports (no connections)":"as estimated by you")+": "+nfmt(d,l,0)+" km. DESNZ 2025 reference factor: "+FACTORS[f.domestic?"domestic":"international"]+" kg CO₂e/passenger-km. No distance uplift or non-CO₂ altitude effects. Trip estimate only, not your total annual footprint."),
 sources:[CARBON_SOURCES[2],...(f.code?[{label:"OurAirports · "+f.city,url:"https://ourairports.com/airports/"+f.code+"/"},{label:"OurAirports · Tocumen",url:"https://ourairports.com/airports/MPTO/"}]:[])],
 choices:returnIncluded?[tr(l,"Otro consumo","Another activity"),tr(l,"Terminar","Finish")]:[tr(l,"Incluir regreso","Include return"),tr(l,"Otro consumo","Another activity")]
 };
}
export function journeyConversation(cursor,query,l="es"){
 const q=norm(query),step=cursor?.step;
 if(/^(terminar|salir|cancelar|finish|exit|cancel)$/.test(q)&&cursor)return response(null,{text:tr(l,"¡Gracias por conversar conmigo! Cuando quieras, podemos seguir descubriendo tu territorio.","Thanks for chatting! We can keep exploring your territory whenever you like.")});
 if(/^(otro consumo|otra actividad|another activity|agregar otro consumo|add another activity)$/.test(q)&&cursor)return response(null,other(l),{nextCarbon:true});
 // Return control to the normal chat for unrelated questions.
 if(/cooperativ|san carlos|\bsv[- ]?\d|cafetales|soil|suelo|socios|hectarea/.test(q))return null;
 if(step==="confirm-flight"){
  if(/^(si|yes|en avion|by plane|avion|correcto)$/.test(q)){const a=cursor.airport,flight={km:airportDistance(a),city:a.city,code:a.code,domestic:!!a.domestic};return response({step:"flight-result",flight},flightSummary(flight,l))}
  if(/^(no|por carretera|by road)$/.test(q))return response({step:"road"},{text:tr(l,"Entendido. ¿Viniste en auto, taxi o autobús?","Got it. Did you travel by car, taxi or bus?"),choices:[tr(l,"Auto","Car"),tr(l,"Autobús","Bus"),tr(l,"Otro consumo","Another activity")]});
  return null;
 }
 if(step==="flight-result"){
  if(/^(si|yes|incluir regreso|include return|ida y vuelta|round trip|regreso)$/.test(q))return response({step:"flight-done",flight:cursor.flight},flightSummary(cursor.flight,l,true));
  if(/^(no|solo ida|one way)$/.test(q))return response(null,other(l),{nextCarbon:true});
  return null;
 }
 if(step==="flight-done")return null;
 if(step==="distance-kind"){
  if(/internacional|international|otro pais|another country/.test(q)){return response({step:"km",domestic:false},{text:tr(l,"¿Cuántos kilómetros aproximadamente volaste hasta Panamá?","About how many kilometres did you fly to Panama?"),choices:[tr(l,"Otro consumo","Another activity")]})}
  if(/nacional|domestic|dentro de panama|within panama/.test(q)){return response({step:"km",domestic:true},{text:tr(l,"¿Cuántos kilómetros aproximadamente volaste?","About how many kilometres did you fly?"),choices:[tr(l,"Otro consumo","Another activity")]})}
  return null;
 }
 if(step==="km"){
  const m=q.match(/^(\d+(?:[.,]\d+)?)(?:\s*(?:km|kilometros|kilometers|kilometres))?$/);if(!m)return response(cursor,{text:tr(l,"Si sabes una distancia aproximada, escríbela en kilómetros. Si no, podemos probar otro consumo.","If you know an approximate distance, enter it in kilometres. Otherwise, let's try another activity."),choices:[tr(l,"Otro consumo","Another activity")]});
  const km=Number(m[1].replace(",","."));if(!Number.isFinite(km)||km<=0)return response(cursor,{text:tr(l,"¿Puedes darme una distancia mayor que cero?","Can you give me a distance greater than zero?")});
  const flight={km,domestic:cursor.domestic};return response({step:"flight-result",flight},flightSummary(flight,l));
 }
 if(step==="road"){
  if(/camin|bicicleta|a pie|walking|cycl|bike/.test(q))return response({step:"road-result"},{text:tr(l,"¡Excelente! Caminar o andar en bicicleta no genera emisiones directas de combustión durante ese trayecto. ¿Quieres probar otra actividad?","Great! Walking or cycling produces no direct combustion emissions on that trip. Would you like to explore another activity?"),choices:[tr(l,"Otro consumo","Another activity")]});
  if(/auto|carro|coche|taxi|car|bus|autobus|truck|camion/.test(q))return response({step:"road-fuel"},{text:tr(l,"¿Usó gasolina o diésel el vehículo? Si no lo sabes, podemos calcular otro consumo.","Did the vehicle use gasoline or diesel? If you don't know, we can estimate another activity."),choices:[tr(l,"Gasolina","Gasoline"),tr(l,"Diésel","Diesel"),tr(l,"Otro consumo","Another activity")]});
  return null;
 }
 if(step==="road-fuel"){
  const fuel=/diesel/.test(q)?"diesel":/gasolina|gasoline|petrol/.test(q)?"gasoline":null;if(!fuel)return null;
  return response({step:"road-amount",fuel},{text:tr(l,"¿Cuántos galones de ese combustible utilizó el vehículo en este trayecto? Una estimación está bien.","About how many US gallons of that fuel did the vehicle use on this trip? An estimate is fine."),choices:[tr(l,"Otro consumo","Another activity")]});
 }
 if(step==="road-amount"){
  let gallons;try{gallons=parseActivity(q.replace(/\s*(?:galones|gallons|gal)$/,""),{})}catch{return null}if(gallons===null)return null;
  return response({step:"road-result"},{text:tr(l,"Ese trayecto generó aproximadamente "+nfmt(gallons*FACTORS[cursor.fuel],l,1)+" kg de CO₂e de combustión del vehículo completo. ¿Quieres calcular otro consumo?","That journey generated about "+nfmt(gallons*FACTORS[cursor.fuel],l,1)+" kg CO₂e from the whole vehicle's fuel combustion. Would you like to estimate another activity?"),details:tr(l,"No es una emisión por persona. No incluye ciclo de vida ni otros trayectos.","Not per-person emissions. Excludes lifecycle emissions and other journeys."),sources:[CARBON_SOURCES[1]],choices:[tr(l,"Otro consumo","Another activity"),tr(l,"Terminar","Finish")]});
 }
 if(step==="road-result")return null;
 const a=airport(q);
 if(a&&(step==="origin"||step==="arrival"||/viaj|vengo|llegu|desde|from|flew/.test(q))){
  if(!cursor?.airConfirmed&&!/avion|plane|flew|flight|vol[eé]/.test(q))return response({step:"confirm-flight",airport:a},{text:tr(l,"¡Qué bien! ¿Llegaste en avión desde "+a.city+"?","Wonderful! Did you fly from "+a.city+"?"),choices:[tr(l,"Sí","Yes"),tr(l,"Por carretera","By road"),tr(l,"Otro consumo","Another activity")]});
  const flight={km:airportDistance(a),city:a.city,code:a.code,domestic:!!a.domestic};return response({step:"flight-result",flight},flightSummary(flight,l));
 }
 if(step==="origin"){
  if(/santiago$/.test(q))return response(cursor,{text:tr(l,"¿Santiago de Chile o de otro país?","Santiago, Chile, or another country?")});
  if(/muy lejos|very far|no recuerdo|no se|unknown|dont remember|don't remember/.test(q))return response(cursor,{text:tr(l,"No pasa nada. Si recuerdas la ciudad de salida, puedo intentar estimarlo. ¿De dónde venías?","No problem. If you remember the departure city, I can try to estimate it. Where did you come from?"),choices:[tr(l,"Otro consumo","Another activity")]});
  return response({step:"distance-kind"},{text:tr(l,"No tengo una distancia verificada desde esa ciudad. ¿Tu vuelo fue nacional o internacional?","I don't have a verified distance from that city. Was your flight domestic or international?"),choices:[tr(l,"Nacional","Domestic"),tr(l,"Internacional","International"),tr(l,"Otro consumo","Another activity")]});
 }
 if(/en avion|por avion|avion|by plane|by air|flew|vuelo a panama/.test(q)&&!(/km|kilometro|anual|este ano/.test(q)))return response({step:"origin",airConfirmed:true},origin(l));
 if(/muy lejos|desde lejos|very far|from far away/.test(q))return response({step:"origin"},origin(l));
 if(/^(vivo aqui|soy de panama|i live here|i live in panama|local)$/.test(q))return response(null,other(l),{nextCarbon:true});
 if(/^(por carretera|en auto|en carro|en bus|en taxi|by road|by car|by bus|by taxi|caminando|a pie|walking|by bike)$/.test(q)){
  if(/caminando|a pie|walking|by bike/.test(q))return response({step:"road-result"},{text:tr(l,"Tu trayecto a pie o en bicicleta no tuvo emisiones directas de combustión. ¿Quieres explorar otra actividad?","Your walk or bicycle trip produced no direct combustion emissions. Want to explore another activity?"),choices:[tr(l,"Otro consumo","Another activity")]});
  if(/en auto|en carro|en bus|en taxi|by car|by bus|by taxi/.test(q))return journeyConversation({step:"road"},q,l);
  return response({step:"road"},{text:tr(l,"¿Viniste en auto, taxi, autobús, bicicleta o caminando?","Did you come by car, taxi, bus, bicycle or on foot?"),choices:[tr(l,"Auto","Car"),tr(l,"Autobús","Bus"),tr(l,"Bicicleta","Bicycle"),tr(l,"Caminando","Walking")]});
 }
 if(/mi viaje|my journey|my trip|viaje a panama|trip to panama/.test(q)||(carbonIntent(q)&&!/electric|gasolina|gasoline|diesel|glp|lpg|gas de cocina|cooking gas|vuelo nacional|vuelo internacional|domestic flight|international flight/.test(q)))return response({step:"arrival"},arrival(l));
 return null;
}
