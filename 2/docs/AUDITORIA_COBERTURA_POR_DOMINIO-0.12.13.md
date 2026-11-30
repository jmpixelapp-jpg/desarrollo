# Adaptador de auditoría de cobertura narrativa por dominio — 0.12.13

**Área:** 2 — Inteligencia narrativa  
**Paquete/adaptador público:** 0.12.13  
**Adaptador nuevo:** 0.1.0  
**Wire:** 1.0.0  
**Contrato común:** 1.0.0, sin cambios

## Capacidad reutilizada

El motor anfitrión ofrece `auditNarrativeExtractionByDomain` en `base de datos/Motor-Literario/typescript/src/narrative-domain-extraction-audit.ts`. Calcula cobertura de evidencia para acciones, eventos, conocimiento de personajes, recepción y ocultamiento de información, estados, relaciones, lugares y objetos. Un hueco indica que una oración no tiene evidencia solapada en el conjunto aportado; no demuestra que el contenido narrativo no exista.

Área 2 incorpora un puente, no una copia del algoritmo. El host inyecta el callback síncrono; este paquete valida la frontera y serializa el resultado para el pipeline.

## API y artefacto

Archivo: `src/domain-extraction-audit-adapter.ts`.

`invokeAndCreateNarrativeDomainExtractionAuditArtifact({ documents })` recibe por documento `{ snapshot, auditInput, audit }`, donde `audit` debe ser la función anfitriona `auditNarrativeExtractionByDomain`. Devuelve `NarrativeExecutionArtifactInput` con artefacto `narrative.domain-extraction-audit`, `projectId`, mapa de revisiones y payload wire 1.0.0. No crea una etapa DAG ni selecciona extractores automáticamente.

## Validación

Antes de llamar a un callback se valida el lote completo: snapshots de un proyecto, documentIds únicos, documento/revisión coincidentes, texto total o tramo literal UTF-16 con baseOffset, límites que no dividen pares sustitutos, evidencia local exacta y vigente, nueve dominios admitidos, listas densas y budgets por documento/lote.

La salida debe informar exactamente nueve dominios en orden canónico. Para cada dominio se comprueba `coveredSentences + uncoveredSentences === sentenceCount`, `coverageRatio` contra esos contadores, `gaps.length + omittedGaps === uncoveredSentences`, truncamiento consistente y gaps con ID, estado y evidencia literal exactos. Cualquier gap omitido convierte el documento en `partial`. `complete` solo describe integridad del informe; no significa que la extracción sea semánticamente completa.

## Límites

- No detecta hechos ni decide qué evidencia debe existir.
- La cobertura depende de los extractores/evidencias que el host entrega.
- Un dominio con cobertura cero no prueba ausencia de acciones, eventos, relaciones o entidades.
- No valida verdad semántica, exhaustividad de extractores ni legitimidad del callback.
- No autentica la identidad de la función anfitriona.
- Las pruebas de Área 2 usan fixtures estructurales; no ejecutan el símbolo real ni certifican E2E hacia Área 3.
- No se modifica ningún archivo fuera de `2/**`.

## Pruebas

`tests/domain-extraction-audit-adapter.test.mjs` cubre invocación, nueve dominios, gaps, truncamiento, spans UTF-16 tras emoji, lotes mult_documento, preflight, evidencia stale/alterada, límites, dominios y arrays adversos, salida malformada, aritmética de contadores, y rechazo de callbacks asíncronos.

CI y conteos se añadirán después de validar el commit exacto de esta versión.


## Validación de CI sobre el código 0.12.13

Código probado en commit `38c2d39c7f20abc604f34a2b39fe2fe958948829`.

- [Área 2→3 #46357645913](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46357645913): success; typecheck/build; Área 2 **463/463**, Área 3 **818/818**, integración **10/10**.
- [Global 1→2→3 #46357646023](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46357646023): typecheck/build y etapas de las Áreas 2/3 aprobadas; Área 2 **463/463**, Área 3 **818/818**, integración cruzada **17/17**. El job global queda en failure por una prueba ajena de Área 1 (**465/466**): la expresión de test `/Map|Set|undefined/` encuentra el campo `offsetMapModule` del perfil serializado. No se modifica esa carpeta desde Área 2.

Estas cifras no acreditan ejecución del callback anfitrión real; los tests del adaptador son fixtures estructurales.


## Estado de integración

Fusionado en `main` mediante [PR #68](https://github.com/jmpixelapp-jpg/desarrollo/pull/68), commit `48a00d6bae0ccb86370a2cac14eeb14fd78c05da`. Cambios limitados a `2/**`.

La CI específica 2→3 quedó aprobada ([#46357800967](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46357800967)). La CI global ([#46357800984](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46357800984)) falla en el test independiente de Área 1 descrito en la bitácora; las etapas de Área 2, Área 3 y la integración cruzada pasaron. La función anfitriona real aún no está conectada: las pruebas de este adaptador utilizan callbacks fixture.
