# DeltaX-Biodiversity
Inteligencia territorial de biodiversidad para identificar y monitorear flora, fauna, especies, hábitats, ecosistemas y corredores biológicos. Evalúa conservación, restauración ambiental e impactos de las actividades agrícolas y del cambio climático.

## Aplicación

Desde este directorio ejecuta `python3 -m http.server 8150` y abre `http://localhost:8150`. Selecciona el país y carga un CSV UTF-8 con los encabezados `sitio,especie,individuos,latitud,longitud`. Los archivos se procesan en el navegador.

La ficha JSON de trazabilidad registra país, referencia y fecha de fuente declaradas, conteos y huellas SHA-256 del archivo de entrada y del CSV exportado. La ficha se genera localmente en HTTPS o localhost. Conserva ambos archivos junto con la ficha para verificar el análisis.

## Registros públicos GBIF

La interfaz permite consultar conteos de ocurrencias de presencia georreferenciadas por país y años sin archivos obligatorios. Excluye registros con problemas geoespaciales reportados y no recupera coordenadas sensibles. Un conteo de registros no es abundancia, riqueza total, ausencia de especies ni prueba de conservación. Fuente: https://techdocs.gbif.org/en/openapi/v1/occurrence. Pruebas controladas: `node --test tests/gbif.test.mjs`. Pendiente ejecución y validación de conectividad real; análisis territorial a escala de parcela permanece pendiente.
