# Análisis ampliado de sujetos implícitos y relaciones entre cláusulas (0.12.1)

## Estado

**Implementado en código; pendiente de validación runtime.** Esta entrega se portó sobre la rama actual `main` desde una rama de trabajo divergente sin fusionar su historial. Solo se cambiaron archivos bajo `2/`. Se conservaron los contratos de entrada del paquete 0.12.0, incluido `canonical-epub-import.v1.0.0`.

## Capacidad implementada

El extractor identifica candidatos de primera persona singular/plural en español y portugués en tres posiciones:

- Primera forma léxica de la oración.
- Forma verbal inmediatamente posterior a un coordinante enumerado.
- Forma verbal inmediatamente posterior a un marcador subordinante enumerado.

Los inventarios son cerrados y experimentales. No se generan paradigmas por reglas de sufijos. Se mantienen exclusiones de homógrafos que impiden distinguir primera de tercera persona o confunden formas verbales con imperativos/otros usos.

## Información de cláusulas subordinadas

Los candidatos subordinados pueden exponer:

- Función orientativa del marcador: temporal, causal, concesiva, condicional, final, locativa o ambigua.
- Posición inicial o medial en la oración.
- Evidencia literal del marcador y del predicado.
- Tramo subordinado delimitado por coma o final de oración.
- Método de delimitación `first-comma-heuristic` o `sentence-end-fallback`.
- Segmento posterior a la coma para subordinadas iniciales, sin afirmar que sea un análisis sintáctico completo.

Los marcadores con varios usos posibles (`que`, `como`, `si`, `se`) se mantienen ambiguos cuando no hay evidencia suficiente. Las formas acentuadas se buscan en NFC y NFD; el texto de evidencia no se normaliza ni reescribe.

## Relaciones entre predicados

El resultado incluye `clauseRelations` cuando se identifica de forma conservadora un predicado principal y uno subordinado, ambos de primera persona. La comparación informa compatibilidad o diferencia de número gramatical.

**No confirma correferencia, continuidad de personaje ni cambio de sujeto.** La identidad del referente se mantiene `unresolved`. Una diferencia singular/plural tampoco prueba que existan dos personas distintas, porque la primera persona plural puede incluir al hablante.

## Rendimiento y trazabilidad

- Patrones de coordinación y subordinación compilados una vez por documento.
- Procesamiento local de hallazgos por oración.
- Evidencias literales y offsets UTF-16 exactos para marcador, predicado, coma y segmento principal cuando corresponde.
- IDs deterministas y resultados sin mutar la instantánea.
- Límites de candidatos y longitud de oración con estado parcial y omisiones explícitas.

## Pruebas

El archivo `tests/implicit-subject-candidates.test.mjs` contiene **63 declaraciones de prueba**. Incluye casos positivos y negativos de español/portugués, coordinación, subordinación inicial y medial, pronombres explícitos, marcadores ambiguos, homógrafos, offsets UTF-16, Unicode NFC/NFD, presupuestos, determinismo, aislamiento entre oraciones y relaciones morfológicas conservadoras. La prueba del adaptador también protege la versión 0.12.1 y la permanencia del contrato de entrada `canonical-epub-import.v1.0.0`.

Estas pruebas están definidas, pero **no se han ejecutado**. No se declara que TypeScript compile ni que build/tests pasen.

## Versiones

- Paquete: `0.12.1`.
- Adaptador: `0.12.1`.
- Extractor de sujetos implícitos: `0.1.6`.
- Contrato común: `1.0.0`, sin cambios.

## Archivos

- `src/implicit-subject-candidates.ts`
- `tests/implicit-subject-candidates.test.mjs`
- `src/adapter.ts`
- `package.json`
- `ESTADO_Y_PROGRESO.md`
- `PLAN_DE_TRABAJO.md`
- `BITACORA_DE_DESARROLLO.md`
- `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`
