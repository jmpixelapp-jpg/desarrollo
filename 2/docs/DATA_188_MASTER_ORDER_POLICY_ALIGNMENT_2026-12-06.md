# DATA-188 — alineación de la orden maestra y desbloqueo de auditoría privada (2026-12-06)

**Área:** 2 — DATA-30  
**Rama de trabajo:** `data30/master-order-audit-fix-2026-12-06`  
**Base observada:** `f28fe953cf41e9dd69df2fbf3c76b2b7471dfe20` en `main`.  
**Estado:** cambios propuestos en rama; CI pendiente al abrir PR.  
**Alcance:** reconciliación documental, auditoría de solapamiento de solo lectura y verificación de fuentes oficiales. No es un recibo de corpus.

## 1. Orden vigente y separación de permisos

La autorización `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04` aplica a DATA-30. El hard-stop de Área 1/RUNTIME-30 no se puede heredar como prohibición general a Área 2. La autorización del propietario tampoco reemplaza las licencias ni las condiciones del proveedor: cada adquisición debe pasar los controles de la fuente, del recurso exacto y del uso concreto.

Las clases de datos permanecen separadas:
- escritos originales asistidos por IA: originales del proyecto, pero no humanos ni gold;
- originales humanos: solo por intake firmado y revisiones reales;
- corpus externos: solo para los usos permitidos por su fuente/licencia, con procedencia y almacenamiento privado;
- fixtures sintéticos: exclusivamente pruebas; nunca aumentan cobertura de corpus.

## 2. Fuentes: estado efectivo al 2026-12-06

| Fuente | Estado de autorización/ejecución | Lo que no se puede afirmar |
|---|---|---|
| Mozilla Common Voice Scripted Speech v27.0 | CC0-1.0 verificado en páginas oficiales; Área 2 admite texto `sentence` solamente, con manifiesto exacto por locale. | No hay paquete descargado/importado en esta entrega; la disponibilidad de catálogo no prueba cobertura 30/97. No audio, speaker IDs, demografía, identificación de hablantes, re-host ni redistribución. |
| Wikisource | Adaptador de Área 2 habilitado por obra/jurisdicción, con pageId/revisionId/licencia de transcripción fijados y revisión de variante independiente. | No hay obra nueva adquirida en esta entrega; las declaraciones de revisor del manifiesto son atestaciones del operador, no autentificación automática. |
| PleIAs Common Corpus | Derechos por documento requieren filtro; la descarga de textos completos sigue bloqueada por límite row-group y el staging solo contiene metadatos/footer. | No contar footer ni catálogo como texto; no inferir corpus lingüístico importado. |
| Tatoeba CC0 | Historial de 86.952 registros y perfiles conservado como antecedente, fuera de nueva ingestión/entrenamiento. | No reutilizar los artefactos/imports históricos como fuente activa. |
| FineWeb-2 / CommonCrawl | En espera de revisión de derechos/condiciones por documento. | No adquirir ni entrenar hasta resolver cada capa de derechos y términos. |
| NBdigital, Aozora, Project Gutenberg | Candidatos de descubrimiento; deben pasar expediente de obra, edición, jurisdicción, OCR/transcripción y condiciones de acceso. | El número de elementos del catálogo no autoriza automáticamente una obra o edición concreta. |

## 3. Verificación externa Common Voice v27

La documentación oficial de Mozilla indica que los datasets se distribuyen desde Mozilla Data Collective y que los datasets de idioma se liberan bajo CC0. La ficha oficial de cada dataset también publica campos de `validated_sentences.tsv`: `sentence_id`, `sentence`, `variant`, `sentence_domain`, `source`, `is_used` y `clips_count`. El preparador del proyecto se limita a importar el campo `sentence` tras filtrar frases en uso y con al menos un clip, sin audio ni metadatos de participantes.

Fichas verificadas:
- `th`: Common Voice Scripted Speech 27.0 - Thai, CC0-1.0, Dataset ID `cmu5x5tj000f2nq0755h8qcy5`, 64.491 frases validadas declaradas, paquete publicado de 8,38 GB: https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5
- `nn-NO`: Common Voice Scripted Speech 27.0 - Norwegian Nynorsk, CC0-1.0, Dataset ID `cmu5ox9rt00ylmh073m7dl7ij`, 5.318 frases validadas declaradas, paquete publicado de 38,95 MB: https://mozilladatacollective.com/datasets/cmu5ox9rt00ylmh073m7dl7ij
- `nb-NO`: listado por el catálogo oficial como Common Voice Scripted Speech 27.0 - Norwegian Bokmål, CC0-1.0, 52,40 MB; falta fijar la página individual del dataset antes de registrar una atestación de locale.

La política oficial prohíbe intentar identificar hablantes y re-hospedar o compartir el dataset. En este corte no se obtuvo un enlace de archivo accesible para descarga directa mediante las herramientas disponibles y **no se descargó ningún paquete**. Por tanto, el contador de importación Common Voice sigue en cero. La licencia CC0 autoriza uso de texto, pero no elimina la prohibición adicional del proveedor sobre re-host/re-sharing.

Fuentes:
- https://common-voice.github.io/common-voice-docs/en/datasets/
- https://discourse.mozilla.org/t/common-voice-scripted-speech-v27-0-and-spontaneous-speech-v5-0-released/149490
- https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5
- https://mozilladatacollective.com/datasets/cmu5ox9rt00ylmh073m7dl7ij
- https://mozilladatacollective.com/datasets?page=16

## 4. Cambios técnicos propuestos

- DATA-134 `audit-cross-source-owned-overlap.mjs`: se elimina la dependencia de `1/scripts/external-corpus-policy.mjs`. El programa compara corpus privados ya preparados con los escritos propios y emite métricas agregadas; no descarga, entrena, publica ni incorpora datos.
- `npm --prefix 2 run audit:cross-source-owned-overlap`: vuelve a invocar el auditor de Área 2 tras compilar TypeScript.
- Nueva prueba de regresión: cuando no existe corpus privado, el auditor devuelve `not-run-no-private-training-corpus`. Esto no debe interpretarse como cero solapamientos.
- Las pruebas heredadas de Tatoeba, PleIAs y los trainers retirados permanecen fuera de la suite de ejecución normal mientras cada fuente no tenga un estado de adquisición/importación activo compatible. No se reactivan trainers legacy ni se amplía la allowlist de RUNTIME-30.

## 5. Próximos trabajos verificables

1. Integrar por separado un downloader Common Voice con descarga autorizada, límites de bytes, reanudación, hash, validación del archivo, extracción de `validated_sentences.tsv` y staging privado que nunca re-hospede el dataset.
2. Fijar IDs y manifiestos oficiales para todos los locales que correspondan exactamente a los 30/97 tags; no inferir variantes a partir de base language.
3. Adquirir lotes reales por licencia, guardar recibos privados y emitir métricas agregadas auditables.
4. Mantener PleIAs bloqueado hasta lectura completa de shard con SHA-256 verificado y límites de memoria; resolver Tatoeba histórico y FineWeb-2 solo mediante un expediente nuevo, nunca mediante un bypass.
5. Ejecutar los auditores de Unicode, segmentación, grafemas, párrafos, puntuación, duplicación, cobertura y calidad sobre cada lote adquirido.
6. Repetir validación lingüística por el modelo como diagnóstico técnico y no presentarla como certificación humana/nativa.

## 6. Límites de esta entrega

No se ha adquirido texto externo en esta tanda. No se han ampliado contadores de corpus ni cobertura. No se modificaron fuentes de Área 1 o Área 3, no se alteró la allowlist de RUNTIME-30 y no se sobrescribió la rama principal. La aceptación DATA-30/EXTRACT-30 continúa sujeta a sus pruebas y revisiones reales.


## DATA-189 — Common Voice Scripted Speech v27.0 por API oficial (2026-12-06)

Se añadió el adaptador `scripts/acquire-common-voice-mdc.mjs` y el comando `npm --prefix 2 run acquire:common-voice-mdc`. Usa exclusivamente la REST API oficial de Mozilla Data Collective: verificación de detalles públicos y Croissant metadata, POST autenticado para obtener la URL firmada, validación de tamaño/checksum, TAR-GZ streaming y extracción del único `validated_sentences.tsv` del locale exacto. La salida conserva solo `sentence` de filas `is_used=true` y `clips_count>=1`, preparada en staging privado. El paquete bruto y TSV no se conservan; no se extrae audio ni metadatos de participantes.

**Primer locale con ficha individual verificada:** `nn-NO`, ID `cmu5ox9rt00ylmh073m7dl7ij`, CC0-1.0, 38,95 MB y 5.318 frases validadas declaradas. El catálogo también informa `th`, ID `cmu5x5tj000f2nq0755h8qcy5`, CC0-1.0 y 8,38 GB; el límite predeterminado del comando (1 GB) lo rechaza para evitar una descarga grande inadvertida. `nb-NO` se mantiene pendiente de una ficha/ID individual.

**La descarga real no se ha ejecutado en esta sesión:** requiere API key privada del titular y que este acepte previamente los términos del dataset en la interfaz MDC. La herramienta no puede aceptar términos por el propietario ni usar una clave que no se le haya entregado de forma segura. Por tanto, Common Voice continúa con 0 nuevos paquetes, 0 nuevas frases y 0 perfiles nuevos importados/entrenados en este corte. La orden, el adaptador y las pruebas sí están implementados. Ver [DATA-189](DATA_189_COMMON_VOICE_MDC_API_ACQUISITION_2026-12-06.md) para los pasos locales y la clave como variable de entorno; nunca pegarla en el chat ni guardarla en Git.

**Pruebas añadidas:** extracción única por locale; rechazo de tag incorrecto, traversal, enlaces y checksum TAR; normalización de rutas API bajo `/api`. La aprobación final queda pendiente de CI del HEAD actual y de una primera ejecución autenticada real.


## DATA-190 — descubrimiento metadata-only del catálogo 30/97 (2026-12-06)

Se añadió una consulta paginada de API pública al catálogo MDC, filtrada por Common Voice Scripted Speech 27.0, ASR, CC0-1.0 y MP3. El parser solo cuenta coincidencia cuando `locale` es idéntico a uno de los 97 tags; deja los locales ajenos separados y múltiples matches en revisión. El workflow Área 2→3 conserva el informe metadata-only, sin texto ni URLs firmadas. No se requiere API key para descubrir catálogo, pero cada descarga sigue dependiendo de los términos y acceso del dataset.

Ficha: [DATA-190](DATA_190_COMMON_VOICE_V27_EXACT_TARGET_DISCOVERY_2026-12-06.md). El estado de cobertura de los 97 tags queda pendiente del primer artefacto de CI; no se declaran resultados antes de recibirlo.


## DATA-149 — resultado real de la cola de recepción humana (run 47624137052)

El artefacto `area2-human-acquisition-queue` se descargó e inspeccionó: contiene exactamente **194 filas**, 97 tags únicos, 30 idiomas base y dos familias (97 literarios + 97 dialogales). Todas las filas están en estado `not-received`; `documentsReceived=0` en todas; `meetsStructuralMinimum=true` en 0/194. Esto confirma el estado del intake: hay 194 espacios preparados, pero todavía no hay textos humanos originales recibidos ni revisados. No contar la cola como corpus.

## DATA-188 — primer resultado de CI y corrección (2026-12-06)

Run Área 2→3 `47624137052`:
- Build/typecheck Área 2: success; build/typecheck Área 3: success.
- DATA-190 catálogo metadata-only: success (el primer barrido general halló 18/97 tags objetivo bajo su consulta; DATA-190 añade después cruces directos por ID para `nn-NO` y `th`).
- DATA-101/102 CJK, DATA-110, preflight privado 30/97/194, export/publicación de cola humana, calidad de escritos originales, DATA-134 overlap read-only, QA original e integración 2→3: success.
- Suite Área 3: 2.874 passed / 0 failed. Integración real 2→3: 19 passed / 0 failed.
- Suite Área 2: **1.322 passed / 2 failed**. Se aislaron dos defectos de prueba, no de los módulos de adquisición: (1) la prueba consideraba fuga que el informe nombrara `sentence_id` en su lista de campos excluidos; (2) el paginador aceptaba una página vacía antes del total anunciado.

Ambos defectos se corrigieron en la rama: la prueba ahora distingue un nombre de campo excluido de un ID/texto filtrado, y la paginación falla al detectar una página vacía antes de completar el total. Se añadió además una prueba para que la ficha `nn-NO` solo se cuente si el detalle de MDC y Croissant confirman `nn-NO`, release v27.0 y CC0. El nuevo CI del HEAD que contiene estas correcciones debe confirmar el resultado final; no marcar aún Área 2 como PASS.


## DATA-101 / DATA-102 / DATA-110 — resultados reales del primer workflow (run 47624137052)

Los pasos de preparación y adquisición local de originales terminaron success y sus extractores recorrieron los bytes del corpus:

- **DATA-101 CJK base:** 9/9 escritos completos (zh/ja/th), 0 parciales; 6.299 puntos de código, 5.548 grafemas, 1.742 unidades, 4.073 grafemas no resueltos; 0 discrepancias de script/dirección.
- **DATA-102 CJK regional:** 10/10 escritos completos en 10 variantes, 0 parciales; 4.892 puntos de código, 4.632 grafemas, 1.411 unidades, 3.448 grafemas no resueltos; 0 discrepancias de script/dirección.
- **DATA-110 originales base asistidos por IA:** 30/30 documentos completos, 0 parciales; comparación contra 3.046 documentos previos y total 3.076; 24.854 puntos de código, 23.706 grafemas, 8.074 unidades, 900 grafemas no resueltos; 0 discrepancias de escritura/dirección. Los 900 residuos provienen de zh (230), ja (232) y th (438).
- Procedencia DATA-110: assistant-generated-original-project-writing; los 30 escritos se produjeron para los idiomas base, no son escritos humanos certificados ni gold, y no entran al workspace humano de 194 slots.

## Auditoría del corpus propio y similitud — run 47624137052

`audit-original-written-quality.mjs` terminó `diagnostic-complete`: 3.076 documentos / 30 idiomas / 97 tags; 1 documento corto; 0 documentos con baja diversidad léxica; 0 con párrafos repetidos; 188.936 comparaciones por pares; 1 near-duplicate candidate, 0 pares de similitud fuerte y 1 candidato de near-duplicate entre variantes. La interpretación del propio auditor es `diagnostic-only-not-a-linguistic-quality-or-plagiarism-verdict`; `gateEffect=none`. El único candidato se debe revisar, no se etiqueta automáticamente como plagio o error.

## DATA-149 — cola humana medida

El artefacto de cola confirmó 194/194 slots, 97 tags, 30 idiomas y dos familias. Todos estaban `not-received`, con 0 documentos humanos recibidos y 0/194 mínimos estructurales cumplidos.


## Minería CJK sobre corpus propio — resultado real de run 47624137052

El minero v5 procesó 421 documentos propios CJK con partición determinista por documento: `zh` 285 documentos (235 train / 50 holdout), `ja` 68 (58 / 10) y `th` 68 (48 / 20). El barrido produjo 51 candidatos n-gram elegibles y 190 candidatos de palabra completa ICU elegibles (por idioma: zh 3 + 150, ja 15 + 15, th 33 + 25). Los candidatos se derivan literalmente del corpus del proyecto y se verifican en holdout; son propuestas de revisión, no un diccionario aprobado. El minero no inserta candidatos automáticamente y el léxico productivo no se modifica por este resultado. El reporte contabilizó 13 tags CJK representados en esa extracción; no son 97 tags ni cobertura lingüística completa.


## Revalidación verde de integración — 2026-12-06

**Commit probado:** 066363b74f2ed4ab2b72c5cd206c0a5cc186def0. Estos resultados son válidos para ese commit, no se extrapolan a commits posteriores de la rama.

- Workflow Área 2→3 [47624881037](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47624881037): success. Build/typecheck Áreas 2 y 3; descubrimiento metadata-only Common Voice; DATA-101/CJK con holdout; DATA-110 30 idiomas; preflight 30/97/194; exportación/publicación cola DATA-149; auditoría de calidad own-written; DATA-134 overlap read-only; QA original 30/97; suite Área 2 **1.326/1.326**; suite Área 3 **2.874/2.874**; integración real 2→3 **19/19**.
- Workflow transversal [47624881011](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47624881011): success. Build/typecheck y verificaciones de los paquetes originales; suite Área 1 **2.379/2.379**; suite Área 2 **1.326/1.326**; suite Área 3 **2.874/2.874**; integración cruzada **34/34**.
- La suite Área 2 que había fallado 1.322/1.324 en el run anterior quedó verde en el commit probado: **1.326/1.326**.

**Límite de validez:** tras el commit probado se agregaron cambios posteriores al descubrimiento directo de locale, el rechazo de inferencia base→regional, el diagnóstico de campos MDC y el conteo de filas TSV. El HEAD actual de la PR es posterior; no existe aún un run completo que pruebe ese HEAD exacto. Mantener la PR sin fusionar hasta su revalidación.
