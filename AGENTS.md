# Instrucciones para agentes — Motor Literario

## Lectura obligatoria
Antes de trabajar con datos lingüísticos externos, leer [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md). Su decisión OWNER-AUTH-EXT-CORPUS-2026-12-02 es la fuente de verdad y prevalece sobre documentos antiguos contradictorios.

## Permiso permanente de corpus externo
El propietario autorizó corpus lingüísticos externos reales para adquisición, auditoría, preparación, entrenamiento, evaluación y pruebas de los 30 idiomas, siempre dentro de las licencias verificadas. No limitar el permiso general a pruebas ni pedir de nuevo una autorización general.

Esta autorización es para **datos**, no para copiar código fuente, scripts, bibliotecas, runtimes, software, pesos de modelos ni servicios de terceros. Los datos externos nunca deben presentarse como originales o propiedad exclusiva del proyecto.

## Reglas de aplicación
- Comprobar la licencia del dataset/elemento exacto y registrar proveedor, release, URL/commit, licencia, atribución, idioma/variante, partición, fecha, transformaciones y SHA-256.
- CC0 y dominio público verificable: permitidos. CC BY: permitido con atribución preservada. CC BY-SA: bloqueado hasta revisión documentada de ShareAlike. NC, ND y desconocidas: excluidas por defecto.
- Mantener datasets externos separados de datos originales del proyecto, fixtures sintéticos y gold sets.
- Guardar corpus completos en ubicación privada fuera de Git, salvo autorización de redistribución explícita en la licencia y revisión documentada.
- No rebajar filtros de calidad, privacidad, idioma ni reconstrucción para alcanzar cifras o cuotas.
- Si una fuente concreta está bloqueada, continuar con otras fuentes compatibles; no detener todo el trabajo.

## No confundir alcances
`1/scripts/acquire-cc0-test-corpus.mjs` es solo para pruebas en memoria y no entrena. Esa limitación de implementación no cancela el permiso general de entrenamiento externo. La ruta Tatoeba CC0/CC BY y la ruta Common Voice 27.0 CC0 de importación privada están activas con auditoría de licencia y procedencia. Universal Dependencies CC BY-SA permanece bloqueado hasta revisión específica; ese bloqueo por fuente no revoca el permiso general.

## DATA-30 — autorización específica de textos externos para pruebas

Para el flujo de pruebas de adquisición y calidad de DATA-30, el propietario autorizó además buscar, descargar y preparar escritos reales de Internet que sean de dominio público verificable o tengan una licencia compatible, **solo para pruebas**. Esta autorización específica no autoriza usar esos escritos para entrenamiento, ajuste de modelos, gold, corpus original propio ni evaluación de producto; tampoco permite publicar o redistribuir material fuera de lo permitido por su licencia.

Leer obligatoriamente [DATA-155 — autorización y recuperación de cobertura Wikisource](2/docs/DATA_155_OWNER_AUTHORIZED_TEST_ONLY_CORPUS_AND_GAP_RECOVERY.md) antes de ampliar este conjunto. Mantenerlo separado y privado, registrar por separado derechos de la obra y licencia de la transcripción y conservar la trazabilidad exigida arriba.

Esta instrucción acota únicamente el conjunto externo adquirido bajo esta autorización específica de DATA-30; no revoca ni amplía permisos independientes documentados para otros pipelines. Nunca inferir un permiso más amplio a partir de esta autorización de pruebas.

