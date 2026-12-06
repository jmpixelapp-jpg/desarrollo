# Ejecución privada de corpus externo y perfiles n-gram — 2026-12-03

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** este protocolo de adquisición Tatoeba, descarga UD y entrenamiento de perfiles fue creado bajo una autorización anterior. La política `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` fue una restricción histórica y quedó supersedida como prohibición general por la autorización transversal de [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md) el 2026-12-06. Este protocolo y sus marcadores live siguen archivados; no reactivarlos sin revisión específica de allowlist, derechos, privacidad y controles del pipeline RUNTIME-30. Consultar [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md) y [AGENTS.md](../AGENTS.md).


## Alcance de la ejecución

Este protocolo activa una única preparación real del flujo ya implementado en Área 1:

- Fuente consultada: Tatoeba, mediante el registro de idiomas y filtros de licencia que aplica el adquiridor del proyecto.
- Cobertura solicitada: los 30 idiomas base.
- Límite: hasta 4.000 registros por idioma, en páginas de hasta 1.000 registros.
- Robustez de red configurada: timeout de 15 segundos por solicitud y presupuesto de reintentos de 60 segundos.
- Uso: adquisición privada → auditoría de derechos/integridad → manifiesto con hash → lector streaming verificado → auditoría de calidad → partición determinista train/holdout → perfil Unicode de n-gramas de caracteres → evaluación de recuperación por idioma.

## Aislamiento y privacidad

El workflow escribe el lote y el perfil original únicamente bajo `RUNNER_TEMP`. No copia oraciones ni manifiestos fuente al repositorio. Después de comprobar el SHA-256 del perfil, publica un artefacto de Actions de 90 días que contiene exclusivamente `training-report.json` (métricas agregadas) y `character-ngram-profiles.json` (perfil derivado sin cadenas n-gram ni frases crudas). El export descargado, JSONL preparado y holdout no se suben. El informe no imprime texto fuente; el holdout se selecciona por hash en memoria y no conserva las frases.

## Qué significa «entrenamiento» aquí

La operación construye perfiles estadísticos Unicode de n-gramas de caracteres a partir de una partición de entrenamiento. En la ejecución de 4.000 registros se reserva además el 20% mediante `--holdout-percent=20`, derivado de un hash determinista del texto exacto; los textos idénticos quedan en la misma partición aunque tengan etiquetas distintas. El evaluador vuelve a leer el manifiesto y mide top-1, top-3 y macro top-1 global y por idioma. El scorer multilenguaje reutiliza hashes cuando la normalización Unicode por locale produce el mismo texto. **No entrena un modelo neuronal ni implementa por sí sola comprensión semántica, morfología o traducción.** Como el holdout proviene del mismo manifiesto `train-only`, es una evaluación interna de retención y **no** un corpus gold o una validación independiente.

## Criterios de aceptación de la ejecución

El workflow solo debe terminar con éxito si:

1. Los 30 idiomas tienen datos y no hubo errores de adquisición.
2. La auditoría no registra incidencias y el manifiesto queda listo.
3. Los conteos y el SHA-256 del manifiesto coinciden con el lector streaming.
4. La auditoría de calidad analiza exactamente los registros del manifiesto sin almacenar ni imprimir texto crudo.
5. La suma de registros de entrenamiento y registros holdout coincide con el conjunto elegible del manifiesto; la segunda pasada del lector verifica el mismo conteo y SHA-256.
6. La evaluación holdout termina `complete`, cubre los 30 idiomas, informa métricas agregadas y por idioma, y declara `rawSentencesStored: false`, `rawSentencesPrinted: false` e `independentGoldValidation: false`.
7. El perfil final coincide con el SHA-256 recalculado y declara `neuralModelTrained: false`.
8. El resultado declara cobertura completa de los 30 idiomas, almacenamiento temporal privado y ausencia de escritura en el repositorio; el artefacto de 90 días incluye solo el informe agregado y el perfil derivado verificado, nunca el export ni el JSONL fuente.

Un fallo o una lengua sin registros debe dejarse como brecha explícita; no se completa con muestras sintéticas ni se cuenta como cobertura real. Los recuentos por idioma son descriptivos, no umbrales de suficiencia lingüística.

## Disparador

La ejecución de una sola vez está asociada al paso «One-time live expanded private external-data preparation and profile training» de `.github/workflows/area-1-runtime-and-corpus.yml`, que se activa mediante el marcador `[live-private-external-training-data-4000]` en el mensaje del commit. Los resultados deben revisarse desde los logs de ese workflow antes de actualizar cualquier contador de cobertura.


## Ejecución paralela de segmentación CJK y descubrimiento Common Voice — 4 de diciembre de 2026

Además del lote Tatoeba de 30 idiomas, se lanza una ejecución aislada para:

- Descargar exclusivamente particiones `train` de Universal Dependencies fijadas por commit para `zh-Hans`, `zh-Hant`, `ja-JP`, `vi-VN` y `th-TH`. Las particiones `dev` y `test` no se descargan ni se usan.
- Validar UTF-8, reconstrucción exacta de las oraciones, licencia CC BY-SA 4.0, commit fijado y SHA-256 antes de generar perfiles de frecuencias con tokens hash; no se guardan formas literales de tokens ni frases.
- Consultar el catálogo Common Voice v27 para comparar los 30 idiomas y candidatos regionales. Esta etapa es solo descubrimiento de metadatos; no descarga archivos de audio ni transcripciones.

Los pasos se activan con `[live-ud-word-segmentation]` y `[live-cv-catalog]`. Los perfiles UD permanecen en el runner temporal, no se aprueban para distribución pública y no se integran automáticamente en runtime. El hallazgo del catálogo Common Voice tampoco cuenta como documento adquirido. La evidencia debe leerse de los logs del workflow antes de cambiar cualquier contador de cobertura.
