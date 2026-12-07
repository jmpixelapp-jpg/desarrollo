# Adquisición privada de Common Voice v27 mediante API oficial MDC

**Fecha:** 2026-12-07  
**Estado:** implementado y probado con mocks; descarga real pendiente de credenciales y aceptación humana de términos.

## Requisitos de acceso

Mozilla Data Collective documenta que el endpoint de descarga exige una API key y que el usuario debe completar su perfil, aceptar los términos y satisfacer cualquier requisito de acceso en la interfaz web. La API entrega una URL presignada, tamaño, nombre y checksum. La documentación vigente indica un límite predeterminado de siete descargas de datasets por organización y día (reinicio a medianoche UTC); el plan de adquisición debe ser secuencial y respetar HTTP 429/Retry-After. No se debe intentar eludir esos controles ni automatizar el acuerdo de términos.

- API base: https://mozilladatacollective.com/api
- Documentación: https://mozilladatacollective.com/api-reference/docs
- Obtener la API key desde el perfil MDC y guardarla como variable de entorno `MDC_API_KEY` o secreto del runner. Nunca incluirla en argumentos, archivos, logs ni commits.

## Flujo implementado

1. `download-common-voice-mdc.mjs --tag=<tag>` consulta el registro DATA-30 y solo admite un locale con atestación exacta CC0-1.0 / v27.0.
2. Consulta primero `GET /datasets/{datasetId}` y exige coincidencia exacta de ID, URL, locale, release v27.0, licencia CC0-1.0 y dataset gratuito; rechaza datasets de pago o privados. Luego solicita `POST /datasets/{datasetId}/download`.
3. Valida HTTPS, tamaño, nombre y SHA-256 devueltos por MDC.
4. Descarga el archivo a un área temporal privada.
5. Inspecciona el tar y extrae por stdout únicamente el archivo regular único `validated_sentences.tsv`; no extrae clips de audio.
6. Valida columnas requeridas, calcula hash del TSV y escribe recibo privado y manifiesto CC0 por locale.
7. Elimina el archivo comprimido que contiene audio; no guarda API key, token, URL firmada, audio, IDs de hablante ni metadatos demográficos.\n8. Actualiza el manifiesto privado de forma incremental para que cada locale posterior se agregue al manifiesto ya existente, sin perder los locales adquiridos anteriormente. Rechaza destinos simbólicos.

## Presupuesto de descargas y planificación\n\n- El catálogo público y las fichas de datasets se pueden consultar sin autenticación; la creación de la descarga requiere API key y acceso previamente habilitado en la web MDC.\n- El límite predeterminado documentado es de siete descargas por organización por día UTC. No lanzar 17 descargas en paralelo ni reintentar en bucle cuando se alcance HTTP 429.\n- Plan recomendado: priorizar hasta siete locales con mayor valor para las brechas de DATA-30, ejecutar de forma secuencial, registrar cada recibo y continuar en la siguiente ventana UTC.\n- Common Voice es un corpus auxiliar de texto/voz; no sustituye un corpus narrativo con anotaciones de personajes, eventos, causalidad y continuidad.\n\n## Uso local o en runner privado

Tras completar manualmente el acuerdo y tener la API key:

```bash
MDC_API_KEY="$MDC_API_KEY" node 2/scripts/download-common-voice-mdc.mjs --tag=nl
npm --prefix 2 run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir 2/.private-training-corpus/mozilla-common-voice/v27.0/source --license-manifest 2/.private-training-corpus/mozilla-common-voice/v27.0/cv-v27-licenses.json
```

El registro de fuentes conserva `imported=false` hasta que el recibo y el reporte de preparación se revisen; la descarga no se confunde con importación ni entrenamiento.

## Validación

Las pruebas unitarias cubren atestación exacta, respuesta MDC, tamaño/checksum, rutas de archivo tar, rechazo de enlaces, cabecera TSV y manifiesto por locale. No se ha realizado descarga real porque requiere credenciales y aceptación de términos del titular de la cuenta.
\n\n## Corrección de persistencia incremental — 2026-12-07\n\nLa revisión detectó que la adquisición del segundo locale validaba correctamente que el manifiesto ya existía, pero luego intentaba crearlo con modo exclusivo. Eso bloqueaba campañas de varios idiomas después del primer paquete. Se corrigió el escritor privado para permitir la actualización controlada del manifiesto existente y se añadieron pruebas de regresión para (a) conservar `nl` al agregar `el` y (b) rechazar un destino que sea enlace simbólico. La descarga de datos sigue requiriendo acceso MDC real; esta corrección no simula una importación.\n\n\n## Verificación documental adicional — 2026-12-07\n\nLa documentación pública MDC consultada confirma: catálogo y metadatos sin autenticación; endpoint de descarga con Bearer API key; requisitos de perfil, aceptación de términos, aprobación de acceso y pago cuando aplique completados en la interfaz; límite predeterminado de siete descargas diarias por organización; y uso de `Retry-After` al superar la cuota. Common Voice v23+ solo se distribuye mediante MDC. Esta información no cambia el estado `imported=false` de los locales aún no adquiridos.\n

## Resiliencia de red — 2026-12-07

El cliente oficial de adquisición ahora aplica hasta tres intentos para errores transitorios de red y HTTP 500/502/503/504 en las consultas de ficha, solicitud de descarga y recepción del paquete. Respeta `Retry-After` con espera acotada. No reintenta 401/402/403/429, no cambia credenciales ni permisos, y no intenta sortear cuotas. Las pruebas simulan 503→502→200, verifican esperas acotadas y confirman que HTTP 429 no se reintenta. La descarga real sigue pendiente de la credencial y autorización del titular.
