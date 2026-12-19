# DeltaX-Chat

Chat conversacional de consulta territorial para las 25 cooperativas de El Salvador. ES/EN, una pantalla, identidad natural PeopleOps Android (activos originales fijados por commit).

**Alcance V1:** interfaz web y motor de consulta determinista con contexto de cooperativa; no es un LLM. Lee en tiempo de consulta el maestro de MRV y los resultados publicados de CoffeeProbability. Responde sobre superficie reportada, socios, ubicación, actividad, comparaciones, escenarios de ingreso por hectárea/taza, observaciones SCL4 y simulaciones CAF2021/DynACof SV-05. Diferencia simulación, dato reportado y dato ausente. No deduce inventarios de plantas ni stocks de carbono de SCL4. Las preguntas no reconocidas se rechazan explícitamente. No inventa métricas y no abre nuevos procesos de descarga satelital.

**Fuente canónica:** `DeltaX-MRV/engine/DeltaX-Master-Cooperatives.json` (filtra country=SV y exactamente SV-01–SV-25; el maestro incluye territorios de Panamá). No duplica el maestro en este repositorio. El acceso al SQL privado de MRV y EarthEngine requiere el servicio origen autorizado y autenticado, descrito en MRV/deploy/README.md y EarthEngine/archive_api.py. V1 no lo expone en GitHub Pages; el contexto de otras aplicaciones y un eventual modelo lingüístico requieren integración autorizada. No introducir claves de API en el frontend.

**Ejecución:** `python3 -m http.server 8080` desde la raíz y abrir localhost:8080. Pruebas: `node --test tests/chat.test.mjs`. Sin dependencias de instalación. El navegador requiere acceso a los JSON y recursos públicos originales para actualizar los resultados.

Biodiversity anterior preservado en rama `legacy-biodiversity-20261218` (commit 25a8c95526846ea6268a6667e1d1c01d361d2c52), cuyo motor y pruebas se encuentran también en DeltaX-NatureIntelligence/modules/biodiversity/IMPORT.md.

## Calculadora personal CO₂ · Panamá

En la misma pantalla del chat, pulsa **Calculadora CO₂** para abrir el panel gráfico o escribe **Calcula mi huella de carbono personal** para el diálogo guiado. Ambos usan `carbon-engine.mjs` y comparten los datos en memoria de la sesión. El cálculo funciona aun cuando MRV no esté disponible, no realiza descargas satelitales ni envía los consumos a un servidor. ES/EN.

| Actividad | Unidad introducida | Factor de emisión |
|---|---|---:|
| Electricidad doméstica | kWh/mes del hogar | 0.1279 kg CO₂/kWh |
| GLP doméstico | kg/mes del hogar | 2.930725 kg CO₂e/kg |
| Gasolina personal | galón US/mes | cálculo IPCC por litro convertido a galón US |
| Diésel personal | galón US/mes | cálculo IPCC por litro convertido a galón US |
| Vuelos nacionales | km/persona/año | 0.1252 kg CO₂e/pkm |
| Vuelos internacionales | km/persona/año | 0.0778 kg CO₂e/pkm |

Fuentes: [SNE Panamá, Gaceta 30586 (10/08/2026), tabla VIII, factor de inventarios SIN 2025](https://www.gacetaoficial.gob.pa/storage/gacetas/2026/08/30586/104555.pdf); [MiAmbiente RTH, factores IPCC, fuentes móviles y fijas y PCG AR5](https://transparencia-climatica.miambiente.gob.pa/wp-content/uploads/2024/09/Documento-Factores-de-Emision-y-Potenciales-de-Calentamiento-Global.pdf); [DESNZ 2025, tabla 45](https://assets.publishing.service.gov.uk/media/6846b0870392ed9b784c0187/2025-GHG-CF-methodology-paper.pdf), promedios de vuelo nacional británico e internacional no británico como proxies (sin ajuste de distancia ni efectos adicionales no-CO₂ en altura).

Los combustibles del vehículo son consumos atribuibles al usuario; para electricidad y GLP se calcula la parte por habitante. Se anualizan los consumos mensuales; los km de vuelo deben incluir todos los tramos, ida y vuelta. Entradas vacías u omitidas no se cuentan como cero: se muestran como no cuantificadas. El resultado es una **estimación parcial de actividades declaradas**, no una huella integral de ciclo de vida, inventario verificado ni compensación: no incluye comida, bienes/servicios, residuos, transporte público u otros consumos no declarados. No se incorpora precio de créditos ni pagos.

Pruebas: `node --test tests/*.test.mjs`.
