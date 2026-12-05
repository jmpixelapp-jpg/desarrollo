# RUNTIME-30 — plantillas sintácticas exactas: dependencias, constituyentes y cláusulas

**Módulo:** `src/language-syntax.ts`  
**Integración:** `processLanguageDocument(input)` → `syntaxProfiles`  
**Contrato:** `1.0.0` · **Motor:** `0.1.0`  
**Estado:** primera ruta sintáctica ejecutable, conservadora y conectada al runtime. No es un parser productivo general. Engine `0.1.0`.

## Qué ejecuta

La API acepta `approvedSyntaxEntries` únicamente desde `loadApprovedLanguageSyntaxFromPackage`. El cargador valida un manifiesto propio de familia `syntax`, recurso JSONL, variante BCP-47 exacta, estado de revisión, procedencia, tamaño, UTF-8 y SHA-256 real de los bytes.

Cada entrada describe una oración completa y puede aportar uno de tres tipos de anotación:

- **Árbol de dependencias:** tokens con offsets UTF-16 relativos, lema, UPOS y una dependencia por token. Se validan IDs consecutivos, spans que coinciden con la fuente, un único nodo raíz, ausencia de ciclos y conexión de todos los tokens.
- **Constituyentes:** spans con rol gramatical explícito, por ejemplo sujeto, núcleo verbal, objeto directo o modificador. Se conserva el rol y el texto fuente; el runtime no inventa tokens ni dependencias que no estén anotados.
- **Relaciones entre cláusulas:** spans de cláusulas principal/subordinada, etiqueta de relación (por ejemplo temporal, causal o concesiva) y conector cuando el borrador lo identifica.

Las tres estructuras pueden combinarse en una anotación híbrida. Cada span se comprueba contra la oración literal y se normaliza por offset UTF-16 ascendente. El orden original de las filas de spans no tiene que estar ordenado; los spans que realmente se solapan se rechazan en esta versión, porque las anotaciones actuales representan intervalos hermanos y no árboles de constituyentes anidados.

Cuando una oración del documento coincide exactamente con una plantilla aprobada, el runtime devuelve los datos disponibles con spans absolutos. Las lecturas múltiples se conservan como ambiguas. Una oración sin plantilla se marca `unmatched`; no se inventa un árbol sintáctico.

## Límites

Es lookup de anotaciones por oración exacta. No analiza oraciones nuevas, no generaliza reglas, no ejecuta parsing probabilístico/neural, no interpreta roles semánticos y no resuelve ambigüedad por contexto. Las etiquetas del recurso son datos anotados, no prueba automática de corrección.

Los borradores existentes de 120 muestras base y 134 regionales no se activan directamente. Se añadió `scripts/prepare-runtime-syntax-candidates.mjs`, que transforma las 60 filas sintácticas base y las 67 regionales a un JSONL de candidatos con hash de fuente y hash de cada fila. El lote queda explícitamente `packageIntegration: false`, `goldPromotion: false`, con revisión nativa y de derechos pendiente. Se puede generarlo con `npm run prepare:runtime-syntax-candidates --prefix 1`; el archivo queda bajo `data/own-language-packs/drafts/` y no se añade a un manifiesto runtime.

Los fixtures de `tests/language-syntax.test.mjs` y `tests/runtime-syntax-candidate-import.test.mjs` son sintéticos o validadores estructurales: prueban contrato, spans y cobertura, nunca gold ni competencia nativa real.

## Estados

- `complete`: plantilla exacta única para cada oración analizada.
- `partial`: oración sin plantilla o más de una anotación compatible.
- `unavailable`: no existe recurso aprobado para el tag exacto.
- `rejected`: paquete, spans o árbol inválidos, o entradas no cargadas desde un paquete verificado.

## Próximo paso

Adjudicar las anotaciones candidatas con hablantes competentes y revisores de derechos. Después, ampliar cobertura con recursos aceptados por idioma y variante e incorporar parsing productivo, evaluación independiente y relaciones de cláusulas. La validación gold permanece separada.
