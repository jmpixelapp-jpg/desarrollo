> **DIRECTIVA VIGENTE — 2026-12-06:** la evaluación operativa de RUNTIME-30 la realiza el asistente mediante IA; no se exige validación humana externa. Las menciones de este documento a revisión por hablantes, adjudicación humana o gold independiente son límites/historial de evidencia, no puertas de aceptación. Seguir [RUNTIME30_AI_EVALUATION_POLICY.md](RUNTIME30_AI_EVALUATION_POLICY.md). No ampliar las fuentes autorizadas por la política de corpus.

# RUNTIME-30 — plantillas sintácticas exactas: dependencias, constituyentes y cláusulas

**Módulo:** `src/language-syntax.ts`  
**Integración:** `processLanguageDocument(input)` → `syntaxProfiles`  
**Contrato:** `1.1.0` · **Motor:** `0.4.0`  
**Estado:** primera ruta sintáctica ejecutable, conservadora y conectada al runtime. No es un parser productivo general. Motor `0.3.0`.

## Qué ejecuta

La API acepta `approvedSyntaxEntries` únicamente desde `loadApprovedLanguageSyntaxFromPackage`. El cargador valida un manifiesto propio de familia `syntax`, recurso JSONL, variante BCP-47 exacta, estado de revisión, procedencia, tamaño, UTF-8 y SHA-256 real de los bytes.

Cada entrada describe una oración completa y puede aportar uno de tres tipos de anotación:

- **Árbol de dependencias:** tokens con offsets UTF-16 relativos, lema, UPOS y una dependencia por token. Se validan IDs consecutivos, spans que coinciden con la fuente, un único nodo raíz, ausencia de ciclos y conexión de todos los tokens.
- **Constituyentes:** spans con rol gramatical explícito, por ejemplo sujeto, núcleo verbal, objeto directo o modificador. Se conserva el rol y el texto fuente; el runtime no inventa tokens ni dependencias que no estén anotados.
- **Relaciones entre cláusulas:** spans de cláusulas principal/subordinada, etiqueta de relación (por ejemplo temporal, causal o concesiva) y conector cuando el borrador lo identifica.

Las tres estructuras pueden combinarse en una anotación híbrida. Cada span se comprueba contra la oración literal y se normaliza por offset UTF-16 ascendente. El orden original de las filas de spans no tiene que estar ordenado. Se admiten spans totalmente anidados para representar jerarquías de constituyentes o cláusulas; se rechazan spans cruzados (solapamiento parcial no jerárquico).

Cuando una oración coincide exactamente con una plantilla aprobada, el runtime devuelve los datos con spans absolutos. Las lecturas múltiples se conservan como ambiguas.

Como segunda ruta, una entrada de esquema `1.1.0` puede declarar explícitamente `generalizationMode: "same-lemma-upos-sequence"`. Solo entonces, y solo si llega una salida morfológica aprobada para el mismo tag exacto, se permite reutilizar el árbol en otra flexión que conserve **la misma secuencia de lemas y UPOS**. Se requieren al menos tres tokens léxicos, un análisis morfológico único por token, cobertura de todos los caracteres léxicos, puntuación en las mismas fronteras y una proyección válida de dependencias y spans. La salida registra `matchMode: "morphology-lemma-upos-sequence"` y adjunta a cada token la procedencia y FEATS de la evidencia morfológica.

La proyección elimina nodos de puntuación del árbol lexicalizado y remapea las cabezas; si el árbol deja de ser válido, el patrón se descarta. La puntuación y los símbolos se comparan por posición relativa a los tokens. Las anotaciones antiguas `1.0.0` siguen admitidas, pero continúan siendo exactas: no reciben generalización implícita. Si una forma tiene varias lecturas morfológicas, el runtime conserva todas en `morphologyAlternatives`, marca cada una como compatible o incompatible con la plantilla y mantiene la oración `ambiguous`; no oculta una lectura ni certifica una resolución morfológica. Una oración sin coincidencia exacta ni patrón autorizado queda `unmatched`.

## Cruce con morfología: evidencia de relación gramatical

Cuando el documento incluye paquetes aprobados de sintaxis y morfología para el mismo tag exacto, el runtime también genera `grammaticalRelationProfiles`. Cada token sintáctico se alinea con el morfológico por texto y offsets UTF-16 exactos, y se compara UPOS en el dependiente y su cabeza.

Las relaciones quedan como `consistent`, `ambiguous`, `conflict` o `unverified`. El cruce no reescribe el árbol ni escoge una lectura homógrafa. Su resultado solo establece compatibilidad de UPOS entre dos anotaciones; no certifica el sentido de la relación sintáctica ni la comprensión semántica.

Ver [LANGUAGE_MORPHOSYNTAX_RELATIONS.md](LANGUAGE_MORPHOSYNTAX_RELATIONS.md).


## Normalización de separadores Unicode — motor 0.3.0

La comparación de plantillas conserva el carácter exacto de la oración y sus spans, pero construye una clave de búsqueda que aplica Unicode full case folding y convierte cada grafema compuesto exclusivamente por `White_Space` a un separador ASCII. Así, una tabulación, un espacio no separable o un salto de línea usado como un único separador puede coincidir con el espacio de la plantilla. Los mapas de frontera proyectan tokens, constituyentes, cláusulas y conectores a los offsets UTF-16 del texto original.

Esto no normaliza diferencias de vocabulario, orden, flexión, puntuación ni estructura; tampoco colapsa cantidades distintas de separadores repetidos ni acepta una oración gramaticalmente parecida. La plantilla sigue siendo exacta después de la normalización limitada declarada. El test `syntax matches tab and non-breaking-space separators while remapping source spans` comprueba las dos variantes y valida que cada span recupere el texto literal original.

## Límites

La ruta exacta es lookup por oración. La ruta opt-in solo generaliza flexiones de una misma secuencia de lemas/UPOS; no analiza lemas nuevos, orden nuevo ni construcciones nuevas, y no ejecuta parsing probabilístico/neural. Conserva alternativas morfológicas y su compatibilidad con el patrón, pero no resuelve ambigüedad por sí sola. Tampoco interpreta roles semánticos. Las etiquetas del recurso son datos anotados, no prueba automática de corrección.

Los borradores existentes de 120 muestras base y 134 regionales no se activan directamente. Se añadió `scripts/prepare-runtime-syntax-candidates.mjs`, que transforma las 60 filas sintácticas base y las 67 regionales a un JSONL de candidatos con hash de fuente y hash de cada fila. El lote queda explícitamente `packageIntegration: false`, `goldPromotion: false`, con revisión nativa y de derechos pendiente. Se puede generarlo con `npm run prepare:runtime-syntax-candidates --prefix 1`; el archivo queda bajo `data/own-language-packs/drafts/` y no se añade a un manifiesto runtime.

Los fixtures de `tests/language-syntax.test.mjs` y `tests/runtime-syntax-candidate-import.test.mjs` son sintéticos o validadores estructurales: prueban contrato, spans y cobertura, nunca gold ni competencia nativa real.

## Estados

- `complete`: plantilla exacta única para cada oración analizada.
- `partial`: oración sin plantilla o más de una anotación compatible.
- `unavailable`: no existe recurso aprobado para el tag exacto.
- `rejected`: paquete, spans o árbol inválidos, o entradas no cargadas desde un paquete verificado.

## Próximo paso

Adjudicar las anotaciones candidatas con hablantes competentes y revisores de derechos. Después, ampliar cobertura con recursos aceptados por idioma y variante e incorporar parsing productivo, evaluación independiente y relaciones de cláusulas. La validación gold permanece separada.
