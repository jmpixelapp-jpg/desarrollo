# Muestras originales de puntuación y tipografía — 30 idiomas (v0.1.0)

**Familia:** `punctuation-typography`  
**Estado:** registrada en 30 paquetes como recurso candidato `pending`; revisión nativa y de derechos pendiente.  
**Versión de los paquetes:** `0.0.4`  
**Ubicación fuente:** `data/own-language-packs/drafts/punctuation-typography-v0.1.0/`  
**Copias registradas:** `data/own-language-packs/packages/{code}/resources/own-{code}-punctuation-typography-0.1.0.jsonl`

## Alcance

El lote contiene **180 muestras originales, seis por cada uno de los 30 idiomas base**. Sus tipos son cierre de enunciado, pregunta directa, cita, diálogo, cifra/fecha y puntos suspensivos. Las seis muestras se redactaron directamente para cada idioma; no se tradujeron desde un único idioma ni se copiaron datasets externos.

Los 30 manifiestos registran el recurso con SHA-256, byteLength, escritura, dirección, tag base exacto y referencias de autoría/procedencia del proyecto. Los ficheros individuales son copias byte-a-byte de las seis filas correspondientes del JSONL maestro. El verificador comprueba ambos lados de la copia.

## Estado de revisión y uso

- `review.status=pending`, sin revisores registrados.
- Cada fila conserva `pending-native-speaker-review`.
- Cada fila conserva `pending-formal-human-confirmation` para derechos.
- `runtimeIntegrated=false`; el staging no activa reglas normativas ni altera el segmentador.
- Contribución a corpus empírico humano: **0**. Muestras gold aprobadas: **0**.
- Solo cubren etiquetas base. Las 67 variantes regionales adicionales siguen sin datos de esta familia.
- G-DATA-30 permanece bloqueado; ninguno de los 30 paquetes está `READY_OFFLINE`.

Los ejemplos son propuestas asistidas por IA y sirven para inspección de estructura, escritura y pruebas de QA pendientes. No son una norma editorial, corpus humano, traducción certificada ni adjudicación lingüística.

## Verificación

- Registro maestro: `registry.json`.
- Fuente JSONL: `samples.jsonl`, 180 filas; SHA-256 `28f7d79aace9aca9ad20a43752e0d7379477647be3b22fa58283a5d171367863`.
- Verificador: `scripts/verify-punctuation-typography-drafts.mjs`.
- Prueba: `tests/punctuation-typography-drafts.test.mjs`.
- Comando: `npm --prefix 1 run verify:punctuation-drafts`.

El verificador valida el hash del lote maestro, los hashes por idioma, los manifiestos de los 30 paquetes y la identidad byte-a-byte de cada copia. También confirma que todos los recursos siguen pendientes y fuera del runtime. `STAGED_PENDING_REVIEW` certifica solamente integridad técnica; no calidad lingüística ni derechos aprobados.

## Próximos pasos

1. Obtener revisión de hablantes competentes para cada idioma y resolver desacuerdos.
2. Obtener confirmación formal de titularidad/derechos y conservar evidencia.
3. Crear lotes separados por variante regional, con muestras escritas para la variante exacta.
4. Mantener el runtime y G-DATA-30 bloqueados hasta que se cumplan sus gates de aprobación.
