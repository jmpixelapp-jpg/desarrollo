# RUNTIME-30 — reconciliación interlingüística y preservación de ambigüedad

**Fecha:** 2026-12-05 (America/Sao_Paulo)  
**Rama:** `main`  
**Ámbito:** `1/` — RUNTIME-30  
**Módulo central:** `src/language-interpretation-reconciliation.ts`  
**Schema/motor vigentes:** 1.2.0 / 0.6.0  
**Política de corpus:** no se usaron textos externos en este cambio.

## Objetivo

Mejorar el punto de integración de las cinco capas para que no descarte evidencia competidora ni acepte decisiones que contradigan los candidatos de origen. La reconciliación debe preservar estados ambiguos, conflictos y spans originales; nunca elegir una lectura por el orden de llegada.

## Cambios funcionales

### 1. Morfología y sintaxis: lecturas alternativas preservadas

- Antes, al consolidar tokens sintácticos de varios candidatos, el ledger agrupaba los que tenían el mismo span y forma, pero conservaba únicamente el primer lema y UPOS.
- Ahora agrupa las lecturas distintas por span y cuenta los tramos con más de una lectura revisada de lema/UPOS.
- La nueva cobertura `syntax.ambiguousTokenAnalysisCount` registra esos tramos; el hallazgo `syntax-token-analysis-ambiguous` conserva su span UTF-16.
- Si se presentan varios candidatos sintácticos, aunque el estado recibido diga `analyzed`, la reconciliación permanece parcial. Un estado del caller no puede ocultar candidatos competidores.
- La reconciliación valida IDs únicos de candidato/token, referencias de dependencias, offsets, texto fuente, lemas y UPOS básicos antes de contar evidencia.

### 2. Morfología: no se sobrescriben spans repetidos

- Los tokens morfológicos deben declarar offsets válidos dentro del recurso, texto fuente coincidente, estado permitido y lista de candidatos coherente.
- Dos filas morfológicas no pueden ocupar el mismo span/forma. El ledger devuelve `duplicate-morphology-token-source-span` en lugar de sobrescribir una lectura con otra.
- Las lecturas homógrafas siguen representándose como varios candidatos dentro de un solo token, que es el contrato correcto.

### 3. Significado contextual: selección comprobada

- Un sentido solo se acepta como `resolved` cuando `selectedSenseId` existe entre los candidatos de esa ocurrencia.
- Una salida `ambiguous` exige al menos dos candidatos y no puede señalar un sentido seleccionado.
- `abstained` tampoco puede exponer una selección.
- Las decisiones incoherentes se rechazan con `contextual-sense-decision-inconsistent`.

### 4. Relaciones gramaticales y semánticas

- La reconciliación mantiene la comprobación exacta de los arcos sintácticos, dependiente, cabeza y spans.
- La ambigüedad sintáctica no desaparece porque un mapeo gramatical o un marco semántico haya llegado primero; el ledger conserva sus estados parciales y conflictos.
- Las dependencias malformadas o que apuntan a tokens inexistentes se rechazan antes de emitir cobertura.

### 5. Modismos, pragmática y matices culturales

- Una expresión solo se acepta como `recognized` si `selectedEntryId` coincide con un patrón incluido en los candidatos.
- Los estados `ambiguous` y `candidate` deben llevar selección nula e interpretación indeterminada.
- Las notas culturales y los registros siguen siendo datos contextualizados del recurso revisado, no generalizaciones sobre una comunidad.
- Una selección incoherente se rechaza con `pragmatic-decision-inconsistent`.

### 6. Frontera segura de integración

El export público `reconcileLanguageInterpretationEvidence` ahora envuelve la reconciliación interna. Las listas ausentes o estructuras anidadas malformadas de morfología, sintaxis, relaciones gramaticales, contexto, roles semánticos o pragmática se convierten en una respuesta tipada `rejected` (`invalid-layer-result-structure`), en lugar de propagar una excepción no controlada.

## Contrato y pruebas

- Esquema de salida: `LANGUAGE_INTERPRETATION_RECONCILIATION_SCHEMA_VERSION = 1.1.0`.
- Motor: `LANGUAGE_INTERPRETATION_RECONCILIATION_ENGINE_VERSION = 0.3.0`.
- Se añadió `tests/language-interpretation-reconciliation.test.mjs` coverage para lecturas sintácticas alternativas, spans morfológicos duplicados, decisiones contextuales/pragmáticas incoherentes, y arrays malformados de las seis salidas de evidencia.
- El comando dedicado `npm run verify:runtime-30` ahora incluye también `language-interpretation-reconciliation.test.mjs`.

## Verificación CI

Run [47499543420](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47499543420) terminó `success`:
- TypeScript type-check y build: PASS.
- Parseo de entrypoints legacy sin ejecutarlos: PASS.
- Guardas de autorización/licencia y hard-stops: PASS.
- Regresiones RUNTIME-30: **296/296 aprobadas, 0 fallidas**.
- Controles de permiso/procedencia: **9/9 aprobados**.

La suite completa Área 1 [47499544639](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47499544639) seguía en ejecución al crear este documento. No se presenta todavía como PASS. La adquisición temporal de literatura CC0/dominio público tiene un workflow separado; este cambio no descarga ni procesa texto externo.

## Estado lingüístico y límites

- Estas pruebas son fixtures de contrato del proyecto; no son corpus gold ni revisión por hablantes.
- Se comprueba la coherencia de las capas suministradas para una oración, no comprensión lingüística abierta.
- La aceptación acreditada sigue en **0/30 idiomas y 0/97 variantes**.
- No se crea ni entrena ningún modelo, perfil estadístico, n-grama o dataset derivado. No se incorpora contenido externo al producto.

## Siguientes desarrollos simultáneos

1. Extender la auditoría del ledger para contrastar cobertura de spans y estados de todas las capas por oración/documento multilingüe.
2. Ampliar parsing sintáctico composicional más allá de plantillas exactas, conservando abstención y alternativas.
3. Ampliar paradigmas morfológicos específicos por sistema lingüístico sin derivar reglas no revisadas.
4. Aumentar evidencia contextual y pragmática por variante exacta, con umbrales y notas culturales revisadas.
5. Ejecutar gold por variante con dos revisores competentes independientes, adjudicación y autenticación externa antes de cambiar la aceptación.

## Actualización de contrato 1.2.0 / 0.5.0 — integridad morfológica de extremo a extremo

- Cada extremo de una dependencia gramatical entrega `morphologyAnalyses`, con todos los candidatos UPOS y sus FEATS revisados sin seleccionar una lectura por orden.
- El ledger compara las FEATS preservadas del dependiente y de la cabeza con el resultado morfológico original alineado por span UTF-16 y forma. Una diferencia, sustitución o ausencia del campo se refleja como `grammatical-morphology-evidence-mismatch` y convierte la relación en conflicto; la capa no sigue aceptando datos transformados como si fueran la evidencia fuente.
- Se añadieron pruebas positivas de conservación y regresiones negativas para FEATS alteradas o eliminadas. Esta comprobación valida procedencia/coherencia entre salidas; no certifica que la anotación morfológica original sea lingüísticamente correcta.
- El runtime documental publica la capacidad ampliada en schema 1.12.0 / engine 0.6.38. La CI que valida estos cambios está en ejecución al documentar esta actualización; se registrará el resultado terminal por separado.
- No se usaron textos de corpus externos en este cambio de código; el workflow de entrenamiento autorizado continúa separado.


## Actualización 2026-12-05 — motor de integridad contextual/pragmática 0.6.0

- La reconciliación vuelve a calcular el resultado esperado a partir de las pistas citadas, sus contadores, score, mínimo de evidencia y margen de decisión. Rechaza como inconsistente una selección resuelta/reconocida cuando las pistas realmente dejan empate, no alcanzan el mínimo o no superan el margen exigido.
- Cada pista se coteja contra el texto original del bloque y sus offsets UTF-16. También se verifican los límites de palabra Unicode (con las mismas excepciones para idiomas sin separación por espacios que usan los motores) y el máximo de distancia declarado entre la expresión y la pista.
- Los scores son contadores deterministas de evidencia revisada; no son probabilidades ni confianza calibrada. Esta mejora valida la consistencia de la evidencia suministrada, no la verdad lingüística de los recursos de origen.
- Versiones públicas vigentes: reconciliación schema 1.2.0 / engine 0.6.0; runtime documental schema 1.12.0 / engine 0.6.39.
- CI focalizada en la versión previa a las cuatro últimas regresiones: [#47514109574](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47514109574), build/type-check y políticas PASS, **335/335 pruebas PASS** y **9/9 controles PASS**. Las cuatro regresiones posteriores para distancia y margen están en el nuevo run #47514235720, pendiente al registrar esta actualización.
- No se descargaron ni utilizaron textos externos en este cambio del ledger. La adquisición y entrenamiento con las 30 fuentes autorizadas sigue separado.
- Aceptación lingüística gold/independiente: **0/30 idiomas, 0/97 variantes**.


## Verificación posterior — CI #47514235720

El contrato 1.2.0 / 0.6.0 queda comprobado por build/type-check, **339/339 regresiones aprobadas**, 0 fallos y **9/9 guardas de autorización/licencia aprobadas**. La batería incluye cambios/ausencia de FEATS, score incoherente, spans contextuales, límites Unicode, distancias máximas, mínimo de evidencia, empates y márgenes de selección. La salida semántica/pragmática solo se acepta cuando la decisión puede reconstruirse desde la evidencia original.

La validación independiente por hablantes continúa en **0/30 idiomas y 0/97 variantes**. El entrenamiento con fuentes externas está separado; esta CI no adquiere corpus.


## Integración morfosintáctica pública — CI #47514456807 / Área 1 #47514456778

La ruta `loadApprovedLanguageMorphologyFromPackage` → `processLanguageDocument` → `grammaticalRelationProfiles` conserva FEATS nominales y verbales en sus extremos. La prueba de las 30 locales verifica que `Number` llega al resultado público; el caso inglés verifica además `Case`, `Gender`, `Animacy`, `Definite`, `Aspect`, `Mood`, `Person`, `Tense`, `VerbForm` y `Voice`. Los fixtures no son gold y no sustituyen revisión humana. La CI de referencia terminó con **2.309/2.309 regresiones y 9/9 guardas PASS**; el workflow Área 1 completo y la matriz Node 26 3/3 también terminaron en success.


## Actualización 2026-12-05 — evidencia morfológica separada de soporte semántico

- El contrato del ledger de interpretación pasa a schema **1.3.0**, motor **0.7.0**. El runtime documental pasa a schema **1.13.0**, motor **0.6.40**.
- Cada decisión de rol semántico expone `morphologyStatus` por separado: `confirmed`, `ambiguous`, `conflict`, `unmatched` o `not-supplied`. Los contadores de cobertura registran los cinco estados sin confundirlos con `supportedRoleCount`.
- `supported` indica que el mapeo de rol está respaldado por un marco revisado y una dependencia sintáctica compatible. No significa por sí solo que la morfología esté confirmada; un rol puede estar apoyado por la sintaxis cuando el token morfológico no se suministró o quedó sin analizar.
- El ledger coteja las lecturas FEATS, lemas, UPOS, feature bundles, IDs y recursos del argumento semántico con el token morfológico original en el mismo span. También recalcula el estado del rol a partir de UPOS esperado, número de mapeos compatibles y estado morfológico, y comprueba la bandera `supported`. Si la evidencia cambió o el estado no concuerda, produce conflicto.
- Findings nuevos: `semantic-role-morphology-evidence-mismatch` y `semantic-role-decision-inconsistent`.
- CI focalizada previa al versionado final [#47515366290](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47515366290): **343/343 pruebas PASS**, 0 fallos, compilación/type-check PASS y **9/9 controles de autorización/licencia PASS**. La ejecución de validación del nuevo número de versión está pendiente.
- Estos cambios de código y sus fixtures sintéticos no adquirieron ni entrenaron corpus. La política de adquisición sigue limitada a `OWNER-CC0-PD-TRAINING-2026-12-05`.
- La aceptación independiente sigue en **0/30 idiomas y 0/97 variantes**.


## Actualización de contrato — RUNTIME-30 1.3.0 / 0.7.0 y runtime 1.13.0 / 0.6.40

El ledger de interpretación ahora separa explícitamente el respaldo sintáctico del rol y la certeza morfológica de su argumento. La decisión publica `morphologyStatus` (`confirmed`, `ambiguous`, `conflict`, `unmatched`, `not-supplied`) y la cobertura agrega un contador por estado. La reconciliación verifica las FEATS, lema, UPOS, feature bundle, IDs de entrada y recursos del argumento contra el token morfológico original del mismo span, y recalcula el estado y la bandera `supported` a partir de UPOS esperados, mapeos competidores y morfología.

CI de esta versión: [#47515713593](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47515713593), build/type-check PASS, **343/343 pruebas PASS**, **9/9 guardas PASS**. La suite completa de Área 1 #47515713606 sigue en ejecución; gold independiente permanece 0/30 y 0/97.
