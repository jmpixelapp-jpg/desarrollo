# Autorización vigente del propietario: escritos externos solo para pruebas

**ID de decisión:** OWNER-AUTH-PUBLIC-DOMAIN-TEST-ONLY-2026-12-03  
**Fecha:** 3 de diciembre de 2026.  
**Autoridad:** autorización expresa del propietario del proyecto.  
**Estado:** vigente.  
**Precedencia:** esta decisión limita y sustituye, para todo uso futuro, el alcance más amplio de OWNER-AUTH-EXT-CORPUS-2026-12-02 y cualquier nota histórica incompatible.

## 1. Permiso concedido

El propietario autoriza buscar, obtener de Internet, descargar, preparar y utilizar escritos reales **exclusivamente para pruebas del software** del Motor Literario en los 30 idiomas objetivo.

Solo se admiten:
- Obras cuyo dominio público esté verificado para la jurisdicción pertinente, con evidencia documentada.
- Transcripciones digitales cuyo texto exacto esté marcado CC0 1.0, con metadatos y URL de licencia verificables.

El permiso comprende pruebas unitarias, de integración, extremo a extremo y de regresión, incluida la verificación real de descarga, extracción, normalización, segmentación, duplicados, hashes, metadatos, cobertura y trazabilidad. No es necesario volver a pedir autorización general para estas mismas actividades dentro de este alcance.

## 2. Usos no autorizados

Los escritos externos de esta autorización no pueden utilizarse para:
- Entrenar, ajustar o afinar modelos, perfiles n-grama, clasificadores, léxicos aprendidos ni ningún otro recurso aprendido.
- Crear conjuntos de entrenamiento, validación, benchmark, holdout o gold para evaluar capacidades del producto.
- Incorporarse al runtime, producción, al corpus del producto o a COMPRENSIÓN-30 fuera de pruebas funcionales aisladas.
- Presentarse como escritos originales del propietario, escritos creados por el proyecto o datos de propiedad exclusiva del proyecto.
- Redistribuirse como corpus del proyecto.

El permiso más amplio anterior para entrenamiento externo queda retirado y supersedido para usos futuros. Los informes, modelos y artefactos anteriores son registros históricos y no autorizan entrenamiento nuevo ni su incorporación al producto.

## 3. Licencias y revisión de derechos

| Derechos del recurso exacto | Decisión |
|---|---|
| Dominio público verificable de la obra y del texto digital utilizado | Permitido para pruebas |
| CC0 1.0 verificable para la transcripción exacta | Permitido para pruebas |
| CC BY, CC BY-SA, ODC-BY u otra licencia que imponga atribución o condiciones adicionales | Excluido de este permiso |
| CC BY-NC, CC BY-ND, derechos reservados o restricciones incompatibles | Excluido |
| Licencia desconocida, contradictoria o no verificable | Excluido hasta resolverla |

En repositorios como Wikisource deben verificarse por separado los derechos de la obra subyacente y los de la transcripción digital exacta. Que una obra antigua sea de dominio público no convierte automáticamente su transcripción en dominio público. El importador de prueba debe rechazar la transcripción cuando no haya evidencia de dominio público o CC0 1.0.

Este documento no sustituye la licencia de la fuente ni constituye dictamen jurídico. Cuando haya una duda material sobre los derechos, bloquear el recurso concreto y continuar con otras fuentes compatibles.

## 4. Procedencia, integridad y privacidad

Cada registro de prueba debe conservar, como mínimo: proveedor y corpus; versión o edición; URL HTTPS exacta; título y creador cuando estén disponibles; idioma y tag exactos; licencia y evidencia; jurisdicción para dominio público; fecha de adquisición; transformaciones y versión del extractor; SHA-256 del texto extraído; y resultado de deduplicación.

Marcar los registros como material externo de prueba. No inferir variantes regionales desde una etiqueta base. Mantener los textos completos en un directorio privado fuera de Git, con permisos restrictivos. Los informes y logs públicos solo pueden mostrar conteos y estados agregados: nunca texto fuente, datos personales, identificadores de hablantes ni rutas privadas.

## 5. Separación y secuencia del proyecto

Los textos externos de prueba no cuentan para completar DATA-30, los escritos originales propios, la cobertura 30/30 idiomas, los 97 tags, G-DATA-30 o G-EXTRACT-30. Tampoco habilitan COMPRENSIÓN-30.

Secuencia obligatoria:
1. Obtener, preparar y verificar los escritos originales propios en los 30 idiomas y sus 97 tags objetivo, sin inventar procedencias ni atribuciones.
2. Demostrar con auditorías y pruebas que la adquisición y preparación funcionan en los 30 idiomas; documentar los faltantes reales.
3. Solo después de superar esa puerta, iniciar la interpretación y comprensión COMPRENSIÓN-30 sobre el corpus autorizado.

El corpus externo de pruebas solo demuestra el comportamiento del software con ejemplos reales; no reemplaza la adquisición propia ni la revisión humana competente.

## 6. Código y controles de ejecución

Esta autorización cubre datos de texto, no código, scripts, bibliotecas, modelos, pesos ni servicios funcionales de terceros.

Todos los workflows y comandos de entrenamiento externo deben permanecer deshabilitados o fallar de forma cerrada. Los importadores dedicados a pruebas solo pueden escribir bajo almacenamiento privado de pruebas, aceptar dominio público verificado o CC0 1.0 y no crear modelos ni perfiles.

## 7. Historial y regla para agentes

- 2 de diciembre de 2026: se registró inicialmente OWNER-AUTH-EXT-CORPUS-2026-12-02 con un alcance más amplio.
- 3 de diciembre de 2026: el propietario precisó que los escritos externos se obtienen y usan exclusivamente para pruebas y deben ser de dominio público o CC0. OWNER-AUTH-PUBLIC-DOMAIN-TEST-ONLY-2026-12-03 restringe y reemplaza el alcance anterior para usos futuros.

Ante cualquier contradicción, aplicar esta decisión vigente. No volver a solicitar el permiso general para pruebas con dominio público/CC0. Solicitar una decisión nueva únicamente si se propone ampliar el propósito o admitir otra categoría de licencia.