> **POLÍTICA VIGENTE — 2026-12-06:** este módulo mide recuperación de candidatos y no es la puerta de aceptación lingüística de RUNTIME-30. No se exige revisión humana externa. La evaluación funcional de las cinco capas la asume el asistente mediante IA conforme a [RUNTIME30_AI_EVALUATION_POLICY.md](RUNTIME30_AI_EVALUATION_POLICY.md). Los resultados de este módulo no deben confundirse con evaluación completa del idioma.

# LNG-003B/C — evaluador estratificado de candidatos lingüísticos

**Módulo:** `src/language-candidate-evaluation.ts`  
**API:** `evaluateLanguageCandidateDataset(input)`  
**Versión:** 1.1.0  
**Estado:** harness de evaluación estratificada validado por CI; no detector ni calibrador automático.

## Propósito

Medir si la capa LNG-003A incluye las etiquetas gold entre sus candidatos en un conjunto de ejemplos etiquetados y con derechos revisados. Esta evaluación permite cuantificar cobertura de candidatos, omisiones y amplitud de la lista antes de diseñar una decisión de idioma.

## Contrato del conjunto

Cada dataset declara identificador, versión, procedencia, derechos revisados y fixtures. Cada fixture tiene identificador único, fuente documental con identidad/revisión/bloque/offsets UTF-16, tipo (single-language, mixed-language o unknown) y una lista de idiomas base gold. Puede declarar `limits` para ajustar el presupuesto del preclasificador LNG-003A en ese fixture; esos límites se validan y se reenvían sin reinterpretarlos. Los fixtures unknown usan una lista gold vacía. Las etiquetas gold se validan contra el catálogo de 30 idiomas.

La operación exige rightsReviewed: true como atestación del llamador; no sustituye la revisión documental/legal del corpus. No incorpora, descarga ni persiste datos externos.

## Métricas

- **Candidate recall:** proporción de etiquetas gold que aparecen en la lista de candidatos.
- **Candidate precision (global y por idioma):** proporción de candidatos emitidos que corresponden a etiquetas gold, medida solo en fixtures single/mixed etiquetados. No equivale a precisión de una detección final.
- **Sobreinclusión etiquetada:** candidatos no gold contados solo en fixtures con etiquetas gold completas. Los fixtures unknown quedan fuera de esta razón para no tratarlos como negativos completos.
- **Macro candidate recall:** promedio por idioma entre las lenguas que sí tienen ejemplos etiquetados.
- **Mixed complete retrieval:** proporción de fixtures mixtos para los que se recuperan todas las etiquetas gold.
- **Mean candidate count:** amplitud media de la lista entregada.
- **Non-expected candidate occurrences:** candidatos que no están en el conjunto gold. Es una medida de sobreinclusión, no una tasa definitiva de falsos positivos.
- **Unknown fixture candidate rate:** proporción de fixtures unknown en los que aparecen candidatos; orienta revisión de ambigüedades.
- **Per-language recall:** soporte, recuperaciones, omisiones y hits por escritura/marcador para cada idioma; se usa null cuando no hay ejemplos.

El resultado expone `languageAssignmentCount: 0`. No produce probabilidades, confianza, etiquetas finales ni umbrales. `candidatePrecision` es una métrica de recuperación de etiquetas dentro del conjunto gold, no una medida de precisión del detector final.

## Límites y presupuestos

- Máximo 500 fixtures y 2 Mi unidades UTF-16 agregadas por dataset.
- Cada fixture reutiliza los límites del preclasificador LNG-003A; puede fijar límites más estrictos por fixture, y su agotamiento se propaga como `partial`.
- El evaluador no entrena ni altera el preclasificador ni estima la calidad de una traducción. No sustituye la evaluación funcional por IA definida en la política vigente.
- Los resultados solo son representativos si el corpus cubre variantes, escrituras, géneros, longitudes, formatos y casos ambiguos de forma adecuada.

## Estratificación (LNG-003C)

Cada fixture puede incluir `strata.format` (`txt`, `markdown`, `epub`, `pdf`, `docx` u `other`) y `strata.genre` como etiquetas aportadas por el corpus. No se deduce el formato del texto plano ni se considera el género una verdad independiente: son metadatos declarados y se validan por tipo y longitud.

El evaluador deriva dimensiones observables: banda de longitud desde `source.text.length` en unidades UTF-16 (short ≤ 1.024; medium 1.025–10.240; long > 10.240), códigos de escritura Unicode observados y flujo direccional reportado por LNG-003A. Cada grupo informa soporte, recall, precisión gold y tasa de candidatos en fixtures unknown. Los fixtures unknown quedan fuera de los denominadores gold, también dentro de cada estrato. Los grupos se devuelven ordenados de forma determinista.

No se estratifica aún por variante: LNG-003A no las identifica, y fingirlo falsearía las métricas. Tampoco se debe interpretar escritura ni dirección como idioma.

## Estado

La suite focalizada prueba recall y precisión de candidatos single/mixed, exclusión de unknown de las métricas gold, validación de derechos/procedencia, etiquetas, tipos de fixture, presupuestos globales y por fixture, propagación de parcialidad, fuentes inválidas, determinismo e inmutabilidad. LNG-003C añade regresiones de agregación por formato/género, longitud real, escritura/dirección y rechazo de metadatos no admitidos. La calibración real requiere corpus autorizados y resultados por lengua, variante, escritura, formato y género antes de definir cualquier umbral.


## Validación del harness — 2026-11-30

CI [#46363075309](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46363075309), commit `ed0c0d90ffb5749c068dd866e87f6a6ed11b2f61`: typecheck/build de las áreas 1/2/3; Área 1 488/488, Área 2 473/473, Área 3 863/863 e integración cruzada 18/18, todo aprobado. Se validaron la salida determinista, las métricas gold, la separación unknown, los límites de dataset/fixture y la propagación partial.

**Estado:** harness validado; detección lingüística no validada. No hay corpus representativo incorporado ni calibración por variante, género, formato o longitud. La salida del preclasificador sigue siendo `und`.


## Alcance de las métricas estratificadas

Las métricas por estrato son diagnósticos para localizar sesgos o lagunas del conjunto. No constituyen validación externa: la calidad del resultado depende de las etiquetas gold y de la representatividad de cada grupo. Un grupo sin muestras etiquetadas informa recall/precision `null`; un grupo sin fixtures unknown informa tasa unknown `null`.


## Validación LNG-003C — 2026-11-30

CI [#46364095452](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46364095452) sobre snapshot `81a66c0311618bd2209c96f50f87ae1a447e4e2a`: typecheck/build 1/2/3 y suites Área 1 491/491, Área 2 473/473, Área 3 864/864, integración 18/18, todo aprobado. En Área 1 también concluyeron los cuatro benchmarks del lector con rangos contiguos y un máximo de un fragmento pendiente.

El resultado valida la implementación de métricas estratificadas y sus controles, no la exactitud lingüística sobre un corpus representativo. Las pruebas usan fixtures sintéticos; no se incorporó corpus externo. El preclasificador mantiene `und`, no evalúa variantes y no asigna idioma.
