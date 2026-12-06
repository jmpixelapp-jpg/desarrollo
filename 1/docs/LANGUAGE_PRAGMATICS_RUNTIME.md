> **DIRECTIVA VIGENTE — 2026-12-06:** la evaluación operativa de RUNTIME-30 la realiza el asistente mediante IA; no se exige validación humana externa. Las menciones de este documento a revisión por hablantes, adjudicación humana o gold independiente son límites/historial de evidencia, no puertas de aceptación. Seguir [RUNTIME30_AI_EVALUATION_POLICY.md](RUNTIME30_AI_EVALUATION_POLICY.md). No ampliar las fuentes autorizadas por la política de corpus.

# RUNTIME-30 — expresiones idiomáticas, actos de habla y pragmática

**Módulo:** `src/language-pragmatics.ts`  
**Integración:** `processLanguageDocument(input)` → perfiles pragmáticos  
**Contrato:** 1.0.0 · **Motor:** 0.4.0  
**Estado:** reconocimiento de patrones revisados y evidencia contextual; no atribuye intención privada al hablante.

## Entrada y reconocimiento

El cargador `loadApprovedLanguagePragmaticsFromPackage` admite recursos propios, aprobados y verificados para el tag BCP-47 exacto. Cada entrada declara una expresión, tipo (idioma, expresión figurativa, acto de habla, marcador discursivo, cortesía o pista de ironía), interpretación, lectura literal cuando corresponde, registro, nota cultural opcional, pistas positivas/contradictorias y mínimos de evidencia.

Las expresiones se agrupan por Unicode full case folding sensible al locale antes de localizar coincidencias. Dos grafías que solo difieren por mayúsculas/minúsculas permanecen en el mismo grupo, por lo que interpretaciones rivales pueden quedar ambiguas en vez de perderse por orden del recurso. Los spans se proyectan al texto original mediante límites de grafema.

Al cargar un patrón, las pistas positivas y contradictorias deben ser únicas tras el mismo plegado. Por ejemplo, `secret` y `SECRET` no se aceptan como dos evidencias diferentes. Esto evita aumentar artificialmente los aciertos.

## Interpretación con margen mínimo — motor 0.4.0

La puntuación resta pistas contradictorias a las positivas. Una entrada solo es elegible si alcanza `minimumEvidenceHits` y conserva puntuación positiva. El recurso puede declarar `minimumScoreMargin` (entero de 1 a 8; por defecto 1). El reconocimiento requiere que la ventaja del mejor patrón sobre el siguiente alcance el mayor margen que exijan ambos. Cuando no se alcanza, la expresión queda `ambiguous`, con interpretación `undetermined`, y no se elige la lectura más débil por orden de archivo.

Si la expresión aparece sin pistas suficientes, permanece como `candidate`. Solo cuando hay un patrón elegible con margen suficiente se marca `recognized`. Las categorías figurativas conservan por separado lectura figurada y literal.

## Límites

La detección se restringe al bloque/oración procesado y a las expresiones/pistas incluidas en el paquete exacto. No infiere ironía, cortesía o intención desde la frase aislada, no extrapola notas culturales a otras variantes, no traduce y no aplica conocimiento pragmático abierto. La naturalidad y adecuación cultural necesitan revisión por hablantes competentes.

## Pruebas

`tests/language-pragmatics.test.mjs` comprueba expresiones con capitalización equivalente, rechazo de pistas duplicadas tras el plegado, evidencia insuficiente, ambigüedad y el nuevo margen de evidencia. Los fixtures verifican el contrato técnico; no son gold ni aceptación lingüística.


## Integración RUNTIME-30: idioms, pragmática cultural y contexto adyacente

El adaptador especialista expone por separado las capas `pragmatics`, `idioms` y `cultural-pragmatics` a partir de `approvedPragmaticsEntries`:
- `idioms` conserva solo patrones revisados `idiom` y `figurative-expression`, con sus ocurrencias, alternativas y evidencia contextual.
- `cultural-pragmatics` conserva únicamente `culturalNote` explícitas o registros marcados como `region-marked`, junto con recurso, SHA-256, referencia de fuente, revisión y locale. Nunca generaliza una nota a toda una comunidad.
- `pragmatics` conserva la lectura completa de actos de habla, marcadores discursivos, cortesía e ironía.

La solicitud del motor especialista puede incluir `contextBefore` y `contextAfter`. Se incorporan al documento de análisis solo si el conjunto cabe en el límite UTF-16 de la capa; de lo contrario se omiten y se informa el motivo. Los spans de evidencia se recortan al texto objetivo y se normalizan a sus offsets. El contexto aportado se trata como perteneciente al mismo `languageTag`; el runtime no detecta automáticamente mezcla de locales.

La ausencia de recursos exactos por variante produce `unavailable`/abstención. Un recurso disponible sin coincidencias produce una evaluación sin match, no una afirmación de que la expresión o matiz no exista en el idioma.
