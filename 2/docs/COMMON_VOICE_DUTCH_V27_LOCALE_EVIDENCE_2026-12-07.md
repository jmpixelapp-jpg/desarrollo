# Common Voice v27 — evidencia de locale neerlandés (nl)

**Fecha de verificación:** 2026-12-07  
**Área:** DATA-30 / adquisición externa CC0  
**Estado:** ficha oficial y licencia verificadas; adquisición e importación pendientes.

## Evidencia primaria

La ficha oficial de Mozilla Data Collective identifica:

- Dataset: **Common Voice Scripted Speech 27.0 — Dutch**.
- Tag de idioma publicado: `nl`.
- Dataset ID: `cmu62gjbl00nso107n7ct8dyl`.
- Release: `cv-corpus-27.0-2026-09-11`, publicado el 17-09-2026.
- Licencia declarada: **CC0-1.0**.
- Tamaño del paquete: 3,17 GB (incluye audio; DATA-30 solo puede importar el texto autorizado).
- Frases validadas indicadas en la ficha: 260.921; total de frases: 271.439.
- Fuente oficial: https://mozilladatacollective.com/datasets/cmu62gjbl00nso107n7ct8dyl

La ficha describe `validated_sentences.tsv`, con texto y campos de control. El número importable no se infiere de la cifra de validadas: debe calcularse aplicando `is_used=true`, `clips_count>=1` y texto no vacío.

## Admisión y límites

1. Se registra únicamente el tag exacto `nl`. La ficha incluye información de acentos (entre ellos Países Bajos y Bélgica), pero no certifica los tags `nl-NL` o `nl-BE` como releases independientes.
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
