# RUNTIME-30 — intake de validación humana para 30 idiomas y 97 variantes

**Área:** 1 — RUNTIME-30
**Contrato:** esquema de informe 1.1.0; entradas de caso/revisión/adjudicación 1.0.0
**Estado inicial de la entrega:** implementación y regresiones añadidas en rama; CI pendiente.

## Alcance verificable

El intake genera y audita una matriz de **30 idiomas base × 97 tags BCP 47 exactos × 5 dimensiones**, equivalente a **485 combinaciones variante/dimensión**. Los tags no se reconstruyen mediante fallback: la allowlist procede del catálogo exacto de RUNTIME-30 (`LANGUAGE_CATALOG`), que mantiene los tags aceptados y su idioma base. Esto incluye, por ejemplo, `es-MX`, `zh-Hant-TW`, `nb`, `nn` y `ta-SG`.

Las cinco dimensiones revisadas son:
1. Morfología.
2. Sintaxis.
3. Sentido contextual.
4. Relaciones semánticas.
5. Pragmática y adecuación cultural.

El intake conserva la separación entre idioma base y variante exacta. Una revisión de `es` no cubre `es-MX`; una revisión de `zh-Hant-TW` no cubre `zh-Hans-CN`. Los tags no catalogados o con extensiones privadas no se aceptan como equivalentes.

## Flujo de operación

Los registros de caso, revisión y adjudicación usan JSONL. Cada caso identifica `caseId`, `languageTag`, `dimension`, `inputText`, `expectedValue` y `sourceReference`. Cada caso requiere dos revisiones independientes con referencias separadas de competencia, conocimiento de variante y evidencia de revisión. Un tercer adjudicador distinto debe cerrar la adjudicación.

Comandos:

- Pruebas específicas: `npm --prefix 1 run verify:runtime-30-human-validation-intake`.
- Auditoría de un lote: `npm --prefix 1 run audit:runtime-30-human-validation -- --cases=CASES.jsonl --reviews=REVIEWS.jsonl --adjudications=ADJUDICATIONS.jsonl --output=REPORT.json`.

La matriz agrega 485 filas. El objetivo operativo mínimo configurado es 50 casos con consenso pendiente de autenticación externa para cada combinación variante/dimensión; el reporte expone faltantes y desacuerdos por combinación.

## Qué acredita y qué no

El auditor valida el esquema, el tag exacto, la dimensión, referencias de competencia/variante, independencia declarada, slots, duplicados, fechas, doble revisión y adjudicación. No autentica identidad civil, credenciales profesionales, competencia nativa ni independencia real. Por ello, incluso un consenso completo conserva `humanValidationStatus=pending-external-review` o `speakerValidation.status=not-certified` hasta completar autenticación externa.

Las pruebas sintéticas demuestran el contrato del intake y la matriz de cobertura, no precisión lingüística. No se incrementan los contadores de idiomas o variantes aceptados, no se crean datos gold y no se habilita la aceptación productiva por el mero hecho de completar el formulario.

## Regresión nueva

La suite comprueba:
- las 97 etiquetas exactas derivadas del catálogo de 30 idiomas;
- 485 filas de la matriz;
- variantes regionales y tags de noruego que se resuelven al idioma base correcto;
- rechazo de tags no autorizados aunque cumplan la gramática BCP 47;
- doble revisión, adjudicación separada y bloqueo por falta de autenticación externa.

