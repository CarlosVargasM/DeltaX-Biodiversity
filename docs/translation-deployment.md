# Habilitación de DeltaX Chat multilingüe

## Estado
El frontal ES/EN permanece público. La traducción remota necesita un proyecto de Google Cloud autorizado, Cloud Translation habilitado y su identidad de servicio. No se guarda ni publica una API key. El servicio no está desplegado por el commit V6. La integración dispone de seis lenguas que Google declara compatibles para NMT: qu, ay, gn, pt, fr, ht. Validar traducción y variantes regionales con usuarios antes de la exhibición.

## Alternativa 1: exhibición local
Con las credenciales del proyecto autorizadas (ADC configuradas por su dueño), instalar `python -m pip install -r requirements-translation.txt`. Definir `GOOGLE_CLOUD_PROJECT`, `TRANSLATION_ENABLED=true`, y opcionalmente `TRANSLATION_LEDGER_PATH` en un disco persistente. Ejecutar `python translation_service.py`, abrir http://127.0.0.1:8080. El servidor local sirve la misma aplicación y la API. Google Translation sigue requiriendo Internet. No iniciar servidor público sin aprobación. Mantener el archivo de cuota, porque perderlo reiniciaría el conteo.

## Alternativa 2: servidor HTTPS (Cloud Run) para GitHub Pages
- Usar un proyecto de Google Cloud indicado y autorizado por su propietario, con facturación verificada; confirmar que los recursos y costos de alojamiento son aceptables antes de habilitarlos.
- Habilitar Cloud Translation API y, si se usa Cloud Run, una base Firestore persistente y un servicio de identidad dedicado con los permisos mínimos de uso de Translation y lectura/escritura al registro de cuota; no descargar claves.
- Construir el Dockerfile del repositorio y desplegar en la región elegida. Ajustar variables `GOOGLE_CLOUD_PROJECT`, `TRANSLATION_ENABLED=true`, `TRANSLATION_LEDGER=firestore`, `TRANSLATION_MONTHLY_LIMIT=450000`, `TRANSLATION_ALLOWED_ORIGINS=https://carlosvargasm.github.io`. Mantener mínimo de instancias 0; limitar las instancias y observar los costos. Si se permite entrada pública al servicio, su acceso queda limitado por la cuota de la API y el contador del gateway; CORS no es autenticación. Usar protección adicional si se expone a Internet. La forma pública puede ser susceptible a consumo malicioso del tramo gratuito, no garantiza servicio continuo.
- Configurar adicionalmente la cuota diaria de Translation en el proyecto; por ejemplo 14.000 caracteres/día protege de superar 434.000 caracteres en un mes de 31 días. Cuotas diarias pueden tardar hasta 24 horas en aplicar. No autorizar uso si el crédito se consume en otros proyectos ni confundir alertas de presupuesto con límites duros.
- Verificar `GET /api/translation/status`, una consulta bidireccional real con texto de prueba, las cifras/acciones, y revisión de calidad. Al completar eso, publicar solamente la URL HTTPS del endpoint `https://SERVICIO.run.app/api/translation` en `translation-config.json` (endpoint público, ningún secreto).

El contador transaccional de Firestore es compartido por todas las instancias y bloquea la petición antes de llamar a Google; una petición con error sigue reservada conservadoramente. El límite no incluye otros servicios Google ni usos fuera de este gateway. El presupuesto local SQLite no es apropiado con Cloud Run por reinicios. Se niega el arranque sin Firestore si existe K_SERVICE.

## Referencias verificables
- https://cloud.google.com/translate/pricing
- https://cloud.google.com/translate/quotas
- https://cloud.google.com/translate/docs/languages
- https://cloud.google.com/translate/docs/translate-text
- https://cloud.google.com/run/docs/securing/service-identity

El soporte NMT no garantiza precisión en una variante concreta, y no equivale a reconocimiento ni síntesis de voz. Guna y ngäbere no se anuncian; requieren otra fuente y evaluación específica.
