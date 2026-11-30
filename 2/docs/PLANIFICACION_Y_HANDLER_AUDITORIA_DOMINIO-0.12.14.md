# Handler DAG para auditoría de cobertura narrativa — 0.12.14

**Área:** 2 — Inteligencia narrativa  
**Paquete/adaptador:** 0.12.14  
**Adaptador de auditoría:** 0.2.0  
**Registro de módulos:** 0.3.0  
**Contrato de evidencias de entrada:** `narrative-domain-extraction-audit-evidence.v1.0.0`  
**Artefacto de salida:** `narrative.domain-extraction-audit`, wire 1.0.0  
**Contrato común:** 1.0.0, sin cambios

## 1. Objetivo

La versión 0.12.13 podía invocar el auditor y producir el artefacto, pero solo mediante una llamada manual. En 0.12.14 se registra como módulo de Área 2, se declara su entrada en el planificador y se proporciona un handler inyectable que el runner puede ejecutar.

## 2. Contrato de entrada

El plan requiere dos artefactos document-scoped y una dependencia externa:

- `narrative.document-snapshot-set`: `{ documents: DocumentSnapshot[] }`.
- `narrative.domain-extraction-audit-evidence`: payload con contrato 1.0.0:

```ts
interface NarrativeDomainExtractionAuditEvidencePayload {
  contractVersion: "1.0.0";
  documents: Array<{
    documentId: string;
    revision: number;
    evidenceByDomain: Partial<Record<
      "actions" | "events" | "character-knowledge" |
      "information-reception" | "information-concealment" |
      "character-state" | "relationships" | "locations" | "objects",
      Array<{ evidence: TextEvidence }>
    >>;
  }>;
}
```

- Dependencia externa: `narrative-domain-extraction-audit.host-function`. El caller debe confirmarla al planificar y volver a confirmarla al ejecutar.

El adaptador verifica que documentos, revisiones y fragmentos correspondan exactamente a los snapshots. No autentica quién produjo el artefacto de evidencia.

## 3. API de handler host-inyectado

`createNarrativeDomainExtractionAuditHandler(auditNarrativeExtractionByDomain)` devuelve un `NarrativeExecutionHandler`.

El caller compone explícitamente el handler en `executeNarrativeExecutionPlan`:

```ts
const plan = createNarrativeExecutionPlan({
  requestId, projectId, documentIds, documentRevisions,
  requestedModuleIds: ["domain-extraction-audit"],
  availableArtifacts: [
    { artifactId: "narrative.document-snapshot-set", projectId, documentRevisions },
    { artifactId: "narrative.domain-extraction-audit-evidence", projectId, documentRevisions }
  ],
  availableExternalDependencies: ["narrative-domain-extraction-audit.host-function"]
});

const handlers = {
  ...getBuiltInNarrativeHandlers(plan.includedModuleIds.filter(
    id => id !== "domain-extraction-audit"
  )),
  "domain-extraction-audit":
    createNarrativeDomainExtractionAuditHandler(auditNarrativeExtractionByDomain)
};
```

El ejemplo requiere que el host suministre la función real y el artefacto de evidencia; no crea esas entradas ni las inventa.

## 4. Comportamiento y presupuestos

- El handler comprueba el snapshot set, proyecto, documento, revisión y exactitud del artefacto de evidencia.
- Ejecuta el preflight del adaptador 0.2.0, incluidos offsets UTF-16 y límites Unicode.
- Reconfirma la dependencia externa en el contexto de ejecución.
- Aplica budgets del stage: documentos, texto UTF-16 agregado, evidencias y gaps.
- Respeta cancelación antes y después de la invocación; si la ejecución se detuvo, descarta el resultado.
- Publica un artefacto único con el mapa de revisiones exactas.

El stage termina `completed` cuando generó íntegramente el informe y declaró cualquier omisión. Cada documento conserva su propio estado `complete` o `partial` cuando el host omitió detalles de gaps por presupuesto. Por eso un stage completado puede contener documentos con auditoría parcial: no significa completitud semántica ni cobertura total.

## 5. Separación entre handlers

El auditor no se añade a `getBuiltInNarrativeHandlers`: depende de una función anfitriona que debe inyectar el caller. El mapa de handlers nativos mantiene once operaciones autónomas. `getUnavailableBuiltInNarrativeHandlerModuleIds()` identifica este módulo host-bound como el único que no puede construirse sin inyección.

## 6. Pruebas

`tests/domain-extraction-audit-handler.test.mjs` cubre registro, planificación schedulable/blocked, consumo de dos artefactos, ejecución real del runner con callback fixture, revisión multi-documento, preservación de estado parcial, evidencias obsoletas, mismatch de revisión, budgets y callback ausente.

Los tests no importan ni invocan el módulo externo del host. El comportamiento verificado es la integración del handler con runner, artifacts y callback fixture.

## 7. Límite de integración real

El host aún debe:
1. suministrar la función real `auditNarrativeExtractionByDomain`;
2. construir `narrative.domain-extraction-audit-evidence` a partir de evidencias reales de los nueve dominios;
3. confirmar `narrative-domain-extraction-audit.host-function` en plan y ejecución;
4. decidir si el resultado se consume en otro módulo o se entrega al coordinador/Área 3.

No se modifica ningún archivo fuera de `2/**`. La autenticidad del callback y del productor de evidencias pertenece al anfitrión.


## Validación e integración 0.12.14

- [CI Área 2→3 #46360441498](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46360441498): success; Área 2 **473/473**, Área 3 **841/841**, integración **12/12** y typecheck/build.
- [CI global #46360441491](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46360441491): success; Área 1 **466/466**, Área 2 **473/473**, Área 3 **841/841**, integración cruzada **18/18**, typecheck/build de 1/2/3.
- **PR #69:** fusionado por squash.
- **Commit de implementación probado:** `536a9bc09edab15f8f2e416abcd42435055b5e77`.
- **Commit final en main:** `77cfa34205aa240ab5eda620e5fc97671d4a04b0`.
- **Archivos modificados por PR:** 17, todos bajo `2/**`.

La integración del símbolo real y el origen auténtico del artefacto de evidencias siguen pendientes del host; las pruebas de esta versión inyectan un callback fixture a través del planner/runner reales.
