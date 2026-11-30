# Modelo candidato de relaciones agente–acción–objeto

**Versión:** 0.1.0  
**Fecha:** 2026-11-30  
**Área propietaria:** Carpeta 2 — inteligencia narrativa

## Objetivo

Componer señales existentes de menciones de personajes, sujetos compartidos y menciones léxicas de acciones sobre objetos en una propuesta de relación revisable. El módulo nuevo no sustituye los extractores de origen ni crea eventos narrativos soportados.

## Recorrido de datos

1. `discoverNarrativeObjectEventMentions` encuentra una coocurrencia literal entre objeto y acción. La propuesta conserva evidencia del objeto y de la acción en el fragmento, además del estado `review-required` o `ambiguous`.
2. `discoverSharedSubjectCandidates` identifica un ancla explícita de personaje y predicados coordinados bajo perfiles léxicos limitados. Su salida sigue siendo una hipótesis de sujeto compartido.
3. `discoverNarrativeActionRelationCandidates` solo enlaza ambos resultados cuando el predicado coincide exactamente con la frase de acción y su rango UTF-16 está contenido en la evidencia de la mención objeto–acción.
4. El resultado conserva evidencias independientes del agente, predicado y objeto. Se presenta como hallazgo `candidate` o `ambiguous`, nunca como evento confirmado.

## Contrato de salida

Cada `NarrativeActionRelationCandidate` incluye:
- `agentEntityIds` y `agentSurface`: identidad y forma superficial procedentes del ancla explícita del extractor de sujeto compartido.
- `objectId`, `actionPhrase` y `eventKind`: procedentes del descubrimiento léxico de objetos.
- `agentEvidence`, `actionEvidence` y `objectEvidence`: fragmentos verificables contra el snapshot vigente.
- `relation: explicit-subject-shared-predicate`.
- `status: review-required | ambiguous`.

No hay inferencia de agente por proximidad. Si no existe una coincidencia exacta de predicado, la propuesta de objeto–acción no recibe agente y se contabiliza como no emparejada. Si cualquiera de las fuentes es ambigua, la relación permanece ambigua. El estado parcial y las advertencias/omisiones de ambos descubrimientos se propagan.

## Límites deliberados

- La coincidencia exacta alinea evidencias, pero no prueba que el objeto sea argumento directo o indirecto del verbo.
- El sujeto compartido es una heurística restringida, no análisis de dependencias sintácticas.
- No se resuelven voz pasiva, sujetos omitidos generales, control, coordinación compleja, citas, discurso referido, ironía, metáfora ni alcance completo de negación.
- No se generan transferencias, poseedores, ubicaciones, cronología narrativa ni eventos soportados.
- La salida no modifica el manuscrito ni los catálogos.
- Los perfiles de sujeto compartido disponibles están limitados a español, portugués e inglés; este módulo no declara soporte lingüístico completo para los 30 idiomas objetivo.

## Pruebas

La suite `2/tests/narrative-action-relation-candidates.test.mjs` cubre:
- alineación exacta de agente, predicado y objeto con evidencia separada;
- ausencia de atribución de agente entre oraciones;
- propagación de ambigüedad de la fuente;
- propagación del estado parcial, advertencias y omisiones.

La validación CI se documentará aquí cuando concluyan las ejecuciones asociadas a los commits de implementación y documentación.

## Exposición mediante el proveedor público — 2026-11-30

La operación `narrative-action-relations` expone el compositor desde `provideNarrativeKnowledge`. Requiere catálogos explícitos `entityCatalog`, `objectCatalog` y `objectActionLexicon`; puede recibir `objectEventContextMarkers`. La respuesta incluye los descubrimientos de objetos y sujetos usados como fuentes, además de `actionRelationDiscovery`, de modo que el consumidor puede inspeccionar la procedencia completa. No se añade fallback si faltan catálogos ni se infieren identidades.

## Validación automatizada — 2026-11-30

El proveedor público y el compositor pasaron build/typecheck y las suites de Carpeta 2 (524/524), Carpeta 3 (941/941) y la integración 2→3 (15/15) en el commit `1f5e52796ea7acd4464810ef651857b1ee6c9bbb`. La integración Área 2→3 terminó correctamente ([run #46488381755](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46488381755)) y la validación global de contratos entre áreas también ([run #46488381896](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46488381896)). Las actualizaciones posteriores de documentación tienen sus propias ejecuciones CI independientes.

## Transparencia ante límites de salida — 2026-11-30

El compositor detecta cuando `maxCandidates` impide emitir relaciones adicionales. En ese caso devuelve `status: partial`, una advertencia que identifica el límite y una omisión que aclara que no se calculó la cantidad exacta de relaciones no procesadas. Alcanzar exactamente el límite sin que existan más coincidencias no marca el resultado como parcial. La prueba correspondiente cubre ambos escenarios.

## Ajustes de compatibilidad de pruebas — 2026-11-30

La ejecución completa de Área 2 detectó dos expectativas históricas desactualizadas que no estaban relacionadas con el nuevo compositor: una prueba fijaba la versión del paquete en `0.12.14` cuando `2/package.json` ya declara `0.12.16`, y otra omitía dos capacidades incorporadas posteriormente al adaptador. Se actualizaron ambas expectativas para que las pruebas reflejen los contratos actuales. Las pruebas de integración del compositor y la compilación ya habían pasado en la ejecución anterior; la suite completa debe repetirse tras estas correcciones.

La repetición de la suite completa encontró una tercera aserción histórica de versión `0.12.14`, esta vez en `implicit-subject-candidates.test.mjs`; se alineó también con `0.12.16`. Se mantienen los fallos anteriores como ejecuciones fallidas históricas; la nueva ejecución tras las correcciones es la que determinará el estado final.

## Resultado final de validación — 2026-11-30

Tras corregir la prueba de truncamiento para representar dos propuestas recibidas del productor, la compilación y el typecheck pasaron. Carpeta 2: 534/534 pruebas; Carpeta 3: 941/941; integración 2→3: 15/15. Validación de código: [Área 2→3 #46490697738](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490697738) y [contratos globales #46490697755](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490697755). Las actualizaciones documentales también pasaron Área 2→3 [#46490758165](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490758165) y calidad de Área 3 [#46490758167](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490758167); la validación global documental [#46490758121](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490758121) aún estaba en curso al redactar esta nota.
