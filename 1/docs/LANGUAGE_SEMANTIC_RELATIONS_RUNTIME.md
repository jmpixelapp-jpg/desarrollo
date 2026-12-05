# RUNTIME-30 — marcos y roles semánticos sobre dependencias explícitas

**Módulo:** `src/language-semantic-relations.ts`  
**Integración:** `processLanguageDocument(input)` → perfiles de relaciones semánticas  
**Schema de entrada JSONL:** 1.0.0 · **Schema de resultado:** 1.1.0 · **Motor:** 0.3.0  
**Estado:** mapeo conservador de dependencias anotadas a roles semánticos revisados; no infiere árboles ni participantes ausentes.

## Entrada y alcance

El cargador `loadApprovedLanguageSemanticRelationsFromPackage` admite recursos JSONL propios, aprobados para la variante BCP-47 exacta y verificados por manifiesto, tamaño, UTF-8 y SHA-256. Cada fila declara el lema del predicado, un marco y uno o varios mapeos de relación sintáctica a rol semántico con los UPOS permitidos del argumento.

El motor solo procesa los arcos de dependencia presentes en el candidato sintáctico de la misma oración. Los argumentos no anotados no se inventan. La forma léxica del predicado se compara mediante Unicode full case folding sensible al locale (incluido el modo turco para `tr`), conservando el lema y el span originales en la evidencia.

## Conservación de lecturas competidoras — motor 0.3.0

Para cada arco dependiente/cabeza, el motor recoge todos los mapeos de la entrada que declaran esa relación. Después compara el UPOS del argumento con `expectedArgumentUpos`:
- si hay exactamente un mapeo compatible, se evalúa la evidencia morfológica y sintáctica;
- si hay más de uno compatible, se conservan todos y cada lectura queda `mapping-ambiguous`, con `supported: false`;
- si ninguno es compatible, se informan los mapeos declarados como conflicto sintáctico en lugar de ocultarlos.

El resultado 1.1.0 incluye `ambiguousRelationCount`. Un mapeo múltiple no se convierte en una relación soportada ni en estado completo por selección arbitraria. La reconciliación documental recoge `mapping-ambiguous` como hallazgo parcial.

La evidencia morfológica compara el token por span y texto exactos. Una morfología ausente o no coincidente no se convierte en confirmación; las lecturas homógrafas se conservan.

## Estados y límites

Los estados distinguen soporte sintáctico, confirmación/ambigüedad/conflicto morfológico, incompatibilidad sintáctica y mapeo semántico ambiguo. El motor no genera dependencias, no infiere agente/paciente/causa/experimentante, no deduce causalidad entre oraciones y no sustituye la anotación de marcos propia de cada idioma.

La cobertura de marcos depende de recursos aprobados por variante y de sus anotaciones. La comprobación estructural y la doble referencia de revisión no acreditan que el rol sea lingüísticamente correcto; la aceptación requiere revisión competente y adjudicación independiente.

## Pruebas

`tests/language-semantic-relations.test.mjs` comprueba dependencias explícitas, no invención de argumentos, conflictos y mapeos múltiples compatibles. Una nueva regresión usa `predicateLemma: "OPEN"` frente al lema sintáctico `open` y verifica que la coincidencia sensible al locale encuentre el marco sin alterar el texto fuente. Los tests son sintéticos, no gold.
