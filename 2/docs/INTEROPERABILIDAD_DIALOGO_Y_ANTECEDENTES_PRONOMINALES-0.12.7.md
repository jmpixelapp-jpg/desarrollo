# Interoperabilidad de diálogo y antecedentes pronominales — 0.12.7

**Paquete/adaptador:** 0.12.7  
**Handler set:** 0.3.0  
**Contrato wire de asignaciones:** 1.0.0  
**Contrato común:** 1.0.0, sin cambios  
**Estado:** puente serializable implementado; productor real y ruta cruzada aún requieren ejecución runtime.

## 1. Productor de origen

La capa de resolución de participantes del motor existente devuelve asignaciones de preguntas, solicitudes y respuestas. Cada asignación conserva proyecto, documento, revisión, source, reviewStatus y referencias pronominales unresolved.

El contrato de Área 2 no consume directamente tipos ni objetos internos del productor. El host debe proyectar el resultado a un envelope serializable y versionado. La implementación de origen inspeccionada exporta `resolveNarrativeDialogueParticipants`; no se copió a `2/`.

## 2. Por qué se filtra participantSource

No toda referencia pronominal extraída alrededor de una intervención equivale a un rol real de hablante/destinatario. El productor distingue:

- `direct-dialogue`: el rol se obtiene de una atribución explícita del segmento directo; las referencias pronominales de esa asignación no se pasan por este puente.
- `narrator-reported`: el productor encontró un marco de habla referido y devolvió roles pronominales unresolved. Solo estas referencias se aceptan.
- `unresolved`: el origen del participante no se pudo establecer; no se usa como fuente de roles.

Así se evita asignar `speaker` o `addressee` a partir de «él», «ella», «le» o «them» por sí solos. El handler solo recibe el rol explicitado por el productor. Si no existe rol, no se inventa.
El presupuesto absoluto de referencias se aplica de forma agregada al documento, acumulando los spans de todas las asignaciones. El productor no puede eludirlo dividiendo las referencias en múltiples intervenciones.

## 3. Envelope del host

ArtifactId: `narrative.dialogue-participant-assignments`

Producer ID: `narrative-dialogue-participant-resolution`

Wire version: `1.0.0`

La forma exacta está definida en `HANDLERS_NATIVOS_Y_CONTRATOS-0.12.7.md`. Los documentos mantienen orden y revisión del snapshot; cada assignment incluye id, projectId, documentId, revision, participantSource, reviewStatus y las refs unresolved.

El contador `processedInterventions` debe ser igual al número de assignments efectivamente incluidos en el envelope. Si el productor devuelve `limit-reached`, se conserva esa señal para que Área 2 no publique un resultado aparentemente completo.

## 4. Flujo de ejecución

```text
resolveNarrativeDialogueParticipants
    ↓
host projection / JSON envelope v1.0.0
    ↓
narrative.dialogue-participant-assignments
    ↓
DAG: pronoun-antecedents
    ↓
discoverPronounAntecedentCandidates
    ↓
narrative.pronoun-antecedent-candidates
    ↓
adapter de antecedentes de Área 3
```

Área 2 valida el envelope y los spans frente al snapshot vigente. Luego su extractor busca menciones nominales previas en el catálogo dentro de su ventana. Los candidatos se mantienen sin resolución confirmada.

## 5. Límites que no deben confundirse

- El nuevo puente no convierte al handler en detector de pronombres de texto crudo.
- La fuente de roles es el productor de asignaciones; el handler no recalcula sintaxis ni atribución de hablante.
- La proximidad nominal solo ordena candidatos; no demuestra correferencia.
- La compatibilidad gramatical permanece `not-assessed`.
- El estado upstream `limit-reached` provoca salida `partial` sin artefactos pronominales completos.
- `MAX_PRONOUN_REFERENCES` se aplica al documento completo, acumulando todas las asignaciones. La prueba adversa de 5.001 spans repartidos en dos asignaciones debe fallar antes de crear la lista total.
- La dependencia DAG se confirma por identificador; el runner registra el artefacto inicial como `producedBy: caller`. Esto no acredita criptográficamente el módulo productor.
- Para afirmar origen verificable el host deberá autenticar la identidad/version del componente que crea el envelope, o extender coordinadamente el runner/contrato en una fase posterior.

## 6. Pruebas

Las pruebas de integración de Área 2 validan forma narrator-reported, bloqueo por dependencia ausente, revisión obsoleta, presupuesto de valoraciones, rechazo de direct-dialogue, productor limit-reached, spans duplicados, versión desconocida, revisión documental discordante y límite agregado de 5.001 spans. Hay 31 escenarios declarados en `built-in-handlers.test.mjs`; la suite completa tiene 421 pruebas en 15 archivos.

**Validación runtime aprobada en el HEAD actual:** [Area 2-3 narrative integration #46349473375](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349473375) ejecutó typecheck/build, suite Área 2 421/421, suite Área 3 639/639 e integración 2→3 8/8. [Cross-area contract integration #46349473483](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349473483) también pasó: typecheck/build de las tres áreas, suites 1/2/3 con 390/390, 421/421 y 639/639, más integración cruzada 14/14.

La integración que queda pendiente es ejecutar el productor real `resolveNarrativeDialogueParticipants` y entregar su salida serializada al handler de Área 2 y al adaptador de Área 3 sobre el mismo snapshot/revisión. La prueba 2→3 existente no debe confundirse con esa prueba completa del productor. Tampoco se autentica criptográficamente el productor: el runner aún marca los artefactos iniciales como `producedBy: caller`.
