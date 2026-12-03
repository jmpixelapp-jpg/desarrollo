# Auditoría de desacuerdos entre anotaciones gold (0.1.0)

Área: `3/` — COMPRENSIÓN-30.

## Propósito

`auditMultilingualGoldAnnotationDisagreements` agrupa juicios independientes por unidad, documento, idioma, variante, tarea y span UTF-16 exacto. Distingue tres estados: referencias de anotador insuficientes, acuerdo literal y desacuerdo literal.

## Salida

Conserva IDs originales, referencias de anotadores y todas las etiquetas observadas. Ordena grupos y valores de forma determinista. Rechaza IDs duplicados, referencias vacías y spans inválidos.

## Salvaguardas

No elige etiquetas ganadoras, no modifica anotaciones originales, no autentica independencia humana, no valida corrección lingüística y no sustituye adjudicación. La coincidencia de spans es exacta; los spans alternativos se mantienen en unidades separadas para evitar fusionar evidencia distinta.

## Pruebas

Siete pruebas cubren desacuerdo, acuerdo, duplicación por un mismo anotador, separación por span/variante, IDs duplicados, entradas inválidas y entrada vacía. Ejecutar en `3/`: `npm run typecheck` y `npm test`. No declarar PASS sin CI o ejecución local verificable.
