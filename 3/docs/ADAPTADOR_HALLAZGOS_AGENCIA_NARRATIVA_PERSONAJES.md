# Adaptador editorial de agencia narrativa de personajes

**Módulo:** `src/character-narrative-agency-finding-adapter.ts`  
**API:** `adaptCharacterNarrativeAgencyReportToEditorialFindings`  
**Versión:** 0.2.0  
**Auditoría fuente:** `auditCharacterNarrativeAgency` 0.1.0

## Propósito y frontera

Convierte señales de la auditoría de agencia narrativa ya calculadas sobre eventos anotados en hallazgos editoriales normalizados. No vuelve a extraer personajes, acciones, decisiones, consecuencias, papeles ni cronología. La auditoría fuente es responsable de esas anotaciones; este módulo solo transforma sus señales.

## Correspondencias

| Señal fuente | Categoría | Severidad |
|---|---|---|
| `expected-character-agency-not-observed` | `plot/plot-coherence` | `info` |
| `character-actions-without-explicit-narrative-impact` | `plot/plot-coherence` | `info` |
| `character-consequence-without-prior-action` | `plot/causality` | `info` |
| `character-role-has-no-decision-or-initiative` | `plot/plot-coherence` | `info` |

Todos los resultados son `candidate/unreviewed`, con alcance documental. Se usa severidad informativa porque las señales describen anotaciones y no demuestran por sí mismas un defecto de la obra.

## Evidencia y validación

- Preserva `characterId`, papel anotado, `timelineId`, IDs de eventos y todos los fragmentos de evidencia.
- Ordena los IDs de evento para producir impacto y clave de recurrencia deterministas.
- La evidencia primaria se valida con `createEditorialFinding` contra proyecto, documento, revisión, offsets UTF-16 y extracto literal del snapshot.
- Exige al menos una evidencia y una cantidad de evidencias igual a la de IDs de evento; señales desconocidas o incompletas se omiten y contabilizan.
- Límite de 10.000 señales por informe; cada señal puede incluir hasta 10.000 IDs/evidencias.

## Límites interpretativos

- La ausencia de agencia solo es señalada por la fuente con cobertura completa y expectativa explícita; aun así puede haber agencia colectiva, indirecta o deliberadamente restringida.
- La ausencia de impacto explícito anotado no significa que una acción carezca de valor dramático, emocional, simbólico o temático.
- Una consecuencia anterior a la primera acción registrada puede deberse a acciones fuera de cobertura, causalidad indirecta o anotaciones incompletas.
- Un protagonista o antagonista sin decisiones explícitas puede responder a una estrategia narrativa válida.
- Los papeles, eventos, cronologías y relaciones proceden de anotaciones previas; no se confirma canon ni causalidad.
- No se modifica el manuscrito. El anfitrión debe invocar la operación correspondiente únicamente ante solicitud expresa del usuario.

## Pruebas

Suite: `tests/character-narrative-agency-finding-adapter.test.mjs` (11 pruebas): las cuatro correspondencias, conservación de metadatos/evidencia, abstención ante señales desconocidas/incompletas, snapshot incorrecto, validación de entrada, límite, determinismo/inmutabilidad y conexión con la auditoría fuente.

La validación CI del snapshot se registrará en `ESTADO_Y_PROGRESO.md` y `BITACORA_DE_DESARROLLO.md` tras finalizar los workflows.


## Compatibilidad con auditoría fuente 0.2.0

La fuente comprueba la unicidad de `eventId` y evidencia exacta antes de excluir eventos ambiguos. El adaptador no vuelve a deduplicar ni reintroduce eventos ambiguos en métricas o hallazgos.
