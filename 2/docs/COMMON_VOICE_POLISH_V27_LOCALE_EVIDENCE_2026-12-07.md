# Common Voice v27 — evidencia de locale polaco (pl)

**Fecha de verificación:** 2026-12-07  
**Área:** DATA-30 / adquisición externa CC0  
**Estado:** ficha oficial y licencia verificadas; adquisición e importación pendientes.

## Evidencia primaria

La ficha oficial de Mozilla Data Collective identifica:

- Dataset: **Common Voice Scripted Speech 27.0 — Polish**.
- Tag de idioma publicado: `pl`.
- Dataset ID: `cmu5wsxwp00e0nq07m8v0274j`.
- Release: `cv-corpus-27.0-2026-09-11`, publicado el 17-09-2026.
- Licencia declarada: **CC0-1.0**.
- Tamaño del paquete: 4,49 GB (incluye audio; DATA-30 solo puede importar el texto autorizado).
- Frases validadas indicadas en la ficha: 230.314 de 253.879.
- Fuente oficial: https://mozilladatacollective.com/datasets/cmu5wsxwp00e0nq07m8v0274j

La ficha describe `validated_sentences.tsv` y sus columnas de control. El volumen realmente importable debe calcularse después de la descarga aplicando los filtros exactos del proyecto (`is_used=true`, `clips_count>=1`, texto no vacío); la cifra de frases validadas no se cuenta como filas importadas.

## Admisión y límites

1. Se registra únicamente el tag exacto `pl`; no se infiere ni se declara una variante regional `pl-PL`.
2. La licencia CC0-1.0 se limita a esta ficha y release.
3. El registro conserva `imported=false`: la evidencia de catálogo no es recibo de descarga.
4. No se ha descargado el paquete, preparado el TSV, calculado hashes documentales ni entrenado el motor con esta fuente.
5. Importar solo `sentence`; excluir audio, identificadores de hablantes y datos demográficos. No intentar identificar hablantes ni re-alojar/recompartir el paquete.
6. Esta fuente es auxiliar para superficie lingüística; no constituye corpus narrativo gold ni evaluación humana.

## Próximos pasos verificables

- Obtener el paquete desde Mozilla Data Collective tras aceptar sus términos y satisfacer los controles de acceso.
- Verificar release, archivo y manifiesto; conservar SHA-256 de archivo y TSV en el recibo privado.
- Preparar el texto filtrado en el almacén privado DATA-30.
- Conectar el lote al entrenamiento correspondiente solo después de verificar la procedencia y el split por documento.
