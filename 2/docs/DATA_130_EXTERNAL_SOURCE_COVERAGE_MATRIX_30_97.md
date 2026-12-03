# DATA-130 — matriz de cobertura externa por idioma y tag (30/97)

**Área:** 2 — adquisición de corpus auxiliar.  
**Fecha:** 3 de diciembre de 2026.  
**Estado:** integrado en `main` mediante PR #205, commit `8fc8ec35246570558665da8659be1ba37b9eb7c3`; CI específica y transversal en `success`.  
**Separación:** ninguna fuente externa se mezcla con DATA-30, el corpus literario o el runtime.

## Problema

El auditor anterior devolvía contadores por fuente y una cobertura combinada 30/97. No dejaba visible, en una misma fila por idioma/tag, si la evidencia procedía de texto CC0 realmente importado, un paquete listado en un catálogo o un tag exacto de Common Corpus atestado en un recibo privado. Eso podía llevar a interpretar una frase Tatoeba en el idioma base como cobertura de una variante regional.

## Cambio

El reporte `auditExternalTrainingCoverage()` añade `sourceCoverageMatrix` con dos tablas:

- `byBaseLanguage`: 30 filas con conteo Tatoeba exacto, estado de volumen/prototipo, tags Common Voice publicados por página individual o por listado, membresía de importación Common Voice y conteo PleIAs cuando existe un recibo privado.
- `byTargetTag`: 97 filas con base, evidencia exacta de catálogo Common Voice, membresía en un recibo de importación, conteo PleIAs por tag y campos nulos explícitos cuando Tatoeba/Common Voice no proporcionan recuento documental exacto por tag.

## Reglas anti-inferencia

1. Tatoeba exporta código de idioma base, no tag regional. Su número se muestra como dato base y `tagSpecificSentenceDocuments` permanece `null`; nunca se copia a `en-US`, `pt-BR`, `nb-NO` u otra región.
2. Una página individual o un listado Common Voice solo prueba evidencia pública del catálogo. No incrementa documentos importados ni la cobertura de producto.
3. La cobertura exacta de PleIAs solo aparece cuando el recibo de preparación privado se valida; sin recibo, los 97 contadores por tag permanecen en cero.
4. Un candidato excluido por versión no equivalente se conserva visible en la fila de su tag, pero nunca cuenta como evidencia v27 ni como importación.
5. “Ausente” significa ausente del snapshot/fuente concreto, no inexistente en Internet ni ausencia de corpus en todas las fuentes posibles.

## Evidencia del snapshot actual

| Fuente | Resultado de adquisición/descubrimiento | Límite |
|---|---|---|
| Tatoeba CC0 | 86.952 frases en 20 idiomas base; 5 perfiles provisionales; 15 idiomas con volumen bajo; 10 ausentes en este export | No tiene cobertura de tag regional; 10 ausentes no son ausencia universal |
| Common Voice v27 | página individual Thai `th`; listados Norwegian `nb-NO` y `nn-NO` | 0 frases descargadas/importadas; dos tags sin página individual en este snapshot |
| PleIAs Common Corpus | definición autorizada con filtro de licencia por documento | Sin recibo privado local; 0 documentos y 0 tags demostrados por el auditor actual |

## Pruebas

`external-training-coverage-audit.test.mjs` comprueba las 30 y 97 filas, conserva `null` para datos no proporcionados por fuente, distingue página de dataset/listado, evita inferir `en-US` a partir de `en`, y muestra el candidato coreano v25 como excluido.

```bash
node --test 2/tests/external-training-coverage-audit.test.mjs
npm --prefix 2 test
npm --prefix 2 run audit:external-training-coverage
```

El resultado global permanece `incomplete`; DATA-30, G-DATA-30/G-EXTRACT-30 y COMPRENSIÓN-30 no cambian de estado.
