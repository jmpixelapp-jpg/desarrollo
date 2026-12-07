# Common Voice v27 — evidencia de locale árabe (ar)

**Fecha de verificación:** 2026-12-07  
**Área:** DATA-30 / adquisición externa CC0  
**Estado:** ficha oficial y licencia verificadas; adquisición e importación pendientes.

## Evidencia primaria

La ficha oficial de Mozilla Data Collective identifica:

- Dataset: **Common Voice Scripted Speech 27.0 — Arabic**.
- Tag de idioma publicado: `ar`.
- Dataset ID: `cmu5wom3z00ceo107guxtg4xa`.
- Release: `cv-corpus-27.0-2026-09-11`, publicado el 17-09-2026.
- Licencia declarada: **CC0-1.0**.
- Tamaño del paquete: 3,30 GB (incluye audio; DATA-30 solo puede importar el texto autorizado).
- Frases validadas indicadas en la ficha: 59.439; total de frases: 1.801.562.
- Fuente oficial: https://mozilladatacollective.com/datasets/cmu5wom3z00ceo107guxtg4xa

La ficha describe `validated_sentences.tsv` y los campos `sentence`, `variant`, `source`, `is_used` y `clips_count`. El número importable no se infiere de la cifra de validadas: debe calcularse aplicando los filtros exactos de DATA-30 (`is_used=true`, `clips_count>=1`, texto no vacío).

## Admisión y límites

1. Se registra únicamente el tag exacto `ar`. La ficha no certifica por sí sola `ar-EG`, `ar-SA`, `ar-MA` ni `ar-AE`; no se infieren variantes.
2. La licencia CC0-1.0 se limita a esta ficha y release.
3. El registro conserva `imported=false`: la evidencia de catálogo no es recibo de descarga.
4. No se ha descargado el paquete, preparado el TSV, calculado hashes documentales ni entrenado el motor con esta fuente.
5. Importar solo `sentence`; excluir audio, identificadores de hablantes y datos demográficos. No intentar identificar hablantes ni re-alojar/recompartir el paquete.
6. Esta fuente es auxiliar de entrenamiento de superficie lingüística, no escritura original del proyecto ni gold humano.

## Próximos pasos verificables

- Obtener el paquete desde la plataforma oficial respetando su control de acceso.
- Verificar release, archivo y manifiesto.
- Extraer únicamente `validated_sentences.tsv`, filtrar y medir filas importables.
- Conservar manifiesto exacto, procedencia, hashes de texto, deduplicación y particiones en el workspace privado.
- Ejecutar entrenamiento y evaluación con holdout sin publicar texto ni identificadores.
- Cambiar `imported=false` solo tras generar un recibo de adquisición verificable.

## Alcance de la prueba

La regresión verifica tag, ID, URL, licencia, release y cantidades publicadas en la ficha. No demuestra descarga, importación, cobertura regional ni entrenamiento.
