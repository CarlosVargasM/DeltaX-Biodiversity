# DeltaX-Chat

Chat conversacional de consulta territorial para las 25 cooperativas de El Salvador. ES/EN, una pantalla, identidad natural PeopleOps Android (activos originales fijados por commit).

**Alcance V1:** interfaz web y motor de consulta determinista con contexto de cooperativa; no es un LLM. Lee en tiempo de consulta el maestro de MRV y los resultados publicados de CoffeeProbability. Responde sobre superficie reportada, socios, ubicación, actividad, comparaciones, escenarios de ingreso por hectárea/taza, observaciones SCL4 y simulaciones CAF2021/DynACof SV-05. Diferencia simulación, dato reportado y dato ausente. No deduce inventarios de plantas ni stocks de carbono de SCL4. Las preguntas no reconocidas se rechazan explícitamente. No inventa métricas y no abre nuevos procesos de descarga satelital.

**Fuente canónica:** `DeltaX-MRV/engine/DeltaX-Master-Cooperatives.json` (filtra country=SV y exactamente SV-01–SV-25; el maestro incluye territorios de Panamá). No duplica el maestro en este repositorio. El acceso al SQL privado de MRV y EarthEngine requiere el servicio origen autorizado y autenticado, descrito en MRV/deploy/README.md y EarthEngine/archive_api.py. V1 no lo expone en GitHub Pages; el contexto de otras aplicaciones y un eventual modelo lingüístico requieren integración autorizada. No introducir claves de API en el frontend.

**Ejecución:** `python3 -m http.server 8080` desde la raíz y abrir localhost:8080. Pruebas: `node --test tests/chat.test.mjs tests/knowledge.test.mjs tests/quick-carbon.test.mjs tests/carbon.test.mjs`. Sin dependencias de instalación. El navegador requiere acceso a los JSON y recursos públicos originales para actualizar los resultados.

Biodiversity anterior preservado en rama `legacy-biodiversity-20261218` (commit 25a8c95526846ea6268a6667e1d1c01d361d2c52), cuyo motor y pruebas se encuentran también en DeltaX-NatureIntelligence/modules/biodiversity/IMPORT.md.

## Calculadora personal CO₂ · Panamá

En la misma pantalla del chat, escribe **Abre la calculadora gráfica** para abrir el panel gráfico o escribe **Calcula mi huella de carbono personal** para el diálogo guiado. Ambos usan `carbon-engine.mjs` y comparten los datos en memoria de la sesión. El cálculo funciona aun cuando MRV no esté disponible, no realiza descargas satelitales ni envía los consumos a un servidor. ES/EN.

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

## V2 — respuestas por perfil y consulta ampliada

Perfil opcional sin solicitar nombre ni edad: público general, estudiante/niño, productor, gestor cooperativo, técnico e institución. Cambia las preguntas propuestas y la explicación, no el dato de origen. Se añaden consultas de cultivos, subtotal de socios con cobertura, bases de superficie, clima de referencia de SV-05 (MRV/NASA POWER), perfil SoilGrids, escenarios logísticos de Costa Rica 2024 y contexto nacional WDI de FinancialIntelligence. No se convierten celdas meteorológicas, referencias de finca, escenarios o series nacionales en observaciones de la cooperativa. Las fuentes se consultan directamente en sus propios repositorios; no se replican ni se adquieren nuevas observaciones.

La calculadora CO₂ abre un único consumo seleccionado, con opción de añadir otros o ver el detalle completo. En el chat, se elige un consumo y se pide solo su cantidad y el número de habitantes cuando es necesario. Se muestran únicamente las actividades cuantificadas en el gráfico; la cobertura informa las restantes. Se conservan los factores existentes. No se incorporan factores de FIDA/FAO sin una decisión posterior sobre su aplicabilidad. En móvil, el panel gráfico se abre en el espacio de la conversación; pulsa Volver al chat o envía el resultado.

El motor sigue siendo determinista y no dispone aún de acceso autenticado al SQL privado ni a un modelo de lenguaje; no se presentan como conexiones realizadas.

## V3 — inicio natural

Saludo, agradecimiento, ayuda, presentación y conceptos básicos se contestan sin pedir cooperativa ni depender de la conexión. Una consulta con saludo conserva la pregunta; solo se solicita cooperativa cuando falta el contexto de una métrica territorial. Ajuste del espacio del chat al teclado móvil mediante visualViewport. El motor sigue siendo de respuestas deterministas.

## V4 — Interfaz conversacional fija

Encabezado con identidad DeltaX e idioma ES/EN; conversación y campo de pregunta. No hay selectores de perfil ni territorio, botón permanente de actualización ni calculadora permanente. Las funciones se solicitan por texto: «Soy productor», «Háblame de San Carlos Dos», «Actualiza la información», «Calcula mi huella de carbono personal» o «Abre la calculadora gráfica». El maestro se consulta automáticamente al iniciar y se puede actualizar a petición. Los nombres de las cooperativas son públicos; los IDs se conservan en el motor para enlazar las fuentes y mantener el contexto. El acceso gráfico es contextual y permite volver al chat. No se agregan descargas satelitales.

## V5 — Conversación de exhibición
Recupera «Conversemos sobre tu territorio» y «Hacemos visible lo invisible». La frase usa Dancing Script con una alternativa manuscrita local: no se ha identificado la tipografía exacta de la tarjeta lenticular porque su imagen está rasterizada. No añade botones superiores.

El flujo de visitante empieza por cómo llegó a Panamá, no por un formulario. Estima vuelos de ida entre aeropuertos de un catálogo acotado (Santiago de Chile, Lima, San Salvador, Santo Domingo, Bogotá, Miami, Madrid, San José de Costa Rica, Ciudad de Guatemala y David), con distancia ortodrómica calculada mediante Haversine y los factores DESNZ 2025 ya implementados. Pregunta si incluye el retorno; para vuelos no catalogados solicita distancia y si son nacionales o internacionales. No presume transporte a partir de la ciudad. Los trayectos por carretera se estiman únicamente cuando se declara combustible, y el resultado es para el vehículo completo. A pie y en bicicleta: solo cero emisiones directas de combustión. No se suma automáticamente el viaje a la huella anual de consumos. Las fuentes y los alcances se muestran al desplegar «Cómo se calculó y fuentes». Las respuestas son cortas, con invitación a seguir.

**Fuentes del viaje:** [OurAirports, datos abiertos](https://ourairports.com/data/) y páginas de cada aeropuerto, [DESNZ 2025, metodología](https://assets.publishing.service.gov.uk/media/6846b0870392ed9b784c0187/2025-GHG-CF-methodology-paper.pdf), [MiAmbiente, factores de emisión](https://transparencia-climatica.miambiente.gob.pa/wp-content/uploads/2024/09/Documento-Factores-de-Emision-y-Potenciales-de-Calentamiento-Global.pdf). No se cargan nuevas fuentes satelitales.

## IA conversacional multilingüe — evaluación, no integración activa
- DeltaX-Translator actualmente tiene rutas ES/EN en `translator/translation.py` (Marian/Argos/CTranslate2) y `android/app/src/main/java/com/deltax/translator/LocalTranslation.kt` (ML Kit). Se puede aprovechar la arquitectura, no afirmar que ya comprende quechua.
- **GPT Realtime mini**: conversación de voz, turnos rápidos y llamadas a herramientas. Requiere servidor seguro para sesiones/credenciales, conexión y presupuesto. [Documentación](https://developers.openai.com/api/docs/guides/realtime).
- **Gemini Live**: voz en tiempo real, audio y vídeo; servidor y conexión. [Documentación](https://ai.google.dev/gemini-api/docs/live-api/get-started-sdk?hl=es-419).
- **Gemma 3 (4B IT)**: candidato local con texto, posibilidad de limitar latencia y conservar cálculo sin Internet después de instalar el modelo; probar memoria, calidad de respuesta y hardware. [Documentación](https://ai.google.dev/gemma/docs/core/gemma_library).
- **MADLAD-400-3B-MT**: candidato para traducción local multilingüe (Apache 2.0), verificar tokenización y calidad en cada variedad solicitada. [Ficha](https://huggingface.co/google/madlad400-3b-mt). **NLLB-200**: candidato de investigación, licencia no comercial; no integrar en una exhibición comercial sin derechos adecuados. [Ficha](https://huggingface.co/facebook/nllb-200-distilled-600M).
- **Google Cloud Translation**: documenta soporte para quechua, aimara, guaraní y otras lenguas, requiere servicio autorizado y validar cada variedad; no garantiza reconocimiento o síntesis de voz. [Idiomas](https://docs.cloud.google.com/translate/docs/languages?hl=es-419).

Arquitectura recomendada: el visitante conversa en su idioma; una capa lingüística interpreta y traduce; el motor DeltaX consulta datos y ejecuta cálculos deterministas; la capa lingüística redacta sin cambiar nombres, números, fuentes ni unidades. En feria: preguntas breves, una a la vez, correcciones fáciles, mantener la versión local ES/EN como contingencia, prueba de latencia y revisión con hablantes de quechua (variedad concreta), aimara y otras lenguas antes de activar cada una. El actual chat escrito admite ES/EN, incluyendo cambio por frase; las restantes lenguas no se anuncian como disponibles. No se configuraron claves ni servicios de pago.

## V6 — Capa multilingüe de exhibición

Se integra el cliente de traducción de texto de Cloud Translation NMT, bajo selección por conversación (p. ej. «Habla en quechua»). Idiomas de evaluación: quechua (qu), aimara (ay), guaraní (gn), portugués (pt), francés (fr), criollo haitiano (ht). ES/EN permanecen en el motor nativo sin llamadas al proveedor. La sesión solicita consentimiento antes de enviar texto al proveedor; los datos técnicos originales y fuentes se conservan en español. Se comparte con Google únicamente texto en la lengua seleccionada, no la sesión completa. No usar datos personales. Los nombres, cifras y unidades se protegen con marcadores de ida y vuelta; si se alteran, se devuelve la respuesta original, sin afirmar una traducción falsa. Se conserva el contexto y la selección canónica para los botones. No agrega botones permanentes. El modelo no calcula emisiones ni modifica la base de información, únicamente traduce.

**Activación requerida**: la página pública de GitHub Pages no contiene secretos ni ejecuta Python. El archivo `translation-config.json` tiene endpoint nulo hasta que el servidor esté desplegado. La app informa esta condición; no ofrece las lenguas adicionales como activas. La integración no activa facturación. El servidor WSGI ofrece `/api/translation`; usa credenciales ADC y un registro de cuota transaccional sin almacenar textos. Ver [instrucciones de despliegue](docs/translation-deployment.md).

**Límite de traducción:** predeterminado 450.000 caracteres por mes en este servicio (no excede el máximo aunque se configure mayor), cuenta cada petición incluida la ida y la vuelta, antes de llamar al proveedor. El crédito mensual de Google se comparte según facturación; no garantiza gratuidad de alojamiento, Firestore ni otros consumos del proyecto. Limitar adicionalmente la cuota del proyecto y comprobar facturación. Este diseño no autoriza la creación o modificación de recursos facturables.

Pruebas de contrato con proveedor simulado y cuota persistente: `node --test tests/translation.test.mjs`; `python3 -m unittest discover -s tests -p 'test_translation_service.py'`. Falta una prueba real con credenciales autorizadas y revisión lingüística por variedad; no se consideran idiomas certificados.
