# DATA-132 — mC4 registrado como candidato en hold, no como fuente aprobada

**Área:** 2 — adquisición multilingüe auxiliar.  
**Fecha de snapshot:** 3 de diciembre de 2026.  
**Estado:** candidato catalogado; derechos, procedencia, atribución y privacidad pendientes.  
**Importación:** 0 documentos; 0 tags exactos; no elegible para entrenamiento ni producto.

## Evidencia de catálogo

El catálogo TensorFlow Datasets describe la configuración `c4/multilingual` (mC4) con 101 idiomas, basada en 86 Common Crawl dumps y un tamaño de catálogo aproximado de 38,49 TiB. La ficha alojada `allenai/c4` en Hugging Face muestra el identificador de licencia `ODC-BY` y más de 100 idiomas. Se registra como referencia relacionada, no se afirma que esa representación alojada sea idéntica a la configuración TFDS.

Los diez idiomas base que faltan en el export Tatoeba actual aparecen en la configuración mC4 consultada: `el`, `fa`, `id`, `ko`, `ro`, `ta`, `th`, `tr`, `ur`, `vi`. Esto es solo disponibilidad en el catálogo, no prueba de que se descargaron, filtraron o validaron documentos.

Fuentes de catálogo: [TFDS C4/mC4](https://github.com/tensorflow/datasets/blob/master/docs/catalog/c4.md), [ficha Hugging Face allenai/c4](https://huggingface.co/datasets/allenai/c4) y [términos Common Crawl](https://commoncrawl.org/terms-of-use).

## Por qué permanece en hold

- `ODC-BY` es la etiqueta de licencia de la ficha alojada; no demuestra por sí sola los derechos de cada página web recogida en Common Crawl ni concede una licencia uniforme a todos los documentos subyacentes.
- Falta una cadena de procedencia por documento (URL origen, fecha/dump, licencia/términos de origen, atribución requerida y decisión de uso).
- Falta revisión de los términos Common Crawl aplicables al snapshot y al flujo previsto de uso.
- Falta una auditoría de privacidad por documento para PII y contenido sensible; una descripción de filtros automáticos no equivale a auditoría del corpus completo.
- El contenido web rastreado puede ser navegación, boilerplate, publicidad, fragmentos, duplicados o texto no narrativo; no es equivalente a escritos literarios completos del corpus DATA-30.
- No hay evidencia de variante regional exacta para los 97 tags.

## Controles implementados

El auditor `auditExternalTrainingCoverage()` devuelve `heldCandidateSources` separado de las tres fuentes aprobadas. La validación rechaza:

- idiomas ajenos al catálogo 30/30 o tags regionales no demostrados;
- dominios/URL no oficiales o inconsistencia entre TFDS y la referencia Hugging Face;
- retirar el estado `candidate-hold` o cambiar derechos/privacidad/atribución a aprobado sin nueva revisión;
- marcar cualquier documento como importado, aceptado, elegible para entrenamiento o producto;
- añadir conteos por tag sin evidencia exacta.

Los contadores aprobados siguen siendo tres fuentes; mC4 no aparece en `sources`, `importedSources` o `sourceCoverageMatrix`, no reduce las brechas y no cambia G-DATA-30/G-EXTRACT-30.

## Pruebas

```bash
node --test 2/tests/external-training-coverage-audit.test.mjs
npm --prefix 2 test
npm --prefix 2 run audit:external-training-coverage
```

El estado `hold` solo podría levantarse tras revisar términos, derechos por documento, procedencia, privacidad, atribución y utilidad narrativa, seguido de una nueva importación con recibos verificables. Hasta entonces, no se descarga ni se entrena con mC4.
