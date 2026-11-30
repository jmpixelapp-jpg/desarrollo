# Handlers nativos y contratos de entrada — 0.12.8

**Paquete/adaptador:** 0.12.8  
**Registro:** 0.2.0  
**Planificador:** 0.2.0  
**Ejecutor:** 0.1.0  
**Conjunto nativo:** 0.3.0  
**Adaptador de asignaciones de participantes:** 0.1.0  
**Wire contract de asignaciones:** 1.0.0  
**Contrato común:** 1.0.0, sin cambios  
**Estado:** once handlers; adaptador de proyección pública añadido; 13 pruebas específicas definidas; CI de 0.12.8 pendiente.

## 1. Inventario nativo

Se mantienen los once handlers conectados:
1. `canonical-document-adapter`
2. `canonical-book-adapter`
3. `canonical-epub-import-adapter`
4. `entity-mentions`
5. `descriptive-mentions`
6. `reviewed-descriptive-references`
7. `pronoun-antecedents`
8. `relative-clause-candidates`
9. `shared-subject-candidates`
10. `verbal-ellipsis-candidates`
11. `implicit-subject-candidates`

El nuevo adaptador de asignaciones es una función de preparación de entrada para el host, no un duodécimo módulo del DAG. La selección y ejecución de handlers sigue siendo explícita.

## 2. Puente desde el productor pronominal

Se exporta `adaptNarrativeDialogueParticipantResolution` desde `src/dialogue-participant-assignments-adapter.ts`. El host pasa el snapshot de cada documento junto con el resultado serializable de `resolveNarrativeDialogueParticipants`; recibe el artefacto `narrative.dialogue-participant-assignments` listo para aportar como entrada inicial al plan.

El adaptador:
- valida la estructura upstream observada;
- exige cobertura por documento, proyecto y revisión coherentes;
- verifica referencias y evidencia UTF-16 exacta;
- acumula los presupuestos por documento y lote;
- preserva `complete`/ `limit-reached`;
- proyecta solamente los campos que el handler de antecedentes necesita.

No invoca el productor y no asume que el envelope, por sí solo, autentique su origen.

## 3. Flujo completo esperado

```text
Host
  ├─ obtiene DocumentSnapshot vigente
  ├─ ejecuta resolveNarrativeDialogueParticipants(snapshot)
  ├─ adapta {snapshot, result} con adaptNarrativeDialogueParticipantResolution
  ├─ aporta narrative.dialogue-participant-assignments al plan
  └─ ejecuta DAG
        └─ pronoun-antecedents
              └─ narrative.pronoun-antecedent-candidates
                    └─ adaptador de Área 3
```

El plan mantiene la dependencia externa `narrative-dialogue-participant-resolution`. El handler vuelve a validar proyecto, documento, revisión y evidencia; el adaptador de entrada no sustituye esos controles.

## 4. Semántica conservada

Solo referencias `unresolved` bajo asignaciones `participantSource: narrator-reported` se consideran candidatas para antecedente. Roles `speaker` y `addressee` proceden del productor. Asignaciones `direct-dialogue` y `unresolved` no se transforman en un rol por inferencia local.

Los candidatos resultantes mantienen `single-candidate`, `ambiguous` o `unresolved`; la resolución sigue como `not-confirmed` y la concordancia gramatical como `not-assessed`.

## 5. Presupuestos

El adaptador fija límites por documento y lote:
- 1.000 documentos por llamada.
- 5.000 asignaciones por documento y 50.000 totales.
- 5.000 referencias pronominales por documento y 50.000 totales.
- 10.000 candidatos por lista de participantes y asignación.

El límite global no se reinicia entre documentos ni asignaciones.

## 6. Verificación pendiente

La última versión validada en CI era 0.12.7 (421 pruebas de Área 2). Esta versión añade el adaptador de proyección y 13 pruebas, por lo que el árbol de Área 2 pasa a 434 declaraciones en 16 archivos si no hay cambios concurrentes. No se considera validada 0.12.8 hasta ejecutar instalación, typecheck, build y suite completa en el mismo commit.

La siguiente prueba end-to-end debe ejecutar el productor real, pasar el resultado a `adaptNarrativeDialogueParticipantResolution`, ejecutar el handler de Área 2 y entregar el resultado al adaptador de Área 3 con el mismo snapshot y revisión. La función nueva verifica la proyección, pero no sustituye esa invocación upstream real.

El runner continúa registrando las entradas iniciales como `producedBy: "caller"`; la identidad del productor debe autenticarse en el host o mediante una futura extensión de atestación. La integración real de libro/EPUB desde Área 1 también permanece pendiente.
