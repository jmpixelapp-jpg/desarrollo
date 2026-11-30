# Handlers nativos de primera parte — 0.12.5

**Área:** 2 — Inteligencia narrativa  
**Paquete/adaptador:** 0.12.5  
**Registro:** 0.2.0  
**Planificador:** 0.2.0  
**Ejecutor:** 0.1.0  
**Handlers incorporados:** 0.1.0  
**Contrato común:** 1.0.0, sin cambios  
**Estado:** implementación y 11 pruebas de integración definidas; ejecución pendiente.

## 1. Objetivo

El ejecutor secuencial ya aceptaba un mapa de handlers suministrado por el host. Esta entrega añade un conjunto acotado de handlers de primera parte para módulos cuya firma/entrada se pudo comprobar en el código real, y una API de selección explícita:

- `getBuiltInNarrativeHandlerModuleIds()`
- `getBuiltInNarrativeHandlers(requestedModuleIds?)`
- `getUnavailableBuiltInNarrativeHandlerModuleIds()`
- `NARRATIVE_BUILT_IN_HANDLER_SET_VERSION`

No se autoejecutan. El host debe solicitar módulos, crear el plan, preparar artefactos y llamar a `executeNarrativeExecutionPlan` con el mapa devuelto. La función de selección solo devuelve handlers cuyo ID está en el registro de módulos y en el conjunto nativo.

## 2. Siete handlers disponibles

| Módulo | Función conectada | Entradas verificadas | Salidas |
|---|---|---|---|
| `canonical-document-adapter` | `adaptCanonicalTextDocument` | Modelo canónico documental 1.0.0 por documento; idioma/título opcionales y explícitos | Snapshot set + estructura documental |
| `entity-mentions` | `discoverEntityMentions` | Snapshot + catálogo del mismo proyecto | Candidatos de mención por documento |
| `descriptive-mentions` | `discoverDescriptiveMentionCandidates` | Snapshot + catálogo | Descripciones en aposición por documento |
| `relative-clause-candidates` | `discoverRelativeClauseCandidates` | Snapshot + catálogo | Cláusulas relativas candidatas |
| `shared-subject-candidates` | `discoverSharedSubjectCandidates` | Snapshot + catálogo | Coordinaciones con sujeto compartido candidato |
| `verbal-ellipsis-candidates` | `discoverVerbalEllipsisCandidates` | Snapshot + catálogo | Gapping preposicional candidato |
| `implicit-subject-candidates` | `discoverImplicitSubjectCandidates` | Snapshot; idioma explícito en el snapshot | Sujeto gramatical implícito y relaciones de cláusula |

Los extractores conservan su propio estado `complete/partial`. El wrapper recorre todos los documentos en el orden de `documentIds`. Si cualquiera devuelve parcial, el handler declara parcial, agrega diagnósticos y no produce artefactos; el ejecutor descarta salidas parciales y no las propaga.

## 3. Payloads canónicos de entrada

### Snapshot documental

`narrative.document-snapshot-set`:
```ts
{
  documents: DocumentSnapshot[]
}
```

Se valida cada snapshot con `validateDocumentSnapshot`, `projectId`, `documentId`, `revision`, cobertura exacta y orden de los documentos del contexto.

### Catálogo de entidades

`narrative.entity-catalog`:
```ts
{
  entities: Array<{
    projectId: string;
    id: string;
    kind: string;
    canonicalName: string;
    aliases?: string[];
  }>
}
```

Se rechaza proyecto distinto, IDs repetidos, alias repetidos y límites excedidos. El wrapper no crea entidades ni amplía el catálogo. Los extractores solo ven los nombres y alias suministrados por el host.

### Modelo documental canónico

`canonical.text-document-model`:
```ts
{
  documents: Array<{
    documentId: string;
    model: CanonicalTextDocumentModelV1;
    language?: "es" | "pt" | "en" | "und";
    title?: string;
  }>
}
```

El ID/proyecto/revisión dentro de cada modelo debe coincidir con el plan. No se deduce idioma del texto ni del nombre del archivo. Cada modelo se pasa a `adaptCanonicalTextDocument`; el handler entrega el lote solo cuando todos los documentos se adaptan completos.

## 4. Construcción del lote por documento

Los resultados de los extractores se envuelven conservando la identidad de cada documento:

```ts
{
  documents: Array<{
    documentId: string;
    findings: EngineFinding<T>[];
  }>
}
```

No se mezclan rangos entre documentos ni se reescriben los offsets UTF-16. Los hallazgos originales mantienen sus objetos de evidencia, versión de extractor, estado candidato/ambiguo y limitaciones.

El handler de sujeto implícito produce dos artefactos distintos:
- `narrative.implicit-subject-candidates`
- `narrative.implicit-subject-clause-relations`

Ambos quedan asociados al mismo proyecto y mapa de revisiones.

## 5. Límites de selección: módulos fuera de la lista

No se añadieron handlers para cuatro módulos:

- `reviewed-descriptive-references`: necesita perfiles aprobados por humanos y snapshots históricos verificables. No se debe fabricar esa revisión.
- `pronoun-antecedents`: consume `ExplicitPronounReference[]`; el proveedor que detecta pronombres en texto crudo sigue siendo externo.
- `canonical-book-adapter`: necesita modelo de libro y mapa de modelos documentales por referencia, con jerarquía y orden editorial.
- `canonical-epub-import-adapter`: necesita el resultado estructurado de importación EPUB del productor de Área 1, spine, referencias y paginación.

`getUnavailableBuiltInNarrativeHandlerModuleIds()` lista esos IDs. `getBuiltInNarrativeHandlers([...])` rechaza explícitamente módulos no soportados; no devuelve un fallback vacío ni declara éxito.

## 6. End-to-end implementado en tests

Se añadieron 11 pruebas:
1. Inventario estable de siete handlers y cuatro exclusiones.
2. Selección explícita y rechazo de módulos no admitidos.
3. Modelo canónico real → snapshot con revisión vinculada.
4. Adaptador canónico → menciones de entidades en una única ejecución DAG.
5. Ejecución de los seis extractores con el mismo snapshot.
6. Rechazo de catálogo de otro proyecto o IDs duplicados.
7. Rechazo de snapshot con revisión obsoleta.
8. No propagar salida parcial para idioma no soportado.
9. Conservación de evidencia UTF-16 con caracteres suplementarios.
10. Inmutabilidad del snapshot y catálogo suministrados.
11. Verificación exacta de identidad del modelo antes de adaptar.

Suite completa: **401 declaraciones en 15 archivos**. Los 11 casos están escritos, pero no se ejecutaron; no se afirma que hayan pasado.

## 7. Capacidad anunciada y operación

El adaptador 0.12.5 añade `narrative-execution-runner.first-party-handlers` y acepta `narrative-built-in-handlers` como operación de sobre. Esto anuncia que existe un catálogo de handlers; no los ejecuta al validar el sobre ni omite la selección explícita de módulos.

## 8. Límites pendientes

- Los handlers son wrappers de contrato; no reemplazan el host de documentos ni resuelven cómo leer archivos/binarios.
- El catálogo de entidades debe ser suministrado y revisado por el host.
- No hay handlers para perfiles humanos, detección pronominal, libro o import EPUB todavía.
- La adaptación canónica exige que Área 1 entregue previamente el modelo serializable; el handler no lee TXT/Markdown ni EPUB directamente.
- Si un solo documento de un lote queda parcial, el lote completo se descarta para evitar que los consumidores confundan un resultado parcial con una cobertura completa.
- No hay persistencia/reanudación, caché, concurrencia ni aislamiento de procesos.
- El ejecutor y handlers siguen pendientes de TypeScript 5.9.x, build y pruebas runtime.

## 9. Verificación

Se revisaron estáticamente las firmas y contratos de siete funciones existentes, los siete IDs del registro, el capability/operation, las exportaciones públicas y 401 declaraciones de test. No se ejecutaron `npm ci`, `npm run typecheck`, `npm run build` ni `npm test`; el entorno conserva el bloqueo de acceso a GitHub y la versión global TypeScript 5.8.3 frente al requisito `^5.9.3`.

## 10. Versiones y archivos

- Paquete/adaptador: `0.12.5`.
- Registro: `0.2.0`.
- Planificador: `0.2.0`.
- Ejecutor: `0.1.0`.
- Conjunto de handlers: `0.1.0`.
- Contrato común: `1.0.0`, sin cambios.
- Nuevo: `src/built-in-handlers.ts`, `tests/built-in-handlers.test.mjs`, este documento.
- Modificados: `src/index.ts`, `src/adapter.ts`, `package.json`, `tests/extractor-registry.test.mjs`, estado, plan, backlog y bitácora.


## Ampliación 0.12.6 — libro, EPUB y referencias pronominales

El conjunto de handlers evoluciona a la versión 0.2.0 y pasa de siete a diez módulos nativos:
- se incorporan `canonical-book-adapter` y `canonical-epub-import-adapter`;
- se incorpora `pronoun-antecedents`, que consume referencias explícitas unresolved de un proveedor externo;
- `reviewed-descriptive-references` queda como único módulo sin handler nativo.

El handler EPUB consume el envelope `{ status, result }` de `buildCanonicalEpubImport` de Área 1, comprueba que el estado coincide con `result.status` y llama a `adaptCanonicalEpubImport`. Preserva snapshots por spine, referencias XHTML, page breaks y separadores de texto combinado. No vuelve a abrir ZIP ni XHTML. El handler de libro consume modelo canónico y modelos documentales por referencia en orden editorial.

El handler pronominal no detecta pronombres desde texto crudo. Requiere `narrative.explicit-pronoun-references` y reconfirma `explicit-pronoun-reference-provider`; su salida son candidatos no confirmados.

El paquete/adaptador pasa a 0.12.6 y el conjunto de handlers a 0.2.0. La suite queda en 410 declaraciones distribuidas en 15 archivos, con 20 pruebas dentro de `tests/built-in-handlers.test.mjs`. Ninguna se ejecutó; typecheck/build continúan pendientes.

Consultar `docs/INTEROPERABILIDAD_LIBRO_EPUB_Y_PRONOMBRES-0.12.6.md` para los contratos completos y los artefactos de cada flujo.
