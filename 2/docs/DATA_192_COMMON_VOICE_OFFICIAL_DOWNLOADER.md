# DATA-192 — descarga privada oficial Common Voice v27.0 CC0

**Fecha:** 2026-12-07  
**Estado:** downloader implementado; ejecución requiere API key MDC y aceptación humana de términos.

## Fuente y acceso

La descarga se hace exclusivamente mediante la API REST oficial de Mozilla Data Collective. Los endpoints de metadata son públicos; la descarga requiere API key, perfil completo, aceptación de términos y cualquier aprobación/pago que el proveedor solicite. El código no intenta saltarse esas condiciones.

## Uso

1. Crear una API key desde el perfil de Mozilla Data Collective y aceptar en su interfaz los términos de cada dataset.
2. En PowerShell, definir la clave solo en la sesión local:
   `$env:MDC_API_KEY = "TU_CLAVE"`
3. Desde `2/`, iniciar el lote pequeño:
   `npm run download:common-voice-27 -- --tags he,nb-NO,nn-NO --run-id cv27-pilot-01 --max-total-bytes 1000000000`
4. Los archivos se guardan en `.private-downloads/cv27/archives/<run-id>/<tag>/`, con tamaño y SHA-256 comprobados. No se guarda la clave ni la URL firmada.
5. Extraer únicamente `validated_sentences.tsv` de cada paquete dentro de `.private-downloads/cv27/<tag>/`; no extraer ni conservar clips de audio ni archivos auxiliares.
6. Ejecutar el importador de frases validadas y el entrenamiento descritos en DATA-189.

## Controles

- Tags limitados al manifiesto de 14 páginas exactas verificadas; máximo 7 tags por ejecución para ajustarse a la cuota diaria de MDC. El proveedor sigue siendo la autoridad sobre el total consumido por la organización ese día.
- Se contrasta dataset ID, locale, nombre/release, CC0, tarea ASR, URL oficial y estado de pago.
- Solo se descargan los tags que se pasan expresamente; no hay descarga masiva implícita.
- Presupuesto máximo total por defecto: 1 GB; la ejecución piloto propuesta suma 235.13 MB según las páginas oficiales.
- El proveedor entrega una URL firmada temporal; el código no registra ni imprime esa URL.
- Descarga secuencial; limita cada ejecución a 7 tags; valida el tamaño exacto y checksum SHA-256 antes de renombrar el archivo final. Si otras sesiones consumieron cuota, MDC puede responder 429.
- Staging privado ignorado por Git. No subir ni redistribuir archivos, audio, metadatos ni paquetes.

## Pruebas

Plan de tags, rechazo de tags no autorizados/duplicados y validación de metadata. Las pruebas usan fixtures locales y no llaman a la API.

## Bloqueo operativo real

No se puede ejecutar la descarga sin una API key del titular de la cuenta y aceptación de términos en la interfaz de Mozilla Data Collective. No pedir ni pegar esa clave en el chat o el repositorio. Si el proveedor devuelve 401/403, resolverlo en la cuenta/interfaz; no intentar eludirlo.
