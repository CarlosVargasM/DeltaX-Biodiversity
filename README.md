# DeltaX-Chat

Chat conversacional de consulta territorial para las 25 cooperativas de El Salvador. ES/EN, una pantalla, identidad natural PeopleOps Android (activos originales fijados por commit).

**Alcance V1:** interfaz web y motor de consulta determinista con contexto de cooperativa; no es un LLM. Lee en tiempo de consulta el maestro de MRV y los resultados publicados de CoffeeProbability. Responde sobre superficie reportada, socios, ubicación, actividad, comparaciones, escenarios de ingreso por hectárea/taza, observaciones SCL4 y simulaciones CAF2021/DynACof SV-05. Diferencia simulación, dato reportado y dato ausente. No deduce inventarios de plantas ni stocks de carbono de SCL4. Las preguntas no reconocidas se rechazan explícitamente. No inventa métricas y no abre nuevos procesos de descarga satelital.

**Fuente canónica:** `DeltaX-MRV/engine/DeltaX-Master-Cooperatives.json` (filtra country=SV y exactamente SV-01–SV-25; el maestro incluye territorios de Panamá). No duplica el maestro en este repositorio. El acceso al SQL privado de MRV y EarthEngine requiere el servicio origen autorizado y autenticado, descrito en MRV/deploy/README.md y EarthEngine/archive_api.py. V1 no lo expone en GitHub Pages; el contexto de otras aplicaciones y un eventual modelo lingüístico requieren integración autorizada. No introducir claves de API en el frontend.

**Ejecución:** `python3 -m http.server 8080` desde la raíz y abrir localhost:8080. Pruebas: `node --test tests/chat.test.mjs`. Sin dependencias de instalación. El navegador requiere acceso a los JSON y recursos públicos originales para actualizar los resultados.

Biodiversity anterior preservado en rama `legacy-biodiversity-20261218` (commit 25a8c95526846ea6268a6667e1d1c01d361d2c52), cuyo motor y pruebas se encuentran también en DeltaX-NatureIntelligence/modules/biodiversity/IMPORT.md.
