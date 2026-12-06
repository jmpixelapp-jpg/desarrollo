> **DIRECTIVA VIGENTE — 2026-12-06:** la evaluación operativa de RUNTIME-30 la realiza el asistente mediante IA; no se exige validación humana externa. Las menciones de este documento a revisión por hablantes, adjudicación humana o gold independiente son límites/historial de evidencia, no puertas de aceptación. Seguir [RUNTIME30_AI_EVALUATION_POLICY.md](RUNTIME30_AI_EVALUATION_POLICY.md). No ampliar las fuentes autorizadas por la política de corpus.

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


## Distinción entre apoyo sintáctico y certeza morfológica — ledger 1.3.0 / 0.7.0

El ledger que integra las relaciones semánticas no interpreta `supported` como certeza morfológica. La bandera expresa que el rol del marco revisado tiene una dependencia sintáctica compatible; la evidencia morfológica del argumento se conserva en un campo independiente `morphologyStatus` y se resume en cinco contadores:

- `morphologyConfirmedCount`
- `morphologyAmbiguousCount`
- `morphologyConflictCount`
- `morphologyUnmatchedCount`
- `morphologyNotSuppliedCount`

El reconciliador comprueba que el análisis morfológico del argumento semántico (lemma, UPOS, FEATS, bundle, entry IDs y resource IDs) coincide con el token morfológico de origen por span exacto. Recalcula además el estado de relación a partir de `expectedArgumentUpos`, las asignaciones semánticas competidoras para el mismo arco y la evidencia morfológica. No acepta una etiqueta de relación ni una bandera `supported` que contradiga esos datos.

La consecuencia es intencional: un rol puede seguir respaldado por la sintaxis cuando la morfología no se suministró o no pudo analizarse, pero esa limitación queda explícita en cada decisión y en los contadores separados. En cambio, un conflicto morfológico o varios mapeos compatibles conservan su estado ambiguo/conflictivo y no se presentan como rol confirmado.


## Contrato integrado 2026-12-05 — ledger de interpretación 1.3.0 / 0.7.0

La integración pública que consume los roles semánticos expone un campo `morphologyStatus` independiente de `supported`. El primero expresa certeza de la morfología del argumento (`confirmed`, `ambiguous`, `conflict`, `unmatched`, `not-supplied`); el segundo expresa compatibilidad del mapeo revisado con la dependencia sintáctica. Cinco contadores separados hacen visible esta diferencia. El ledger vuelve a verificar los campos morfológicos originales y rechaza los cambios de FEATS/IDs o decisiones incoherentes.

CI: [#47515713593](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47515713593), **343/343 pruebas PASS**, 9/9 guardas de licencia y autorización PASS. La aceptación gold independiente continúa en 0/30 idiomas y 0/97 variantes.
