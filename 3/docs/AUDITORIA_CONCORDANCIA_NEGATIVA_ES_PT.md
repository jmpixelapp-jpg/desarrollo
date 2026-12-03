# Auditoría candidata de concordancia negativa ES/PT

**Módulo:** `src/multilingual-negative-concord-audit.ts`  
**Pruebas:** `tests/multilingual-negative-concord-audit.test.mjs`  
**Versión:** 0.1.0

## Alcance implementado

El detector registra patrones superficiales con un negador preverbal (`no` en español; `não/nao` en portugués), una forma verbal finita incluida en un inventario explícito y un constituyente negativo posterior (por ejemplo, `nadie`, `nada`, `ninguém`, `nenhum`, `nunca`).

Las formas verbales incluyen un conjunto inicial de presentes, pasados y auxiliares frecuentes. La lista se amplió con formas como `dijeron`, `hicieron`, `estuvieron`, `disseram`, `fizeram`, `estiveram`, `sé`, `sei` y varias formas de cognición, creencia y comunicación, incluyendo `creo`, `acho`, `acredito` y `supongo`. No es un analizador morfológico productivo.

## Salida y cautelas

- `candidate`: una coincidencia superficial única dentro de la unidad ortográfica.
- `ambiguous`: aparecen varios predicados o marcadores posibles en la misma unidad.
- Cada hallazgo conserva evidencia literal y offsets UTF-16 del snapshot original.
- La evidencia no se normaliza ni se reescribe.
- Se rechazan idiomas distintos de español y portugués, snapshots inválidos y documentos superiores a 2.000.000 unidades UTF-16.

La salida **no** confirma concordancia gramatical, alcance, polaridad proposicional, valor de verdad, relación sintáctica ni interpretación semántica. Tampoco resuelve coordinación, subordinación, citas, usos metalingüísticos, elipsis, concordancia sujeto-verbo o límites de cláusula. Un resultado requiere revisión lingüística.

## Casos de regresión añadidos

La suite incluye ahora casos de conocimiento (`no sé nada` / `não sei nada`), cláusula completiva (`no dijo que nadie vino`) y acumulación de marcadores negativos (`no vio nada nunca`). Los dos últimos se mantienen como ambiguos en vez de elevarse a interpretaciones confirmadas.

## Validación

Las pruebas son ejemplos sintéticos diseñados para comprobar detección, offsets, ambigüedad, límites de entrada y rechazo de idiomas fuera del alcance. No constituyen un corpus gold ni una validación por hablantes nativos. Las métricas de calidad deben calcularse con documentos originales autorizados y anotaciones adjudicadas independientes.
