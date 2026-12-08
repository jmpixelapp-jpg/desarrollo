# DATA-30 — protocolo de adquisición Common Voice v27 mediante API oficial

**Estado:** protocolo verificado y documentado; adquisición de paquetes pendiente de credencial autorizada y aceptación de términos en Mozilla Data Collective (MDC). No se ha descargado ningún paquete Common Voice en esta etapa.

## Reglas de acceso

Common Voice desde la versión 23 se descarga exclusivamente desde Mozilla Data Collective. La documentación oficial indica que los datasets de idioma tienen licencia CC0-1.0, pero cada ficha debe revisarse porque datasets específicos por dominio pueden llevar otra licencia. No se permite sustituir el acceso oficial por scraping, mirrors ni descargas de terceros.

La API pública permite consultar catálogo y metadatos sin credenciales. La descarga requiere:
1. Cuenta y credencial API de MDC.
2. Aceptación de términos del dataset en la interfaz web; la API no puede aceptar esos términos por el usuario.
3. Solicitud autenticada `POST /api/datasets/{datasetId}/download`, que devuelve URL firmada temporal, tamaño, nombre, fecha de expiración y checksum.
4. Descarga desde esa URL, reanudable mediante HTTP Range según documentación de MDC.
5. Verificación del checksum publicado antes de procesar el archivo.

La clave API debe residir únicamente en un secret privado del entorno de ejecución (por ejemplo, `MDC_API_KEY`); nunca en Git, logs, artefactos públicos ni argumentos visibles.

## Política de selección e importación

Para cada paquete:
- Confirmar que el ID coincide con la ficha v27.0 registrada y que la licencia visible es exactamente `CC0-1.0`.
- Comprobar tamaño, nombre de archivo y SHA-256 contra la respuesta de descarga.
- Inspeccionar el archivo sin extraer rutas arbitrarias.
- Seleccionar exclusivamente `validated_sentences.tsv`.
- Aceptar solo filas con `is_used=true`, `clips_count>=1` y `sentence` no vacía.
- Importar únicamente el campo `sentence`; descartar identificadores, variantes no verificadas, dominios, procedencia de frases, rutas de audio, audio, identificadores de hablantes y datos demográficos.
- Asignar el locale exacto desde el manifiesto previamente verificado, nunca inferir variantes regionales desde el contenido.
- Mantener textos y archivos temporales en almacenamiento privado; no publicar textos, muestras, identificadores ni checkpoints.
- Registrar recibo agregado por locale: hash del paquete, cantidad de filas examinadas, aceptadas y rechazadas, versión de parser y fecha. No contar metadatos publicados como registros importados.

## Endpoints oficiales verificados

- API base: `https://mozilladatacollective.com/api`.
- Catálogo público: `GET /datasets`.
- Ficha pública: `GET /datasets/{datasetId}`.
- Solicitud autenticada de descarga: `POST /datasets/{datasetId}/download`.
- La respuesta actual incluye `downloadUrl` firmado temporal; no se debe usar el endpoint antiguo de token-stream, que fue retirado.
- Límite publicado por defecto: siete descargas de datasets por organización y día UTC; respetar también los encabezados de rate limit.

## Evidencia oficial

- [Documentación de datasets Common Voice](https://common-voice.github.io/common-voice-docs/en/datasets/): disponibilidad exclusiva en MDC, licencia CC0 para datasets de idioma y advertencia sobre licencias distintas en datasets por dominio.
- [API REST MDC](https://mozilladatacollective.com/api-reference/docs): autenticación Bearer, catálogo, metadatos, descarga, checksum y URL firmada.
- [API y credenciales](https://mozilladatacollective.com/api-reference): credencial API y aceptación de términos antes de descargar.
- [Actualización del endpoint de descarga](https://community.mozilladatacollective.com/updates-to-mdc-rest-api-and-python-library/): descarga directa mediante `downloadUrl`; endpoint anterior retirado.

## Próximos pasos

1. Implementar el cliente de descarga oficial con reanudación, checksum y límites de tamaño.
2. Conectar el secret privado `MDC_API_KEY` sin exponerlo.
3. Ejecutar primero una locale pequeña ya registrada, verificar el paquete y procesar solo frases validadas.
4. Comparar el recibo real con el conteo publicado en la ficha; explicar diferencias sin forzar coincidencia.
5. Escalar gradualmente dentro del límite diario, solo a locales de los 30 idiomas y variantes exactas autorizadas.
6. No marcar ninguna locale como adquirida hasta que exista recibo verificable de importación.

