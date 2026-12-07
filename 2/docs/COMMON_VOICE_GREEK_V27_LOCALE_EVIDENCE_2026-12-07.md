# Common Voice v27 — evidencia de locale griego (el)

**Fecha de verificación:** 2026-12-07  
**Área:** DATA-30 / adquisición externa CC0  
**Estado:** publicación oficial verificada; adquisición e importación pendientes.

## Evidencia primaria

La ficha oficial de Mozilla Data Collective identifica:

- Dataset: **Common Voice Scripted Speech 27.0 — Greek**.
- Tag publicado: `el` (griego).
- Dataset ID: `cmu62fru800nko107kvyi4hrc`.
- Release: `cv-corpus-27.0-2026-09-11` (publicado el 17-09-2026).
- Licencia declarada: **CC0-1.0**.
- Tamaño publicado del paquete: 772,78 MB (paquete de audio; no equivale al tamaño del texto que se importará).
- Corpus de texto descrito: 11.746 frases; 8.950 aparecen como validadas en la ficha.
- Página oficial: https://mozilladatacollective.com/datasets/cmu62fru800nko107kvyi4hrc
- Documentación oficial de Common Voice: https://common-voice.github.io/common-voice-docs/en/datasets/

La ficha también describe los campos de `validated_sentences.tsv`, incluidos `sentence`, `variant`, `source`, `is_used` y `clips_count`. El pipeline de DATA-30 debe aplicar sus filtros ya definidos (`is_used=true`, `clips_count>=1`, texto no vacío), por lo que **8.950 no se declara como cantidad importable**: esa cantidad exacta debe medirse al descargar y procesar el TSV.

## Admisión y límites

1. La licencia CC0-1.0 y el release v27.0 se registran como evidencia por locale, sin extenderlos a otras versiones o fuentes.
2. El tag de origen es exactamente `el`. No se infieren ni se certifican variantes regionales griegas.
3. La entrada se añade a `2/data/external-training-sources/registry.json` con `imported=false`.
4. No se ha descargado el paquete, no se ha preparado texto, no se ha calculado SHA-256 de documentos ni se ha ejecutado entrenamiento con esta fuente.
5. La adquisición posterior debe importar solo el campo de texto autorizado y conservar el manifiesto exacto, el hash de texto, la partición y la procedencia.
6. No recopilar audio, identificadores de hablantes ni metadatos demográficos. Respetar la prohibición del proveedor de intentar identificar hablantes y no redistribuir/re-alojar el paquete.
7. Este recurso es corpus externo auxiliar de entrenamiento; no es escritura propia, gold, evaluación humana ni cobertura de los 194 slots originales de DATA-30.

## Próximos pasos verificables

- Obtener el paquete v27.0 desde la plataforma oficial respetando su control de acceso y condiciones.
- Verificar el archivo y su manifiesto antes de leer contenido.
- Extraer únicamente `validated_sentences.tsv` y filtrar las filas elegibles.
- Medir cantidad real importada, duplicados, calidad, particiones y hash por documento.
- Ejecutar el entrenamiento/evaluación en una rama de trabajo privada y publicar solo métricas agregadas.
- Mantener `imported=false` hasta que el pipeline produzca un recibo de adquisición verificable.

## Validación de esta contribución

La prueba automatizada comprueba que el registro mantiene el locale `el`, la URL e ID oficiales, la licencia/release, la cantidad declarada por la ficha y el estado `imported=false`; también valida el formato de la atestación por locale. Esta prueba valida el registro, **no** demuestra descarga, importación, entrenamiento ni calidad lingüística.
