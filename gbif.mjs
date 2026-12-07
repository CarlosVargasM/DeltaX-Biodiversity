// GBIF public occurrence counts; not abundance, completeness or verified species richness.
export const countries={'El Salvador':'SV','República Dominicana':'DO','Perú':'PE'};
export function queryUrl({country,start,end}){
 const code=countries[country];
 if(!code||!Number.isInteger(start)||!Number.isInteger(end)||start<1800||end>new Date().getUTCFullYear()||start>end)throw Error('País o intervalo inválido');
 const url=new URL('https://api.gbif.org/v1/occurrence/search');
 for(const [key,value] of Object.entries({country:code,year:start+','+end,hasCoordinate:'true',hasGeospatialIssue:'false',occurrenceStatus:'PRESENT',limit:0}))url.searchParams.set(key,String(value));
 return url.href;
}
export async function fetchOccurrences(options,fetcher=fetch){
 const query=queryUrl(options),r=await fetcher(query,{signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw Error('GBIF HTTP '+r.status);
 const data=await r.json();
 if(!Number.isSafeInteger(data?.count)||data.count<0)throw Error('Respuesta GBIF inválida');
 return {...options,count:data.count,source:'GBIF occurrence search',query,retrieved_at:new Date().toISOString(),nature:'Conteo de registros de presencia georreferenciados; no individuos ni riqueza total'};
}
