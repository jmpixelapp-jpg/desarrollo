# Contrato de paquete narrativo externo para COMPRENSIÓN-30

**Productor/adquisición primaria:** Área 2. **Consumidor:** Área 3.  
**Estado:** contrato de consumo implementado; no afirma que ya exista un paquete externo narrativo adquirido.

## Formato JSONL privado

Una unidad de evidencia por línea, conforme a `NarrativeNeuralExample`, más `annotationProvenance`.

Cada ejemplo incluye `rightsManifest` con proveedor, obra/título, autor o titular, URL estable, release, fecha de obtención, SHA-256, licencia del texto y de anotaciones, jurisdicción, permisos explícitos de descarga/almacenamiento/procesamiento/entrenamiento/evaluación/uso comercial/redistribución, revisión de privacidad aprobada, retención y control de acceso. Si exige atribución, debe incluir el texto de atribución. Los tags regionales o de escritura requieren `variantReview` aprobada.

La procedencia del texto debe declarar `origin=external-corpus`, `sourceId`, `workId` estable entre capítulos de la misma obra, `release`, licencia, derechos verificados, evidencia HTTPS, idioma, variante, finalidad y partición.

La procedencia de las etiquetas se declara por separado y su licencia debe coincidir con el manifiesto: `annotationProvenance.status` (`weak` o `source-annotation`), método, licencia, derechos verificados y evidencia HTTPS. No se aceptan etiquetas como gold humano mediante este canal.

## Aislamiento y consumo

- Train usa `split=train/purpose=training`; holdout usa `split=test/purpose=evaluation`.
- Todos los fragmentos de una obra comparten `workId`; el motor bloquea solapamientos train/test.
- Se exigen IDs únicos, idioma/tag exactos del catálogo 30/97 y al menos dos clases por tarea.
- El script admite `COMPRENSION30_EXTERNAL_NARRATIVE_EXAMPLES_JSONL`, un path privado suministrado por Área 2. Área 3 no descarga fuentes ni versiona el texto.
- Los reportes publican solo contadores agregados. Los 29 archivos históricos de `3/corpus/human/` siguen en cuarentena.
