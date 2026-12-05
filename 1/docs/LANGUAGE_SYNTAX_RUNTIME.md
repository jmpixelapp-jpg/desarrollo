# RUNTIME-30 — plantilla sintáctica exacta con dependencias

**Módulo:** `src/language-syntax.ts`  
**Integración:** `processLanguageDocument(input)` → `syntaxProfiles`  
**Contrato:** `1.0.0` · **Motor:** `0.1.0`  
**Estado:** primera ruta sintáctica ejecutable, conservadora y conectada al runtime. No es un parser productivo general.

## Qué ejecuta

La API acepta `approvedSyntaxEntries` únicamente desde `loadApprovedLanguageSyntaxFromPackage`. El cargador valida un manifiesto propio de familia `syntax`, recurso JSONL, variante BCP-47 exacta, estado de revisión, procedencia, tamaño, UTF-8 y SHA-256 real de los bytes.

Cada entrada describe una oración completa, sus tokens con offsets UTF-16 relativos, lema y UPOS, además de una dependencia por token. El validador comprueba IDs consecutivos, spans que coinciden con los caracteres fuente, etiquetas UPOS, un único nodo raíz, ausencia de ciclos y conexión de todos los tokens al nodo raíz.

Cuando una oración del documento coincide exactamente con una plantilla aprobada, el runtime devuelve tokens con spans absolutos y relaciones `headId`/`dependentId` y `relation`. Las lecturas múltiples se conservan como ambiguas. Una oración sin plantilla se marca `unmatched`; no se inventa un árbol sintáctico.

## Límites

Es lookup de árboles de dependencias por oración exacta. No analiza oraciones nuevas, no generaliza reglas, no ejecuta parsing probabilístico/neural, no interpreta roles semánticos y no resuelve ambigüedad por contexto. Las etiquetas del recurso son datos anotados, no prueba automática de corrección.

Los borradores existentes de 120 muestras base y 134 regionales no se activan directamente: siguen siendo candidatos hasta revisión lingüística y derechos. Los fixtures de `tests/language-syntax.test.mjs` son sintéticos; validan el contrato de ejecución, nunca gold ni competencia nativa real.

## Estados

- `complete`: plantilla exacta única para cada oración analizada.
- `partial`: oración sin plantilla o más de un árbol compatible.
- `unavailable`: no existe recurso aprobado para el tag exacto.
- `rejected`: paquete, spans o árbol inválidos, o entradas no cargadas desde un paquete verificado.

## Próximo paso

Ampliar cobertura con recursos reales aprobados por idioma y variante; luego incorporar parsing productivo, evaluación independiente, relaciones de cláusulas y roles semánticos. La validación gold permanece separada.
